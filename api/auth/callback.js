// A FACEIT redireciona para cá com ?code=...&state=...
// Troca o código por token (no servidor), descobre quem é o jogador e cria a sessão.
const { makeSession, parseCookies, cookie, siteOrigin, SESSION_DAYS } = require("../_session");

const TOKEN_URL = "https://api.faceit.com/auth/v1/oauth/token";
const USERINFO_URL = "https://api.faceit.com/auth/v1/resources/userinfo";

function back(res, err, extra) {
  res.statusCode = 302;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Location", err ? "/?faceit_error=" + err : "/?faceit=ok");
  if (extra) res.setHeader("Set-Cookie", extra);
  res.end();
}

module.exports = async function handler(req, res) {
  const clearOauth = cookie("fc_oauth", "", "/api/auth", 0);
  const clientId = process.env.FACEIT_CLIENT_ID;
  const clientSecret = process.env.FACEIT_CLIENT_SECRET; // opcional: cliente "PKCE" não tem secret
  if (!clientId) return back(res, "missing_oauth", clearOauth);

  const q = req.query || {};
  if (q.error) return back(res, "denied", clearOauth);
  if (typeof q.code !== "string" || typeof q.state !== "string") return back(res, "bad_request", clearOauth);

  // Confere o state (proteção contra CSRF) e recupera o verifier do PKCE.
  const saved = parseCookies(req).fc_oauth || "";
  const dot = saved.indexOf(".");
  const state = saved.slice(0, dot), verifier = saved.slice(dot + 1);
  if (dot < 1 || state !== q.state) return back(res, "bad_state", clearOauth);

  try {
    const headers = {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    };
    const form = {
      grant_type: "authorization_code",
      code: q.code,
      redirect_uri: siteOrigin(req) + "/api/auth/callback",
      code_verifier: verifier,
    };
    if (clientSecret) {
      headers.Authorization = "Basic " + Buffer.from(clientId + ":" + clientSecret).toString("base64");
    } else {
      form.client_id = clientId; // PKCE sem secret: o cliente se identifica só pelo ID
    }
    const tr = await fetch(TOKEN_URL, {
      method: "POST",
      headers,
      body: new URLSearchParams(form).toString(),
    });
    if (!tr.ok) return back(res, "token_failed", clearOauth);
    const tk = await tr.json();
    if (!tk || !tk.access_token) return back(res, "token_failed", clearOauth);

    const ur = await fetch(USERINFO_URL, {
      headers: { Authorization: "Bearer " + tk.access_token, Accept: "application/json" },
    });
    if (!ur.ok) return back(res, "userinfo_failed", clearOauth);
    const u = await ur.json();
    // "guid" é o mesmo id que a Data API chama de player_id.
    const id = u && (u.guid || u.sub);
    const nick = (u && (u.nickname || u.name)) || "";
    if (!id) return back(res, "userinfo_failed", clearOauth);

    res.setHeader("Set-Cookie", [
      clearOauth,
      cookie("fc_session", makeSession(String(id), String(nick)), "/", SESSION_DAYS * 86400),
    ]);
    res.statusCode = 302;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Location", "/?faceit=ok");
    res.end();
  } catch (e) {
    return back(res, "upstream", clearOauth);
  }
};
