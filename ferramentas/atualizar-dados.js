#!/usr/bin/env node
/* Atualiza build.json e jutsus.json com os dados atuais do fórum Dattebayo!
   Como usar (precisa do Node 18 ou mais novo):
     node ferramentas/atualizar-dados.js
   Opções:
     --bruto arquivo.json   usa dados já baixados (não acessa o fórum)
     --salvar-bruto arquivo.json   guarda os dados crus do fórum nesse arquivo
     --simular              só mostra o que mudaria, sem gravar nada
   O script lê o fórum, monta os arquivos no formato que o Hub usa e mostra um resumo
   do que entrou, saiu e mudou. Confira o resumo antes de publicar. */
const fs = require("fs");
const path = require("path");
const { coletar } = require("./coletor.js");

const RAIZ = path.join(__dirname, "..");
const ARQ_BUILD = path.join(RAIZ, "build.json");
const ARQ_JUTSUS = path.join(RAIZ, "jutsus.json");

/* Deixa um nome "comparável": sem acento, minúsculo, só letras e números */
const chave = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const minusculaInicio = s => s ? s[0].toLowerCase() + s.slice(1) : s;

/* ---------- Requisitos: do formato do fórum para os códigos curtos do Hub ----------
   Exemplos de código: "c:Akimichi" (clã), "a:Ninjutsu:3" (atributo), "t:Prodígio" (talento),
   "h:Sharingan" (habilidade base), "!" na frente = NÃO ter, "~" = a staff confere. */
const avisos = new Set();
function condicao(c) {
  if (!c) return null;
  if (Array.isArray(c.conditions)) {
    const itens = c.conditions.map(condicao).filter(x => x != null);
    if (!itens.length) return null;
    if (c.logic === "OR") return { o: itens };
    return itens.length === 1 ? itens[0] : { a: itens };
  }
  const pre = (c.negate ? "!" : "") + (c.manual_verification && c.type !== "manual_verification" ? "~" : "");
  const nome = o => (o && o.name) || "?";
  let cod;
  switch (c.type) {
    case "manual_verification": return "?";
    case "innate": cod = "i"; break;
    case "clan": cod = "c:" + nome(c.clan); break;
    case "attribute": cod = `a:${nome(c.attribute)}:${c.attribute.min}`; break;
    case "secondary_attribute": cod = `s:${nome(c.attribute)}:${c.attribute.min}`; break;
    case "rank": cod = "g:" + nome(c.rank); break;
    case "talent": cod = "t:" + nome(c.talent); break;
    case "root_skill": cod = "h:" + nome(c.skill); break;
    case "technique":
      cod = c.technique && c.technique.name ? "j:" + c.technique.name
        : `q:${nome(c.technique && c.technique.rank)}:${(c.technique && c.technique.skill_type && c.technique.skill_type.name) || ""}`;
      break;
    case "dangerousness": cod = "d:" + c.dangerousness.min; break;
    case "kills": cod = "k:" + c.kills.count; break;
    case "missions": cod = "m:" + (c.missions || []).map(m => `${m.min}x${m.name}`).join(", "); break;
    case "has_learned_jutsu": cod = "j:" + nome(c.jutsu); break;
    case "quest": cod = "Q:" + nome(c.quest); break;
    case "root_skill_count": cod = `hc:${c.count.max ?? ""}:${c.count.min ?? ""}`; break;
    default:
      if (![...avisos].some(a => a.includes(`"${c.type}"`)))
        avisos.add(`Tipo de requisito novo no fórum: "${c.type}" (ficou como "conferir"). Exemplo: ${JSON.stringify(c).slice(0, 160)}`);
      cod = "z:" + c.type;
  }
  return pre + cod;
}
/* Lista de requisitos no formato do Hub (lista = "todos estes"; {o:[…]} = "um destes") */
function requisitos(r) {
  if (!r || !Array.isArray(r.conditions) || !r.conditions.length) return null;
  const itens = r.conditions.map(condicao).filter(x => x != null);
  if (!itens.length) return null;
  return r.logic === "OR" ? [{ o: itens }] : itens;
}
const soStaff = r => !r || !r.length || (r.length === 1 && r[0] === "?");

/* Tenta ler requisitos escritos em texto (das quests). O que não entende vira "z:texto" (conferir). */
const ATRIBUTOS = ["Ninjutsu", "Taijutsu", "Genjutsu", "Inteligência", "Força", "Velocidade", "Stamina", "Selos de Mão"];
function requisitosDoTexto(txt, ctx) {
  txt = String(txt || "").trim();
  if (!txt || /^sem requisitos/i.test(txt) || txt === "—") return [];
  const out = [];
  txt.replace(/\.$/, "").split(/\s*(?:,|;|\be\b|\n)\s*/).map(s => s.trim()).filter(Boolean).forEach(p => {
    let m;
    if ((m = p.match(/^(?:ser do |ser )?cl[ãa] (?:de |do )?(.+)$/i))) return out.push("c:" + m[1].trim());
    const at = ATRIBUTOS.find(a => chave(p).startsWith(chave(a) + " "));
    if (at && (m = p.match(/(\d+)\s*$/))) return out.push(`a:${at}:${+m[1]}`);
    const sec = ["Yin", "Yang", "Katon", "Fūton", "Raiton", "Doton", "Suiton"].find(a => chave(p).startsWith(chave(a) + " "));
    if (sec && (m = p.match(/(\d+)\s*$/))) return out.push(`s:${sec}:${+m[1]}`);
    const hb = ctx.habilidades.find(h => chave(h) === chave(p)); if (hb) return out.push("h:" + hb);
    const tl = ctx.talentos.find(t => chave(t) === chave(p)); if (tl) return out.push("t:" + tl);
    const jt = (ctx.jutsus || []).find(t => chave(t) === chave(p)); if (jt) return out.push("j:" + jt);
    if (/quest opcional/i.test(p)) return;
    out.push("z:" + p);
  });
  return out;
}

/* ---------- Técnicas (jutsus) ---------- */
const ELEM = { KATON: "Katon", FUTON: "Fūton", RAITON: "Raiton", DOTON: "Doton", SUITON: "Suiton" };
const CLASSE = { OFFENSIVE: "O", DEFENSIVE: "D", SUPPLEMENTARY: "S" };
const ALCANCE = { SHORT: "C", MEDIUM: "M", LONG: "L" };
/* O fórum marca vários tipos numa técnica (ex.: HIJUTSU + NINJUTSU). O Hub usa um só,
   escolhido nesta ordem (a primeira regra que bater ganha). */
const REGRAS_TIPO = [
  [t => t.has("NINTAIJUTSU"), "Nintaijutsu"],
  [t => t.has("BUKIJUTSU") || t.has("KENJUTSU"), "Bukijutsu"],
  [t => t.has("SHURIKENJUTSU"), "Shurikenjutsu"],
  [t => t.has("FUINJUTSU"), "Fūinjutsu"],
  [t => t.has("JUINJUTSU"), "Juinjutsu"],
  [t => t.has("KEKKAIJUTSU"), "Kekkaijutsu"],
  [t => t.has("KUCHIYOSE"), "Kuchiyose"],
  [t => t.has("GENJUTSU"), "Genjutsu"],
  [t => t.has("BUNSHINJUTSU") && !t.has("TAIJUTSU"), "Bunshinjutsu"],
  [t => t.has("TAIJUTSU"), "Taijutsu"],
];
function tipoDe(j) {
  const t = new Set((j.type_options || []).flat());
  const r = REGRAS_TIPO.find(([teste]) => teste(t));
  return r ? r[1] : "Ninjutsu";
}
function linhaJutsu(j) {
  const varia = j.rank === "VARIABLE";
  const els = j.elements || [];
  // Elemento: o primeiro elemento básico; se só tiver de kekkei genkai (Mokuton, Jiton…), "KG"
  const elem = els.map(e => ELEM[e]).find(Boolean) || (els.some(e => !ELEM[e] && e !== "YIN" && e !== "YANG") ? "KG" : "");
  // Natureza: y = Yin, Y = Yang (vale a primeira que aparecer)
  const nat = { YIN: "y", YANG: "Y" }[els.find(e => e === "YIN" || e === "YANG")] || "";
  const ordem = ["OFFENSIVE", "DEFENSIVE", "SUPPLEMENTARY"];
  return [
    j.name,
    varia ? "—" + (j.rank_max || "") : j.rank,
    tipoDe(j),
    ordem.filter(c => (j.classes || []).includes(c)).map(c => CLASSE[c]).join(""),
    (j.ranges || []).map(r => ALCANCE[r] || "").join(""),
    elem,
    nat,
    (j.root_skills || []).map(r => r.name).join("/"),
    j.hand_seals || "",
    (j.is_cooperative ? "c" : "") + (j.is_kinjutsu ? "k" : "") + (j.is_event_reward ? "e" : ""),
    varia ? `${j.rank_min || ""}-${j.rank_max || ""}` : "",
  ];
}

/* ---------- Montagem ---------- */
function montar(bruto, antigo) {
  const velhoT = new Map((antigo.build.t || []).map(t => [t.s, t]));
  const velhoH = new Map((antigo.build.h || []).map(h => [h.s, h]));
  const velhoJ = new Map((antigo.jutsus.j || []).map(r => [chave(r[0]), r]));
  const quests = new Map(bruto.quests.map(q => [q.slug, q]));
  const usadas = new Set();

  /* Talentos: vantagens e desvantagens */
  // A quest de um talento costuma ter o endereço "adquirir-<talento>" ou "superar-<talento>".
  // Se não tiver, procura pela recompensa ("Talento: <nome>"); com nomes repetidos (ex.: Sobrepeso), prefere a de endereço parecido.
  const questDoTalento = x => {
    const direta = quests.get("adquirir-" + x.slug) || quests.get("superar-" + x.slug);
    if (direta) return direta;
    const porNome = bruto.quests.filter(q => chave(q.recompensa) === chave("Talento: " + x.name));
    if (bruto.talentos.filter(y => chave(y.name) === chave(x.name)).length > 1) return null;
    return porNome[0];
  };
  const t = bruto.talentos.map(x => {
    const o = { n: x.name, s: x.slug, v: x.is_advantage ? 1 : 0, c: x.cost, m: x.max_instances, k: x.category_id };
    if (x.requirements_text) o.rt = x.requirements_text;
    let r = requisitos(x.requirements);
    const v = velhoT.get(x.slug);
    // Se o fórum só diz "a staff confere", mas antes havia algo mais detalhado com o mesmo texto, mantém
    if (soStaff(r) && v && v.r && !soStaff(v.r) && (v.rt || "") === (o.rt || "")) r = v.r;
    if (r) o.r = r;
    if (x.description) o.d = x.description;
    if (x.effects) o.e = x.effects;
    if (x.special_text) o.sp = x.special_text;
    const q = questDoTalento(x);
    if (q) { usadas.add(q.slug); o.q = [q.slug, q.titulo.split(" ")[0], q.rank, q.posts || 0, minusculaInicio(q.formato || "")]; }
    return o;
  });

  /* Habilidades base */
  const nomesH = bruto.habilidades.map(h => h.nome);
  const nomesT = bruto.talentos.map(x => x.name);
  (antigo.build.h || []).forEach(h => (h.qs || []).forEach(q => usadas.add(q.s)));
  // Quests novas que dão uma habilidade base: liga pela recompensa/título (o nome mais longo ganha)
  const novasPorH = new Map();
  bruto.quests.filter(q => !usadas.has(q.slug)).forEach(q => {
    const alvo = chave(q.recompensa + " " + q.titulo);
    const h = bruto.habilidades.filter(h => (" " + alvo + " ").includes(" " + chave(h.nome) + " ")).sort((a, b) => b.nome.length - a.nome.length)[0];
    if (h) { if (!novasPorH.has(h.slug)) novasPorH.set(h.slug, []); novasPorH.get(h.slug).push(q); }
  });
  const ctx = { habilidades: nomesH, talentos: nomesT, jutsus: [...new Set(bruto.habilidades.flatMap(h => h.jutsus.map(j => j.name)))] };
  const h = bruto.habilidades.map(x => {
    const v = velhoH.get(x.slug);
    const criacao = (x.selosLista || []).some(s => /criação/i.test(s.t));
    const cap = (x.capacidade.match(/Capacidade regular:\s*(.+)$/i) || [])[1] || "";
    const vagas = /ilimitad/i.test(cap) ? "Vagas ilimitadas" : /^\d+$/.test(cap.trim()) ? `${+cap} vaga(s)` : (v ? v.v : cap);
    const rqf = x.secoes["Requisitos"] || "";
    const o = { n: x.nome, s: x.slug, k: x.categoria, cr: criacao ? 1 : 0, v: vagas };
    // "rq" é um resumo escrito à mão. Se o texto do fórum mudou (ou é habilidade nova), usa o do fórum.
    o.rq = v && v.rq && (v.rqf === undefined || v.rqf === rqf) ? v.rq : rqf;
    o.rqf = rqf;
    // Textos oficiais da página (Descrição, Efeitos…), menos Requisitos, que já fica em rqf.
    // O guia de clãs (clas.js) mostra esses textos no cartão de cada habilidade base.
    const tx = Object.fromEntries(Object.entries(x.secoes).filter(([k, t]) => k !== "Requisitos" && t));
    if (Object.keys(tx).length) o.tx = tx; else if (v && v.tx) o.tx = v.tx;
    // Técnicas desta habilidade, com os requisitos de cada uma
    const velhasJ = new Map((v ? v.j : []).map(([n, r]) => [chave(n), r]));
    o.j = x.jutsus.map(j => {
      let r = requisitos(j.requirements);
      const antes = velhasJ.get(chave(j.name));
      if (soStaff(r)) r = antes !== undefined && (typeof antes === "string" || !soStaff(antes)) ? antes : (j.requirements_text || r || []);
      return [j.name, r];
    });
    // Se o fórum tem mais técnicas do que cabem numa página, as que faltam ficam como estavam
    if (x.total > x.jutsus.length) {
      const tem = new Set(o.j.map(([n]) => chave(n)));
      const falta = (v ? v.j : []).filter(([n]) => !tem.has(chave(n)));
      o.j.push(...falta);
      avisos.add(`${x.nome}: o fórum mostra ${x.jutsus.length} de ${x.total} técnicas na primeira página; ${falta.length} vieram da versão anterior. Confira à mão se surgiu técnica nova.`);
    }
    o.r = v ? v.r : (requisitosDoTexto(rqf.replace(/^quest:.*$/im, ""), ctx));
    // Quests: as que já existiam (com os dados atualizados) + novas ligadas a esta habilidade
    const qs = [];
    (v ? v.qs : []).forEach(q => {
      const f = quests.get(q.s);
      if (!f) { avisos.add(`A quest "${q.n}" (${q.s}) de ${x.nome} sumiu do fórum e foi tirada.`); return; }
      qs.push(Object.assign({}, q, { rk: f.rank || q.rk, p: f.posts || q.p, f: minusculaInicio(f.formato || q.f) }));
    });
    (novasPorH.get(x.slug) || []).forEach(f => {
      const q = { s: f.slug, n: f.titulo, rk: f.rank, p: f.posts || 0, f: minusculaInicio(f.formato || ""), r: requisitosDoTexto(f.requisitos, ctx), t: f.requisitos && !/^sem requisitos/i.test(f.requisitos) ? f.requisitos : "" };
      if (f.recompensa) q.rw = f.recompensa;
      qs.push(q);
    });
    o.qs = qs;
    return o;
  });

  /* Técnicas */
  const todas = new Map();
  bruto.habilidades.forEach(x => x.jutsus.forEach(j => { if (!todas.has(chave(j.name))) todas.set(chave(j.name), linhaJutsu(j)); }));
  // Técnicas que ficaram fora (página 2 do fórum) continuam como estavam
  h.forEach(x => x.j.forEach(([n]) => { if (!todas.has(chave(n)) && velhoJ.has(chave(n))) todas.set(chave(n), velhoJ.get(chave(n))); }));
  const j = [...todas.values()].sort((a, b) => a[0].localeCompare(b[0], "pt"));

  return {
    build: { data: bruto.lido, t, h },
    jutsus: { fonte: "dattebayo.ninja/habilidades-base", lido: bruto.lido, campos: antigo.jutsus.campos || ["nome", "rank", "tipo", "classes", "alcances", "elemento", "natureza", "habilidade", "selos", "flags", "variavel"], j },
  };
}

/* ---------- Resumo do que mudou ---------- */
function comparar(titulo, velhos, novos, id, nome) {
  const a = new Map(velhos.map(x => [id(x), x])), b = new Map(novos.map(x => [id(x), x]));
  const entrou = novos.filter(x => !a.has(id(x))), saiu = velhos.filter(x => !b.has(id(x)));
  const mudou = novos.filter(x => a.has(id(x)) && JSON.stringify(a.get(id(x))) !== JSON.stringify(x));
  const linhas = [`${titulo}: ${novos.length} (antes ${velhos.length}) · ${entrou.length} novos · ${saiu.length} saíram · ${mudou.length} mudaram`];
  if (entrou.length) linhas.push("  + " + entrou.map(nome).join(", "));
  if (saiu.length) linhas.push("  - " + saiu.map(nome).join(", "));
  return { linhas, entrou, saiu, mudou };
}
function resumo(antigo, novo) {
  const r = [];
  r.push(...comparar("Vantagens", antigo.build.t.filter(x => x.v), novo.build.t.filter(x => x.v), x => x.s, x => x.n).linhas);
  r.push(...comparar("Desvantagens", antigo.build.t.filter(x => !x.v), novo.build.t.filter(x => !x.v), x => x.s, x => x.n).linhas);
  r.push(...comparar("Habilidades base", antigo.build.h, novo.build.h, x => x.s, x => x.n).linhas);
  r.push(...comparar("Técnicas", antigo.jutsus.j, novo.jutsus.j, x => chave(x[0]), x => x[0]).linhas);
  if (avisos.size) { r.push("", "Avisos (vale conferir):"); avisos.forEach(a => r.push("  • " + a)); }
  return r.join("\n");
}

/* jutsus.json fica com uma técnica por linha (fica mais fácil ver o que mudou) */
function jutsusEmTexto(o) {
  const { j, ...resto } = o;
  return JSON.stringify(resto).slice(0, -1) + ',"j":[\n' + j.map(r => JSON.stringify(r)).join(",\n") + "\n]}\n";
}

/* ---------- Programa ---------- */
async function principal() {
  const args = process.argv.slice(2);
  const opcao = n => { const i = args.indexOf(n); return i >= 0 ? (args[i + 1] || true) : null; };
  const antigo = { build: JSON.parse(fs.readFileSync(ARQ_BUILD, "utf8")), jutsus: JSON.parse(fs.readFileSync(ARQ_JUTSUS, "utf8")) };
  let bruto;
  if (opcao("--bruto")) bruto = JSON.parse(fs.readFileSync(opcao("--bruto"), "utf8"));
  else {
    if (typeof fetch !== "function") { console.error("Este script precisa do Node 18 ou mais novo (para ter o fetch)."); process.exit(1); }
    bruto = await coletar({ aviso: m => console.log(m) });
  }
  if (opcao("--salvar-bruto")) fs.writeFileSync(opcao("--salvar-bruto"), JSON.stringify(bruto));
  if (!bruto.talentos.length || !bruto.habilidades.length) { console.error("O fórum não devolveu talentos ou habilidades. Nada foi gravado."); process.exit(1); }
  const novo = montar(bruto, antigo);
  console.log("\n" + resumo(antigo, novo));
  if (opcao("--simular")) { console.log("\n(--simular: nada foi gravado)"); return; }
  fs.writeFileSync(ARQ_BUILD, JSON.stringify(novo.build));
  fs.writeFileSync(ARQ_JUTSUS, jutsusEmTexto(novo.jutsus));
  console.log(`\nPronto: build.json e jutsus.json atualizados (lidos em ${bruto.lido}).`);
}

if (require.main === module) principal().catch(e => { console.error("Deu erro:", e.message); process.exit(1); });
module.exports = { montar, resumo, chave, requisitos, requisitosDoTexto, linhaJutsu };
