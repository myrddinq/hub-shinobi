// Escolhe os trechos das regras do fórum que importam para cada pergunta.
//
// O arquivo regras/regras.md tem quase 1 milhão de letras. Mandar tudo em
// toda pergunta seria lento e gastaria a cota grátis do Gemini muito rápido.
// Então a ponte corta as regras em pedaços e manda só os pedaços que mais
// combinam com a pergunta e com a ficha do ninja, como quem procura no índice
// de um livro.

const TAMANHO_PEDACO = 3500; // letras por pedaço (mais ou menos)

// Páginas que sempre vão junto, porque toda pergunta de build precisa delas.
const SEMPRE = ["Habilidades Base"];

// Palavras comuns demais para ajudar na busca.
const COMUNS = new Set(
  "para como quero qual quais pode posso devo deve sobre isso esse essa este esta mais menos muito pouco tenho temos ficha ninja build regra regras quando onde porque entao tambem ainda depois antes outra outro outras outros cada mesmo mesma seja sera fica ficar fazer faco feito pegar tirar nome cena cenas uma umas uns dele dela deles delas pelo pela pelos pelas numa nesse nessa neste nesta".split(" ")
);

// Deixa o texto "comparável": sem acento e minúsculo.
export const normalizar = (s) =>
  String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function palavras(s) {
  return normalizar(s).match(/[a-z0-9]{4,}/g) || [];
}

// Corta um texto longo em pedaços, sem quebrar parágrafos quando der.
function cortar(texto) {
  const saida = [];
  let atual = "";
  for (const paragrafo of texto.split(/\n(?=\S)/)) {
    if (atual && atual.length + paragrafo.length > TAMANHO_PEDACO) {
      saida.push(atual);
      atual = "";
    }
    atual += (atual ? "\n" : "") + paragrafo;
    while (atual.length > TAMANHO_PEDACO * 2) {
      saida.push(atual.slice(0, TAMANHO_PEDACO));
      atual = atual.slice(TAMANHO_PEDACO);
    }
  }
  if (atual.trim()) saida.push(atual);
  return saida;
}

// Transforma o regras.md numa lista de pedaços: {fonte, assunto, texto}.
export function dividirRegras(md) {
  const pedacos = [];
  for (const bloco of String(md || "").split(/^# /m).slice(1)) {
    const quebra = bloco.indexOf("\n");
    const fonte = bloco.slice(0, quebra).trim();
    const corpo = bloco.slice(quebra + 1);
    // O arquivo grande de habilidades base é dividido por habilidade.
    const partes = corpo.split(/^(?=Habilidade Base: )/m);
    for (const parte of partes) {
      const m = parte.match(/^Habilidade Base: (.+)/);
      const assunto = m ? m[1].trim() : fonte;
      cortar(parte).forEach((texto) => pedacos.push({ fonte, assunto, texto }));
    }
  }
  // Guarda as palavras de cada pedaço para a busca ficar rápida.
  for (const p of pedacos) {
    p.contagem = new Map();
    for (const w of palavras(p.texto)) p.contagem.set(w, (p.contagem.get(w) || 0) + 1);
    p.chaveAssunto = normalizar(p.assunto);
    p.chaveFonte = normalizar(p.fonte);
    p.textoN = normalizar(p.texto).replace(/\s+/g, " ");
  }
  // Quantos pedaços têm cada palavra (palavra rara vale mais na busca).
  const emQuantos = new Map();
  for (const p of pedacos) for (const w of p.contagem.keys()) emQuantos.set(w, (emQuantos.get(w) || 0) + 1);
  return { pedacos, emQuantos };
}

// Escolhe os pedaços mais úteis até encher o limite de letras.
// "nomes" são coisas exatas (habilidades da ficha, por exemplo) que valem muito.
export function escolherTrechos(indice, pergunta, nomes = [], limite = 60000) {
  const { pedacos, emQuantos } = indice;
  if (!pedacos.length) return "";
  const total = pedacos.length;
  const termos = [...new Set(palavras(pergunta).filter((w) => !COMUNS.has(w)))];
  const chavesNomes = [...new Set(nomes.map(normalizar).filter((n) => n.length >= 3))];
  const perguntaN = normalizar(pergunta);
  // Pares de palavras seguidas da pergunta ("reserva chakra", "habilidade base"...).
  const todas = palavras(pergunta);
  const pares = [];
  for (let i = 0; i + 1 < todas.length; i++) pares.push(todas[i] + " " + todas[i + 1]);

  const pontos = pedacos.map((p) => {
    let s = 0;
    for (const t of termos) {
      const n = p.contagem.get(t);
      if (n) s += Math.min(n, 5) * Math.log(1 + total / (emQuantos.get(t) || 1));
    }
    // Frases inteiras da pergunta que aparecem no pedaço valem mais.
    for (const par of pares) if (p.textoN.includes(par)) s += 6;
    // A pergunta fala do assunto da página (ex.: "transplantes").
    if (termos.some((t) => p.chaveFonte.includes(t))) s += 15;
    // Pergunta cita o nome da habilidade ou da página: esse pedaço é importante.
    if (perguntaN.includes(p.chaveAssunto) && p.chaveAssunto.length >= 4) s += 40;
    if (chavesNomes.includes(p.chaveAssunto)) s += 8;
    if (SEMPRE.includes(p.fonte)) s += 1000;
    return s;
  });

  const ordem = pedacos.map((p, i) => i).filter((i) => pontos[i] > 0).sort((a, b) => pontos[b] - pontos[a]);
  const escolhidos = [];
  let usado = 0;
  for (const i of ordem) {
    const tam = pedacos[i].texto.length + 60;
    if (usado + tam > limite) continue;
    escolhidos.push(i);
    usado += tam;
  }
  // Devolve na ordem do arquivo, com o nome da fonte em cada trecho.
  return escolhidos
    .sort((a, b) => a - b)
    .map((i) => {
      const p = pedacos[i];
      return `## ${p.fonte}${p.assunto !== p.fonte ? ` · ${p.assunto}` : ""}\n${p.texto.trim()}`;
    })
    .join("\n\n");
}
