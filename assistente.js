/* ===== Assistente de build (IA) =====
   Fica embaixo do Planejador de build. Ele junta um resumo do ninja escolhido
   (ficha + plano) e manda, junto com a pergunta, para a "ponte" no Cloudflare
   (pasta worker/). A ponte é quem guarda a chave da IA, então nada secreto
   fica aqui no site.

   Depois de publicar a ponte, cole o endereço dela em IA_URL. */
const IA_URL = "https://hub-shinobi-ia.hub-shinobi-rafs.workers.dev";

(function () {
  const urlDaPonte = () => {
    try { return localStorage.getItem("hub-ia-url") || IA_URL; } catch (e) { return IA_URL; }
  };

  const css = document.createElement("style");
  css.textContent = `
.ia-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ia-tag{font:600 11px var(--f-mono);letter-spacing:.06em;padding:2px 7px;border-radius:99px;background:var(--accent);color:var(--accent-ink)}
.ia-box{border:1px solid var(--line);border-radius:8px;padding:10px 12px;background:var(--sunk)}
.ia-box.warn{border-color:var(--warn)}
.ia-box.bad{border-color:var(--seal)}
.ia-box ul{margin:6px 0 0;padding-left:18px}
.ia-sug{display:flex;flex-wrap:wrap;gap:6px}
.ia-sug button{font:inherit;font-size:13px;border:1px solid var(--line);background:var(--panel);color:var(--fg);padding:5px 10px;border-radius:99px;cursor:pointer}
.ia-sug button:hover{background:var(--sunk)}
#ia-q{width:100%;min-height:70px;font:inherit;padding:8px 10px;border:1px solid var(--line);border-radius:7px;background:var(--panel);color:var(--fg);resize:vertical}
.ia-ans{border-left:3px solid var(--accent);padding:4px 0 4px 12px}
.ia-ans .ia-q{font-size:12px;color:var(--muted);margin-bottom:4px}
.ia-ans p{margin:4px 0}
.ia-ans ul{margin:4px 0;padding-left:18px}
.ia-wait{color:var(--muted);font-style:italic}`;
  document.head.appendChild(css);

  const raiz = document.getElementById("ia-root");
  if (!raiz) return;

  raiz.innerHTML = `<div class="panel stack">
    <div class="ia-head"><h2>Assistente de build</h2><span class="ia-tag">IA</span></div>
    <p class="note">Pergunte sobre a build do ninja escolhido no planejador. O assistente vê a ficha, o plano e o catálogo do fórum. Ele pode errar: confira sempre no fórum e com a staff.</p>
    <div id="ia-dica"></div>
    <div class="ia-sug" id="ia-sug">
      <button type="button" data-q="Faltou vaga de habilidade base. Qual eu devo tirar ou deixar de pegar, e o que eu perco com isso?">Faltou vaga: o que tirar?</button>
      <button type="button" data-q="Olhando a ficha e o plano, qual seria um bom próximo passo para a build?">Qual o próximo passo?</button>
      <button type="button" data-q="O plano atual tem algum requisito que eu não cumpro? Em que ordem devo pegar as coisas?">Conferir o plano</button>
      <button type="button" data-q="Quero pegar a habilidade base ">O que falta para pegar…</button>
    </div>
    <label class="f">Sua pergunta<textarea id="ia-q" maxlength="800" placeholder="Ex.: quero Mokuton, mas já tenho 6 habilidades base. O que vale tirar?"></textarea></label>
    <div class="row"><button type="button" class="btn primary" id="ia-ir">Perguntar</button><span class="note" id="ia-cont">0/800</span></div>
    <div class="stack" id="ia-out"></div>
  </div>`;

  const $q = document.getElementById("ia-q");
  const $out = document.getElementById("ia-out");
  const $ir = document.getElementById("ia-ir");

  /* --- Resumo do ninja para mandar à IA --- */
  function hbDaTecnica(nome) { return (JH.get(nkey(nome)) || [])[0] || ""; }

  function resumoNinja() {
    if (typeof bPerson !== "function" || !BD || BD.erro) return null;
    const p0 = bPerson(); if (!p0) return null;
    const X = bctx(p0);
    const nomeHB = (s) => BHS.get(s)?.n || String(s).replace(/^\?/, "");
    const nomeT = (s) => BTS.get(s)?.n || s;
    const tecnicas = (p0.tecnicas || []).map((t) => t.nome).filter(Boolean);
    const planJ = [...X.planJ].map((k) => JMAP.get(k)?.[0] || k);
    const porHB = (nome) => tecnicas.concat(planJ).filter((t) => nkey(hbDaTecnica(t)) === nkey(nome));
    return {
      nome: p0.nome || "Sem nome",
      graduacao: X.grad || "",
      cla: X.cla || "",
      atributos: Object.fromEntries(ATTRS.map(([k, n]) => [n, X.attrs[k] | 0])),
      elementos_secundarios: Object.fromEntries(Object.entries(X.sec || {}).filter(([, v]) => num(v))),
      limite_habilidades_base: 6,
      total_habilidades_base: X.hbN,
      habilidades_base_na_ficha: [...X.ownH].map(nomeHB).map((n) => ({ nome: n, tecnicas_que_dependem: porHB(n) })),
      habilidades_base_no_plano: [...X.planH].map(nomeHB).map((n) => ({ nome: n, tecnicas_que_dependem: porHB(n) })),
      vantagens_e_desvantagens_na_ficha: [...X.ownT].map(nomeT),
      vantagens_e_desvantagens_no_plano: [...X.planT].map(nomeT),
      tecnicas_na_ficha: tecnicas.slice(0, 60),
      tecnicas_no_plano: planJ.slice(0, 30),
      usando_simulacao: BS.who === "__zero" || !!BS.simOn,
    };
  }

  /* --- Dica sem IA: avisa sobre o limite de 6 na hora --- */
  function atualizarDica() {
    const box = document.getElementById("ia-dica"); if (!box) return;
    const r = resumoNinja();
    if (!r) { box.innerHTML = ""; return; }
    const todas = [...r.habilidades_base_na_ficha.map((h) => ({ ...h, plano: false })), ...r.habilidades_base_no_plano.map((h) => ({ ...h, plano: true }))];
    const n = r.total_habilidades_base;
    if (n < 6) {
      box.innerHTML = `<div class="ia-box"><b>${esc(r.nome)}</b>: ${n} de 6 habilidades base. Ainda ${6 - n === 1 ? "sobra 1 vaga" : `sobram ${6 - n} vagas`}.</div>`;
      return;
    }
    const lista = todas
      .slice()
      .sort((a, b) => a.tecnicas_que_dependem.length - b.tecnicas_que_dependem.length)
      .map((h) => `<li>${esc(h.nome)}${h.plano ? " (no plano)" : ""}: ${h.tecnicas_que_dependem.length} técnica(s) dependem dela</li>`)
      .join("");
    const titulo = n > 6
      ? `<b>${esc(r.nome)} passou do limite: ${n} de 6 habilidades base.</b> Tire ${n - 6 === 1 ? "uma" : n - 6} do plano ou da ficha.`
      : `<b>${esc(r.nome)} está no limite: 6 de 6 habilidades base.</b> Para pegar outra, vai ter que abrir mão de uma.`;
    box.innerHTML = `<div class="ia-box ${n > 6 ? "bad" : "warn"}">${titulo}
      <ul>${lista}</ul>
      <p class="note" style="margin:6px 0 0">As de cima são as que menos pesam na ficha. Peça ao assistente para comparar as opções.</p></div>`;
  }

  /* --- Mostra a resposta (texto simples com listas e negrito) --- */
  function formatar(t) {
    const linhas = esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").split(/\n/);
    let html = "", emLista = false;
    for (const l of linhas) {
      const m = l.match(/^\s*[-*•]\s+(.*)/);
      if (m) { if (!emLista) { html += "<ul>"; emLista = true; } html += `<li>${m[1]}</li>`; continue; }
      if (emLista) { html += "</ul>"; emLista = false; }
      if (l.trim()) html += `<p>${l.replace(/^#+\s*/, "")}</p>`;
    }
    if (emLista) html += "</ul>";
    return html;
  }

  async function perguntar() {
    const pergunta = $q.value.trim();
    if (!pergunta) { $q.focus(); return; }
    const bloco = document.createElement("div");
    bloco.className = "ia-ans";
    bloco.innerHTML = `<div class="ia-q">Você: ${esc(pergunta)}</div><div class="ia-wait">Pensando…</div>`;
    $out.prepend(bloco);
    const fim = (html) => { bloco.lastElementChild.outerHTML = `<div>${html}</div>`; };

    const url = urlDaPonte();
    if (!url) {
      fim(`<p class="note">O assistente ainda não foi ligado neste site. Quem cuida do site precisa publicar a ponte (pasta <code>worker/</code>) e colar o endereço em <code>assistente.js</code>.</p>`);
      return;
    }
    $ir.disabled = true;
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pergunta, ninja: resumoNinja() }),
      });
      const d = await r.json().catch(() => ({}));
      if (d.resposta) fim(formatar(d.resposta) + (d.cortada ? `<p class="note">(A resposta ficou longa e foi cortada.)</p>` : ""));
      else fim(`<p class="note badc">${esc(d.erro || "Não consegui falar com o assistente agora.")}</p>`);
    } catch (e) {
      fim(`<p class="note badc">Não consegui falar com o assistente. Confira a internet e tente de novo.</p>`);
    } finally {
      $ir.disabled = false;
    }
  }

  $ir.addEventListener("click", perguntar);
  $q.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) perguntar(); });
  $q.addEventListener("input", () => { document.getElementById("ia-cont").textContent = `${$q.value.length}/800`; });
  document.getElementById("ia-sug").addEventListener("click", (e) => {
    const b = e.target.closest("[data-q]"); if (!b) return;
    $q.value = b.dataset.q; $q.dispatchEvent(new Event("input")); $q.focus();
    $q.setSelectionRange($q.value.length, $q.value.length);
  });

  // Toda vez que o planejador redesenha (trocou de ninja, mudou o plano), a dica se atualiza.
  const desenharPlanejador = renderBuild;
  renderBuild = function () { desenharPlanejador.apply(this, arguments); atualizarDica(); };
  atualizarDica();
})();
