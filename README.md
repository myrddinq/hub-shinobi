# Hub Shinobi

Calculadora e fichas para o **Dattebayo! RPG** (fórum de Naruto em dattebayo.ninja): custos, danos, sakki, planejamento de build e tabelas das regras.

**Site:** https://myrddinq.github.io/hub-shinobi/

> 🤖 **Quer ligar o assistente de IA (Gemini)?** Siga o passo a passo em [worker/LEIA-ME.md](worker/LEIA-ME.md). Para ele usar as regras do fórum, veja [regras/LEIA-ME.md](regras/LEIA-ME.md).

## Como usar

- **Fichas:** crie com **+ Novo**. Elas ficam salvas só no seu navegador.
- **Ler a ficha do fórum:**
  1. Na tela de nova ficha, abra **Importar da ficha do fórum** e arraste o botão **Ler ficha → Hub Shinobi** para a barra de favoritos.
  2. Entre na sua ficha no dattebayo.ninja (logado) e clique no favorito. O hub abre e guarda a ficha sozinho. Ela fica no seu navegador até você apagar ou importar de novo.
  3. Sem barra de favoritos: use **Copiar script do console**, abra a ficha, aperte F12 → Console, cole e aperte Enter.
  4. No celular: na mesma tela, abra **Pelo celular**. Dá para preparar um favorito (uma vez só) que traz a ficha inteira com um toque, ou copiar a página da ficha e tocar em **Colar ficha copiada**.
  5. Arrastou o botão antes de 28/12/2026? Apague o favorito e arraste de novo: o antigo não lê as caixinhas fechadas da ficha.
- **Calculadora de golpe contra NPC:** escolha “NPC / inimigo” em quem ataca ou em quem defende e digite a técnica e o dano dela. Não precisa criar ficha para o NPC.
- **O que não combina (!):** no planejador e na ficha, um **!** marca o que briga com a build e explica o motivo com o trecho da regra. A lista completa fica em **Tabelas → O que não combina**.
- **Tira-dúvidas (IA):** botão no canto de baixo da tela, em todas as abas. Abre um chat que responde dúvidas sobre as regras do fórum e sobre a build do ninja aberto, lembra da conversa e avisa quando o ninja passa de 6 habilidades base. Para ligar a IA, siga o [passo a passo](worker/LEIA-ME.md).
- **O que combina com o seu ninja:** no **Planejador de build**, o hub sugere habilidades base e vantagens que combinam com o clã, os atributos, os elementos e as técnicas da ficha, dizendo o porquê e o que falta. O botão **Montar sinergia com a IA** escolhe entre elas um conjunto que funcione junto.
- Os dados das regras (`build.json`, `jutsus.json`) foram lidos de dattebayo.ninja em 05/12/2026. Para atualizar, veja **Atualizar os dados do fórum** abaixo.

## Como o código está organizado

- `index.html`: a estrutura da página (o "esqueleto": menu, abas, formulários).
- `style.css`: a aparência (cores, tamanhos, espaços).
- `app.js`: o comportamento (contas, fichas, troca de abas, planejador).
- `talentos.js`: lê os talentos e as habilidades da ficha do fórum, separa os iniciais dos obtidos depois e desenha o quadro de qualidades. Depois de mexer, rode `node ferramentas/testar-ficha.js`.
- `celular.js`: traz a ficha do fórum pelo celular (o favorito manda a ficha dentro do link, depois do `#`).
- `assistente.js`: o tira-dúvidas com IA (o chat do canto da tela).
- `extras.js`: os jutsus extras, que não precisam de habilidade base (grupos, vagas, descrição). Depois de mexer, rode `node ferramentas/testar-extras.js`.
- `evolucoes.js`: as habilidades base que substituem outra sem gastar vaga nova (ex.: Mangekyō no lugar do Sharingan) e as "extras", que não contam no limite de 6 (ex.: Bakuton). Depois de mexer, rode `node ferramentas/testar-evolucoes.js`.
- `cla-exclusivas.js`: esconde no planejador as habilidades base de outros clãs, menos as que dão para transplantar. Depois de mexer, rode `node ferramentas/testar-cla-exclusivas.js`.
- `conflitos.json`: a lista do que não combina, com o motivo e o trecho da regra. Para incluir um caso, copie uma linha de `pares` e troque os nomes (`h:` habilidade base, `t:` talento, `j:` técnica). Depois rode `node ferramentas/testar-conflitos.js`, que confere se tudo existe.
- `conflitos.js`: lê essa lista e mostra o **!**.
- `worker/`: a ponte com a IA (Gemini), que roda no Cloudflare (veja [worker/LEIA-ME.md](worker/LEIA-ME.md)).
- `regras/`: as regras do fórum que o assistente usa (veja [regras/LEIA-ME.md](regras/LEIA-ME.md)).
- `sinergias.js`: as sugestões do que combina com o ninja (os pontos são dados sem IA; a IA só escolhe entre as sugestões).
- `build.json` e `jutsus.json`: os dados das regras.
- `ferramentas/`: o script que atualiza esses dados lendo o fórum.

## Atualizar os dados do fórum

Quando o fórum mudar (vantagem nova, técnica nova, quest nova…), dá para atualizar tudo de uma vez:

1. Instale o [Node.js](https://nodejs.org) (versão 18 ou mais nova).
2. Abra o terminal na pasta do projeto e rode:
   ```
   node ferramentas/atualizar-dados.js
   ```
3. O script lê as páginas públicas do fórum (talentos, habilidades base, técnicas e quests), reescreve `build.json` e `jutsus.json` e mostra um resumo do que entrou, saiu e mudou.
4. Leia os **Avisos** do resumo, confira o site e publique.

Dicas: `--simular` mostra o resumo sem gravar nada. Os resumos escritos à mão (como o texto "Na página da habilidade") são mantidos enquanto o texto do fórum não mudar.

## Mudou o código? Troque a "versão"

O navegador guarda uma cópia do `app.js`, `style.css` e `assistente.js` para abrir o site mais rápido. Por isso, às vezes ele mostra a versão antiga mesmo depois de publicar.

Para evitar isso, no `index.html` esses arquivos têm um `?v=...` no fim (por exemplo `app.js?v=20261205a`). Sempre que mudar um deles, troque esse número nas três linhas (pode ser a data do dia). O navegador vê um nome "novo" e baixa a versão nova.

Se mesmo assim a mudança não aparecer, aperte **Ctrl + F5** (ou **Ctrl + Shift + R**) para recarregar sem a cópia guardada.

**Jutsus extras:** a lista (`jutsus-extras.json`) sai da página copiada em `regras/regras.md`. Se a página do fórum mudar, troque o texto lá e rode `node ferramentas/extrair-extras.js`.

Projeto de fã, sem ligação oficial com o Dattebayo! RPG.
