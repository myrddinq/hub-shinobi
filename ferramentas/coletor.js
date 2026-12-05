/* Coletor de dados do fórum Dattebayo! (dattebayo.ninja)
   Lê as páginas públicas do fórum e devolve os dados "crus" (sem mexer no formato do Hub).
   Funciona no Node (18 ou mais novo) e também colado no console do navegador.
   Quem transforma esses dados em build.json e jutsus.json é o atualizar-dados.js. */

/* ---------- 1) Ler o formato "RSC" que o site usa ----------
   Cada página do fórum (pedida com o cabeçalho RSC: 1) vem em linhas assim:
   12:["$","div",null,{"children":"texto"}]
   O número antes dos dois-pontos é o "id" da linha. Uma linha pode apontar para outra com "$L12". */
function lerRSC(texto) {
  const bytes = new TextEncoder().encode(texto), dec = new TextDecoder();
  const linhas = new Map();
  let i = 0;
  while (i < bytes.length) {
    let j = i; while (j < bytes.length && bytes[j] !== 58 /* : */ && bytes[j] !== 10) j++;
    if (bytes[j] !== 58) { i = j + 1; continue; }
    const id = dec.decode(bytes.subarray(i, j)); i = j + 1;
    const c = bytes[i];
    if (c === 84 /* T */) { // texto longo: T<tamanho em hexa>,<bytes>
      let k = i + 1; while (bytes[k] !== 44) k++;
      const n = parseInt(dec.decode(bytes.subarray(i + 1, k)), 16);
      linhas.set(id, dec.decode(bytes.subarray(k + 1, k + 1 + n))); i = k + 1 + n; continue;
    }
    let k = i; while (k < bytes.length && bytes[k] !== 10) k++;
    if (!(c >= 65 && c <= 90)) { try { linhas.set(id, JSON.parse(dec.decode(bytes.subarray(i, k)))); } catch (e) {} }
    i = k + 1;
  }
  return linhas;
}

/* Transforma as linhas em uma "árvore" simples: {tag, p (propriedades), f (filhos)} ou texto. */
function arvore(linhas) {
  const memo = new Map();
  function ref(s) {
    if (typeof s !== "string" || s[0] !== "$") return undefined;
    if (s.startsWith("$$")) return s.slice(1);
    const m = s.match(/^\$L?([0-9a-f]+)$/); if (!m) return null;
    if (memo.has(m[1])) return memo.get(m[1]);
    memo.set(m[1], null); const v = no(linhas.get(m[1])); memo.set(m[1], v); return v;
  }
  function no(v) {
    if (v == null || typeof v === "boolean") return null;
    if (typeof v === "number") return String(v);
    if (typeof v === "string") { const r = ref(v); return r === undefined ? v : r; }
    if (Array.isArray(v)) {
      if (v[0] === "$" && v.length === 4 && typeof v[1] === "string") {
        const p = Object.assign({}, v[3] || {}); const f = p.children; delete p.children;
        const tag = v[1].startsWith("$") ? "comp" : v[1];
        return { tag, p, f: lista(no(f)) };
      }
      return v.map(no).flat(Infinity).filter(x => x != null);
    }
    return null; // objeto solto: fica nas propriedades de quem o usa
  }
  const lista = x => x == null ? [] : (Array.isArray(x) ? x.flat(Infinity) : [x]).filter(y => y != null);
  // A raiz junta todas as linhas (algumas aparecem repetidas; quem lê ignora repetidos)
  return no(["$", "raiz", null, { children: [...linhas.keys()].map(k => "$" + k) }]);
}
/* Percorre a árvore procurando nós que passam no teste */
function achar(no, teste, saida = []) {
  if (!no || typeof no !== "object") return saida;
  if (Array.isArray(no)) { no.forEach(n => achar(n, teste, saida)); return saida; }
  if (teste(no)) saida.push(no);
  (no.f || []).forEach(n => achar(n, teste, saida));
  return saida;
}
const textoDe = no => no == null ? "" : typeof no === "string" ? no : Array.isArray(no) ? no.map(textoDe).join("") : (no.p && no.p.value && no.p.value.type === "doc" ? docTexto(no.p.value) : (no.f || []).map(textoDe).join(""));
const classe = no => (no && no.p && typeof no.p.className === "string") ? no.p.className : "";

/* O texto rico do fórum vem num formato "doc" (parágrafos, listas). Aqui vira texto simples. */
function docTexto(d) {
  if (!d) return "";
  if (typeof d === "string") return d;
  if (d.type === "text") return d.text || "";
  // Menções (@Senjutsu, @Juin…) guardam o nome em attrs.label
  if (d.type === "entityMention" || d.type === "mention") return (d.attrs && (d.attrs.label || d.attrs.id)) || "";
  const dentro = (d.content || []).map(docTexto);
  if (d.type === "doc") return dentro.filter(Boolean).join("\n").trim();
  if (d.type === "bulletList" || d.type === "orderedList") return dentro.join("\n");
  if (d.type === "listItem") return "• " + dentro.join(" ");
  if (d.type === "hardBreak") return "\n";
  return dentro.join("");
}
/* Troca todos os campos "doc" de um objeto por texto simples */
function semDocs(o) {
  if (Array.isArray(o)) return o.map(semDocs);
  if (o && typeof o === "object") {
    if (o.type === "doc") return docTexto(o);
    const r = {}; for (const k in o) r[k] = semDocs(o[k]); return r;
  }
  return o;
}
/* Acha objetos de dados (com id e slug) escondidos nas linhas */
function objetosDados(linhas, teste) {
  const out = [];
  (function andar(o) {
    if (!o || typeof o !== "object") return;
    if (!Array.isArray(o) && "slug" in o && "id" in o && teste(o)) out.push(o);
    for (const k in o) andar(o[k]);
  })([...linhas.values()]);
  return out;
}

/* ---------- 2) Páginas do fórum ---------- */
const SITE = "https://dattebayo.ninja";
async function baixarPadrao(caminho) {
  const r = await fetch(SITE + caminho, { headers: { RSC: "1" }, credentials: "omit" });
  if (!r.ok) throw new Error(`O fórum respondeu ${r.status} em ${caminho}`);
  return r.text();
}

async function lerTalentos(baixar) {
  const l = lerRSC(await baixar("/talentos"));
  const vistos = new Map();
  objetosDados(l, o => o.id > 0 && "is_advantage" in o).forEach(o => vistos.set(o.id, semDocs(o)));
  return [...vistos.values()];
}

async function lerListaHabilidades(baixar) {
  const raiz = arvore(lerRSC(await baixar("/habilidades-base")));
  const lista = [];
  achar(raiz, n => n.tag === "section" && /^category-section-/.test(n.p["data-testid"] || "")).forEach(sec => {
    const titulo = textoDe(achar(sec, n => n.tag === "h2")[0]);
    achar(sec, n => typeof n.p.href === "string" && n.p.href.startsWith("/habilidades-base/")).forEach(card => {
      const slug = card.p.href.split("/").pop(); if (slug.startsWith("loading-")) return;
      const nome = textoDe(achar(card, n => n.tag === "span" && /font-medium/.test(classe(n)) && !/rounded-full/.test(classe(n)))[0]).trim();
      const selos = achar(card, n => n.tag === "span" && /rounded-full/.test(classe(n))).map(n => ({ t: textoDe(n).trim(), d: n.p.title || "" }));
      if (!lista.some(x => x.slug === slug)) lista.push({ slug, nome, categoria: titulo.trim().replace(/\s*\d+$/, ""), codigoCategoria: sec.p["data-testid"].replace("category-section-", ""), selos });
    });
  });
  return lista;
}

async function lerHabilidade(baixar, slug) {
  const l = lerRSC(await baixar("/habilidades-base/" + slug));
  const raiz = arvore(l);
  const main = achar(raiz, n => n.tag === "main")[0] || raiz;
  const h = { slug, nome: textoDe(achar(main, n => n.tag === "h1")[0]).trim(), selos: [], campos: {}, secoes: {}, capacidade: "", jutsus: [], total: 0, porPagina: 0 };
  achar(main, n => n.tag === "span" && /rounded-full/.test(classe(n))).forEach(n => { const t = textoDe(n).trim(); if (t && !h.selos.includes(t)) h.selos.push(t); });
  achar(main, n => (n.tag === "p" || n.tag === "div" || n.tag === "span") && /^Capacidade regular[^]{0,30}$/i.test(textoDe(n).trim())).slice(0, 1).forEach(n => h.capacidade = textoDe(n).trim());
  achar(main, n => (n.f || []).length === 2 && n.f[0] && n.f[0].tag === "dt" && n.f[1] && n.f[1].tag === "dd").forEach(n => { const k = textoDe(n.f[0]).trim(); if (!(k in h.campos)) h.campos[k] = textoDe(n.f[1]).trim(); });
  // Seções de texto (Descrição, Requisitos, Efeitos…). A página também mostra as "evoluções"
  // (outras habilidades) mais embaixo, então fica só a primeira seção de cada nome.
  achar(main, n => n.tag === "section" && !achar(n.f, m => m.tag === "section").length).forEach(s => {
    const t = achar(s, n => n.tag === "h3")[0]; const doc = achar(s, n => n.p && n.p.kind === "catalogDescription")[0];
    const nome = t && textoDe(t).trim();
    if (nome && doc && !(nome in h.secoes)) h.secoes[nome] = textoDe(doc).trim();
  });
  // As técnicas (jutsus) vêm prontas em "initialPage". A página também mostra as técnicas das
  // "evoluções" (ex.: Mangekyō na página do Sharingan), então só valem as desta habilidade.
  const paginas = [];
  (function andar(o) {
    if (!o || typeof o !== "object") return;
    if (o.initialPage && Array.isArray(o.initialPage.items)) paginas.push({ id: o.rootSkillId, ...o.initialPage });
    for (const k in o) andar(o[k]);
  })([...l.values()]);
  const daqui = j => (j.root_skills || []).some(r => r.slug === slug);
  const meuId = paginas.flatMap(p => p.items).flatMap(j => j.root_skills || []).filter(r => r.slug === slug).map(r => r.id)[0];
  const vistos = new Set();
  const minha = paginas.find(p => meuId != null && p.id === meuId);
  if (minha) { h.total = minha.total || 0; h.porPagina = minha.limit || 0; }
  paginas.forEach(p => p.items.filter(daqui).forEach(j => {
    if (vistos.has(j.id)) return; vistos.add(j.id);
    const x = semDocs(j); delete x.description; delete x.special_text; delete x.wiki_url; h.jutsus.push(x);
  }));
  return h;
}

async function lerQuests(baixar, { detalhes = true, aviso = () => {} } = {}) {
  const quests = [];
  for (let offset = 0; offset < 2000; offset += 20) {
    const raiz = arvore(lerRSC(await baixar("/regras/quests" + (offset ? "?offset=" + offset : ""))));
    let novos = 0;
    achar(raiz, n => n.p && n.p["data-slot"] === "card").forEach(card => {
      const link = achar(card, n => typeof n.p.href === "string" && /^\/quests\/[^/?]+$/.test(n.p.href))[0]; if (!link) return;
      const slug = link.p.href.split("/").pop(); if (quests.some(q => q.slug === slug)) return;
      const q = { slug, titulo: textoDe(link).trim(), rank: textoDe(achar(card, n => /row-span-2/.test(classe(n)))[0]).trim(), selos: achar(card, n => n.tag === "span" && /rounded-full/.test(classe(n))).map(n => textoDe(n).trim()) };
      // Linhas do cartão, nesta ordem: "5 posts mínimos", "Solo ou narrada", recompensa
      const linhas = achar(card, n => n.tag === "p" && /items-center gap-2/.test(classe(n))).map(p => textoDe(p).trim()).filter(Boolean);
      linhas.forEach((t, i) => {
        const m = t.match(/^(\d+)\s*posts?/i);
        if (m) q.posts = +m[1];
        else if (!q.formato && /solo|narrad|grupo|dupla|só /i.test(t) && i <= 2) q.formato = t;
        else q.recompensa = q.recompensa ? q.recompensa + " " + t : t;
      });
      quests.push(q); novos++;
    });
    if (!novos) break;
  }
  if (detalhes) {
    let n = 0;
    for (const q of quests) {
      try {
        const raiz = arvore(lerRSC(await baixar("/quests/" + q.slug)));
        const secao = id => { const s = achar(raiz, n => n.tag === "section" && n.p["aria-labelledby"] === id)[0]; if (!s) return ""; return s.f.filter(c => c && c.tag !== "h2").map(textoDe).join("\n").trim(); };
        q.requisitos = secao("quest-requirements"); q.especial = secao("quest-special");
        const dl = {}; achar(raiz, n => (n.f || []).length >= 2 && n.f[0] && n.f[0].tag === "dt").forEach(d => dl[textoDe(d.f[0]).trim()] = textoDe(d.f[1]).trim());
        if (dl["Recompensa"]) q.recompensa = dl["Recompensa"];
      } catch (e) { aviso("Não li a quest " + q.slug + ": " + e.message); }
      if (++n % 25 === 0) aviso(`quests lidas: ${n}/${quests.length}`);
    }
  }
  return quests;
}

/* A página de cada habilidade só traz as primeiras 24 técnicas. Quando faltar alguma,
   abre as técnicas uma por uma pelo número (/jutsus/1, /jutsus/2, …) e junta as que faltam. */
async function completarTecnicas(baixar, habilidades, aviso) {
  if (!habilidades.some(h => h.total > h.jutsus.length)) return;
  const vistos = new Set(habilidades.flatMap(h => h.jutsus.map(j => j.id)));
  const porSlug = new Map(habilidades.map(h => [h.slug, h]));
  const maior = Math.max(...vistos);
  aviso("Algumas habilidades têm mais de 24 técnicas. Procurando as que faltam…");
  for (let id = 1, falhas = 0; id <= maior || falhas < 30; id++) {
    if (vistos.has(id)) { falhas = 0; continue; }
    let txt; try { txt = await baixar("/jutsus/" + id); } catch (e) { falhas++; continue; }
    const j = objetosDados(lerRSC(txt), o => o.id === id && "type_options" in o)[0];
    if (!j) { falhas++; continue; }
    falhas = 0; vistos.add(id);
    const x = semDocs(j); delete x.description; delete x.special_text; delete x.wiki_url;
    (j.root_skills || []).forEach(r => { const h = porSlug.get(r.slug); if (h && !h.jutsus.some(y => y.id === id)) h.jutsus.push(x); });
  }
  habilidades.filter(h => h.total > h.jutsus.length).forEach(h => aviso(`  ${h.nome}: achei ${h.jutsus.length} de ${h.total} técnicas.`));
}

/* Junta tudo. "baixar" é a função que pega uma página (dá para trocar nos testes). */
async function coletar({ baixar = baixarPadrao, aviso = console.log } = {}) {
  aviso("Lendo talentos (vantagens e desvantagens)…");
  const talentos = await lerTalentos(baixar);
  aviso(`  ${talentos.length} talentos.`);
  aviso("Lendo a lista de habilidades base…");
  const lista = await lerListaHabilidades(baixar);
  aviso(`  ${lista.length} habilidades base. Abrindo uma por uma…`);
  const habilidades = [];
  for (const item of lista) habilidades.push(Object.assign({ categoria: item.categoria, codigoCategoria: item.codigoCategoria, selosLista: item.selos }, await lerHabilidade(baixar, item.slug)));
  await completarTecnicas(baixar, habilidades, aviso);
  aviso("Lendo as quests…");
  const quests = await lerQuests(baixar, { aviso });
  aviso(`  ${quests.length} quests.`);
  return { lido: new Date().toISOString().slice(0, 10), fonte: SITE, talentos, habilidades, quests };
}

if (typeof module !== "undefined" && module.exports) module.exports = { coletar, lerRSC, arvore, achar, textoDe, docTexto, semDocs };
