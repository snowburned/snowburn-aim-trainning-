# CS2 Training Tracker — deploy na Vercel

Estrutura:

- `index.html`  o site (um arquivo só)
- `api/faceit.js`  proxy da FACEIT (a chave fica no servidor)

## 1. Pegue a chave da FACEIT
1. Entre em https://developers.faceit.com com a sua conta.
2. Em **API Keys**, crie uma chave do tipo **Server side**.
3. Copie a chave (você vai colar na Vercel no passo 3).

## 2. Suba o projeto (escolha UM jeito)

### Jeito A: pelo GitHub (sem instalar nada)
1. Crie um repositório no GitHub e envie estes arquivos (`index.html` e a pasta `api`).
2. Em https://vercel.com/new, importe o repositório.
3. Em **Framework Preset**, deixe **Other**. Não precisa de build. Clique em **Deploy**.

### Jeito B: pela linha de comando
```
npm i -g vercel
cd cs2-tracker-vercel
vercel
```
Responda as perguntas (os padrões servem).

## 3. Configure a chave (obrigatório)
1. No projeto da Vercel: **Settings → Environment Variables**.
2. Nome: `FACEIT_API_KEY`  Valor: a chave do passo 1  (marque Production, Preview e Development).
3. Faça um **novo deploy** (Deployments → ⋯ → Redeploy). Variáveis só valem em deploys novos.
   Pela CLI: `vercel env add FACEIT_API_KEY` e depois `vercel --prod`.

## 4. Use
Abra o endereço do projeto, vá na aba **FACEIT**, digite seu nickname e clique em Conectar.

## Observações
- Suas rotinas e histórico ficam salvos no navegador de cada aparelho (localStorage). Não sincronizam entre celular e PC.
- O proxy só repassa 3 endpoints da FACEIT (jogador, stats de CS2 e partidas de CS2) e só aceita chamadas vindas do próprio site.
- Se aparecer "O servidor do site ainda não tem a chave", a variável `FACEIT_API_KEY` não foi configurada ou faltou o redeploy.
