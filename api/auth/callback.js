// A FACEIT redireciona para cá com ?code=...&state=...
// Troca o código por token (no servidor), descobre quem é o jogador e cria a sessão.
const { makeSession, parseCookies, cookie, siteOrigin, SESSION_DAYS } = require("../_session");

const TOKEN_URL = "https://api.faceit.com/auth/v1/oauth/token";
const USERINFO_URL = "https://api.faceit.com/auth/v1/resources/userinfo";

function back(res, err, extra, detail) {
  res.statusCode = 302;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader(
    "Location",
    err
      ? "/?faceit_error=" + err + (detail ? "&faceit_detail=" + encodeURIComponent(String(detail).slice(0, 160)) : "")
      : "/?faceit=ok"
  );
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
    const redirectUri = siteOrigin(req) + "/api/auth/callback";
    const exchange = (withBasic) => {
      const headers = {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      };
      const form = {
        grant_type: "authorization_code",
        code: q.code,
        redirect_uri: redirectUri,
        code_verifier: verifier,
      };
      if (withBasic) {
        // Com secret (ou, sem secret, com a senha vazia): autenticação Basic.
        headers.Authorization = "Basic " + Buffer.from(clientId + ":" + (clientSecret || "")).toString("base64");
      } else {
        form.client_id = clientId; // PKCE: o cliente se identifica só pelo ID
      }
      return fetch(TOKEN_URL, { method: "POST", headers, body: new URLSearchParams(form).toString() });
    };

    // Com secret: Basic. Sem secret: tenta o jeito PKCE puro e, se a FACEIT recusar, Basic com senha vazia.
    let tr = await exchange(!!clientSecret);
    if (!tr.ok && !clientSecret) tr = await exchange(true);
    if (!tr.ok) {
      const txt = await tr.text().catch(() => "");
      return back(res, "token_failed", clearOauth, tr.status + " " + txt.replace(/\s+/g, " "));
    }
    const tk = await tr.json();
    if (!tk || !tk.access_token) return back(res, "token_failed", clearOauth, "sem access_token");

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
