# Hub Shinobi

Calculadora e fichas para o **Dattebayo! RPG** (fórum de Naruto em dattebayo.ninja): custos, danos, sakki, planejamento de build e tabelas das regras.

**Site:** https://myrddinq.github.io/hub-shinobi/

## Como usar

- **Fichas:** crie com **+ Novo**. Elas ficam salvas só no seu navegador.
- **Ler a ficha do fórum:**
  1. Na tela de nova ficha, abra **Importar da ficha do fórum** e arraste o botão **Ler ficha → Hub Shinobi** para a barra de favoritos.
  2. Entre na sua ficha no dattebayo.ninja (logado) e clique no favorito. O hub abre com os dados preenchidos; confira e clique em **Salvar**.
  3. Sem barra de favoritos: use **Copiar script do console**, abra a ficha, aperte F12 → Console, cole e aperte Enter.
- **Assistente de build (IA):** fica embaixo do Planejador de build. Avisa na hora quando passa de 6 habilidades base e responde perguntas sobre a build. Para ligar a IA, siga `worker/LEIA-ME.md`.
- Os dados das regras (`build.json`, `jutsus.json`) foram lidos de dattebayo.ninja em 07/11/2026 e podem estar desatualizados.

## Como o código está organizado

- `index.html`: a estrutura da página (o "esqueleto": menu, abas, formulários).
- `style.css`: a aparência (cores, tamanhos, espaços).
- `app.js`: o comportamento (contas, fichas, troca de abas, planejador).
- `assistente.js`: o assistente de build com IA (embaixo do Planejador).
- `worker/`: a ponte com a IA, que roda no Cloudflare (veja `worker/LEIA-ME.md`).
- `build.json` e `jutsus.json`: os dados das regras.

Projeto de fã, sem ligação oficial com o Dattebayo! RPG.
