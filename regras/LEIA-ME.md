# Regras do fórum para o assistente de IA

O assistente lê o arquivo **`regras/regras.md`** (nesta pasta) e usa o texto dele para responder.

Hoje ele tem o texto das 34 fontes do caderno **"Fūin no Sho — Regras do Dattebayo!"** do NotebookLM,
copiadas em 10/12/2026. Cada fonte começa com uma linha `# Título`.

O arquivo é grande (quase 1 milhão de letras), então a ponte **não manda tudo** para a IA. Em cada
pergunta ela procura os trechos que mais combinam com a pergunta e com a ficha (como quem procura no
índice de um livro) e manda só uns 60 mil letras. A página "Habilidades Base" vai sempre.

## Como atualizar as regras

Quando o fórum mudar, troque o texto da fonte que mudou dentro de `regras.md` (mantendo a linha
`# Título` em cima), faça commit e push. A ponte lê o arquivo novo sozinha depois de um tempo; para
ser na hora, rode `npx wrangler deploy` de novo na pasta `worker`.

## Como tirar as regras do NotebookLM (se precisar refazer)

O NotebookLM não deixa outros programas lerem o caderno, então é preciso copiar o texto:

1. Abra o seu caderno no NotebookLM.
2. Para cada fonte (cada documento, PDF ou página das regras), abra a fonte e copie o texto.
   Se a fonte veio de um arquivo (PDF, Google Docs), pode usar o próprio arquivo original.
3. Cole tudo num arquivo de texto chamado `regras.md` dentro desta pasta `regras`.
   Separe cada parte com um título, por exemplo:
   ```
   # Habilidades base
   (texto das regras de habilidades base)

   # Vantagens e desvantagens
   (texto...)
   ```
4. Faça commit e push. Quando o site atualizar, a ponte começa a usar as regras.

Dica: se preferir, mande os arquivos das regras no chat do projeto e peça para montar o
`regras.md` para você.

**Atenção:** este arquivo fica público no site (qualquer pessoa consegue ler). Coloque só as regras
do fórum, nada pessoal.
