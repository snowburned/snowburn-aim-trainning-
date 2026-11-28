// Inicia o login com a FACEIT (OAuth2 Authorization Code + PKCE).
// O navegador é redirecionado para a FACEIT; ela devolve para /api/auth/callback.
const crypto = require("crypto");
const { cookie, siteOrigin } = require("../_session");

const AUTHORIZE = "https://accounts.faceit.com/accounts";

module.exports = function handler(req, res) {
  const clientId = process.env.FACEIT_CLIENT_ID;
  if (!clientId) {
    res.statusCode = 302;
    res.setHeader("Location", "/?faceit_error=missing_oauth");
    return res.end();
  }

  const state = crypto.randomBytes(16).toString("hex");
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: siteOrigin(req) + "/api/auth/callback",
    scope: "openid profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    redirect_popup: "true",
  });

  // Guarda state + verifier por 10 minutos, só para o callback ler.
  res.setHeader("Set-Cookie", cookie("fc_oauth", state + "." + verifier, "/api/auth", 600));
  res.setHeader("Cache-Control", "no-store");
  res.statusCode = 302;
  res.setHeader("Location", AUTHORIZE + "?" + params.toString());
  res.end();
};
