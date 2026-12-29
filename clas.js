/* ===== Guia de clãs e sinergias =====
   Ideia simples: o build.json (lido do fórum) já diz, em cada habilidade base,
   "precisa ser do clã X". Aqui a gente junta tudo por clã e mostra:
   - o que o clã libera (habilidades base, quests, técnicas);
   - o que combina com ele (atributos, elementos, vantagens e outras habilidades base
     que as técnicas e quests do clã pedem).
   Este arquivo usa coisas que já existem no app.js: BD (build.json), JDB/JMAP (jutsus.json),
   BS (estado do planejador), bctx, cev, bAct, esc, nkey, $ ... */

// Habilidades base que pertencem a um clã, mas o fórum não escreve o clã nos requisitos.
const CLA_EXTRA = { tenseigan: "Hyūga" };
// Tipo de técnica → atributo principal que ela usa
const TIPO_ATTR = { Ninjutsu: "Ninjutsu", Genjutsu: "Genjutsu", Taijutsu: "Taijutsu", Bukijutsu: "Taijutsu", Shurikenjutsu: "Taijutsu", Nintaijutsu: "Ninjutsu e Taijutsu", "Fūinjutsu": "Ninjutsu", Juinjutsu: "Ninjutsu" };
const CLASSE_N = { O: "Ofensiva", D: "Defensiva", S: "Suplementar" };
const CLASSE_PL = { O: "ofensivas", D: "defensivas", S: "suplementares" };
const ELEM_N = { KG: "Kekkei Genkai" };

let CL = null;                               // lista de clãs montada a partir do build.json
const CS = { sel: "", q: "" };               // clã aberto e texto da busca

/* Anda por um requisito (lista, "ou", "e") e chama f(tipo, valor) para cada pedaço, ex.: "c:Uchiha" → f("c","Uchiha") */
function cadaReq(r, f) {
  if (!r) return;
  if (Array.isArray(r)) return r.forEach(x => cadaReq(x, f));
  if (typeof r === "object") return (r.o || r.a || []).forEach(x => cadaReq(x, f));
  let s = String(r); if (s[0] === "!") return; if (s[0] === "~") s = s.slice(1);
  const i = s.indexOf(":"); if (i > 0) f(s.slice(0, i), s.slice(i + 1));
}

/* Monta a lista de clãs uma vez, depois que build.json e jutsus.json chegaram */
function montarClas() {
  const mapa = new Map();
  const pega = nome => { const k = nkey(nome); if (!mapa.has(k)) mapa.set(k, { n: nome, hb: [], tal: [] }); return mapa.get(k); };
  BD.h.forEach(h => {
    const clas = new Set();
    cadaReq(h.r, (t, v) => { if (t === "c") clas.add(v); });
    (h.qs || []).forEach(q => cadaReq(q.r, (t, v) => { if (t === "c") clas.add(v); }));
    if (!clas.size && h.k === "Clãs") { const m = /Cl[ãa]\s+(?:de |do |da )?([A-ZÀ-Ý][\wÀ-ÿ]+)/.exec(h.rq || ""); if (m) clas.add(m[1]); }
    if (CLA_EXTRA[h.s]) clas.add(CLA_EXTRA[h.s]);
    clas.forEach(c => pega(c).hb.push(h));
  });
  // Vantagens que o próprio fórum liga a um clã (ex.: Ladrão de Chakra → Senju)
  BD.t.forEach(t => cadaReq(t.r, (ty, v) => { if (ty === "c" && mapa.has(nkey(v))) mapa.get(nkey(v)).tal.push(t); }));
  mapa.forEach(c => c.hb.sort((a, b) => b.cr - a.cr || a.n.localeCompare(b.n, "pt-BR")));
  CL = [...mapa.values()].map(resumoCla).sort((a, b) => a.n.localeCompare(b.n, "pt-BR"));
}

/* Junta as técnicas e as "sinergias" de um clã */
function resumoCla(c) {
  const nomesHB = new Set(c.hb.map(h => nkey(h.n)));
  const tec = new Map();      // técnicas (sem repetir)
  const attrs = new Map(), secs = new Map(), tals = new Map(), outrasHB = new Map();
  const anota = (mapa, chave, valor, origem) => {
    const k = nkey(chave); const x = mapa.get(k) || { n: chave, v: 0, de: new Set() };
    x.v = Math.max(x.v, valor || 0); x.de.add(origem); mapa.set(k, x);
  };
  const leReq = (r, origem) => cadaReq(r, (t, v) => {
    if (t === "a" || t === "s") { const [n, m] = v.split(":"); anota(t === "a" ? attrs : secs, n, +m, origem); }
    else if (t === "t") anota(tals, v, 0, origem);
    else if (t === "h") { const n = v.split(":")[0]; if (!nomesHB.has(nkey(n))) anota(outrasHB, n, 0, origem); }
  });
  c.hb.forEach(h => {
    leReq(h.r, "habilidade " + h.n);
    (h.qs || []).forEach(q => leReq(q.r, "quest " + q.n));
    (h.j || []).forEach(([n, r]) => {
      if (!tec.has(nkey(n))) tec.set(nkey(n), { n, r, hb: h.n, info: JMAP.get(nkey(n)) || null });
      if (typeof r !== "string") leReq(r, n);
    });
  });
  const lista = [...tec.values()];
  const conta = f => { const m = new Map(); lista.forEach(t => { const v = t.info && f(t.info); if (v) m.set(v, (m.get(v) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]); };
  return {
    ...c, tec: lista,
    tipos: conta(i => i[2]), elems: conta(i => ELEM_N[i[5]] || i[5]),
    classes: conta(i => i[3] && i[3][0]),
    attrs: [...attrs.values()], secs: [...secs.values()], talsReq: [...tals.values()], outrasHB: [...outrasHB.values()],
    criacao: c.hb.some(h => h.cr),
  };
}

/* Quem o guia usa para conferir requisitos: o mesmo ninja escolhido no planejador */
function claNinja() {
  if (BS.who !== "__zero" && !(BS.who === "__link" && BS.link) && !people.some(p => p.id === BS.who)) BS.who = people[0]?.id || "__zero";
  return bPerson();
}
/* Confere requisitos como se o ninja fosse deste clã (para ver o que falta além do clã) */
function claCtx(p0, cla) { const X = bctx(p0); X.cla = cla; return X; }

const RK_ORD = ["E", "D", "C", "B", "A", "S", "S+"];
const rkIdx = r => { const i = RK_ORD.indexOf(String(r || "").replace("—", "")); return i < 0 ? 99 : i; };
const juntaQtd = arr => arr.map(([k, v]) => `${esc(k)} (${v})`).join(", ");

function renderClas() {
  const root = $("cl-root"); if (!root) return;
  if (!BD || !JDB.length) { root.innerHTML = `<div class="panel empty">Carregando os dados do fórum…</div>`; return; }
  if (BD.erro) { root.innerHTML = `<div class="panel empty">Não deu para carregar os dados do fórum. Recarregue a página.</div>`; return; }
  if (!CL) montarClas();
  if (!CS.sel || !CL.some(c => c.n === CS.sel)) CS.sel = CL[0]?.n || "";
  const q = nkey(CS.q);
  const vis = CL.filter(c => !q || nkey(c.n).includes(q) || c.hb.some(h => nkey(h.n).includes(q)) || c.tec.some(t => nkey(t.n).includes(q)));
  const c = CL.find(x => x.n === CS.sel);
  const p0 = claNinja();

  const lista = vis.map(x => `<button type="button" class="who" data-cla="${esc(x.n)}" aria-pressed="${x.n === CS.sel}">
      <b>${esc(x.n)}</b><span>${x.hb.length} habilidade${x.hb.length > 1 ? "s" : ""} base · ${x.tec.length} técnica${x.tec.length === 1 ? "" : "s"}</span></button>`).join("")
    || `<div class="empty">Nenhum clã com “${esc(CS.q)}”.</div>`;

  root.innerHTML = `<div class="grid">
    <aside class="panel stack">
      <h3>Clãs do fórum</h3>
      <label class="f">Buscar clã, habilidade ou técnica<input id="cl-q" value="${esc(CS.q)}" placeholder="ex.: Uchiha, Byakugan, Kaiten"></label>
      <div class="roster">${lista}</div>
      <p class="note">Dados oficiais do fórum lidos em ${esc(BD.data.split("-").reverse().join("/"))}. Só aparecem clãs que têm habilidade base própria no catálogo.</p>
    </aside>
    <main class="panel stack" id="cl-det">${c ? detalheCla(c, p0) : `<div class="empty">Escolha um clã.</div>`}</main>
  </div>`;
}

function detalheCla(c, p0) {
  const X = p0 ? claCtx(p0, c.n) : null;
  const nomeNinja = p0 ? (p0.nome || "Sem nome") : "";
  const rkS = c.tec.filter(t => t.info && rkIdx(t.info[1]) >= 5).length;
  const opts = people.map(p => `<option value="${esc(p.id)}"${p.id === BS.who ? " selected" : ""}>${esc(p.nome || "Sem nome")}</option>`).join("") + `<option value="__zero"${BS.who === "__zero" ? " selected" : ""}>Simulação do zero</option>`;

  /* 1) O que o clã libera */
  const hbs = c.hb.map(h => {
    const st = X ? hbSt(h, X) : null;
    const tx = h.tx ? Object.entries(h.tx).map(([k, v]) => `<p><b>${esc(k)}:</b> ${esc(v)}</p>`).join("") : "";
    const qs = (h.qs || []).map(q => `<li>${esc(q.n)} <span class="b-pts">Rank ${esc(q.rk)} · ${q.p} post${q.p === 1 ? "" : "s"}</span></li>`).join("");
    return `<div class="qcard stack tight">
      <div class="spread"><b>${esc(h.n)}</b>${st ? badge(st.st) : ""}</div>
      <div class="chips">
        <span class="chip">${esc(h.v)}</span>
        <span class="chip${h.cr ? "" : " bad"}">${h.cr ? "Pode na criação" : "Não pode na criação"}</span>
        <span class="chip">${h.j.length} técnica${h.j.length === 1 ? "" : "s"}</span>
      </div>
      ${h.rq ? `<p><b>Requisito:</b> ${esc(h.rq)}</p>` : ""}
      ${qs ? `<div><b>${h.qs.length > 1 ? "Quests" : "Quest"}:</b><ul class="rq">${qs}</ul></div>` : ""}
      ${tx}
      <div class="row">
        ${st && st.st !== "tem" && st.st !== "plano" ? `<button type="button" class="btn" data-plan="${esc(h.s)}">Pôr no plano de ${esc(nomeNinja)}</button>` : ""}
        <a class="note" href="https://dattebayo.ninja/habilidades-base/${esc(h.s)}" target="_blank" rel="noopener">Ver no fórum</a>
      </div>
    </div>`;
  }).join("");

  /* 2) Sinergias */
  const de = x => `<span class="note">(${esc([...x.de].slice(0, 3).join(", "))}${x.de.size > 3 ? ` e mais ${x.de.size - 3}` : ""})</span>`;
  const mestres = c.tipos.map(([t]) => BD.t.find(x => nkey(x.n) === nkey("Mestre em " + t))).filter(Boolean);
  const focos = [...new Set(c.tipos.slice(0, 2).map(([t]) => TIPO_ATTR[t]).filter(Boolean))];
  const sin = [];
  if (focos.length) sin.push(`<li><b>Atributo principal:</b> ${esc(focos.join(" / "))}. A maioria das técnicas é ${juntaQtd(c.tipos.slice(0, 3))}.${mestres.length ? ` Para ir ao 6, a maestria é ${mestres.slice(0, 2).map(t => `<b>${esc(t.n)}</b>`).join(" ou ")}.` : ""}</li>`);
  if (c.attrs.length) sin.push(`<li><b>Atributos que as técnicas e quests pedem:</b> ${c.attrs.map(a => `${esc(a.n)} ${a.v} ${de(a)}`).join("; ")}.</li>`);
  if (c.secs.length) sin.push(`<li><b>Atributos secundários:</b> ${c.secs.map(a => `${esc(a.n)} ${a.v} ${de(a)}`).join("; ")}.</li>`);
  if (c.elems.length) sin.push(`<li><b>Elementos das técnicas:</b> ${juntaQtd(c.elems)}.${c.elems.some(([e]) => ["Katon", "Fūton", "Raiton", "Doton", "Suiton"].includes(e)) ? " Ter a habilidade base desse elemento ajuda a montar combos." : ""}</li>`);
  if (c.outrasHB.length) sin.push(`<li><b>Outras habilidades base que combinam (são pedidas):</b> ${c.outrasHB.map(h => `${esc(h.n)} ${de(h)}`).join("; ")}.</li>`);
  const talTxt = [
    ...c.tal.map(t => `${esc(t.n)} <span class="note">(o fórum libera para o clã)</span>`),
    ...c.talsReq.filter(t => !c.tal.some(x => nkey(x.n) === nkey(t.n))).map(t => `${esc(t.n)} ${de(t)}`),
  ];
  if (talTxt.length) sin.push(`<li><b>Vantagens que combinam:</b> ${talTxt.join("; ")}.</li>`);
  if (c.classes.length) sin.push(`<li><b>Estilo:</b> técnicas ${c.classes.map(([k, v]) => `${CLASSE_PL[k] || esc(k)} (${v})`).join(", ")}.</li>`);

  /* 3) Técnicas */
  const tecs = c.tec.slice().sort((a, b) => rkIdx(a.info?.[1]) - rkIdx(b.info?.[1]) || a.n.localeCompare(b.n, "pt-BR"));
  const linhas = tecs.map(t => {
    const i = t.info || [];
    let req = "—", mark = "";
    if (typeof t.r === "string") req = esc(t.r);
    else if (t.r && (t.r.length || t.r.o || t.r.a)) {
      const e = X ? evalReq(t.r, X) : null;
      const partes = e ? (e[3] ? [e] : e[2]) : [];
      // Grupo "um destes" vira uma linha só: "um destes: A ou B"
      const rotulo = p => p[3] && p[2] ? "um destes: " + p[2].map(rotulo).join(" ou ") : p[2] && p[2].length && !p[1].indexOf("Todos") ? p[2].map(rotulo).join(" e ") : p[1];
      req = partes.map(p => `<span class="${p[0] === 1 ? "ok" : p[0] === 0 ? "badc" : ""}">${MARK[p[0]]} ${esc(rotulo(p))}</span>`).join("<br>") || "—";
      if (e) mark = e[0] === 1 ? "ok" : e[0] === 0 ? "badc" : "";
    }
    return [`<b>${esc(t.n)}</b>${c.hb.length > 1 ? `<br><span class="note">${esc(t.hb)}</span>` : ""}`, esc(i[1] || "?"), esc(i[2] || "?"), esc(ELEM_N[i[5]] || i[5] || "—"), esc((i[3] || "").split("").map(k => CLASSE_N[k] || k).join(", ") || "—"), `<span class="${mark}">${req}</span>`];
  });

  return `<div class="spread">
      <div><h2>Clã ${esc(c.n)}</h2><p class="note">${c.criacao ? "Tem habilidade base que pode ser escolhida na criação do personagem." : "As habilidades base deste clã vêm por quest ou evento, não na criação."}</p></div>
      <button type="button" class="btn primary" id="cl-montar">Montar build com este clã</button>
    </div>
    <div class="stats">
      <div class="stat"><div class="k">Habilidades base</div><div class="v">${c.hb.length}</div><div class="s">${esc(c.hb.map(h => h.n).join(", "))}</div></div>
      <div class="stat"><div class="k">Técnicas</div><div class="v">${c.tec.length}</div><div class="s">${rkS} de Rank S ou maior</div></div>
      <div class="stat"><div class="k">Foco</div><div class="v" style="font-size:18px">${esc(focos.join(" / ") || "—")}</div><div class="s">pelo tipo das técnicas</div></div>
      <div class="stat"><div class="k">Elementos</div><div class="v" style="font-size:18px">${esc(c.elems.map(([e]) => e).slice(0, 3).join(", ") || "nenhum")}</div><div class="s">das técnicas do clã</div></div>
    </div>
    ${(() => { const of = claOficial(c.n); return of ? `<section class="cl-box">${claCaixaGuia(of, c)}</section>` : ""; })()}
    <section class="stack tight"><h3>O que o clã libera</h3>${hbs}</section>
    <section class="stack tight"><h3>Sinergias para a build</h3>
      ${sin.length ? `<ul class="cl-sin">${sin.join("")}</ul>` : `<p class="note">O catálogo não mostra pedidos extras para as técnicas deste clã.</p>`}
      <p class="note">Tudo aqui sai dos requisitos oficiais das técnicas e quests do clã: se uma técnica pede “Velocidade 4”, isso vira uma sinergia.</p>
    </section>
    <section class="stack tight">
      <div class="spread"><h3>Técnicas do clã</h3>
        <label class="f" style="min-width:200px">Conferir com o ninja<select id="cl-who">${opts}</select></label></div>
      ${p0 ? `<p class="note">✓ = ${esc(nomeNinja)} já cumpre, ✗ = falta, ? = a staff confere. Conferido como se ${esc(nomeNinja)} fosse do clã ${esc(c.n)}, contando o que já está no plano.</p>` : ""}
      ${tbl(["Técnica", "Rank", "Tipo", "Elemento", "Classe", "Requisito"], linhas, { num: false })}
    </section>`;
}

/* Cliques e mudanças na aba */
(function () {
  const root = $("cl-root"); if (!root) return;
  root.addEventListener("click", e => {
    const b = e.target.closest("[data-cla],[data-plan],#cl-montar"); if (!b) return;
    if (b.dataset.cla) { CS.sel = b.dataset.cla; renderClas(); $("cl-det")?.scrollIntoView({ block: "start", behavior: "smooth" }); return; }
    if (b.dataset.plan) {
      BS.wantCla = CS.sel; claNinja(); bAct("plan", "hb", b.dataset.plan); renderClas();
      setStatus(`${BHS.get(b.dataset.plan)?.n || "Habilidade"} entrou no plano. Veja no Planejador de build.`);
      return;
    }
    if (b.id === "cl-montar") { BS.wantCla = CS.sel; BS.tab = "hb"; BS.f = "all"; BS.open = ""; location.hash = "#build"; }
  });
  root.addEventListener("change", e => {
    if (e.target.id === "cl-who") { BS.who = e.target.value; BS.sim = null; BS.open = ""; bRemember(); renderClas(); }
  });
  let t; root.addEventListener("input", e => {
    if (e.target.id !== "cl-q") return; clearTimeout(t);
    t = setTimeout(() => { CS.q = e.target.value; renderClas(); const i = $("cl-q"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 200);
  });
})();

/* ===== Regras de criação de cada clã (clas.json, lido da página /clas do fórum) =====
   Cada clã diz: quantos pontos de vantagem e desvantagem a ficha começa,
   quantos pontos treináveis tem na vida, quais habilidades base ganha na criação
   e quais talentos vêm de graça ("talentos inatos"). */
let CLD = [];
(async () => {
  try { const d = await (await fetch("clas.json", { cache: "no-cache" })).json(); CLD = Array.isArray(d.c) ? d.c : []; CLD.lido = d.lido || ""; }
  catch (e) { CLD = []; }
  if (!$("view-clas").hidden) renderClas();
  // Se o formulário de ficha nova já estiver aberto, troca a caixa de texto do clã pela lista
  const sel = document.getElementById("ed-cla"); if (sel && sel.tagName === "SELECT" && sel.options.length <= 2) sel.innerHTML = claOpcoes(sel.value);
})();
const claOficial = nome => nome ? CLD.find(c => nkey(c.n) === nkey(nome) || nkey(nome).includes(nkey(c.n))) || null : null;

/* Nome da habilidade base como o planejador conhece (o fórum às vezes muda o endereço) */
function claNomeHB(c, slug, nome) {
  const h = BHS.get(slug); if (h) return h.n;
  if (!CL && BD && !BD.erro) montarClas();
  const deriv = (CL || []).find(x => nkey(x.n) === nkey(c.n));
  const doCla = deriv ? deriv.hb.filter(h => h.cr) : [];
  return doCla.length === 1 ? doCla[0].n : nome;   // ex.: Nara "Kage no Houjutsu" = "Kagemane no Jutsu" do catálogo antigo
}

/* <option> da lista de clãs no formulário da ficha */
function claOpcoes(atual) {
  const of = claOficial(atual);
  const outros = atual && !of ? `<option selected>${esc(atual)}</option>` : "";
  return `<option value="">Sem clã</option>${outros}${CLD.map(c => `<option value="${esc(c.n)}"${of && of.s === c.s ? " selected" : ""}>${esc(c.n)}</option>`).join("")}`;
}

/* Caixa "o que o clã dá" embaixo do campo Clã */
function claCaixa(d, novo) {
  const c = claOficial(d.cla);
  if (!d.cla) return `<p class="note">Sem clã: a ficha começa sem habilidade base de clã. Escolha um clã acima para ver o que ele dá.</p>`;
  if (!c) return `<p class="note">“${esc(d.cla)}” não está na lista de clãs do fórum.</p>`;
  const cria = c.hb.filter(h => h[2]), depois = c.hb.filter(h => !h[2]);
  const aplicado = d._claAuto && d._claAuto.s === c.s;
  return `<div class="stack tight">
    <div class="spread"><b>O que o clã ${esc(c.n)} dá na criação</b>
      ${aplicado ? `<span class="bdg own">Benefícios aplicados</span>` : `<button type="button" class="btn primary" id="ed-cla-apl">Aplicar benefícios do clã</button>`}</div>
    <div class="stats">
      <div class="stat"><div class="k">Vantagens iniciais</div><div class="v">${c.v}<small> pts</small></div></div>
      <div class="stat"><div class="k">Desvantagens iniciais</div><div class="v">${c.d}<small> pts</small></div></div>
      <div class="stat"><div class="k">Pontos treináveis</div><div class="v">${c.p}</div><div class="s">na vida toda</div></div>
    </div>
    <ul class="cl-sin">
      ${cria.length ? `<li><b>Habilidade base ganha na criação:</b> ${cria.map(h => esc(claNomeHB(c, h[0], h[1]))).join(", ")}.</li>` : ""}
      ${c.tal.length ? `<li><b>Talentos inatos</b> (de graça, não gastam pontos): ${c.tal.map(t => `${esc(t[0])} (${esc(t[1].toLowerCase())})`).join(", ")}.</li>` : ""}
      ${c.tec && c.tec.length ? `<li><b>Técnica ganha na criação:</b> ${c.tec.map(esc).join(", ")}.</li>` : ""}
      ${depois.length ? `<li><b>Depois, por quest:</b> ${depois.map(h => esc(claNomeHB(c, h[0], h[1]))).join(", ")} (não vem na criação).</li>` : ""}
    </ul>
    ${c.txt ? `<p class="note">${esc(c.txt).replace(/\n/g, "<br>")}</p>` : ""}
    <p class="note">${aplicado ? "Já entrou na ficha. Trocar de clã tira o que este clã deu." : novo ? "" : "Aplicar marca na ficha o que o clã dá (habilidades base, talentos inatos e técnica)."} Regras lidas da página de clãs do fórum em ${esc((CLD.lido || "").split("-").reverse().join("/"))}.</p>
  </div>`;
}

/* Põe na ficha (rascunho d) o que o clã dá, e guarda o que foi posto para poder tirar depois */
function claAplicar(d) {
  claDesfazer(d);
  const c = claOficial(d.cla); if (!c) return;
  const auto = { s: c.s, tal: [], hbs: [], tec: [], sob: false };
  d.tal = { ...(d.tal || {}) }; d.talOrig = { ...(d.talOrig || {}) };
  c.tal.forEach(([nome]) => {
    if (nkey(nome) === "sobrepeso") { if (!(d.sobrepeso > 0)) { d.sobrepeso = 1; auto.sob = true; } d.talOrig.sobrepeso = "inato"; return; }
    const k = TALK.get(nkey(nome)) || BTN.get(nkey(nome))?.s || nkey(nome).replace(/ /g, "-");
    if (!d.tal[k]) { d.tal[k] = true; auto.tal.push(k); }
    d.talOrig[k] = "inato"; // vem do clã, não gasta pontos
  });
  const hbs = Array.isArray(d.hbs) ? d.hbs.slice() : [];
  c.hb.filter(h => h[2]).forEach(h => { const n = claNomeHB(c, h[0], h[1]); if (!hbs.some(x => nkey(x) === nkey(n))) { hbs.push(n); auto.hbs.push(n); } });
  d.hbs = hbs; const vagas = hbVagas(hbs.map(nkey), d.evo); if (vagas > (+d.hbCount || 0)) d.hbCount = vagas;
  d.tecnicas = (d.tecnicas || []).slice();
  (c.tec || []).forEach(n => { if (d.tecnicas.some(t => nkey(t.nome) === nkey(n))) return; const r = jinfo(n); d.tecnicas.push(r ? fromDB(r) : { nome: n, rank: "C", tipo: "Ninjutsu" }); auto.tec.push(n); });
  d._claAuto = auto;
}
/* Tira o que o clã anterior tinha posto (só o que foi posto automaticamente) */
function claDesfazer(d) {
  const a = d._claAuto; if (!a) return;
  d.tal = { ...(d.tal || {}) }; d.talOrig = { ...(d.talOrig || {}) };
  a.tal.forEach(k => { delete d.tal[k]; delete d.talOrig[k]; });
  if (a.sob) { d.sobrepeso = 0; delete d.talOrig.sobrepeso; }
  if (Array.isArray(d.hbs)) { const antes = hbVagas(d.hbs.map(nkey), d.evo); d.hbs = d.hbs.filter(n => !a.hbs.some(x => nkey(x) === nkey(n))); if (+d.hbCount === antes) d.hbCount = hbVagas(d.hbs.map(nkey), d.evo) || ""; }
  d.tecnicas = (d.tecnicas || []).filter(t => !a.tec.some(x => nkey(x) === nkey(t.nome)));
  delete d._claAuto;
}

/* "Na criação" no guia: mesmas regras da caixa da ficha, sem botão */
function claCaixaGuia(of, c) {
  const cria = of.hb.filter(h => h[2]), depois = of.hb.filter(h => !h[2]);
  return `<div class="stack tight"><h3>Na criação do personagem</h3>
    <div class="stats">
      <div class="stat"><div class="k">Vantagens iniciais</div><div class="v">${of.v}<small> pts</small></div></div>
      <div class="stat"><div class="k">Desvantagens iniciais</div><div class="v">${of.d}<small> pts</small></div></div>
      <div class="stat"><div class="k">Pontos treináveis</div><div class="v">${of.p}</div><div class="s">na vida toda</div></div>
    </div>
    <ul class="cl-sin">
      ${cria.length ? `<li><b>Ganha na criação:</b> ${cria.map(h => esc(claNomeHB(of, h[0], h[1]))).join(", ")}.</li>` : ""}
      ${of.tal.length ? `<li><b>Talentos inatos</b> (de graça): ${of.tal.map(t => `${esc(t[0])} (${esc(t[1].toLowerCase())})`).join(", ")}.</li>` : ""}
      ${of.tec && of.tec.length ? `<li><b>Técnica inicial:</b> ${of.tec.map(esc).join(", ")}.</li>` : ""}
      ${depois.length ? `<li><b>Só depois, por quest:</b> ${depois.map(h => esc(claNomeHB(of, h[0], h[1]))).join(", ")}.</li>` : ""}
    </ul>
    ${of.txt ? `<p class="note">${esc(of.txt).replace(/\n/g, "<br>")}</p>` : ""}
  </div>`;
}
