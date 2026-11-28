// Proxy da FACEIT Data API para o site. A chave fica na variável de ambiente
// FACEIT_API_KEY da Vercel e nunca chega ao navegador.
//
// Uso (feito pelo próprio site): /api/faceit?path=/players&nickname=SeuNick

const BASE = "https://open.faceit.com/data/v4";

// Só estes endpoints são repassados (evita que vire um proxy aberto).
const ALLOWED = [
  /^\/players$/,
  /^\/players\/[\w-]{8,64}$/,
  /^\/players\/[\w-]{8,64}\/stats\/cs2$/,
  /^\/players\/[\w-]{8,64}\/games\/cs2\/stats$/,
];

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method_not_allowed" });
  }

  // Aceita só chamadas vindas do próprio site (quando o navegador informa a origem).
  const from = req.headers.origin || req.headers.referer;
  if (from) {
    try {
      if (new URL(from).host !== req.headers.host) {
        return res.status(403).json({ error: "forbidden_origin" });
      }
    } catch (e) {
      return res.status(403).json({ error: "forbidden_origin" });
    }
  }

  // Tira espaços/quebras de linha e a palavra "Bearer", caso tenham vindo junto na hora de colar.
  const key = (process.env.FACEIT_API_KEY || "").trim().replace(/^Bearer\s+/i, "");
  if (!key) return res.status(500).json({ error: "missing_key" });
  // Chave com caractere estranho (ex.: bolinhas "•" copiadas do campo escondido) quebra o cabeçalho.
  if (!/^[\x21-\x7E]+$/.test(key)) return res.status(500).json({ error: "bad_key_format" });

  const q = req.query || {};
  const path = typeof q.path === "string" ? q.path : "";
  if (!ALLOWED.some((re) => re.test(path))) {
    return res.status(400).json({ error: "path_not_allowed" });
  }

  // Repassa só os parâmetros conhecidos.
  const params = new URLSearchParams();
  if (typeof q.nickname === "string" && q.nickname.length <= 64) params.set("nickname", q.nickname);
  if (typeof q.limit === "string" && /^\d{1,3}$/.test(q.limit)) params.set("limit", String(Math.min(+q.limit, 100)));
  if (typeof q.offset === "string" && /^\d{1,5}$/.test(q.offset)) params.set("offset", q.offset);
  const qs = params.toString();

  try {
    const r = await fetch(BASE + path + (qs ? "?" + qs : ""), {
      headers: { Authorization: "Bearer " + key, Accept: "application/json" },
    });
    const body = await r.text();
    if (r.ok) res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    return res.status(r.status).send(body);
  } catch (e) {
    return res.status(502).json({ error: "upstream_unreachable", detail: String((e && e.message) || e).slice(0, 120) });
  }
};
