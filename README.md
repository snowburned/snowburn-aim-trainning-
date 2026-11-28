# CS2 Training Tracker — Vercel + login com FACEIT

Estrutura:

- `index.html`           o site (um arquivo só)
- `api/faceit.js`        proxy da FACEIT Data API (a chave fica no servidor)
- `api/_session.js`      cookie de sessão assinado (não vira rota)
- `api/auth/login.js`    começa o login com a FACEIT
- `api/auth/callback.js` volta da FACEIT, troca o código por token e cria a sessão
- `api/auth/me.js`       diz ao site quem está logado
- `api/auth/logout.js`   sai da conta

## Variáveis de ambiente (Vercel → Settings → Environment Variables)
| Nome | De onde vem |
|---|---|
| `FACEIT_API_KEY` | App Studio → API Keys (chave Server side, sem a palavra "Bearer") |
| `FACEIT_CLIENT_ID` | App Studio → OAuth2 Clients (coluna ID) |
| `FACEIT_CLIENT_SECRET` | só se o seu cliente OAuth2 tiver secret. O tipo "Authorization Code with PKCE" não tem; nesse caso não crie |

Marque Production, Preview e Development e faça um **Redeploy** depois de criar.

## Redirect URL (App Studio → OAuth2 Clients → lápis do cliente)
`https://snowburn-aim-trainning.vercel.app/api/auth/callback`

Tem que ser exatamente esse endereço, sem barra no final.

## Atualizar o site
Substitua `index.html` e a pasta `api` no repositório do GitHub; a Vercel publica sozinha.
