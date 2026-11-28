// Diz ao site se há alguém logado (lê o cookie de sessão).
const { readSession, parseCookies } = require("../_session");

module.exports = function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  const s = readSession(parseCookies(req).fc_session);
  if (!s) return res.status(401).json({ logged: false });
  return res.status(200).json({ logged: true, id: s.id, nick: s.nick });
};
