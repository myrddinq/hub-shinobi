# Como ligar o assistente de IA (Gemini)

O site fica no GitHub Pages, e lá **qualquer pessoa consegue ler tudo**. A chave da IA é como a
senha do seu cartão: se ficar no site, alguém copia e usa. Por isso existe esta **ponte**, um
pequeno programa grátis no Cloudflare que guarda a chave escondida:

```
site (GitHub Pages)  →  ponte (Cloudflare, guarda a chave)  →  IA (Gemini, do Google)
```

A ponte também protege a sua cota grátis: só aceita pedidos do seu site, deixa cada pessoa fazer
no máximo 4 perguntas por minuto e aceita perguntas de até 800 letras.

> **A assinatura Gemini Pro não serve aqui.** Ela é para usar o Gemini no app e no site do Google.
> Para um programa usar o Gemini, você precisa de uma **chave de API**, que é outra coisa e tem
> um plano grátis.

---

## Passo 1: pegar a chave do Gemini (grátis)

1. Entre em **https://aistudio.google.com** com a sua conta Google.
2. No menu, clique em **Get API key** (Obter chave de API).
3. Clique em **Create API key** (Criar chave de API).
4. Copie a chave (um texto comprido que começa com `AIza`). **Não mande para ninguém** e não
   cole no site nem no GitHub.

## Passo 2: criar a conta no Cloudflare (grátis)

1. Entre em **https://dash.cloudflare.com/sign-up** e crie a conta.
2. Confirme o e-mail. Não precisa cadastrar site nem cartão.

## Passo 3: instalar o Node.js (se ainda não tiver)

Baixe a versão **LTS** em **https://nodejs.org** e instale (é só ir clicando em "Próximo").
Para conferir, abra o terminal e digite `node -v`. Se aparecer um número, deu certo.

## Passo 4: publicar a ponte

Abra o terminal **dentro da pasta `worker`** do projeto e rode um comando por vez:

```
npm install
```
Baixa as peças que a ponte usa. Demora um pouquinho.

```
npx wrangler login
```
Abre o navegador para você entrar no Cloudflare e clicar em **Allow** (Permitir).

```
npx wrangler secret put GEMINI_API_KEY
```
Vai pedir um valor: **cole a chave do Passo 1** e aperte Enter. Ela fica guardada no Cloudflare,
escondida, e não aparece no código. (Se perguntar se quer criar o Worker, responda `y`.)

```
npx wrangler deploy
```
Publica a ponte. No final aparece um endereço parecido com:
`https://hub-shinobi-ia.SEU-NOME.workers.dev`. **Copie esse endereço.**

## Passo 5: ligar a ponte no site

1. Abra o arquivo `assistente.js` (na pasta principal do projeto).
2. Ache esta linha, quase no começo:
   ```js
   const IA_URL = "";
   ```
3. Cole o endereço do Passo 4 entre as aspas:
   ```js
   const IA_URL = "https://hub-shinobi-ia.SEU-NOME.workers.dev";
   ```
4. Salve, faça commit e push. Em uns minutos o GitHub Pages atualiza o site.

Pronto! Abra o site, vá em **Planejador de build** e faça uma pergunta no **Assistente de build**.

---

## Colocar as regras do fórum (do NotebookLM)

As regras já estão em `regras/regras.md` (as 34 fontes do caderno). Como o arquivo é enorme, a ponte
manda para a IA só os trechos que combinam com cada pergunta. Para atualizar, veja
[`../regras/LEIA-ME.md`](../regras/LEIA-ME.md).

> **Mudou algo dentro da pasta `worker`?** Depois do merge, rode `npx wrangler deploy` de novo nesta
> pasta. A ponte que está no ar só muda quando você publica.

## Coisas importantes do plano grátis

- **Limite de uso:** o plano grátis tem um limite de perguntas por minuto e por dia. Quando passar,
  o assistente avisa "atingiu o limite grátis" e volta a funcionar depois. O seu limite aparece em
  https://aistudio.google.com/rate-limit.
- **Privacidade:** no plano grátis, o Google pode usar as perguntas e respostas para melhorar os
  produtos dele, e pessoas do Google podem ler (sem saber de quem é). Então ninguém deve escrever
  dados pessoais nas perguntas.
- **Idade:** pelos termos do Google, a API do Gemini é para maiores de 18 anos, e o app não deve ser
  feito para menores. Vale lembrar disso se o fórum tiver jogadores mais novos.

## Testar sem gastar nada

Dentro da pasta `worker`:
```
npm test
```
Os testes usam uma IA "de mentira", então não usam a sua cota.

## Problemas comuns

- **"A IA recusou o pedido. Confira se a chave..."**: rode de novo
  `npx wrangler secret put GEMINI_API_KEY`, cole a chave certa e depois `npx wrangler deploy`.
- **"O assistente ainda não foi ligado"**: faltou o Passo 5 (o endereço em `IA_URL`).
- **Mudou o endereço do site?** Edite `SITES_PERMITIDOS` em `wrangler.toml` e rode
  `npx wrangler deploy` de novo.
- **Trocar o modelo:** o nome fica em `MODELO`, no começo de `src/index.js`.
