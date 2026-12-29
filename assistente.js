/* ===== Tira-dúvidas (chat com IA) =====
   Um botão redondo fica no canto de baixo da tela, em todas as abas. Clicando,
   abre uma janelinha de chat. A pessoa conversa com a IA sobre as regras do
   fórum e sobre a build. Se tiver um ninja aberto, o resumo da ficha vai junto.

   A conversa fica guardada no navegador (localStorage), então dá para fechar
   e continuar depois. A IA recebe as últimas mensagens para lembrar do assunto.

   O chat fala com a "ponte" no Cloudflare (pasta worker/), que guarda a chave
   da IA. Nada secreto fica aqui no site. */
const IA_URL = "https://hub-shinobi-ia.hub-shinobi-rafs.workers.dev";

(function () {
  const CHAVE_CONVERSA = "hub-ia-chat";
  const CHAVE_FICHA = "hub-ia-usar-ficha";
  const MAX_GUARDADAS = 40; // mensagens guardadas no navegador
  const MAX_ENVIADAS = 8; // mensagens anteriores mandadas para a IA

  const urlDaPonte = () => {
    try { return localStorage.getItem("hub-ia-url") || IA_URL; } catch (e) { return IA_URL; }
  };
  const ler = (k, padrao) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? padrao; } catch (e) { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  /* ---------- Aparência ---------- */
  const css = document.createElement("style");
  css.textContent = `
.ia-fab{position:fixed;right:max(18px,env(safe-area-inset-right,0px));bottom:max(18px,env(safe-area-inset-bottom,0px));z-index:900;
  display:flex;align-items:center;gap:8px;height:52px;padding:0 18px 0 14px;border:0;border-radius:99px;cursor:pointer;
  background:var(--accent);color:var(--accent-ink);font:600 15px var(--f-body);box-shadow:0 6px 20px rgba(0,0,0,.25)}
.ia-fab:hover{filter:brightness(1.07)}
.ia-fab:focus-visible{outline:3px solid var(--fg);outline-offset:3px}
.ia-fab svg{width:24px;height:24px}
.ia-fab .ia-dot{position:absolute;top:4px;right:6px;width:12px;height:12px;border-radius:50%;background:var(--seal);border:2px solid var(--panel)}
.ia-fab[hidden]{display:none}
.ia-win{position:fixed;right:max(18px,env(safe-area-inset-right,0px));bottom:max(18px,env(safe-area-inset-bottom,0px));z-index:901;
  width:min(400px,calc(100vw - 24px));height:min(600px,calc(100vh - 36px));display:flex;flex-direction:column;
  background:var(--panel);color:var(--fg);border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.3);overflow:hidden}
.ia-win[hidden]{display:none}
.ia-top{display:flex;align-items:center;gap:8px;padding:12px 12px 10px 16px;border-bottom:1px solid var(--line)}
.ia-top h2{font-size:21px;flex:1;margin:0}
.ia-tag{font:600 11px var(--f-mono);letter-spacing:.06em;padding:2px 7px;border-radius:99px;background:var(--accent);color:var(--accent-ink)}
.ia-ico{border:0;background:transparent;color:var(--muted);width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:18px;line-height:1}
.ia-ico:hover{background:var(--sunk);color:var(--fg)}
.ia-ctx{padding:8px 16px;font-size:12.5px;color:var(--muted);border-bottom:1px solid var(--line);background:var(--sunk);display:flex;flex-direction:column;gap:4px}
.ia-ctx label{display:flex;align-items:center;gap:6px;cursor:pointer}
.ia-ctx .ia-alerta{color:var(--seal);font-weight:600}
.ia-ctx .ia-quase{color:var(--warn);font-weight:600}
.ia-msgs{flex:1;overflow-y:auto;padding:14px 14px 6px;display:flex;flex-direction:column;gap:10px}
.ia-m{max-width:88%;padding:8px 12px;border-radius:12px;font-size:14px;line-height:1.45;overflow-wrap:anywhere}
.ia-m p{margin:3px 0}.ia-m ul{margin:3px 0;padding-left:18px}
.ia-m.eu{align-self:flex-end;background:var(--accent);color:var(--accent-ink);border-bottom-right-radius:4px;white-space:pre-wrap}
.ia-m.ela{align-self:flex-start;background:var(--sunk);border-bottom-left-radius:4px}
.ia-m.erro{align-self:flex-start;background:transparent;border:1px solid var(--seal);color:var(--seal)}
.ia-m.pensando{color:var(--muted);font-style:italic}
.ia-sug{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 8px}
.ia-sug[hidden]{display:none}
.ia-sug button{font:inherit;font-size:12.5px;border:1px solid var(--line);background:var(--panel);color:var(--fg);padding:4px 10px;border-radius:99px;cursor:pointer}
.ia-sug button:hover{background:var(--sunk)}
.ia-form{display:flex;gap:8px;align-items:flex-end;padding:10px 12px;border-top:1px solid var(--line)}
.ia-form textarea{flex:1;resize:none;min-height:40px;max-height:120px;font:inherit;padding:9px 11px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--fg)}
.ia-form textarea:focus{outline:2px solid var(--accent);outline-offset:-1px}
.ia-enviar{width:40px;height:40px;border:0;border-radius:10px;background:var(--accent);color:var(--accent-ink);cursor:pointer;display:grid;place-items:center;flex:none}
.ia-enviar:disabled{opacity:.5;cursor:default}
.ia-rodape{font-size:11px;color:var(--muted);text-align:center;padding:0 12px 8px}
@media (max-width:520px){
  .ia-win{right:0;bottom:0;width:100vw;height:min(88vh,100dvh);border-radius:14px 14px 0 0}
  .ia-fab span{display:none}.ia-fab{padding:0;width:56px;justify-content:center}
}`;
  document.head.appendChild(css);

  const icone = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9 10h6M9 14h4"/></svg>`;

  /* ---------- Montagem ---------- */
  const fab = document.createElement("button");
  fab.type = "button";
  fab.className = "ia-fab";
  fab.setAttribute("aria-label", "Abrir o tira-dúvidas");
  fab.setAttribute("aria-expanded", "false");
  fab.innerHTML = `${icone}<span>Tira-dúvidas</span>`;

  const win = document.createElement("section");
  win.className = "ia-win";
  win.hidden = true;
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", "Tira-dúvidas com IA");
  win.innerHTML = `
    <div class="ia-top"><h2>Tira-dúvidas</h2><span class="ia-tag">IA</span>
      <button type="button" class="ia-ico" id="ia-limpar" title="Começar conversa nova" aria-label="Começar conversa nova">⟲</button>
      <button type="button" class="ia-ico" id="ia-fechar" title="Fechar" aria-label="Fechar">✕</button></div>
    <div class="ia-ctx" id="ia-ctx"></div>
    <div class="ia-msgs" id="ia-msgs" aria-live="polite"></div>
    <div class="ia-sug" id="ia-sug"></div>
    <form class="ia-form" id="ia-form">
      <textarea id="ia-q" rows="1" maxlength="800" placeholder="Pergunte sobre as regras ou a sua build…" aria-label="Sua pergunta"></textarea>
      <button type="submit" class="ia-enviar" id="ia-ir" aria-label="Enviar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
    </form>
    <div class="ia-rodape">A IA pode errar. Confira sempre no fórum e com a staff.</div>`;

  document.body.append(fab, win);
  const $ = (id) => document.getElementById(id);
  const $msgs = $("ia-msgs"), $q = $("ia-q"), $ir = $("ia-ir"), $ctx = $("ia-ctx"), $sug = $("ia-sug");

  /* ---------- Qual ninja está aberto ---------- */
  const abaAtual = () => (location.hash || "#personagens").slice(1);

  function ninjaAberto() {
    if (typeof bPerson !== "function" || !BD || BD.erro) return null;
    if (abaAtual() === "build") return bPerson();
    if (typeof selId !== "undefined" && selId) return people.find((p) => p.id === selId) || null;
    return null;
  }

  function hbDaTecnica(nome) { return (JH.get(nkey(nome)) || [])[0] || ""; }

  function resumoNinja(comSinergia) {
    const p0 = ninjaAberto(); if (!p0) return null;
    // Fora do planejador, a simulação do planejador não vale: usa a ficha como ela é.
    const guardado = { who: BS.who, simOn: BS.simOn };
    if (abaAtual() !== "build") { BS.who = p0.id; BS.simOn = false; }
    let X, combina;
    try {
      X = bctx(p0);
      // Só na hora de perguntar: manda também o que o hub já achou que combina (sinergias.js)
      if (comSinergia && typeof sinergiasDe === "function") {
        const s = sinergiasDe(X), curto = (L) => L.slice(0, 5).map((c) => ({ nome: c.n, porque: c.mot[0], falta: c.falta }));
        combina = { habilidades_base: curto(s.hb), vantagens: curto(s.tal) };
      }
    } finally { BS.who = guardado.who; BS.simOn = guardado.simOn; }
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
      ...evoParaIA(X),
      habilidades_base_na_ficha: [...X.ownH].map(nomeHB).map((n) => ({ nome: n, tecnicas_que_dependem: porHB(n) })),
      habilidades_base_no_plano: [...X.planH].map(nomeHB).map((n) => ({ nome: n, tecnicas_que_dependem: porHB(n) })),
      // Para a IA não sugerir habilidade exclusiva de outro clã (cla-exclusivas.js)
      habilidades_de_outros_clas_que_este_ninja_nao_pode_ter: claEscondidas(X).h.map((h) => h.n),
      vantagens_e_desvantagens_na_ficha: [...X.ownT].map(nomeT),
      vantagens_e_desvantagens_no_plano: [...X.planT].map(nomeT),
      desvantagens_da_ficha_que_a_build_vai_superar: [...X.supT].map(nomeT),
      tecnicas_na_ficha: tecnicas.slice(0, 60),
      tecnicas_no_plano: planJ.slice(0, 30),
      ...(combina ? { combina_segundo_o_hub: combina } : {}),
      usando_simulacao: abaAtual() === "build" && (BS.who === "__zero" || !!BS.simOn),
    };
  }

  const usarFicha = () => ler(CHAVE_FICHA, true) !== false;

  /* Bolinha vermelha no botão quando o ninja passou de 6 habilidades base (funciona sem IA). */
  function atualizarBolinha(r) {
    fab.querySelector(".ia-dot")?.remove();
    if (r && r.total_habilidades_base > 6) fab.insertAdjacentHTML("beforeend", `<span class="ia-dot" title="Passou do limite de habilidades base"></span>`);
  }

  /* Faixa de cima: de qual ninja a IA está falando + aviso das 6 habilidades base. */
  function atualizarContexto() {
    const r = resumoNinja();
    if (!r) {
      $ctx.innerHTML = `<span>Sem ninja aberto: a IA responde só sobre as regras. Abra uma ficha ou o Planejador para ela ver a sua build.</span>`;
    } else {
      const n = r.total_habilidades_base;
      const todas = [...r.habilidades_base_na_ficha, ...r.habilidades_base_no_plano];
      const leve = todas.slice().sort((a, b) => a.tecnicas_que_dependem.length - b.tecnicas_que_dependem.length)[0];
      let aviso = `<span>${n} de 6 habilidades base.</span>`;
      if (n > 6) aviso = `<span class="ia-alerta">Passou do limite: ${n} de 6 habilidades base.</span>`;
      else if (n === 6) aviso = `<span class="ia-quase">No limite: 6 de 6 habilidades base.</span>`;
      if (n >= 6 && leve) aviso += ` <span>A que menos pesa é ${esc(leve.nome)} (${leve.tecnicas_que_dependem.length} técnica(s)).</span>`;
      $ctx.innerHTML = `<label><input type="checkbox" id="ia-usar"${usarFicha() ? " checked" : ""}> Usar a ficha de <b>${esc(r.nome)}</b>${r.usando_simulacao ? " (simulação)" : ""}</label><div>${aviso}</div>`;
      $("ia-usar").onchange = (e) => { gravar(CHAVE_FICHA, e.target.checked); };
    }
    atualizarBolinha(r);
    atualizarSugestoes(r);
  }

  function atualizarSugestoes(r) {
    const sug = r
      ? [["O que combina comigo?", "Quais habilidades base e vantagens combinam com o meu ninja, pelo clã, elementos e atributos dele? Monte uma sinergia."],
         ["Faltou vaga: o que tirar?", "Faltou vaga de habilidade base. Qual eu devo tirar ou deixar de pegar, e o que eu perco com isso?"],
         ["Próximo passo da build", "Olhando a ficha e o plano, qual seria um bom próximo passo para a build?"],
         ["Conferir requisitos", "O plano atual tem algum requisito que eu não cumpro? Em que ordem devo pegar as coisas?"]]
      : [["Como funcionam as habilidades base?", "Como funcionam as habilidades base e o limite de 6?"],
         ["Como subo de graduação?", "Como faço para subir de graduação?"],
         ["Transplantes", "Como funcionam os transplantes?"]];
    $sug.hidden = conversa.length > 0;
    $sug.innerHTML = sug.map(([rot, q]) => `<button type="button" data-q="${esc(q)}">${esc(rot)}</button>`).join("");
  }

  /* ---------- Mensagens ---------- */
  let conversa = ler(CHAVE_CONVERSA, []);
  if (!Array.isArray(conversa)) conversa = [];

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

  function bolha(m) {
    const d = document.createElement("div");
    if (m.papel === "jogador") { d.className = "ia-m eu"; d.textContent = m.texto; }
    else if (m.papel === "erro") { d.className = "ia-m erro"; d.textContent = m.texto; }
    else { d.className = "ia-m ela"; d.innerHTML = formatar(m.texto); }
    return d;
  }

  function desenharConversa() {
    $msgs.innerHTML = "";
    $msgs.append(bolha({ papel: "assistente", texto: "Oi! Sou o tira-dúvidas do Hub Shinobi. Pergunte sobre as regras do Dattebayo! ou sobre a build do seu ninja." }));
    conversa.forEach((m) => $msgs.append(bolha(m)));
    $sug.hidden = conversa.length > 0;
    $msgs.scrollTop = $msgs.scrollHeight;
  }

  function guardar() { conversa = conversa.slice(-MAX_GUARDADAS); gravar(CHAVE_CONVERSA, conversa); }

  let ocupado = false;
  async function enviar(texto) {
    const pergunta = String(texto || "").trim();
    if (!pergunta || ocupado) return;
    const historico = conversa.filter((m) => m.papel !== "erro").slice(-MAX_ENVIADAS);
    conversa.push({ papel: "jogador", texto: pergunta });
    guardar();
    $msgs.append(bolha({ papel: "jogador", texto: pergunta }));
    $sug.hidden = true;
    $q.value = ""; ajustarAltura();
    const espera = document.createElement("div");
    espera.className = "ia-m ela pensando";
    espera.textContent = "Pensando…";
    $msgs.append(espera);
    $msgs.scrollTop = $msgs.scrollHeight;

    const url = urlDaPonte();
    let resposta;
    if (!url) {
      resposta = { papel: "erro", texto: "O tira-dúvidas ainda não foi ligado neste site." };
    } else {
      ocupado = true; $ir.disabled = true;
      try {
        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pergunta, historico, ninja: usarFicha() ? resumoNinja(true) : null }),
        });
        const d = await r.json().catch(() => ({}));
        resposta = d.resposta
          ? { papel: "assistente", texto: d.resposta + (d.cortada ? "\n\n(A resposta ficou longa e foi cortada.)" : "") }
          : { papel: "erro", texto: d.erro || "Não consegui falar com o tira-dúvidas agora." };
      } catch (e) {
        resposta = { papel: "erro", texto: "Não consegui falar com o tira-dúvidas. Confira a internet e tente de novo." };
      } finally {
        ocupado = false; $ir.disabled = false;
      }
    }
    espera.remove();
    conversa.push(resposta);
    guardar();
    $msgs.append(bolha(resposta));
    $msgs.scrollTop = $msgs.scrollHeight;
  }

  /* ---------- Abrir, fechar, digitar ---------- */
  function abrir() {
    win.hidden = false; fab.hidden = true; fab.setAttribute("aria-expanded", "true");
    atualizarContexto(); desenharConversa(); $q.focus();
  }
  function fechar() {
    win.hidden = true; fab.hidden = false; fab.setAttribute("aria-expanded", "false"); fab.focus();
  }
  function ajustarAltura() { $q.style.height = "auto"; $q.style.height = Math.min($q.scrollHeight, 120) + "px"; }

  fab.addEventListener("click", abrir);
  $("ia-fechar").addEventListener("click", fechar);
  $("ia-limpar").addEventListener("click", () => { conversa = []; guardar(); desenharConversa(); atualizarContexto(); $q.focus(); });
  win.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  $("ia-form").addEventListener("submit", (e) => { e.preventDefault(); enviar($q.value); });
  $q.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviar($q.value); } });
  $q.addEventListener("input", ajustarAltura);
  $sug.addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (b) enviar(b.dataset.q); });

  // Quando troca de aba, de ninja ou muda o plano, a faixa de cima e a bolinha se atualizam.
  const atualizar = () => { if (!win.hidden) atualizarContexto(); else atualizarBolinha(resumoNinja()); };
  window.addEventListener("hashchange", () => setTimeout(atualizar, 0));
  const desenharPlanejador = renderBuild;
  renderBuild = function () { desenharPlanejador.apply(this, arguments); atualizar(); };
  if (typeof renderDetail === "function") {
    const desenharFicha = renderDetail;
    renderDetail = function () { desenharFicha.apply(this, arguments); atualizar(); };
  }
  atualizar();
})();
