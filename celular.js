/* ===== Trazer a ficha do fórum pelo celular =====
   No computador, o favorito abre o hub em outra janela e manda a ficha por mensagem.
   No celular isso falha (o navegador bloqueia a janela nova ou "congela" a aba de trás).
   Então aqui a ficha viaja dentro do próprio link, na mesma aba:
     fórum -> o favorito lê o texto -> espreme -> abre o hub em  .../hub-shinobi/#ficha=<texto espremido>
   O que vem depois do "#" fica só no aparelho: o navegador não manda essa parte para nenhum servidor.
   Usa HUB_URL, unpackCode, copyText, importFromForum etc. do app.js. */

const FICHA_FORUM = FORUM_ORIGIN + "/ficha";
const EH_IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
// "coarse" = a pessoa usa o dedo, não o mouse
const NO_CELULAR = matchMedia("(pointer: coarse)").matches;
let celLida = false; // a ficha acabou de chegar? Então o passo a passo já pode ficar fechado.

/* Este código roda dentro da página do fórum, quando a pessoa toca no favorito.
   Ele abre as caixinhas fechadas (texto escondido não é lido), lê tudo e fecha de novo.
   "z" = comprimido, "j" = sem comprimir (celular antigo): é o mesmo formato do link de build. */
const CEL_SCRIPT = `(async()=>{if(!/(^|\\.)dattebayo\\.ninja$/.test(location.hostname)){alert("Abra a sua ficha no dattebayo.ninja e toque no favorito de novo.");return}const D=[...document.querySelectorAll("details")].filter(d=>!d.open);D.forEach(d=>d.open=true);const t=document.body.innerText.slice(0,60000);D.forEach(d=>d.open=false);if(t.replace(/\\s+/g,"").length<300){alert("A ficha ainda não carregou. Espere um pouco e tente de novo.");return}let b=new TextEncoder().encode(JSON.stringify({v:1,texto:t})),c="j";try{b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());c="z"}catch(e){}let s="";b.forEach(x=>s+=String.fromCharCode(x));location.href=${JSON.stringify(HUB_URL)}+"#ficha="+c+btoa(s).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"")})()`;
const CEL_FAVORITO = "javascript:" + encodeURIComponent(CEL_SCRIPT);

/* O quadro com o passo a passo, dentro de "Importar da ficha do fórum" */
function celCaixa() {
  const link = `<a href="${FICHA_FORUM}" target="_blank" rel="noopener">a sua ficha no fórum</a>`;
  const android = `<ol class="cel-passos">
      <li>Toque em <b>Copiar código</b>, aqui em cima.</li>
      <li>No Chrome, toque em <b>⋮</b> e depois na <b>estrela ☆</b>. Isso guarda esta página nos favoritos.</li>
      <li>Toque em <b>⋮ → Favoritos</b>, ache o que você guardou, toque no <b>⋮</b> dele e em <b>Editar</b>.</li>
      <li>Troque o nome para <b>Ler ficha</b>. Apague o endereço (URL), cole o código no lugar e volte.</li>
    </ol>
    <p><b>Para usar, sempre que quiser:</b> abra ${link}, toque na barra de endereço, escreva <b>Ler ficha</b> e toque na sugestão com a estrela. Pela lista de favoritos do Chrome não funciona: tem que ser pela barra de endereço.</p>`;
  const iphone = `<ol class="cel-passos">
      <li>Toque em <b>Copiar código</b>, aqui em cima.</li>
      <li>No Safari, toque em <b>Compartilhar</b> (o quadrado com a seta; pode estar dentro de <b>•••</b>) e em <b>Adicionar aos Favoritos</b>. Ponha o nome <b>Ler ficha</b> e salve.</li>
      <li>Abra os <b>Favoritos</b> do Safari, toque em <b>Editar</b> e depois em <b>Ler ficha</b>.</li>
      <li>Apague o endereço, cole o código no lugar e salve.</li>
    </ol>
    <p><b>Para usar, sempre que quiser:</b> abra ${link}, abra os Favoritos e toque em <b>Ler ficha</b>.</p>`;
  const bloco = (nome, passos, aberto) => `<details class="cel-ap" ${aberto ? "open" : ""}><summary>${nome}</summary>${passos}</details>`;
  const lista = [bloco("Android (Chrome)", android, !EH_IPHONE), bloco("iPhone (Safari)", iphone, EH_IPHONE)];
  return `<details class="box" id="imp-cel" ${NO_CELULAR && !celLida ? "open" : ""}><summary>Pelo celular</summary>
    <div class="stack tight">
      <p><b>Jeito completo:</b> você prepara um favorito uma vez só. Depois, é um toque e a ficha vem inteira.</p>
      <div class="row"><button type="button" class="btn primary" id="cel-copiar">Copiar código</button><span class="note" id="cel-msg" role="status"></span></div>
      ${(EH_IPHONE ? lista.reverse() : lista).join("")}
      <p><b>Jeito sem preparar nada:</b> abra ${link}, toque nas caixinhas fechadas das habilidades para abrir, segure o dedo num texto, escolha <b>Selecionar tudo</b> e <b>Copiar</b>. Volte aqui e toque em <b>Colar ficha copiada</b>. Caixinha fechada não é copiada, e as técnicas dela ficam de fora.</p>
    </div></details>`;
}

/* Liga os botões. "raiz" é o editor da ficha; o app.js chama isto depois de desenhar. */
function celLigar(raiz) {
  const copiar = raiz.querySelector("#cel-copiar");
  if (copiar) copiar.onclick = async () => {
    const ok = await copyText(CEL_FAVORITO);
    raiz.querySelector("#cel-msg").textContent = ok ? "Código copiado. Siga o passo 2." : "Não deu para copiar. Abra o hub no Chrome ou no Safari e tente de novo.";
  };
  const colar = raiz.querySelector("#imp-paste");
  if (colar) colar.onclick = async () => {
    let t = "";
    try { t = await navigator.clipboard.readText(); }
    catch (e) { $("imp-msg").textContent = "O navegador não deixou colar sozinho. Segure o dedo na caixa de texto, toque em Colar e depois em Ler texto."; return; }
    if (!t.trim()) { $("imp-msg").textContent = "Não tem nada copiado ainda. Copie a página da ficha primeiro."; return; }
    $("imp-text").value = t; favoritoVelho = false; $("imp-read").click();
  };
}

/* Quando o hub abre com #ficha=..., lê a ficha e abre o editor já preenchido. */
async function abrirFichaDoLink() {
  const m = location.hash.match(/^#ficha=(.+)$/); if (!m) return;
  history.replaceState(null, "", "#personagens"); // tira a ficha da barra de endereço
  try {
    const d = await unpackCode(m[1]);
    if (!d || typeof d.texto !== "string" || !d.texto.trim()) throw new Error("vazio");
    favoritoVelho = false; celLida = true;
    importFromForum(d.texto.slice(0, 60000));
    $("detail").scrollIntoView(); // no celular a ficha fica bem embaixo do menu: leva a pessoa direto até ela
  } catch (e) { setStatus("A ficha chegou incompleta. Volte ao fórum e toque no favorito de novo.", true); }
}
addEventListener("hashchange", abrirFichaDoLink);
abrirFichaDoLink();
