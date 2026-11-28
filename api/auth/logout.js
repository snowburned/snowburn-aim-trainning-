// Encerra a sessão (apaga o cookie). Só aceita POST.
const { cookie } = require("../_session");

module.exports = function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method_not_allowed" });
  }
  res.setHeader("Set-Cookie", cookie("fc_session", "", "/", 0));
  return res.status(200).json({ logged: false });
};
