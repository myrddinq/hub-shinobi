/* Jutsus extras: técnicas que não precisam de habilidade base (jutsus-extras.json).
   No resto do Hub elas são técnicas comuns: entram na mesma lista (JDB) das outras.
   Aqui fica só o que é próprio delas: grupo, vagas, descrição e as que todo ninja já tem.
   Para atualizar a lista: node ferramentas/extrair-extras.js
   Usa coisas do app.js: nkey, esc, JDB, JMAP, JREQ, R, fetch dos dados ... */
const XDB = new Map(); // nome sem acento → { l: linha igual à do jutsus.json, g: grupo, r: requisitos, rt, d: descrição, e: especial }
let XLIDO = "";

/* Chamado pelo loadJDB: devolve as linhas para juntar às outras técnicas */
async function carregaExtras() {
  try {
    const d = await (await fetch("jutsus-extras.json", { cache: "no-cache" })).json();
    XLIDO = d.lido;
    d.j.forEach(x => { const k = nkey(x.l[0]); XDB.set(k, x); if (x.r) JREQ.set(k, x.r); });
    return d.j.map(x => x.l);
  } catch (e) { return []; } // sem este arquivo, o Hub continua com as outras técnicas
}
const xDe = nome => XDB.get(nkey(nome));
const xBasico = nome => xDe(nome)?.g === "Básicos";                       // todo ninja já tem
const xGastaVaga = nome => { const x = xDe(nome); return !!x && x.g !== "Básicos" && x.g !== "Habilidade geral"; };

/* Vagas de jutsu extra que vêm do atributo Selos de Mão (e do talento Mestre em Selos) */
function xVagas(X) {
  const sel = X.attrs.sel | 0, usa = [...X.ownJ, ...X.planJ].filter(xGastaVaga).length;
  return { usa, tem: R.selX[Math.max(0, Math.min(5, sel))] + (sel >= 6 && X.hasT("Mestre em Selos") ? 5 : 0) };
}

/* Filtro da aba Jutsus: "__x" = todos os extras, "__x:Básicos" = só um grupo */
const xFiltra = f => r => { const x = xDe(r[0]); return !!x && (f === "__x" || f === "__x:" + x.g); };
function xOpcoes(sel) {
  if (!XDB.size) return "";
  const n = {}; XDB.forEach(x => n[x.g] = (n[x.g] || 0) + 1);
  const op = (v, t) => `<option value="${esc(v)}"${sel === v ? " selected" : ""}>${esc(t)}</option>`;
  return `<optgroup label="Sem habilidade base">${op("__x", `Todos os jutsus extras (${XDB.size})`)}${Object.keys(n).map(g => op("__x:" + g, `${g} (${n[g]})`)).join("")}</optgroup>`;
}
function xAviso(X) {
  const v = xVagas(X);
  return `<p class="note"><b>Vagas de jutsu extra: ${v.usa} usada${v.usa === 1 ? "" : "s"}, ${v.tem} pelos Selos de Mão.</b> Habilidades, recompensas de evento e outros efeitos podem dar mais vagas; essas o hub não conta. Os básicos todo ninja já tem e não gastam vaga. Lista copiada de <a href="https://dattebayo.ninja/regras/jutsus-extras" target="_blank" rel="noopener">Jutsus Extras</a> em ${esc(XLIDO.split("-").reverse().join("/"))}.</p>`;
}

/* Detalhe de um jutsu extra aberto na lista */
const xRotulo = x => x.g === "Habilidade geral" ? "Habilidade geral (ocupa vaga de jutsu)" : x.g === "Básicos" ? "Jutsu extra básico" : "Jutsu extra";
const X_CLASSE = { O: "Ofensivo", D: "Defensivo", S: "Suplementar" };
function xDetalhe(x) {
  const l = x.l, info = [[...l[3]].map(c => X_CLASSE[c]).join(", "), [...l[4]].map(a => RNG[a]).join(", "), l[8] && "Selos: " + l[8]].filter(Boolean);
  return `${l[1] === "?" ? `<div class="callout">A cópia das regras não traz o rank desta técnica. Confira no fórum: a conta abaixo usa Rank C.</div>` : ""}
    ${info.length ? `<p class="note">${esc(info.join(" · "))}</p>` : ""}
    <div class="txt"><h3>Descrição</h3><p>${esc(x.d)}</p></div>${x.e ? `<div class="txt"><h3>Especial</h3><p>${esc(x.e)}</p></div>` : ""}`;
}
