# Regras do fórum para o assistente de IA

O assistente lê o arquivo **`regras/regras.md`** (nesta pasta) e usa o texto dele para responder.
Se o arquivo não existir, ele responde só com o catálogo de habilidades e vantagens do site.

## Como tirar as regras do NotebookLM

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
