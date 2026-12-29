/* ===== Talentos da ficha =====
   Este arquivo faz três coisas:
   1) lê a página da ficha do fórum e separa os talentos (iniciais, adquiridos e desvantagens);
   2) guarda de onde veio cada talento em p.talOrig, ex.: { calmo: "inicial", "iaido": "adquirido" };
   3) desenha o quadro de talentos, usado na aba Personagens e no Planejador.
   Usa nkey, TALN, BTN etc. do app.js, mas só na hora em que as funções são chamadas. */

const TAL_ORIG = { inato: "Inato do clã", inicial: "Inicial (criação)", adquirido: "Obtido depois" };

/* ---- 1) Ler a ficha do fórum ---- */

// Deixa o nome fácil de comparar: sem acento, sem maiúscula e com qualquer traço virando "-"
const talChave = s => nkey(String(s || "").replace(/[‐‑‒–—―]/g, "-").replace(/['’`]/g, "'")).replace(/\s*-\s*/g, " - ");
// "Cego (01 — um olho)" vira "cego": o fórum pode mostrar o nome sem o parêntese
const talBase = s => talChave(String(s || "").replace(/\s*\([^)]*\)\s*$/, ""));
const linhasDe = txt => String(txt || "").split(/\n/).map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean);

/* Lê a parte "Vantagens e Desvantagens". catalogo = lista de talentos do build.json (BD.t).
   Devolve null se o texto não tem essa parte (não é a página da ficha).
   Cada item: { t: talento do catálogo, orig: "inato" | "inicial" | "adquirido" | "" } */
function lerTalentos(texto, catalogo) {
  const m = String(texto).match(/(?:^|\n)[ \t]*(Vantagens iniciais[ \t]*\n[\s\S]*?)(?=\n\s*Habilidades Base e Jutsus|$)/i);
  if (!m) return null;
  const acha = nome => {
    const k = talChave(nome), exato = catalogo.filter(t => talChave(t.n) === k);
    return exato.length ? exato : catalogo.filter(t => talBase(t.n) === talBase(nome));
  };
  const brutos = [], linhas = linhasDe(m[1]);
  let vant = true, orig = "inicial", ult = null;
  const fecha = (pts, inato) => { if (!ult) return; if (pts != null) ult.pts = pts; if (inato) ult.orig = "inato"; ult.fechado = true; };
  const nome = (l, prox) => {
    const cands = acha(l);
    // Depois do nome pode vir um detalhe ("Cicatriz" e, embaixo, "Rosto"). Só é talento novo se o
    // anterior já mostrou os pontos, ou se o nome existe no catálogo.
    if (cands.length || !ult || ult.fechado) {
      if (!cands.length && !/^(inato|\d+\s*pts?\.?)$/i.test(prox || "")) return;
      brutos.push(ult = { nome: l, cands, vant, orig, pts: null, fechado: false });
    }
  };
  linhas.forEach((l, i) => {
    if (/^vantagens iniciais$/i.test(l)) { vant = true; orig = "inicial"; ult = null; return; }
    if (/^vantagens adquiridas$/i.test(l)) { vant = true; orig = "adquirido"; ult = null; return; }
    // A ficha não diz se a desvantagem é da criação, a não ser que o título diga
    const d = l.match(/^desvantagens(?: (iniciais|adquiridas))?$/i);
    if (d) { vant = false; orig = !d[1] ? "" : /^i/i.test(d[1]) ? "inicial" : "adquirido"; ult = null; return; }
    if (/^\d+ pontos? registrados?|^nenhum/i.test(l)) { ult = null; return; }
    if (/^inato$/i.test(l)) return fecha(null, true);
    const p = l.match(/^(\d+)\s*pts?\.?$/i); if (p) return fecha(+p[1]);
    // Texto colado pode vir com tudo na mesma linha: "Calmo 1 pt" ou "Grande Vitalidade Inato"
    const junto = !acha(l).length && l.match(/^(.+?)[\s·:-]+(?:(\d+)\s*pts?\.?|(inato))$/i);
    if (junto) { nome(junto[1], "1 pt"); return fecha(junto[2] ? +junto[2] : null, !!junto[3]); }
    nome(l, linhas[i + 1]);
  });
  const itens = [], desconhecidos = [];
  brutos.forEach(b => {
    // Nomes repetidos (ex.: três "Sobrepeso") são separados pelo tipo e pelos pontos
    const doTipo = b.cands.filter(t => !!t.v === b.vant), c = doTipo.length ? doTipo : b.cands;
    const t = c.find(x => x.c === b.pts) || c[0];
    if (!t) desconhecidos.push(b.nome);
    else if (!itens.some(x => x.t === t)) itens.push({ t, orig: b.orig });
  });
  return { itens, desconhecidos };
}

/* Lê "Habilidades Base e Jutsus Extras": as habilidades base e os nomes das técnicas.
   habs = nomes do build.json; ehTecnica(nome) diz se a técnica existe no jutsus.json.
   Para antes de "Pergaminhos para treinar", que são técnicas que o ninja ainda não tem. */
function lerHabilidades(texto, habs, ehTecnica) {
  const m = String(texto).match(/Habilidades Base e Jutsus Extras[ \t]*\n([\s\S]*?)(?=\n\s*(?:Pergaminhos para treinar|Acesso a t[eé]cnicas|Hist[oó]ria)[ \t]*(?:\n|$)|$)/i);
  if (!m) return null;
  const linhas = linhasDe(m[1]), nomes = new Map(habs.map(n => [talChave(n), n]));
  const marca = l => /^(jutsu inicial|treinamento|padr[aã]o)\b/i.test(l || "");
  const iExtra = linhas.findIndex(l => /^jutsus extras$/i.test(l)), hbs = [], desconhecidas = [];
  let tomoe = 0;
  linhas.forEach((l, i) => {
    const nivel = /^\(.*\)$/.test(linhas[i + 1] || "") ? linhas[i + 1] : "", prox = nivel ? linhas[i + 2] : linhas[i + 1];
    if (marca(prox)) { if (!marca(l) && !ehTecnica(l)) desconhecidas.push(l); return; }
    if (iExtra >= 0 && i >= iExtra || /^\(.*\)$/.test(l)) return;
    const titulo = /^(jutsus derivados|ativa)$/i.test(prox || "");       // título de habilidade aberta
    const k = talChave(l), invoca = /^kuchiyose:/i.test(l) && !nomes.has(k) && !ehTecnica(l); // "Kuchiyose: Gamas"
    if (!titulo && !nomes.has(k) && !invoca) return;
    if (/^(jutsus derivados|ativa|nenhum)/i.test(l)) return;
    const n = nomes.get(k) || (invoca ? "Kuchiyose no Jutsu" : k === "kage no houjutsu" ? "Kagemane no Jutsu" : l);
    if (!hbs.includes(n)) hbs.push(n);
    if (k === "sharingan") tomoe = +((nivel.match(/(\d)\s*tomoe/i) || [])[1] || 1);
  });
  return { hbs, tomoe, linhas, desconhecidas };
}

/* ---- 2) Os talentos que a ficha tem ---- */

/* [{ k: chave em p.tal, n: nome, t: talento do catálogo, vant, orig }] */
function talDaFicha(p, semPeso) {
  const O = p.talOrig || {}, out = [];
  Object.keys(p.tal || {}).forEach(k => {
    if (!p.tal[k]) return;
    if (/^sobrepeso/.test(k) && num(p.sobrepeso)) return;       // o Sobrepeso fica no campo próprio
    const t = TALN[k] ? BTN.get(nkey(TALN[k])) : BTS.get(k);
    const n = t ? t.n : TALN[k] || k.replace(/-/g, " ").replace(/^./, c => c.toUpperCase());
    const vant = t ? !!t.v : !TAL[3][1].some(([x]) => x === k);
    out.push({ k, n, t, vant, orig: TAL_ORIG[O[k]] ? O[k] : "" });
  });
  const peso = Math.min(3, num(p.sobrepeso));
  if (peso && !semPeso) out.push({ k: "sobrepeso", n: `Sobrepeso (${peso}0 kg)`, t: BTS.get(`sobrepeso-${peso}0kg`), vant: false, orig: TAL_ORIG[O.sobrepeso] ? O.sobrepeso : "" });
  return out.sort((a, b) => a.n.localeCompare(b.n, "pt"));
}
// Talento inato do clã não gasta pontos (regra do fórum)
const talPontos = lista => lista.reduce((s, x) => s + (x.orig === "inato" || !x.t ? 0 : x.t.c), 0);

/* ---- 3) Desenho ---- */
// plano só no Planejador ({ sup, aviso }): mostra "Retirar" nas desvantagens; sup = as que a build vai superar
function talBloco(p, titulo, plano) {
  const L = talDaFicha(p), of = typeof claOficial === "function" && p.cla ? claOficial(p.cla) : null;
  const grupos = [
    ["ini", "Iniciais", "da criação do personagem", L.filter(x => x.vant && (x.orig === "inicial" || x.orig === "inato")), of && of.v],
    ["adq", "Obtidas depois", "pós-criação, em quests e treinos", L.filter(x => x.vant && x.orig === "adquirido"), of && of.p],
    ["sem", "Falta separar", "importe a ficha de novo ou marque em Editar ficha", L.filter(x => x.vant && !x.orig), 0],
    ["des", "Desvantagens", plano && plano.aviso || "", L.filter(x => !x.vant), 0]
  ].filter(([id, , , l]) => l.length || id === "ini" || id === "adq");
  const sai = x => !!(plano && x.t && plano.sup.has(x.t.s));
  // Como tirar a desvantagem de verdade: a quest "Superar" do fórum
  const quest = x => { const q = !x.vant && x.t && x.t.q; return q && q[1] === "Superar" ? `<p class="note">Para superar: <a href="https://dattebayo.ninja/quests/${esc(q[0])}" target="_blank" rel="noopener">quest Rank ${esc(q[2])}</a>, ${q[3]} post${q[3] === 1 ? "" : "s"}, ${esc(q[4])}.</p>` : plano && !x.vant && x.t ? `<p class="note">O fórum não lista quest para superar esta.</p>` : ""; };
  const linha = x => plano && !x.vant && x.t ? `<div class="ql-linha${sai(x) ? " ql-sai" : ""}">${item(x)}${supBtn(x.t.s, sai(x))}</div>` : item(x);
  const item = x => `<details class="ql-item"><summary><span>${esc(x.n)}</span><span class="ql-pts">${x.orig === "inato" ? "inato" : x.t ? `${x.t.c} pt${x.t.c === 1 ? "" : "s"}` : ""}</span></summary>${x.t && x.t.e ? `<p>${esc(x.t.e)}</p>` : `<p>Sem descrição nos dados do hub.</p>`}${!x.vant && x.orig ? `<p class="note">${TAL_ORIG[x.orig]}</p>` : ""}${quest(x)}</details>`;
  return `<section class="ql" aria-label="${esc(titulo)}"><h3>${esc(titulo)}</h3>
    ${L.length ? `<div class="ql-grid">${grupos.map(([id, n, sub, l, max]) => `<div class="ql-col ql-${id}">
      <div class="ql-cab"><b>${n}</b><span>${talPontos(l)}${l.some(sai) ? ` − ${talPontos(l.filter(sai))}` : ""}${max ? ` de ${max}` : ""} pt${talPontos(l) === 1 && !max ? "" : "s"}</span></div>${sub ? `<p class="note">${sub}</p>` : ""}
      ${l.length ? l.map(linha).join("") : `<p class="ql-nada">Nenhuma</p>`}</div>`).join("")}</div>
    <p class="note">Clique em uma qualidade para ver o que ela faz.</p>` : `<p class="note">Nenhum talento na ficha ainda. Importe a ficha do fórum ou adicione em “Editar ficha”.</p>`}</section>`;
}

/* Lista de opções "de onde veio" */
const talOrigOpcoes = o => `<option value="">Não sei</option>` + Object.entries(TAL_ORIG).map(([v, n]) => `<option value="${v}"${v === o ? " selected" : ""}>${n}</option>`).join("");

/* Uma linha de talento no editor */
function talLinha(x) {
  return `<div class="tal-row" data-k="${esc(x.k)}"><span><b>${esc(x.n)}</b> <span class="note">${x.vant ? "vantagem" : "desvantagem"}${TALN[x.k] ? " · muda as contas" : ""}</span></span>
    <select aria-label="De onde veio ${esc(x.n)}">${talOrigOpcoes(x.orig)}</select><button type="button" class="btn danger tal-del" aria-label="Remover ${esc(x.n)}">Remover</button></div>`;
}
/* Talentos que dá para adicionar no editor: { nome mostrado: chave em p.tal } */
function talOpcoes() {
  const m = new Map(ALL_TAL.map(([k, n]) => [n, k])), vezes = {};
  const L = (BD ? BD.t : []).filter(t => !/^sobrepeso/.test(t.s));
  L.forEach(t => vezes[t.n] = (vezes[t.n] || 0) + 1);
  L.forEach(t => { if (!m.has(t.n)) m.set(vezes[t.n] > 1 ? `${t.n} (${t.c} pt${t.c === 1 ? "" : "s"})` : t.n, t.s); });
  return m;
}
