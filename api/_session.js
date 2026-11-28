// Utilitários de sessão (arquivo com "_" no começo não vira rota na Vercel).
// A sessão é um cookie assinado (HMAC) com o id e o nick do jogador.
// A assinatura usa uma chave secreta do servidor: SESSION_SECRET se existir; senão
// FACEIT_CLIENT_SECRET; senão a própria FACEIT_API_KEY (que já está configurada).
const crypto = require("crypto");

const SESSION_DAYS = 30;

function secret() {
  const base =
    process.env.SESSION_SECRET ||
    process.env.FACEIT_CLIENT_SECRET ||
    process.env.FACEIT_API_KEY ||
    "";
  return base ? crypto.createHmac("sha256", base).update("cs2tt-session-v1").digest("hex") : "";
}

function sign(data) {
  return crypto.createHmac("sha256", secret()).update(data).digest("base64url");
}

function makeSession(id, nick) {
  const payload = Buffer.from(
    JSON.stringify({ id, nick, exp: Date.now() + SESSION_DAYS * 864e5 })
  ).toString("base64url");
  return payload + "." + sign(payload);
}

function readSession(value) {
  if (!value || !secret()) return null;
  const [payload, sig] = String(value).split(".");
  if (!payload || !sig) return null;
  const good = sign(payload);
  const a = Buffer.from(sig), b = Buffer.from(good);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!s || !s.id || !(s.exp > Date.now())) return null;
    return s;
  } catch (e) {
    return null;
  }
}

function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || "").split(";").forEach((p) => {
    const i = p.indexOf("=");
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

function cookie(name, value, path, maxAge) {
  return (
    name + "=" + encodeURIComponent(value) +
    "; Path=" + path + "; HttpOnly; Secure; SameSite=Lax; Max-Age=" + maxAge
  );
}

// Endereço base do site (ex.: https://snowburn-aim-trainning.vercel.app)
function siteOrigin(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return "https://" + host;
}

module.exports = { makeSession, readSession, parseCookies, cookie, siteOrigin, SESSION_DAYS };
