# Ponte do assistente de IA

O site do Hub Shinobi fica no GitHub Pages. Tudo que está lá qualquer pessoa consegue ler.
A chave da IA é como a senha do seu cartão: se ficar no site, alguém copia e gasta.
Por isso existe esta **ponte** (um "Worker" do Cloudflare, grátis):

```
site (GitHub Pages)  →  ponte (Cloudflare, guarda a chave)  →  IA (Claude)
```

A ponte também protege o seu bolso:
- só aceita pedidos vindos do seu site;
- cada pessoa pode fazer no máximo 4 perguntas por minuto;
- a pergunta tem no máximo 800 letras.

## Como ligar (uma vez só)

Você precisa do Node.js instalado.

1. **Conta na Anthropic (a empresa da IA):** entre em https://platform.claude.com, crie a conta,
   coloque um pouco de crédito e crie uma chave (API key). Guarde a chave, ela começa com `sk-ant-`.
   Dica: em "Limits" dá para pôr um limite de gasto por mês.
2. **Conta no Cloudflare:** crie grátis em https://dash.cloudflare.com.
3. No terminal, dentro desta pasta (`worker`):
   ```
   npm install
   npx wrangler login
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
   O último comando pede a chave: cole e aperte Enter. Ela fica guardada no Cloudflare, não no código.
4. Publique a ponte:
   ```
   npx wrangler deploy
   ```
   No fim aparece um endereço tipo `https://hub-shinobi-ia.SEU-NOME.workers.dev`.
5. Abra `assistente.js` (na pasta de cima) e cole esse endereço em:
   ```js
   const IA_URL = "https://hub-shinobi-ia.SEU-NOME.workers.dev";
   ```
   Salve, faça commit e push. Pronto: o assistente aparece embaixo do Planejador de build.

## Testar sem gastar

```
npm test
```
Os testes usam uma IA "de mentira", então não gastam crédito.

## Quanto custa?

O modelo é o Claude Opus 5.5 (US$ 4 por milhão de tokens de entrada e US$ 20 por milhão de saída).
O catálogo do fórum (~12 mil tokens) vai em toda pergunta, mas fica em cache e sai bem mais barato
a partir da segunda pergunta em poucos minutos. Na prática, cada pergunta deve ficar na casa de
alguns centavos de dólar. Para gastar menos, troque `MODELO` em `src/index.js` por
`claude-haiku-5-5` (bem mais barato, um pouco menos esperto).

## Mudou o domínio do site?

Edite `SITES_PERMITIDOS` em `wrangler.toml` e rode `npx wrangler deploy` de novo.
