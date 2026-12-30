/* ===== Tabelas das regras (dattebayo.ninja/regras, lidas em 07/11/2026) ===== */
const R={
  ranks:["E","D","C","B","A","S","S+","—D","—C","—B"],
  cost:{E:0,D:10,C:40,B:80,A:200,S:400,"S+":600,"—D":12,"—C":50,"—B":100},
  poder:{E:0,D:30,C:100,B:200,A:400,S:800,"S+":1200,"—D":30,"—C":100,"—B":200},
  genCost:{E:0,D:30,C:60,B:100,A:200,S:300,"S+":400,"—D":50,"—C":80,"—B":140},
  genDmg:{E:0,D:0,C:100,B:200,A:300,S:400,"S+":Infinity,"—D":0,"—C":100,"—B":200},
  pts:{E:0,D:1,C:2,B:3,A:4,S:5,"S+":6,"—D":1,"—C":2,"—B":3},
  order:{E:0,D:1,"—D":1,C:2,"—C":2,B:3,"—B":3,A:4,S:5,"S+":6},
  bplus:r=>["B","A","S","S+","—B"].includes(r),
  ninF:[0,0,50,100,150,200], ninV:[0,12,16,20,24,28], ninVA:[0,4,8,12,16,20],
  taiF:[0,0,20,50,100,150],
  genF:[0,0,20,40,80,100], genP:[0,0,1,1,2,2],
  intG:[0,0,1,1,2,2], intE:[1,1,2,2,3,4],
  forD:[0,10,20,30,40,50], forR:[-10,0,10,20,30,40], forA:[5,8,10,12,14,16], forS:[5,6,7,8,10,14],
  velG:[2,2,3,3,4,4], velT:[0,0,1,1,2,2], velM:[8,10,12,14,16,18],
  staB:[0,0,75,150,250,400], staST:[0,3,4,5,6,7], grcB:[0,0,100,200,400,600],
  selN:[0,0,1,1,2,2], selS:[2,4,6,8,10,12], selX:[0,1,2,3,4,5],
  explos:{P:{g:1,d:20,n:"pequena (0-5 m)"},M:{g:2,d:40,n:"média (5-10 m)"},G:{g:3,d:80,n:"grande (10 m+)"}}
};
const TIPOS=["Ninjutsu","Taijutsu","Genjutsu","Nintaijutsu","Bukijutsu","Shurikenjutsu","Fūinjutsu","Juinjutsu","Kekkaijutsu","Kuchiyose","Bunshinjutsu","Transformação","Outro"];
const TAI_LIKE=new Set(["Taijutsu","Bukijutsu","Shurikenjutsu"]);
const PHYS=new Set(["Taijutsu","Bukijutsu","Shurikenjutsu","Nintaijutsu"]);
const ELEM=["—","Katon","Fūton","Raiton","Doton","Suiton","Kekkei Genkai","Outro"];
const CLASSES=["Ofensivo","Defensivo","Suplementar"];
const ATTRS=[["nin","Ninjutsu"],["tai","Taijutsu"],["gen","Genjutsu"],["int","Inteligência"],["for","Força"],["vel","Velocidade"],["sta","Stamina"],["sel","Selos de Mão"]];
const SECS=[["katon","Katon","queimaduras +5/pt"],["futon","Fūton","sangramento +2/turno/pt"],["raiton","Raiton","ofensivas +10/pt"],["doton","Doton","defensivas +10/pt"],["suiton","Suiton","+5/pt com água externa"],["combate","Combate","golpes e taijutsu +5/pt"],["bukijutsu","Bukijutsu","ignora 3 de resist./pt"],["shuriken","Shurikenjutsu","+1 m de arremesso/pt"],["nagashi","Nagashi","nagashi +2/pt"],["yin","Yin","−2% custo yin/pt"],["yang","Yang","−2% custo yang/pt"],["fuin","Fūinjutsu","+1 potência a cada 5"],["kekkai","Kekkaijutsu","barreiras +15/pt"],["kanchi","Kanchi","+100 m de detecção/pt"]];
const TAL=[
 ["Criação e corpo",[["grc","Grande Reserva de Chakra"],["gv","Grande Vitalidade"],["prodigio","Prodígio"],["instinto","Instinto Superior"],["calmo","Calmo"],["anatomista","Anatomista"]]],
 ["Combate",[["nagashi","Chakra Nagashi"],["kenjutsu","Perito em Kenjutsu"],["mestreArmas","Mestre das Armas"],["bomFaz","Bom no que faz"],["equilibrado","Perfeitamente Equilibrado"],["rival","Rival"],["amor","Amor"],["sakki","Sakki"],["demonio","Demônio"]]],
 ["Maestrias (atributo 6)",[["mNin","Mestre em Ninjutsu"],["mTai","Mestre em Taijutsu"],["mGen","Mestre em Genjutsu"],["genio","Gênio"],["musculos","Músculos de Aço"],["rapido","Rápido"],["vitalidade","Vitalidade Lendária"],["mSelos","Mestre em Selos"]]],
 ["Desvantagens",[["arrogante","Arrogante"],["impaciente","Impaciente"],["ansioso","Ansioso"],["desatento","Desatento"],["assustado","Assustado"],["misericordioso","Misericordioso"],["egocentrico","Egocêntrico"],["subnutrido","Subnutrido"],["enfermo","Enfermo"],["cicatriz","Cicatriz"]]]
];
const MAESTRIA={nin:"mNin",tai:"mTai",gen:"mGen",int:"genio",for:"musculos",vel:"rapido",sta:"vitalidade",sel:"mSelos"};

const c5=n=>Math.max(0,Math.min(5,n|0));
const fmt=n=>(n==null||Number.isNaN(n)?"—":n===Infinity?"∞":Math.round(n).toLocaleString("pt-BR"));
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=v=>v===""||v==null?0:+v||0;

/* Regras de atributos do fórum: soma até 34, só dois entre Nin/Tai/Gen no 5 e só um atributo no 6 */
const ATTR_MAX_SUM=34;
function attrRules(a){
  const v=k=>(a&&a[k])|0, msgs=[];
  const soma=ATTRS.reduce((t,[k])=>t+v(k),0);
  if(soma>ATTR_MAX_SUM) msgs.push(`A soma dos atributos está em ${soma}, mas o máximo é ${ATTR_MAX_SUM} (sobram ${soma-ATTR_MAX_SUM}).`);
  const cinco=[["nin","Ninjutsu"],["tai","Taijutsu"],["gen","Genjutsu"]].filter(([k])=>v(k)>=5).map(([,n])=>n);
  if(cinco.length>2) msgs.push(`Só dois entre Ninjutsu, Taijutsu e Genjutsu podem chegar a 5 (agora: ${cinco.join(", ")}).`);
  const seis=ATTRS.filter(([k])=>v(k)>=6).map(([,n])=>n);
  if(seis.length>1) msgs.push(`Só um atributo pode chegar a 6 (agora: ${seis.join(", ")}).`);
  return {soma,msgs};
}

/* Normaliza fichas antigas */
function norm(p){
  const q={...p}; q.attrs={nin:0,tai:0,gen:0,int:0,for:0,vel:0,sta:1,sel:0,...(p.attrs||{})};
  q.tal={...(p.tal||{})}; if(p.grc) q.tal.grc=true; if(p.gv) q.tal.gv=true;
  q.sec={...(p.sec||{})}; if(p.katon&&!q.sec.katon) q.sec.katon=+p.katon;
  q.tecnicas=p.tecnicas||[]; q.habilidades=p.habilidades||[]; q.armas=p.armas||[];
  q.sobrepeso=num(p.sobrepeso); q.bracos=num(p.bracos); q.pernas=num(p.pernas);
  q.hbCount=num(p.hbCount)||""; if(Array.isArray(p.hbs)&&q.hbCount===p.hbs.length) q.hbCount=hbVagas(p.hbs.map(nkey),p.evo)||""; // evolução não gasta vaga nova (evolucoes.js)
  q.peric=p.peric===""||p.peric==null?10:+p.peric;
  return q;
}

/* ===== Derivados da ficha ===== */
function derive(p0,cond){
  const p=norm(p0), a=p.attrs, T=p.tal, S=p.sec; cond=cond||{};
  const g=k=>a[k]|0, over=k=>Math.max(0,g(k)-5);
  const d={warn:[]};
  d.warn.push(...attrRules(a).msgs);
  ATTRS.forEach(([k,n])=>{ if(g(k)>5 && !T[MAESTRIA[k]]) d.warn.push(`${n} 6 exige a maestria ${TAL[2][1].find(x=>x[0]===MAESTRIA[k])[1]}.`); });
  // Força efetiva (Subnutrido, ferimentos, cansaço)
  let fPen=(cond.pen||0); let vPen=(cond.pen||0);
  let F=Math.max(0,g("for")-(T.subnutrido?1:0)-fPen), V=Math.max(0,g("vel")-vPen);
  if(cond.pen){ if(g("for")>0) F=Math.max(1,F); if(g("vel")>0) V=Math.max(1,V); }
  d.F=F; d.V=V;
  if(T.musculos&&F>=6){ d.forD=15*F; d.forR=15*(F-1); } else { d.forD=R.forD[c5(F)]+10*Math.max(0,F-5); d.forR=R.forR[c5(F)]+10*Math.max(0,F-5); }
  if(T.subnutrido){ d.forD-=6; d.forR-=6; }
  d.arr=R.forA[c5(F)]+2*Math.max(0,F-5)+(T.musculos?0:0)+num(S.shuriken); d.salto=R.forS[c5(F)]+4*Math.max(0,F-5);
  d.ninF=R.ninF[c5(g("nin"))]; d.ninV=R.ninV[c5(g("nin"))]; d.ninVA=R.ninVA[c5(g("nin"))];
  d.taiF=R.taiF[c5(g("tai"))]; d.genF=R.genF[c5(g("gen"))]; d.genP=R.genP[c5(g("gen"))];
  d.golpes=V>5?5:R.velG[c5(V)]; d.golpes=Math.max(1,d.golpes-p.bracos);
  d.taiX=R.velT[c5(V)]+2*Math.max(0,V-5);
  const movLv=Math.max(0,V-p.sobrepeso); d.mov=R.velM[c5(movLv)]+2*Math.max(0,movLv-5);
  if(p.pernas>0){ d.mov=Math.ceil(d.mov/2); d.salto=Math.ceil(d.salto/2); }
  d.ninX=R.selN[c5(g("sel"))]; d.selos=R.selS[c5(g("sel"))]; d.tecX=R.selX[c5(g("sel"))]+(T.mSelos&&g("sel")>=6?5:0);
  d.genX=R.intG[c5(g("int"))]; d.estr=R.intE[c5(g("int"))];
  const sta=Math.max(1,c5(g("sta"))); const staHP=Math.max(1,sta-(T.enfermo?1:0));
  d.stMax=R.staST[sta]+(T.vitalidade&&g("sta")>=6?2:0);
  d.hpRef=200+(T.gv?100+R.grcB[staHP]:R.staB[staHP])+(T.vitalidade&&g("sta")>=6?200:0);
  d.chRef=200+(T.grc?100+R.grcB[sta]:R.staB[sta])+(T.vitalidade&&g("sta")>=6?200:0);
  d.hp=num(p.hpMax)||d.hpRef; d.ch=num(p.chMax)||d.chRef;
  const hab=p.habilidades.filter(h=>cond.habOn?cond.habOn.includes(h.nome):true);
  const perB=Math.max(0,...hab.map(h=>num(h.percep))), aptB=(T.mTai&&g("tai")>=6?1:0)+Math.max(0,...hab.map(h=>num(h.apt)));
  d.percep=V+perB; d.apt=g("tai")+aptB;
  // Instinto Superior "não se acumula com efeitos semelhantes" (dōjutsu, Mestre em Taijutsu): vale só o maior bônus
  d.aptDef=g("tai")+Math.max(aptB,T.instinto?1:0); d.percepDef=V+Math.max(perB,T.instinto?1:0);
  d.someDe=T.rapido&&V>=6?"0-10 m":"0-5 m";
  d.maxGen=Math.max(-1,...p.tecnicas.filter(t=>t.tipo==="Genjutsu").map(t=>R.order[t.rank]));
  if(p.bracos>=1 && !T.prodigio) d.warn.push("Sem um braço, não faz selos de mão (só o selo de combate), a não ser com Prodígio.");
  if(p.bracos>=2) d.warn.push("Sem os dois braços: não usa ninjutsu nem genjutsu que dependam de selos.");
  return d;
}

/* ===== Uma técnica calculada ===== */
function tech(p0,t,d,opt){
  const p=norm(p0), a=p.attrs, T=p.tal, S=p.sec; d=d||derive(p); opt=opt||{};
  const r=t.rank||"C", tipo=t.tipo||"Ninjutsu", elem=t.elem||"—", classe=t.classe||"Ofensivo";
  const gen=tipo==="Genjutsu";
  let custo=gen?R.genCost[r]:R.cost[r]; const cParts=[`base ${custo}`];
  if(TAI_LIKE.has(tipo)){custo=Math.max(0,custo-20);cParts.push("taijutsu −20");}
  if(tipo==="Nintaijutsu"){custo+=20;cParts.push("nintaijutsu +20");}
  if(tipo==="Fūinjutsu"&&R.order[r]>=2){custo*=2;cParts.push("fūinjutsu ×2");}
  if(tipo==="Juinjutsu"){custo*=2;cParts.push("juinjutsu ×2");}
  // Yin/Yang
  let nat=t.natureza||"auto";
  if(nat==="auto") nat=gen?"yin":(!TAI_LIKE.has(tipo)&&(elem==="—"||!["Katon","Fūton","Raiton","Doton","Suiton"].includes(elem)))?"yang":"nenhuma";
  const per=(T.equilibrado&&num(S.yin)===num(S.yang)&&num(S.yin)>0)?2.5:2;
  const yy=nat==="yin"?num(S.yin):nat==="yang"?num(S.yang):0;
  let pct=yy*per;
  if(T.bomFaz&&num(p.hbCount)===4&&!t.extra){pct+=10;}
  if(pct){custo=custo*(1-pct/100);cParts.push(`−${pct}%`);}
  if(t.assinatura){custo=Math.max(0,custo-40);cParts.push("assinatura −40");}
  custo=Math.ceil(custo);
  if(t.custo!==""&&t.custo!=null){custo=+t.custo;cParts.length=0;cParts.push("manual");}
  const manut=R.bplus(r)&&!gen?((T.mNin&&a.nin>=6&&!TAI_LIKE.has(tipo))?0:Math.ceil(custo*0.2)):0;
  // Poder
  let poder, parts=[];
  if(gen){ poder=R.genDmg[r]; parts.push(`dano psicológico ${fmt(poder)}`); if(d.genF&&poder&&poder!==Infinity){poder+=d.genF;parts.push(`Genjutsu +${d.genF}`);} }
  else {
    poder=R.poder[r]; parts.push(`base ${poder}`);
    if(TAI_LIKE.has(tipo)){ if(d.taiF){poder+=d.taiF;parts.push(`Taijutsu ${a.tai|0}: +${d.taiF}`);} if(d.forD){poder+=d.forD;parts.push(`Força ${d.forD>0?"+":""}${d.forD}`);} if(num(S.combate)){poder+=5*num(S.combate);parts.push(`Combate +${5*num(S.combate)}`);} }
    else if(tipo==="Nintaijutsu"){ if(d.ninF){poder+=d.ninF;parts.push(`Ninjutsu ${a.nin|0}: +${d.ninF}`);} if(d.forD){poder+=d.forD;parts.push(`Força +${d.forD}`);} if(num(S.combate)){poder+=5*num(S.combate);parts.push(`Combate +${5*num(S.combate)}`);} }
    else { if(d.ninF){poder+=d.ninF;parts.push(`Ninjutsu ${a.nin|0}: +${d.ninF}`);} }
    if(elem==="Raiton"&&classe==="Ofensivo"&&num(S.raiton)){poder+=10*num(S.raiton);parts.push(`Raiton +${10*num(S.raiton)}`);}
    if(elem==="Doton"&&classe==="Defensivo"&&num(S.doton)){poder+=10*num(S.doton);parts.push(`Doton +${10*num(S.doton)}`);}
    if(tipo==="Kekkaijutsu"&&classe==="Defensivo"&&num(S.kekkai)){poder+=15*num(S.kekkai);parts.push(`Kekkaijutsu +${15*num(S.kekkai)}`);}
    if(elem==="Suiton"&&opt.agua&&num(S.suiton)){poder+=5*num(S.suiton);parts.push(`Suiton (água) +${5*num(S.suiton)}`);}
    if(num(t.arma)){poder+=num(t.arma);parts.push(`arma +${num(t.arma)}`);}
  }
  if(num(t.bonus)){poder+=num(t.bonus);parts.push(`extra ${num(t.bonus)>0?"+":""}${num(t.bonus)}`);}
  if(t.poder!==""&&t.poder!=null){poder=+t.poder;parts=["valor manual"];}
  // Potência de ataque
  let atk, atkN;
  if(gen){ atk=(a.gen|0)+d.genP+(T.mGen&&a.gen>=6?1:0); atkN=`Genjutsu ${a.gen|0}${d.genP?` +${d.genP}`:""}${T.mGen&&a.gen>=6?" +1 (Mestre)":""}`; }
  else if(TAI_LIKE.has(tipo)){ atk=(a.tai|0)+R.pts[r]; atkN=`Taijutsu ${a.tai|0} + rank ${R.pts[r]}`; }
  else if(tipo==="Nintaijutsu"){ const b=Math.max(a.nin|0,a.tai|0); atk=b+R.pts[r]; atkN=`Nin/Tai ${b} + rank ${R.pts[r]}`; }
  else { atk=(a.nin|0)+R.pts[r]; atkN=`Ninjutsu ${a.nin|0} + rank ${R.pts[r]}`; }
  if(T.bomFaz&&num(p.hbCount)===3&&!t.extra){atk+=1;atkN+=" +1 (Bom no que faz)";}
  if((tipo==="Fūinjutsu"||tipo==="Juinjutsu")&&num(S.fuin)>=5){const b=Math.floor(num(S.fuin)/5);atk+=b;atkN+=` +${b} (Fūinjutsu)`;}
  const cat=gen?"gen":TAI_LIKE.has(tipo)?"tai":"nin";
  let pPos=2,pNeg=2;
  if(cat==="nin"&&T.mNin&&a.nin>=6){pPos=3;pNeg=1;}
  if(TAI_LIKE.has(tipo)&&T.musculos&&a.for>=6){pPos=4;}
  const grauF=elem==="Katon"||t.fogo?(["A","S","S+"].includes(r)?3:R.order[r]===3?2:1):0;
  return {...t,nome:t.nome||"Técnica",rank:r,tipo,elem,classe,custo,cParts,manut,poder,parts,atk,atkN,cat,pPos,pNeg,
    bplus:R.bplus(r),rankE:r==="E",low:["E","D","—D"].includes(r),gen,grauF,nat};
}

/* ===== Estado ===== */
let people=[], selId=null, editing=false, db=null, canWrite=true, local=false, SAMPLE=null, MCP=null;

/* ===== Database de técnicas do fórum (jutsus.json) ===== */
let DADOS=Promise.resolve(); // fica pronto quando jutsus.json e build.json chegam (veja boot)
let JDB=[]; const JMAP=new Map();
const nkey=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," ").trim();
const RNG={C:"Curto 0-5m",M:"Médio 5-10m",L:"Longo 10m+"};
function fromDB(r){ return {nome:r[0],...(xDe(r[0])?{extra:true}:{}),rank:R.ranks.includes(r[1])?r[1]:r[1]==="—"?"—C":"C",tipo:TIPOS.includes(r[2])?r[2]:"Ninjutsu",classe:{O:"Ofensivo",D:"Defensivo",S:"Suplementar"}[(r[3]||"O")[0]]||"Ofensivo",elem:r[5]==="KG"?"Kekkei Genkai":(ELEM.includes(r[5])?r[5]:"—"),alcance:[...new Set((r[4]||"").split(""))].map(x=>RNG[x]).filter(Boolean).join(" · "),natureza:r[6]==="y"?"yin":r[6]==="Y"?"yang":"auto"}; }
function jinfo(nome){ return JMAP.get(nkey(nome)); }
async function loadJDB(){
  try{ const r=await fetch("jutsus.json",{cache:"no-cache"}); const d=await r.json(); JDB=(Array.isArray(d.j)?d.j:[]).concat(await carregaExtras()); JDB.forEach(x=>JMAP.set(nkey(x[0]),x)); JH.clear(); if(!$("view-build").hidden) renderBuild(); if(!$("view-clas").hidden&&typeof renderClas==="function") renderClas(); if(!$("view-npc").hidden&&typeof renderNPC==="function") renderNPC();
    $("jdb-list").innerHTML=JDB.map(x=>`<option value="${esc(x[0])}">${esc(x[1]+" · "+x[2]+" · "+(x[7]||"Jutsu extra"))}</option>`).join("");
    if(!editing&&selId) renderDetail(); const m=$("ed-jmsg"); if(m) m.textContent=`${JDB.length} técnicas do fórum disponíveis.`;
  }catch(e){ JDB=[]; }
}

/* ===== Importar ficha do fórum ===== */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ALL_TAL=TAL.flatMap(([,l])=>l);
function importPrompt(text){
  return `Você vai ler a ficha de um personagem do fórum Dattebayo! RPG (universo Naruto) e devolver os dados para uma calculadora.
Responda só com UM objeto JSON, sem texto fora dele, neste formato (omita o que a ficha não disser; nunca invente):
{"nome":"","jogador":"","cla":"","graduacao":"","hpMax":0,"chMax":0,"peric":10,"hbCount":0,
"attrs":{"nin":0,"tai":0,"gen":0,"int":0,"for":0,"vel":0,"sta":1,"sel":0},
"sec":{${SECS.map(([k,n])=>`"${k}":0`).join(",")}},
"tal":{"chave":true},
"tecnicas":[{"nome":"","rank":"C","tipo":"Ninjutsu","classe":"Ofensivo","elem":"—","alcance":""}],
"habilidades":[{"nome":"","ativ":0,"turno":0,"percep":0,"apt":0}],
"armas":[{"nome":"","dano":0,"tipo":"cortante"}]}
Regras:
- attrs: Ninjutsu=nin, Taijutsu=tai, Genjutsu=gen, Inteligência=int, Força=for, Velocidade=vel, Stamina=sta, Selos de Mão=sel (0 a 6).
- sec (atributos secundários): ${SECS.map(([k,n])=>`${n}=${k}`).join(", ")}.
- tal: marque true só vantagens/desvantagens que aparecem na ficha, usando estas chaves: ${ALL_TAL.map(([k,n])=>`${n}=${k}`).join(", ")}. Ignore as que não estão na lista.
- hbCount: quantas habilidades base a ficha lista.
- tecnicas: cada jutsu da ficha. rank é um de ${R.ranks.join(", ")} (Rank — vira "—C" se não disser). tipo é um de ${TIPOS.join(", ")}. classe é um de ${CLASSES.join(", ")}. elem é um de ${ELEM.join(", ")}.
- habilidades: dōjutsu, modos e transformações com custo de chakra (ex.: Sharingan 1 tomoe = ativ 20, turno 20, percep 4).
- hpMax/chMax: só se a ficha mostrar os valores máximos de HP e Chakra.

Ficha:
"""
${text.slice(0,30000)}
"""`;
}
function heuristic(text){
  const o={attrs:{},tal:{},sec:{}};
  // Formato da página /ficha do Dattebayo!: "FICHA DE PERSONAGEM" > nome > vila > graduação > clã
  const head=text.match(/FICHA DE PERSONAGEM\s*\n+\s*(.+)\n+\s*(.+)\n+\s*(.+)\n+\s*(.+)/i);
  if(head){ o.nome=head[1].trim().slice(0,80); if(/genin|ch[uū]nin|j[oō]nin|kage|estudante/i.test(head[3])) o.graduacao=head[3].trim(); if(!/ativa|periculosidade/i.test(head[4])) o.cla=head[4].trim().slice(0,40); }
  else if(/Identifica[cç][aã]o\s*\n/i.test(text)){ const id=text.match(/Identifica[cç][aã]o\s*\n+\s*(.+)\n+\s*(.+)\n+\s*(.+)\n+\s*(.+)/i); if(id){ o.nome=id[1].trim().slice(0,80); if(/genin|ch[uū]nin|j[oō]nin|kage|estudante/i.test(id[3])) o.graduacao=id[3].trim(); if(!/ativa|periculosidade/i.test(id[4])) o.cla=id[4].trim().slice(0,40); } }
  else { const nm=text.match(/Nome\s*[:\-–]\s*(.+)/i); if(nm) o.nome=nm[1].trim().slice(0,80); const cl=text.match(/Cl[aã]\s*[:\-–]\s*(.+)/i); if(cl) o.cla=cl[1].trim().slice(0,40); }
  const per=text.match(/Periculosidade:?\s*(\d+)/i); if(per) o.peric=+per[1];
  // O fórum escreve milhar com ponto ("1.200"), então o ponto é tirado antes de virar número
  const mil=v=>+v.replace(/\./g,"");
  const hpm=text.match(/Vitalidade \(HP\)\s*\n\s*([\d.]+)/i); if(hpm) o.hpMax=mil(hpm[1]);
  const chm=text.match(/\n\s*Chakra\s*\n\s*([\d.]+)\s*\n\s*Base/i); if(chm) o.chMax=mil(chm[1]);
  const attrPart=(text.match(/Atributos Prim[aá]rios[\s\S]*?(?=Atributos Secund[aá]rios|$)/i)||[text])[0];
  ATTRS.forEach(([k,n])=>{const m=attrPart.match(new RegExp("(?:^|\\n)\\s*"+n.replace(/ /g,"\\s+")+"\\s*[:\\-–]?\\s*(\\d)","i"))||text.match(new RegExp(n.replace(/ /g,"\\s+")+"\\s*[:\\-–]?\\s*(\\d)","i")); if(m) o.attrs[k]=+m[1];});
  const secPart=(text.match(/Atributos Secund[aá]rios([\s\S]*?)(?=Vantagens e Desvantagens|$)/i)||[])[1]||"";
  SECS.forEach(([k,n])=>{const m=secPart.match(new RegExp(n+"\\s*\\n?\\s*(\\d+)\\s*/\\s*1[05]","i")); if(m&&+m[1]>0) o.sec[k]=+m[1];});
  // Talentos: na página do fórum, cada linha é lida com a origem (talentos.js). Em texto solto, procura só os nomes da calculadora.
  o.avisos=[];
  const lt=lerTalentos(text,BD?BD.t:[]);
  if(lt){
    o.talOrig={};
    lt.itens.forEach(({t,orig})=>{ const peso=/^sobrepeso-(\d)0kg/.exec(t.s), k=peso?"sobrepeso":TALK.get(nkey(t.n))||t.s;
      if(peso) o.sobrepeso=+peso[1]; else o.tal[k]=true; if(orig) o.talOrig[k]=orig; });
    o.avisos.push(...lt.desconhecidos);
  } else {
    const low=text.replace(/Amor e Rival[\s\S]*?(?=Vantagens|$)/i,"").toLowerCase();
    ALL_TAL.forEach(([k,n])=>{ if(low.includes(n.toLowerCase())) o.tal[k]=true; });
  }
  // Habilidades base e técnicas
  const lh=lerHabilidades(text,BD?BD.h.map(h=>h.n):[],n=>JMAP.has(nkey(n)));
  let found;
  if(lh){
    if(lh.hbs.length){ o.hbCount=hbVagas(lh.hbs.map(nkey)); o.hbs=lh.hbs; }
    if(lh.tomoe) o.habilidades=[{nome:`Sharingan (${lh.tomoe} tomoe)`,ativ:20,turno:20,percep:lh.tomoe>1?5:4,apt:lh.tomoe>2?1:0}];
    const linhas=new Set(lh.linhas.map(nkey)); found=JDB.filter(r=>linhas.has(nkey(r[0])));
    if(JDB.length) o.avisos.push(...lh.desconhecidas);
  } else { const tudo=nkey(text); found=JDB.filter(r=>r[0].length>4&&tudo.includes(nkey(r[0]))); }
  if(found.length) o.tecnicas=found.map(fromDB);
  return o;
}
// Chaves de talento válidas: as da calculadora (ex.: "calmo") e os endereços do catálogo (ex.: "pericia-elemental-katon")
const talChaves=x=>Object.keys(x).filter(k=>ALL_TAL.some(([a])=>a===k)||/^[a-z0-9]+(-[a-z0-9]+)*$/.test(k)&&k.length<=80).slice(0,120);
function sanitize(o){
  const out={}; if(!o||typeof o!=="object") return out;
  ["nome","jogador","cla","graduacao"].forEach(k=>{ if(typeof o[k]==="string"&&o[k].trim()) out[k]=o[k].trim().slice(0,80); });
  ["hpMax","chMax"].forEach(k=>{ const v=+o[k]; if(v>0) out[k]=Math.round(v); });
  if(+o.peric>=10) out.peric=Math.round(+o.peric); if(+o.hbCount>0) out.hbCount=Math.min(6,Math.round(+o.hbCount));
  if(o.attrs&&typeof o.attrs==="object"){ out.attrs={}; ATTRS.forEach(([k])=>{ const v=o.attrs[k]; if(v!==""&&v!=null&&!Number.isNaN(+v)) out.attrs[k]=Math.max(0,Math.min(6,Math.round(+v))); }); }
  if(o.sec&&typeof o.sec==="object"){ out.sec={}; SECS.forEach(([k])=>{ const v=+o.sec[k]; if(v>0) out.sec[k]=Math.min(15,Math.round(v)); }); }
  if(o.tal&&typeof o.tal==="object"){ out.tal={}; talChaves(o.tal).forEach(k=>{ if(o.tal[k]===true) out.tal[k]=true; }); }
  if(o.talOrig&&typeof o.talOrig==="object"){ out.talOrig={}; talChaves(o.talOrig).forEach(k=>{ if(Object.hasOwn(TAL_ORIG,o.talOrig[k])) out.talOrig[k]=o.talOrig[k]; }); }
  if(+o.sobrepeso>0) out.sobrepeso=Math.min(3,Math.round(+o.sobrepeso));
  const fixRank=r=>{r=String(r||"").trim().toUpperCase().replace(/^RANK\s*/,"").replace("-","—"); if(r==="—") r="—C"; return R.ranks.includes(r)?r:"C";};
  if(Array.isArray(o.tecnicas)) out.tecnicas=o.tecnicas.filter(t=>t&&t.nome).slice(0,80).map(t=>({nome:String(t.nome).slice(0,80),...(t.extra===true?{extra:true}:{}),rank:fixRank(t.rank),tipo:TIPOS.includes(t.tipo)?t.tipo:"Ninjutsu",classe:CLASSES.includes(t.classe)?t.classe:"Ofensivo",elem:ELEM.includes(t.elem)?t.elem:"—",alcance:String(t.alcance||"").slice(0,40)}));
  if(Array.isArray(o.habilidades)) out.habilidades=o.habilidades.filter(h=>h&&h.nome).slice(0,12).map(h=>({nome:String(h.nome).slice(0,60),ativ:Math.max(0,+h.ativ||0),turno:Math.max(0,+h.turno||0),percep:Math.max(0,+h.percep||0),apt:Math.max(0,+h.apt||0)}));
  if(Array.isArray(o.hbs)) out.hbs=o.hbs.filter(x=>typeof x==="string"&&x.trim()).slice(0,12).map(x=>x.trim().slice(0,60));
  if(Array.isArray(o.evo)) out.evo=o.evo.filter(x=>typeof x==="string").slice(0,10).map(x=>x.slice(0,60));
  if(Array.isArray(o.armas)) out.armas=o.armas.filter(w=>w&&w.nome).slice(0,20).map(w=>({nome:String(w.nome).slice(0,40),dano:Math.max(0,+w.dano||0),tipo:["cortante","contundente","explosivo"].includes(w.tipo)?w.tipo:"cortante"}));
  return out;
}
function mergeImport(draft,imp){
  ["nome","jogador","cla","graduacao","hpMax","chMax","peric","hbCount","sobrepeso"].forEach(k=>{ if(imp[k]!=null) draft[k]=imp[k]; });
  if(imp.attrs) draft.attrs={...(draft.attrs||{}),...imp.attrs};
  if(imp.sec) draft.sec={...(draft.sec||{}),...imp.sec};
  if(imp.tal) draft.tal={...(draft.tal||{}),...imp.tal};
  if(imp.talOrig) draft.talOrig={...(draft.talOrig||{}),...imp.talOrig};
  if(imp.hbs&&imp.hbs.length) draft.hbs=imp.hbs;
  // O Sharingan evoluiu? Tira o nível antigo para não ficar repetido
  const tomoe=h=>/^sharingan \(\d tomoe\)$/i.test(h.nome||""); if((imp.habilidades||[]).some(tomoe)) draft.habilidades=(draft.habilidades||[]).filter(h=>!tomoe(h));
  ["tecnicas","habilidades","armas"].forEach(k=>{ if(imp[k]&&imp[k].length){ const names=new Set(imp[k].map(x=>x.nome.toLowerCase())); draft[k]=(draft[k]||[]).filter(x=>!names.has(String(x.nome||"").toLowerCase())).concat(imp[k]); } });
  return draft;
}
function countImport(imp){ const n=Object.keys(imp.attrs||{}).length, t=Object.keys(imp.tal||{}).length+(imp.sobrepeso?1:0); return `${n} atributo(s), ${t} vantagem(ns)/desvantagem(ns), ${(imp.hbs||[]).length} habilidade(s) base, ${(imp.tecnicas||[]).length} técnica(s), ${(imp.habilidades||[]).length} habilidade(s) com custo, ${(imp.armas||[]).length} arma(s)`; }
async function parseSheet(text,onMsg){
  onMsg("Lendo a ficha…"); await DADOS; // sem o catálogo do fórum, os talentos e as técnicas não seriam reconhecidos
  if(BD&&BD.erro) throw new Error("Não deu para carregar a lista de talentos do hub. Recarregue a página e tente de novo.");
  if(SAMPLE){
    try{ onMsg("Lendo a ficha com o Claude… (pode levar alguns segundos)"); const j=await SAMPLE.json(importPrompt(text),{modelTier:"default"}); const imp=sanitize(j); if(imp.tecnicas) imp.tecnicas=imp.tecnicas.map(t=>{const r=jinfo(t.nome); return r?fromDB(r):t;}); return {imp,via:"Claude"}; }
    catch(e){ if(!["not_granted","sampling_disabled","capability_disabled","capability_removed","not_declared"].includes(e.code)){ if(e.code==="rate_limited") throw new Error("Muitas leituras seguidas. Espere um pouco e tente de novo."); if(e.code==="invalid_json") throw new Error("Não consegui entender a ficha. Tente colar só a parte com atributos, vantagens e técnicas."); if(e.code==="prompt_too_large") throw new Error("Texto grande demais. Cole só a parte da ficha."); } }
  }
  const lido=heuristic(text); return {imp:sanitize(lido),avisos:lido.avisos,via:"leitura direta da ficha"};
}
async function fetchSheet(url,onMsg){
  if(!MCP) throw new Error("Essa opção só funciona no app do Claude no computador. Use o campo de colar texto.");
  try{
    onMsg("Abrindo a ficha no navegador do app…");
    await MCP.callTool("host:claude_browser","navigate",{url});
    let txt="";
    for(let i=0;i<6;i++){ await sleep(1500); const r=await MCP.callTool("host:claude_browser","get_page_text",{max_chars:40000});
      txt=typeof r.payload==="string"?r.payload:(r.content||[]).filter(c=>c.type==="text").map(c=>c.text).join("\n");
      if(txt.replace(/\s+/g,"").length>400) break; }
    if(/recuperar senha|registrar/i.test(txt)&&/entrar/i.test(txt)&&txt.length<3000) throw new Error("O fórum pediu login. Entre no Dattebayo! pelo navegador do app do Claude e tente de novo.");
    if(txt.replace(/\s+/g,"").length<200) throw new Error("A página abriu, mas o texto da ficha não apareceu (o navegador do app às vezes não termina de carregar quando está escondido). Deixe o painel do navegador visível e tente de novo, ou cole o texto.");
    return txt;
  }catch(e){
    if(e instanceof Error) throw e;
    const m={server_not_connected:"O navegador do app não respondeu. Essa opção só funciona no app do Claude no computador e, por enquanto, só para o dono do hub. Use o campo de colar texto.",cancelled:"O acesso ao navegador foi recusado.",not_in_manifest:"O acesso ao navegador não foi permitido para esta página.",approval_required:"O app pediu aprovação para abrir o navegador e ela não foi dada.",tool_error:"O navegador do app não conseguiu abrir essa página."};
    throw new Error(m[e.code]||"Não deu para abrir o link agora ("+(e.code||"erro")+"). Use o campo de colar texto.");
  }
}
const $=id=>document.getElementById(id);
function setStatus(m,bad){const s=$("status");s.textContent=m;s.classList.toggle("bad",!!bad);}
// Ficha de exemplo genérica, toda zerada (não é de nenhum jogador de verdade).
const EXEMPLO=[{id:"exemplo-1",nome:"Ninja de exemplo",jogador:"exemplo",cla:"",graduacao:"Genin",hpMax:"",chMax:"",peric:10,hbCount:"",
  attrs:{nin:0,tai:0,gen:0,int:0,for:0,vel:0,sta:0,sel:0},tal:{},sec:{},sobrepeso:0,bracos:0,pernas:0,habilidades:[],tecnicas:[],armas:[]}];
// Quando a pessoa apaga o exemplo, guardamos isso para ele não voltar.
const LS_EX="hubShinobi.exemploApagado";

/* ===== Rotas ===== */
const VIEWS=["personagens","calculadora","sakki","build","tabelas","clas","npc"];
function route(){
  const h=(location.hash||"#personagens").slice(1); const v=VIEWS.includes(h)?h:"personagens";
  VIEWS.forEach(x=>{$("view-"+x).hidden=x!==v; $("tab-"+x).setAttribute("aria-current",x===v?"page":"false");});
  if(v==="calculadora") renderCalc(); if(v==="sakki") renderSakki(); if(v==="tabelas") renderTabelas(); if(v==="build") renderBuild(); if(v==="clas"&&typeof renderClas==="function") renderClas(); if(v==="npc"&&typeof renderNPC==="function") renderNPC();
}
addEventListener("hashchange",route);

/* ===== Lista ===== */
function sub(p){return [p.cla,p.graduacao,p.jogador&&("jogador: "+p.jogador)].filter(Boolean).join(" · ");}
const AV_COLORS=["#2f5bd3","#c2362b","#23845a","#8a4fd1","#b26a00","#1f8a9c","#a8326e","#4d6b2f"];
function avatar(p,size){
  const ok=typeof p.icone==="string"&&/^data:image\/(png|jpeg|webp|gif);base64,/.test(p.icone);
  if(ok) return `<img class="av" src="${esc(p.icone)}" alt="" style="width:${size}px;height:${size}px">`;
  const nm=(p.nome||"?").replace(/^Exemplo:\s*/,"").trim(); const ini=nm.split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase()||"?";
  let h=0; for(const ch of nm) h=(h*31+ch.charCodeAt(0))>>>0;
  return `<span class="av" aria-hidden="true" style="width:${size}px;height:${size}px;font-size:${Math.round(size*0.4)}px;background:${AV_COLORS[h%AV_COLORS.length]};color:#fff">${esc(ini)}</span>`;
}
async function toIcon(file){
  if(!file||!/^image\//.test(file.type)) throw new Error("Escolha um arquivo de imagem (PNG, JPG, WEBP ou GIF).");
  const url=URL.createObjectURL(file); const img=new Image();
  try{ await new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(new Error("Não deu para abrir essa imagem."));img.src=url;}); }
  finally{ setTimeout(()=>URL.revokeObjectURL(url),1000); }
  const s=160, c=document.createElement("canvas"); c.width=c.height=s; const x=c.getContext("2d");
  const m=Math.min(img.naturalWidth,img.naturalHeight);
  x.drawImage(img,(img.naturalWidth-m)/2,(img.naturalHeight-m)/2,m,m,0,0,s,s);
  let out=c.toDataURL("image/webp",0.85); if(!out.startsWith("data:image/webp")) out=c.toDataURL("image/png");
  return out;
}
function renderRoster(){
  const el=$("roster");
  if(!people.length){el.innerHTML=`<div class="empty">Nenhuma ficha ainda. Clique em “+ Novo” para cadastrar o primeiro ninja.</div>`;return;}
  el.innerHTML=people.map(p=>`<button class="who" data-id="${esc(p.id)}" aria-pressed="${p.id===selId}"><span class="who-row">${avatar(p,36)}<span style="display:flex;flex-direction:column;gap:2px;min-width:0"><b>${esc(p.nome||"Sem nome")}</b><span>${esc(sub(p))}</span></span></span></button>`).join("");
  el.querySelectorAll("button.who").forEach(b=>b.onclick=()=>{selId=b.dataset.id;buildAbre(selId);editing=false;renderRoster();renderDetail();});
}

/* ===== Apagar ficha =====
   Mostra uma caixinha "Tem certeza?" no lugar indicado (wrap).
   Só apaga de verdade se a pessoa clicar em "Sim, apagar".
   "voltar" é o que fazer se ela desistir (redesenhar a tela). */
function pedirApagar(p0,wrap,voltar){
  if(!wrap||!p0) return;
  const nome=esc(p0.nome||"esta ficha");
  wrap.innerHTML=`<div class="callout bad apagar-box" role="alertdialog" aria-label="Confirmar apagar ficha">
    <p><b>Apagar ${nome}?</b> Isso não tem volta: a ficha e as builds dela somem deste navegador.</p>
    <p class="note">Quer guardar uma cópia antes? Use “Baixar arquivo” no “Backup das fichas”, embaixo da lista de ninjas.</p>
    <div class="row"><button type="button" class="btn" id="del-no">Não, manter</button><button type="button" class="btn danger" id="del-yes">Sim, apagar</button></div>
  </div>`;
  const no=wrap.querySelector("#del-no"), yes=wrap.querySelector("#del-yes");
  no.onclick=()=>voltar(); no.focus();
  yes.onclick=async()=>{
    yes.disabled=true;
    try{
      if(db&&!local) await db.collection("personagens").doc(p0.id).delete();
      else { people=people.filter(x=>x.id!==p0.id); persistLocal(); if(String(p0.id).startsWith("exemplo")) try{localStorage.setItem(LS_EX,"1");}catch(e){} }
      selId=people[0]?.id||null; editing=false;
      setStatus(`Ficha “${p0.nome||"sem nome"}” apagada.`);
      renderRoster(); renderDetail();
    }catch(e){ yes.disabled=false; setStatus("Não deu para apagar: "+(e.message||e.code),true); }
  };
}

/* ===== Ficha calculada ===== */
function renderDetail(){
  const p0=people.find(x=>x.id===selId); const el=$("detail");
  if(!p0){el.innerHTML=`<div class="empty">Escolha um ninja na lista.</div>`;return;}
  if(editing) return renderEditor(p0);
  const p=norm(p0), d=derive(p), a=p.attrs, T=p.tal, S=p.sec;
  const techs=p.tecnicas.map(t=>tech(p,t,d));
  const secs=SECS.filter(([k])=>num(S[k]));
  el.innerHTML=`<div class="stack">
    <div class="spread"><div class="who-row">${avatar(p,64)}<div><h2>${esc(p.nome||"Sem nome")}</h2><div class="note">${esc(sub(p))}</div></div></div>
      <span class="row" id="det-acoes"><button class="btn" id="btn-edit" ${canWrite?"":"disabled"}>Editar ficha</button>${canWrite?`<button class="btn danger" id="btn-del" title="Apagar esta ficha deste navegador">Apagar</button>`:""}</span></div>
    <div id="det-delwrap"></div>
    ${d.warn.map(w=>`<div class="callout">${esc(w)}</div>`).join("")}
    ${typeof cfResumo==="function"&&BD&&!BD.erro?cfResumo(ctxDaFicha(p0),"Não combina nesta ficha"):""}
    ${talBloco(p,"Qualidades: vantagens e desvantagens")}
    <div><h3>Por turno</h3>
      <div class="stats" style="margin-top:8px">
        <div class="stat"><div class="k">Técnicas</div><div class="v">3</div><div class="s">+${d.ninX} nin · +${d.genX} gen · +${d.taiX} tai${T.mNin&&a.nin>=6?" · +1 nin sem golpe básico":""}</div></div>
        <div class="stat"><div class="k">Golpes básicos</div><div class="v">${d.golpes}</div><div class="s">que contam</div></div>
        <div class="stat"><div class="k">Estratégias</div><div class="v">${d.estr}</div><div class="s">${T.genio&&a.int>=6?"detecta 2 por uso":"ocultar, armadilha, detectar"}</div></div>
        <div class="stat"><div class="k">Manipulações</div><div class="v">1</div><div class="s">extras usam vaga de jutsu</div></div>
        <div class="stat"><div class="k">Movimento</div><div class="v">${d.mov}<small> m/s</small></div><div class="s">salto ${d.salto} m · arremesso ${d.arr} m</div></div>
        <div class="stat"><div class="k">Selos</div><div class="v">${d.selos}<small>/s</small></div><div class="s">${d.tecX} técnica(s) extra</div></div>
        <div class="stat"><div class="k">Aptidão marcial</div><div class="v">${d.apt}</div><div class="s">${T.instinto?`${d.aptDef} para não ser acertado`:"Taijutsu + bônus"}</div></div>
        <div class="stat"><div class="k">Percepção</div><div class="v">${d.percep}</div><div class="s">vel. que acompanha${T.instinto?` (${d.percepDef} para reagir)`:""}</div></div>
        <div class="stat"><div class="k">Vigor (ST)</div><div class="v">${d.stMax}</div><div class="s">cansado em 1, exausto em 0</div></div>
        <div class="stat"><div class="k">HP / CH</div><div class="v">${fmt(d.hp)} / ${fmt(d.ch)}</div><div class="s">${num(p.hpMax)||num(p.chMax)?"da ficha":"pela Stamina"}</div></div>
      </div></div>
    <div><h3>Atributos</h3>
      <div class="attrs" style="margin-top:8px">${ATTRS.map(([k,n])=>`<div class="attr"><span>${n}</span><b>${a[k]|0}</b></div>`).join("")}</div>
      <p class="note" style="margin-top:8px">Golpe físico: +${d.forD} de dano · Resistência física: ${d.forR>=0?"+":""}${d.forR} · Ninjutsus a ${d.ninV||"—"} m/s (em área ${d.ninVA||"—"}) · Some de vista quem estiver 3+ de velocidade abaixo, a ${d.someDe} · Periculosidade ${p.peric}</p>
      ${secs.length?`<div class="chips" style="margin-top:6px">${secs.map(([k,n,h])=>`<span class="chip">${n} ${num(S[k])} · ${h}</span>`).join("")}</div>`:""}
    </div>
    <div><h3>Técnicas</h3>
      ${techs.length?`<div class="tablewrap" style="margin-top:8px"><table>
      <thead><tr><th>Técnica</th><th>Rank</th><th>Tipo</th><th>Classe</th><th class="num">Custo CH</th><th class="num">Manter/turno</th><th class="num">Poder</th><th>Ataque (potência)</th><th>Alcance</th><th>Selos</th></tr></thead>
      <tbody>${techs.map(t=>`<tr><td>${esc(t.nome)}${t.elem!=="—"?` <span class="chip">${esc(t.elem)}</span>`:""}${t.assinatura?` <span class="chip">assinatura</span>`:""}</td><td><span class="rank ${t.bplus?"hi":""}">${esc(t.rank)}</span></td><td>${esc(t.tipo)}</td><td>${esc(t.classe)}</td><td class="num" title="${esc(t.cParts.join(" · "))}">${fmt(t.custo)}</td><td class="num">${t.bplus&&!t.gen?(t.manut?fmt(t.manut):"só ST"):"—"}</td><td class="num" title="${esc(t.parts.join(" · "))}">${t.gen?`${fmt(t.poder)} psic.`:fmt(t.poder)}</td><td>${esc(t.atkN)} = <b>${t.atk}</b></td><td>${esc(t.alcance||"")}</td><td style="white-space:normal;min-width:180px">${esc((jinfo(t.nome)||[])[8]||"")}${jinfo(t.nome)?` <span class="chip" title="Habilidade base">${esc(jinfo(t.nome)[7]||"Jutsu extra")}</span>`:""}</td></tr>`).join("")}</tbody></table></div>
      <p class="note" style="margin-top:6px">Passe o mouse no custo e no poder para ver a conta. Rank B ou maior custa 1 de Vigor no turno em que é usado ou mantido. Rank S/S+ tem morte instantânea, salvo se a defesa reduzir o dano ao nível de Rank A (400).</p>`:`<p class="note">Nenhuma técnica cadastrada.</p>`}
    </div>
    ${p.habilidades.length?`<div><h3>Habilidades com custo</h3><div class="chips" style="margin-top:8px">${p.habilidades.map(h=>`<span class="chip">${esc(h.nome)} · ativar ${fmt(num(h.ativ))} · ${fmt(num(h.turno))}/turno${num(h.percep)?` · percepção +${num(h.percep)}`:""}${num(h.apt)?` · aptidão +${num(h.apt)}`:""}</span>`).join("")}</div></div>`:""}
    ${p.armas.length?`<div><h3>Armas</h3><div class="chips" style="margin-top:8px">${p.armas.map(w=>`<span class="chip">${esc(w.nome)} · +${fmt(num(w.dano))} · ${esc(w.tipo||"cortante")}</span>`).join("")}</div></div>`:""}
    <div class="panel sunk"><div class="stack" id="planner"></div></div>
  </div>`;
  const be=$("btn-edit"); if(be) be.onclick=()=>{editing=true;renderDetail();};
  const bd=$("btn-del"); if(bd) bd.onclick=()=>pedirApagar(p0,$("det-delwrap"),renderDetail);
  renderPlanner(p,techs);
}

/* ===== Planejador de turno ===== */
function wound(hp,max){const r=max?hp/max:1; if(hp<=0) return {n:"Derrotado",pen:2,cls:"badc"}; if(r<0.1) return {n:"Gravíssimo",pen:2,cls:"badc"}; if(r<0.4) return {n:"Grave",pen:1,cls:"badc"}; if(r<0.7) return {n:"Moderado",pen:0,cls:"warnc"}; return {n:"Leve",pen:0,cls:"ok"};}
function renderPlanner(p,techs){
  const el=$("planner"), T=p.tal, a=p.attrs, d0=derive(p);
  el.innerHTML=`<h3>Planejar o turno</h3>
    <div class="form-grid">
      <label class="f">Turno do combate<input id="pl-turn" type="number" min="1" value="1"></label>
      <label class="f">HP agora<input id="pl-hp" type="number" value="${d0.hp}"></label>
      <label class="f">CH agora<input id="pl-ch" type="number" value="${d0.ch}"></label>
      <label class="f">Vigor agora<input id="pl-st" type="number" value="${d0.stMax}"></label>
    </div>
    <div class="note">Marque o que ele usa neste turno.</div>
    <div class="stack tight">
      ${techs.map((t,i)=>`<div class="row"><label class="c" style="flex:1;min-width:180px"><input type="checkbox" class="pl-use" data-i="${i}"> ${esc(t.nome)} <span class="rank ${t.bplus?"hi":""}">${esc(t.rank)}</span></label><label class="c note">vezes <input type="number" class="pl-qty" data-i="${i}" value="1" min="1" style="width:56px"></label>${t.bplus&&!t.gen?`<label class="c note"><input type="checkbox" class="pl-keep" data-i="${i}"> mantendo de antes</label>`:""}</div>`).join("")}
      ${p.habilidades.map((h,i)=>`<div class="row"><label class="c" style="flex:1;min-width:180px"><input type="checkbox" class="pl-hab" data-i="${i}"> ${esc(h.nome)}</label><label class="c note"><input type="checkbox" class="pl-habon" data-i="${i}"> já estava ativa</label></div>`).join("")}
      <div class="row"><label class="c note">Manipulações <input id="pl-man" type="number" min="0" value="0" style="width:56px"></label><label class="c note">CH por manipulação <input id="pl-manc" type="number" min="0" value="50" style="width:70px"></label></div>
      ${T.nagashi?`<label class="c note">Golpes com Chakra Nagashi <input id="pl-nag" type="number" min="0" value="0" style="width:56px"> (10 CH cada)</label>`:""}
      <label class="c"><input type="checkbox" id="pl-basic" checked> Dá golpes básicos neste turno</label>
      <label class="c"><input type="checkbox" id="pl-max"> Usa o máximo da Força ou da Velocidade</label>
      ${T.amor?`<label class="c"><input type="checkbox" id="pl-amor"> Usa Amor (+100 CH, uma vez por combate, para defender o par)</label>`:""}
    </div>
    <div id="pl-out"></div>`;
  const recalc=()=>{
    const q=s=>el.querySelector(s);
    let ch=0,n=0,g=0,tt=0,bplus=false,allLow=true,lines=[],kuchi={C:0,B:0,A:0,S:0},transf=[];
    el.querySelectorAll(".pl-use").forEach(cb=>{const i=cb.dataset.i,t=techs[i];const qn=Math.max(1,+q(`.pl-qty[data-i="${i}"]`).value||1);const keep=q(`.pl-keep[data-i="${i}"]`)?.checked;
      if(keep){ch+=t.manut*qn;bplus=true;allLow=false;lines.push(`${t.nome}: manutenção ${t.manut}${qn>1?` ×${qn}`:""}`);return;}
      if(!cb.checked) return;
      ch+=t.custo*qn; lines.push(`${t.nome}: ${t.custo}${qn>1?` ×${qn}`:""}`);
      if(!t.rankE){ if(t.cat==="nin") n+=qn; else if(t.cat==="gen") g+=qn; else tt+=qn; }
      if(t.bplus) bplus=true; if(!t.low) allLow=false;
      if(t.tipo==="Kuchiyose"){const k=t.rank.replace("—","").replace("+","");if(kuchi[k]!=null)kuchi[k]+=qn;}
      if(t.tipo==="Transformação") transf.push(t.nome);
    });
    p.habilidades.forEach((h,i)=>{const cb=q(`.pl-hab[data-i="${i}"]`); if(!cb.checked) return; const on=q(`.pl-habon[data-i="${i}"]`).checked; const c=(on?0:num(h.ativ))+num(h.turno); ch+=c; lines.push(`${h.nome}: ${on?"":`ativar ${num(h.ativ)} + `}${num(h.turno)}/turno`);});
    const man=Math.max(0,+q("#pl-man").value||0), manc=Math.max(0,+q("#pl-manc").value||0);
    if(man){ch+=man*manc; lines.push(`Manipulações: ${man} × ${manc}`); n+=Math.max(0,man-1);}
    const nag=q("#pl-nag")?Math.max(0,+q("#pl-nag").value||0):0; if(nag){ch+=10*nag;lines.push(`Chakra Nagashi: ${nag} × 10`);}
    const basic=q("#pl-basic").checked, max=q("#pl-max").checked, amor=q("#pl-amor")?.checked;
    const hp=+q("#pl-hp").value||0, chNow=(+q("#pl-ch").value||0)+(amor?100:0), stNow=+q("#pl-st").value||0, turn=Math.max(1,+q("#pl-turn").value||1);
    const w=wound(hp,d0.hp); const tired=stNow<=1?1:0;
    const d=derive(p,{pen:w.pen+tired});
    let extraN=d.ninX+(T.mNin&&a.nin>=6&&!basic?1:0);
    const over=Math.max(0,n-extraN)+Math.max(0,g-d.genX)+Math.max(0,tt-d.taiX);
    const stCost=(bplus||max)?1:0;
    const stGain=(!stCost&&allLow&&(a.for|0)<=1&&(a.vel|0)<=1)?2:0;
    const chLeft=chNow-ch, stLeft=Math.min(d.stMax,stNow-stCost+stGain);
    const alerts=[];
    if(chLeft<=0) alerts.push(["bad","O chakra chega a zero. Zerar o chakra mata o ninja."]);
    if(over>3) alerts.push(["bad",`Técnicas demais: passou ${over-3}. Base 3 por turno, mais ${extraN} ninjutsu, ${d.genX} genjutsu e ${d.taiX} taijutsu extras.`]);
    if(stNow<=0&&bplus) alerts.push(["bad","Exausto não usa técnicas Rank B ou maior."]);
    if(kuchi.S>1||kuchi.A>1||kuchi.B>2||(kuchi.S&&(kuchi.A||kuchi.B))||(kuchi.A&&kuchi.B)) alerts.push(["bad","Kuchiyose ao mesmo tempo: Rank C ilimitado, ou 2 Rank B, ou 1 Rank A, ou 1 Rank S."]);
    if(transf.length) alerts.push(["",`Transformações duram até 3 turnos por combate cada (exceto Modo Chakra Raiton). Turno ${turn}: ${turn>3?"já passou do limite":"ok"}.`]);
    if(turn===1&&T.arrogante) alerts.push(["",`Arrogante: no 1º turno não usa técnica Rank A ou maior (salvo risco de morte) e não detecta a 1ª estratégia do oponente.`]);
    if(turn===1&&T.impaciente) alerts.push(["",`Impaciente: no 1º turno usa a técnica mais forte se vir chance; nunca cria armadilhas.`]);
    if(turn===1&&T.desatento) alerts.push(["",`Desatento: se não agir primeiro, sai ferido da 1ª defesa e não evita a 1ª estratégia.`]);
    if(T.ansioso) alerts.push(["","Ansioso: −1 de aptidão marcial contra inimigo de graduação maior; com plateia, nunca age primeiro."]);
    if(w.pen) alerts.push(["bad",`Ferimento ${w.n.toLowerCase()}: −${w.pen} em Força e Velocidade${w.n==="Gravíssimo"?". Precisa de cirurgia depois":""}.`]);
    if(tired) alerts.push(["",stNow<=0?"Exausto: Força e Velocidade 0, técnicas ativas e transformações desligam.":"Cansado: −1 em Força e Velocidade."]);
    $("pl-out").innerHTML=`
      <div class="stats" style="margin-top:4px">
        <div class="stat"><div class="k">Chakra gasto</div><div class="v">${fmt(ch)}</div><div class="s">sobra ${fmt(chLeft)}</div></div>
        <div class="stat"><div class="k">Vigor</div><div class="v">${stCost?"−1":stGain?"+2":"0"}</div><div class="s">fica em ${stLeft}</div></div>
        <div class="stat"><div class="k">Vagas de técnica</div><div class="v">${over}/3</div><div class="s">${n} nin · ${g} gen · ${tt} tai</div></div>
        <div class="stat"><div class="k">Ferimento</div><div class="v ${w.cls}" style="font-size:20px">${w.n}</div><div class="s">${fmt(hp)} de ${fmt(d0.hp)} HP</div></div>
        <div class="stat"><div class="k">Neste turno</div><div class="v">${d.golpes}<small> golpes</small></div><div class="s">${d.mov} m/s · aptidão ${d.apt}</div></div>
      </div>
      <div class="stack tight" style="margin-top:8px">${alerts.map(([c,t])=>`<div class="callout ${c}">${esc(t)}</div>`).join("")}</div>
      ${lines.length?`<div class="steps" style="margin-top:8px">${esc(lines.join("\n"))}\nTotal: ${fmt(ch)} CH${amor?" (Amor devolveu 100)":""}</div>`:""}
      <p class="note">${stGain?"Turno só com Rank D e Força/Velocidade até 1 recupera 2 de Vigor. ":""}Cochilo recupera 2 ST; 8 h de sono zeram o cansaço.</p>`;
  };
  el.querySelectorAll("input").forEach(i=>i.addEventListener("input",recalc));
  recalc();
}

/* Guarda uma ficha (nova ou já existente) neste navegador e deixa ela escolhida. Devolve false se não deu para gravar. */
function guardarFicha(ficha){
  const {_claAuto,...f}=ficha, velho=f.id;
  f.id=velho&&!String(velho).startsWith("exemplo")?velho:"local-"+Date.now(); f.atualizado=new Date().toISOString();
  people=people.filter(x=>x.id!==f.id&&x.id!==velho).concat([f]); selId=f.id; buildAbre(f.id);
  return persistLocal();
}

/* ===== Editor ===== */
function blank(){return {nome:"",jogador:"",cla:"",graduacao:"Genin",hpMax:"",chMax:"",peric:10,hbCount:"",attrs:{nin:0,tai:0,gen:0,int:0,for:0,vel:0,sta:1,sel:0},tal:{},sec:{},sobrepeso:0,bracos:0,pernas:0,habilidades:[],tecnicas:[],armas:[]};}
function opts(list,cur){return list.map(x=>`<option ${x===cur?"selected":""}>${esc(x)}</option>`).join("");}
function renderEditor(p0){
  const p=norm(p0), el=$("detail"), a=p.attrs;
  let edIcon=typeof p0.icone==="string"?p0.icone:"";
  const techRow=(t)=>`<div class="item-edit tech-row">
    <label class="f" style="grid-column:span 2">Nome<input class="t-nome" list="jdb-list" value="${esc(t.nome)}"></label>
    <label class="f">Rank<select class="t-rank">${opts(R.ranks,t.rank||"C")}</select></label>
    <label class="f">Tipo<select class="t-tipo">${opts(TIPOS,t.tipo||"Ninjutsu")}</select></label>
    <label class="f">Classe<select class="t-classe">${opts(CLASSES,t.classe||"Ofensivo")}</select></label>
    <label class="f">Elemento<select class="t-elem">${opts(ELEM,t.elem||"—")}</select></label>
    <label class="f">Alcance<input class="t-alc" value="${esc(t.alcance)}" placeholder="Curto 0-5m"></label>
    <label class="f">Explosão<select class="t-exp"><option value="">não</option>${Object.entries(R.explos).map(([k,v])=>`<option value="${k}" ${t.explosao===k?"selected":""}>${v.n}</option>`).join("")}</select></label>
    <label class="f">Dano da arma<input class="t-arma" type="number" value="${esc(t.arma??"")}" placeholder="0"></label>
    <label class="f">Poder extra<input class="t-bonus" type="number" value="${esc(t.bonus??"")}" placeholder="0"></label>
    <label class="f">Custo manual<input class="t-custo" type="number" value="${esc(t.custo??"")}" placeholder="auto"></label>
    <label class="f">Poder manual<input class="t-poder" type="number" value="${esc(t.poder??"")}" placeholder="auto"></label>
    <label class="f">Natureza<select class="t-nat">${[["auto","auto"],["yin","Yin"],["yang","Yang"],["nenhuma","nenhuma"]].map(([v,l])=>`<option value="${v}" ${(t.natureza||"auto")===v?"selected":""}>${l}</option>`).join("")}</select></label>
    <label class="c"><input type="checkbox" class="t-fogo" ${t.fogo?"checked":""}> causa queimadura</label>
    <label class="c"><input type="checkbox" class="t-sang" ${t.sangra?"checked":""}> causa sangramento</label>
    <label class="c"><input type="checkbox" class="t-ass" ${t.assinatura?"checked":""}> técnica assinatura</label>
    <label class="c"><input type="checkbox" class="t-ext" ${t.extra?"checked":""}> técnica extra</label>
    <button type="button" class="btn danger x-del">Remover</button></div>`;
  const habRow=h=>`<div class="item-edit hab-row"><label class="f" style="grid-column:span 2">Nome<input class="h-nome" value="${esc(h.nome)}"></label><label class="f">Ativar (CH)<input class="h-ativ" type="number" value="${esc(h.ativ??0)}"></label><label class="f">Por turno (CH)<input class="h-turno" type="number" value="${esc(h.turno??0)}"></label><label class="f">Percepção +<input class="h-percep" type="number" value="${esc(h.percep??0)}"></label><label class="f">Aptidão +<input class="h-apt" type="number" value="${esc(h.apt??0)}"></label><button type="button" class="btn danger x-del">Remover</button></div>`;
  const armaRow=w=>`<div class="item-edit arma-row"><label class="f" style="grid-column:span 2">Arma<input class="w-nome" value="${esc(w.nome)}"></label><label class="f">Dano extra<input class="w-dano" type="number" value="${esc(w.dano??0)}"></label><label class="f">Tipo<select class="w-tipo">${opts(["cortante","contundente","explosivo"],w.tipo||"cortante")}</select></label><label class="c"><input type="checkbox" class="w-per" ${w.perito?"checked":""}> tem a perícia</label><button type="button" class="btn danger x-del">Remover</button></div>`;
  el.innerHTML=`<form id="ed" class="stack" novalidate>
    <div class="spread"><h2>${p.id?"Editar ficha":"Novo ninja"}</h2><div class="row"><button type="button" class="btn" id="ed-cancel">Cancelar</button><button class="btn primary" id="ed-save">Salvar</button></div></div>
    <div class="icon-edit">
      <span id="ed-av">${avatar({...p,icone:edIcon},72)}</span>
      <div class="stack tight">
        <div class="row"><span class="btn file-btn">Escolher imagem<input type="file" id="ed-icon" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="Escolher imagem do ícone"></span><button type="button" class="btn" id="ed-icon-del" ${edIcon?"":"hidden"}>Remover ícone</button></div>
        <span class="note" id="ed-icon-msg">A imagem é recortada em quadrado e reduzida para 160 px. Sem imagem, aparecem as iniciais.</span>
      </div>
    </div>
    <details class="box" id="imp" ${p.id?"":"open"}><summary>Importar da ficha do fórum</summary>
      <div class="stack tight">
        <div class="row" id="imp-link-w" ${MCP?"":"hidden"}><label class="f" style="flex:1;min-width:200px">Link da ficha<input id="imp-url" type="url" placeholder="https://dattebayo.ninja/..."></label><button type="button" class="btn" id="imp-go" style="align-self:end">Abrir e ler</button></div>
        <p class="note" id="imp-link-note" ${MCP?"":"hidden"}>O link usa o navegador do app do Claude no computador (logado no fórum). Por enquanto, só o dono do hub consegue usar.</p>
        ${MCP?"":`${typeof celCaixa==="function"?celCaixa():""}<details class="box" id="imp-pc" ${typeof NO_CELULAR!=="undefined"&&NO_CELULAR?"":"open"}><summary>Pelo computador</summary><div class="stack tight" id="imp-bm">
          <p class="note"><b>Jeito rápido:</b> arraste o botão abaixo para a barra de favoritos. Depois abra a sua ficha no dattebayo.ninja (logado) e clique no favorito: o hub abre com a ficha lida.</p>
          <div class="row"><a class="btn primary" id="imp-bm-link" href="${esc(BOOKMARKLET)}" draggable="true">Ler ficha → Hub Shinobi</a><button type="button" class="btn" id="imp-bm-copy">Copiar script do console</button></div>
          <p class="note" id="imp-bm-msg" role="status">Sem barra de favoritos? Copie o script, abra a ficha, aperte F12, vá em Console, cole e aperte Enter.</p>
        </div></details>`}
        <label class="f">${MCP?"Ou cole":"Ou cole"} o texto da ficha (copie a página inteira do fórum)<textarea id="imp-text" rows="5" placeholder="Nome: …  Ninjutsu: 2  Taijutsu: 1 …"></textarea></label>
        <div class="row"><button type="button" class="btn primary" id="imp-read">Ler texto</button><button type="button" class="btn" id="imp-paste" ${navigator.clipboard&&navigator.clipboard.readText?"":"hidden"}>Colar ficha copiada</button><span class="note" id="imp-msg" role="status"></span></div>
        <p class="note">A ficha é guardada sozinha neste navegador e fica até você apagar ou importar de novo. Se o ninja já existe, ele é atualizado.</p>
      </div>
    </details>
    <div class="form-grid">
      <label class="f">Nome<input id="ed-nome" value="${esc(p.nome)}" required></label>
      <label class="f">Jogador<input id="ed-jog" value="${esc(p.jogador)}"></label>
      <label class="f">Clã<select id="ed-cla">${typeof claOpcoes==="function"?claOpcoes(p.cla):`<option value="${esc(p.cla)}">${esc(p.cla||"Sem clã")}</option>`}</select></label>
      <label class="f">Graduação<input id="ed-grad" value="${esc(p.graduacao)}"></label>
      <label class="f">HP máximo (ficha)<input id="ed-hp" type="number" value="${esc(p.hpMax)}" placeholder="auto"></label>
      <label class="f">CH máximo (ficha)<input id="ed-ch" type="number" value="${esc(p.chMax)}" placeholder="auto"></label>
      <label class="f">Periculosidade<input id="ed-peric" type="number" min="10" value="${esc(p.peric)}"></label>
      <label class="f">Nº de habilidades base<input id="ed-hb" type="number" min="1" max="6" value="${esc(p.hbCount)}"></label>
    </div>
    <!-- O que o clã escolhido dá (clas.js). Na ficha nova, os benefícios entram sozinhos ao escolher o clã. -->
    <div class="cl-box" id="ed-cla-box">${typeof claCaixa==="function"?claCaixa(p0,!p.id):""}</div>
    <h3>Atributos primários</h3>
    <div class="form-grid">${ATTRS.map(([k,n])=>`<label class="f">${n}<input id="ed-a-${k}" type="number" min="0" max="6" value="${a[k]|0}"></label>`).join("")}</div>
    <div id="ed-a-msg" aria-live="polite"></div>
    <details class="box"><summary>Atributos secundários</summary><div class="form-grid">${SECS.map(([k,n,h])=>`<label class="f" title="${esc(h)}">${n}<input id="ed-s-${k}" type="number" min="0" max="15" value="${num(p.sec[k])}"></label>`).join("")}</div></details>
    <h3>Vantagens e desvantagens</h3>
    <p class="note">Diga de onde veio cada uma: da criação do personagem ou obtida depois. Ao importar do fórum, as vantagens já vêm separadas.</p>
    <div id="ed-tals" class="stack tight">${talDaFicha(p,true).map(talLinha).join("")}</div>
    <div class="row"><label class="f" style="flex:1;min-width:220px">Adicionar vantagem ou desvantagem<input id="ed-tsearch" list="tal-list" placeholder="Digite o nome: Iaidō, Calmo…" autocomplete="off"></label><datalist id="tal-list">${[...talOpcoes().keys()].map(n=>`<option value="${esc(n)}"></option>`).join("")}</datalist><button type="button" class="btn primary" id="ed-tadd" style="align-self:end">Adicionar</button></div>
    <p class="note" id="ed-tmsg" role="status"></p>
    <div>
      <div class="form-grid"><label class="f">Sobrepeso (0-3)<input id="ed-sob" type="number" min="0" max="3" value="${p.sobrepeso}"></label><label class="f">Braços perdidos<input id="ed-bra" type="number" min="0" max="2" value="${p.bracos}"></label><label class="f">Pernas perdidas<input id="ed-per" type="number" min="0" max="2" value="${p.pernas}"></label></div></div>
    <div class="spread"><h3>Técnicas</h3><button type="button" class="btn" id="ed-addt">+ Técnica em branco</button></div>
    <div class="row"><label class="f" style="flex:1;min-width:220px">Adicionar da database do fórum<input id="ed-jsearch" list="jdb-list" placeholder="Digite o nome: Katon, Chidori, Doton…" autocomplete="off"></label><button type="button" class="btn primary" id="ed-jadd" style="align-self:end">Adicionar</button></div>
    <p class="note" id="ed-jmsg" role="status">${JDB.length?`${JDB.length} técnicas do fórum disponíveis. Ao escolher uma, rank, tipo, classe, elemento e alcance vêm prontos.`:"Carregando a database de técnicas…"}</p>
    <div id="ed-techs" class="stack tight">${p.tecnicas.map(techRow).join("")}</div>
    <div class="spread"><h3>Habilidades com custo por turno</h3><button type="button" class="btn" id="ed-addh">+ Habilidade</button></div>
    <p class="note">Dōjutsu, modos e transformações. Sharingan: ativar 20, 20 por turno; percepção +4 (1 tomoe), +5 (2 e 3 tomoe, e +1 de aptidão no 3º), +6 no Mangekyō.</p>
    <div id="ed-habs" class="stack tight">${p.habilidades.map(habRow).join("")}</div>
    <div class="spread"><h3>Armas</h3><button type="button" class="btn" id="ed-adda">+ Arma</button></div>
    <p class="note">O dano extra de cada arma vem da tabela de Itens (a página de Itens ainda não está no site; use o valor da sua ficha).</p>
    <div id="ed-armas" class="stack tight">${p.armas.map(armaRow).join("")}</div>
    ${p.id?`<div class="sep" id="ed-delwrap"><div class="spread"><span class="note">Apagar tira a ficha deste navegador.</span><button type="button" class="btn danger" id="ed-del">Apagar ficha</button></div></div>`:""}
  </form>`;
  const q=s=>el.querySelector(s), n=v=>v===""?"":+v;
  const setIcon=v=>{edIcon=v; q("#ed-av").innerHTML=avatar({nome:q("#ed-nome").value,icone:edIcon},72); q("#ed-icon-del").hidden=!edIcon;};
  q("#ed-icon").addEventListener("change",async ev=>{const f=ev.target.files&&ev.target.files[0]; ev.target.value=""; if(!f) return; try{ setIcon(await toIcon(f)); q("#ed-icon-msg").textContent="Ícone pronto. Clique em Salvar para guardar."; }catch(e){ q("#ed-icon-msg").textContent=e.message; }});
  q("#ed-icon-del").onclick=()=>{setIcon(""); q("#ed-icon-msg").textContent="Ícone removido. Clique em Salvar para guardar.";};
  q("#ed-nome").addEventListener("input",()=>{ if(!edIcon) q("#ed-av").innerHTML=avatar({nome:q("#ed-nome").value},72); });
  const collect=()=>({icone:edIcon,nome:q("#ed-nome").value.trim(),jogador:q("#ed-jog").value.trim(),cla:q("#ed-cla").value.trim(),graduacao:q("#ed-grad").value.trim(),
    hpMax:n(q("#ed-hp").value),chMax:n(q("#ed-ch").value),peric:+q("#ed-peric").value||10,hbCount:n(q("#ed-hb").value),
    attrs:Object.fromEntries(ATTRS.map(([k])=>[k,Math.max(0,Math.min(6,+q("#ed-a-"+k).value||0))])),
    sec:Object.fromEntries(SECS.map(([k])=>[k,Math.max(0,+q("#ed-s-"+k).value||0)]).filter(([,v])=>v)),
    tal:Object.fromEntries([...el.querySelectorAll(".tal-row")].map(r=>[r.dataset.k,true])),
    talOrig:Object.fromEntries([...el.querySelectorAll(".tal-row")].map(r=>[r.dataset.k,r.querySelector("select").value]).concat([["sobrepeso",+q("#ed-sob").value?(p0.talOrig||{}).sobrepeso:""]]).filter(([,v])=>v)),
    sobrepeso:+q("#ed-sob").value||0,bracos:+q("#ed-bra").value||0,pernas:+q("#ed-per").value||0,
    tecnicas:[...el.querySelectorAll(".tech-row")].map(r=>({nome:r.querySelector(".t-nome").value.trim(),rank:r.querySelector(".t-rank").value,tipo:r.querySelector(".t-tipo").value,classe:r.querySelector(".t-classe").value,elem:r.querySelector(".t-elem").value,alcance:r.querySelector(".t-alc").value.trim(),explosao:r.querySelector(".t-exp").value,arma:n(r.querySelector(".t-arma").value),bonus:n(r.querySelector(".t-bonus").value),custo:n(r.querySelector(".t-custo").value),poder:n(r.querySelector(".t-poder").value),natureza:r.querySelector(".t-nat").value,fogo:r.querySelector(".t-fogo").checked,sangra:r.querySelector(".t-sang").checked,assinatura:r.querySelector(".t-ass").checked,extra:r.querySelector(".t-ext").checked})).filter(t=>t.nome),
    habilidades:[...el.querySelectorAll(".hab-row")].map(r=>({nome:r.querySelector(".h-nome").value.trim(),ativ:+r.querySelector(".h-ativ").value||0,turno:+r.querySelector(".h-turno").value||0,percep:+r.querySelector(".h-percep").value||0,apt:+r.querySelector(".h-apt").value||0})).filter(h=>h.nome),
    armas:[...el.querySelectorAll(".arma-row")].map(r=>({nome:r.querySelector(".w-nome").value.trim(),dano:+r.querySelector(".w-dano").value||0,tipo:r.querySelector(".w-tipo").value,perito:r.querySelector(".w-per").checked})).filter(w=>w.nome)});
  const redraw=mut=>{const draft={...p0,...collect()};mut(draft);renderEditor(draft);};
  const impMsg=t=>{const m=$("imp-msg"); if(m) m.textContent=t;};
  const applyImport=async getText=>{
    const bRead=q("#imp-read"), bGo=q("#imp-go"); bRead.disabled=true; if(bGo) bGo.disabled=true;
    try{
      const text=await getText(); if(!text||!text.trim()) throw new Error("Cole o texto da ficha primeiro.");
      const {imp,via,avisos}=await parseSheet(text,impMsg);
      if(!Object.keys(imp).some(k=>k==="attrs"?Object.keys(imp.attrs).length:k==="tal"?Object.keys(imp.tal).length:true)) throw new Error("Não achei dados de ficha nesse texto.");
      // Ficha nova com o nome de uma que já existe: atualiza a que existe, em vez de criar uma repetida
      const igual=!p0.id&&imp.nome?people.find(p=>nkey(p.nome)===nkey(imp.nome)&&!String(p.id).startsWith("exemplo")):null;
      const draft=mergeImport(igual?{...igual}:{...p0,...collect()},imp);
      const resumo=`${countImport(imp)}.${avisos&&avisos.length?` Não reconheci: ${avisos.join(", ")}.`:""}${favoritoVelho?" Seu favorito “Ler ficha” é antigo e pode deixar técnicas de fora: apague-o e arraste o botão de novo.":""}`;
      // Guarda na hora: a ficha fica no navegador até a pessoa apagar ou importar de novo
      if(local&&canWrite&&draft.nome){
        const ok=guardarFicha(draft); editing=false; renderRoster(); renderDetail(); $("status").scrollIntoView();
        if(ok) setStatus(`Ficha de ${draft.nome} ${draft.id&&!String(draft.id).startsWith("exemplo")?"atualizada":"importada"} e guardada neste navegador: ${resumo}`);
        return;
      }
      renderEditor(draft);
      const d=$("imp"); if(d) d.open=true; impMsg(`Importado (${via}): ${resumo} ${draft.nome?"":"Falta o nome do ninja. "}Confira e clique em Salvar.`);
    }catch(e){ impMsg(e.message||String(e)); bRead.disabled=false; if(bGo) bGo.disabled=false; }
  };
  q("#imp-read").onclick=ev=>{ if(ev.isTrusted) favoritoVelho=false; applyImport(async()=>q("#imp-text").value); };
  if(typeof celLigar==="function") celLigar(el);
  const bml=q("#imp-bm-link"); if(bml) bml.onclick=e=>{ e.preventDefault(); q("#imp-bm-msg").textContent="Esse botão não funciona aqui: arraste-o para a barra de favoritos e clique nele com a ficha do fórum aberta."; };
  const bmc=q("#imp-bm-copy"); if(bmc) bmc.onclick=async()=>{ try{ await navigator.clipboard.writeText(CONSOLE_SCRIPT); q("#imp-bm-msg").textContent="Script copiado. Abra a ficha no fórum, aperte F12 → Console, cole e aperte Enter."; }catch(e){ q("#imp-bm-msg").textContent="Não deu para copiar automaticamente. Selecione e copie o script: "+CONSOLE_SCRIPT; } };
  const go=q("#imp-go"); if(go) go.onclick=()=>applyImport(async()=>{ const u=q("#imp-url").value.trim(); let url; try{url=new URL(u);}catch(e){throw new Error("Cole um link completo, começando com https://");} if(!/(^|\.)dattebayo\.ninja$/.test(url.hostname)) throw new Error("Use um link do dattebayo.ninja."); return fetchSheet(url.href,impMsg); });
  const jadd=()=>{ const v=q("#ed-jsearch").value; const r=jinfo(v); if(!r){ q("#ed-jmsg").textContent=v.trim()?"Não achei essa técnica na database. Confira o nome ou use “+ Técnica em branco”.":"Digite o nome de uma técnica."; return; } redraw(d=>{ if(!d.tecnicas.some(t=>nkey(t.nome)===nkey(r[0]))) d.tecnicas.push(fromDB(r)); }); const m=$("ed-jmsg"); if(m) m.textContent=`${r[0]} adicionada.`; const s=$("ed-jsearch"); if(s) s.focus(); };
  q("#ed-jadd").onclick=jadd; q("#ed-jsearch").addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); jadd(); } });
  el.querySelectorAll(".tech-row .t-nome").forEach(inp=>inp.addEventListener("change",()=>{ const r=jinfo(inp.value); if(!r) return; const row=inp.closest(".tech-row"), f=fromDB(r);
    inp.value=f.nome; row.querySelector(".t-rank").value=f.rank; row.querySelector(".t-tipo").value=f.tipo; row.querySelector(".t-classe").value=f.classe; row.querySelector(".t-elem").value=f.elem; row.querySelector(".t-alc").value=f.alcance; row.querySelector(".t-nat").value=f.natureza; row.querySelector(".t-ext").checked=!!f.extra; }));
  // Clã: na ficha nova os benefícios entram sozinhos; na ficha que já existe, só pelo botão
  q("#ed-cla").addEventListener("change",()=>redraw(d=>{ if(typeof claDesfazer!=="function") return; claDesfazer(d); if(!p0.id&&d.cla) claAplicar(d); }));
  const clApl=q("#ed-cla-apl"); if(clApl) clApl.onclick=()=>redraw(d=>claAplicar(d));
  q("#ed-addt").onclick=()=>redraw(d=>d.tecnicas.push({nome:"Nova técnica",rank:"C",tipo:"Ninjutsu",classe:"Ofensivo",elem:"—"}));
  q("#ed-addh").onclick=()=>redraw(d=>d.habilidades.push({nome:"Nova habilidade",ativ:0,turno:0}));
  q("#ed-adda").onclick=()=>redraw(d=>d.armas.push({nome:"Kunai",dano:0,tipo:"cortante"}));
  el.querySelectorAll(".x-del").forEach(b=>b.onclick=()=>b.closest(".item-edit").remove());
  q("#ed-tals").onclick=e=>{ const b=e.target.closest(".tal-del"); if(b) b.closest(".tal-row").remove(); };
  const tadd=()=>{ const v=nkey(q("#ed-tsearch").value), msg=q("#ed-tmsg"); if(!v){ msg.textContent="Digite o nome de uma vantagem ou desvantagem."; return; }
    if(v==="sobrepeso"){ msg.textContent="Para Sobrepeso, use o campo “Sobrepeso (0-3)” logo abaixo."; return; }
    const a=[...talOpcoes()].find(([n])=>nkey(n)===v); if(!a){ msg.textContent="Não achei esse nome. Escolha um da lista que aparece ao digitar."; return; }
    if([...el.querySelectorAll(".tal-row")].some(r=>r.dataset.k===a[1])){ msg.textContent=`${a[0]} já está na ficha.`; return; }
    const novo=talDaFicha({tal:{[a[1]]:true},talOrig:{[a[1]]:p0.id?"adquirido":"inicial"}})[0];
    q("#ed-tals").insertAdjacentHTML("beforeend",talLinha(novo)); q("#ed-tsearch").value=""; msg.textContent=`${a[0]} adicionada.`; };
  q("#ed-tadd").onclick=tadd; q("#ed-tsearch").addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); tadd(); } });
  const attrCheck=()=>{ const r=attrRules(Object.fromEntries(ATTRS.map(([k])=>[k,+q("#ed-a-"+k).value||0])));
    q("#ed-a-msg").innerHTML=`<p class="note">Soma dos atributos: <b class="${r.soma>ATTR_MAX_SUM?"badc":""}">${r.soma}</b> de ${ATTR_MAX_SUM}.</p>`+r.msgs.map(m=>`<div class="callout">${esc(m)}</div>`).join(""); };
  ATTRS.forEach(([k])=>q("#ed-a-"+k).addEventListener("input",attrCheck)); attrCheck();
  q("#ed-cancel").onclick=()=>{editing=false;if(!p0.id)selId=people[0]?.id||null;renderRoster();renderDetail();};
  const del=q("#ed-del"); if(del) del.onclick=()=>pedirApagar(p0,$("ed-delwrap"),()=>renderEditor(p0));
  q("#ed").onsubmit=async ev=>{ev.preventDefault(); const data=collect(); if(!data.nome){q("#ed-nome").focus();setStatus("Dê um nome ao ninja antes de salvar.",true);return;}
    data.atualizado=new Date().toISOString(); q("#ed-save").disabled=true;
    // O que não aparece neste formulário continua como estava
    ["hbs","evo","build","builds","bAtiva"].forEach(k=>{ if(p0[k]!=null) data[k]=p0[k]; });
    try{
      if(db&&!local){const ref=p0.id?db.collection("personagens").doc(p0.id):db.collection("personagens").doc(); await ref.set(data); selId=ref.id;}
      else if(!guardarFicha({...data,id:p0.id})){ q("#ed-save").disabled=false; return; }
      editing=false; buildAbre(selId); setStatus("Ficha salva."); renderRoster(); renderDetail();
    }catch(e){q("#ed-save").disabled=false; if(e&&e.code==="invalid_argument"){canWrite=false;setStatus("Você só tem acesso de leitura. Peça ao dono do hub para te colocar como Contribuidor.",true);} else setStatus("Não deu para salvar: "+(e.message||e.code),true);}
  };
}

/* ===== Calculadora ===== */
function fillSelect(sel,list,keep){const v=keep?sel.value:null; sel.innerHTML=list.map(([val,lab])=>`<option value="${esc(val)}">${esc(lab)}</option>`).join(""); if(v&&list.some(o=>o[0]===v)) sel.value=v;}
function pickPair(a,b){ if(!b.value||b.value===a.value){const o=people.find(p=>p.id!==a.value); if(o) b.value=o.id;} }
/* Tanto o atacante quanto o defensor podem ser um NPC sem ficha (valor "__npc") */
let defEraNpc=null;
function renderCalc(){
  const opts=people.map(p=>[p.id,p.nome||"Sem nome"]);
  fillSelect($("c-atk"),opts.concat([["__npc","NPC / inimigo"]]),true);
  fillSelect($("c-defrank"),R.ranks.filter(r=>r!=="E").map(r=>[r,r]),true);
  if(!$("c-i-tipo").options.length){
    fillSelect($("c-i-tipo"),TIPOS.map(x=>[x,x])); fillSelect($("c-i-elem"),ELEM.map(x=>[x,x]));
    fillSelect($("c-i-rank"),R.ranks.map(r=>[r,r])); $("c-i-rank").value="C";
  }
  refreshAtk(); refreshDefensores(); refreshDef(); calc();
}
/* Se quem ataca é o NPC, quem defende precisa ser um ninja com ficha */
function refreshDefensores(){
  const opts=people.map(p=>[p.id,p.nome||"Sem nome"]);
  fillSelect($("c-def"),($("c-atk").value==="__npc"?[]:[["__npc","NPC / inimigo"]]).concat(opts),true);
}
/* Monta um "ninja" provisório com o que foi digitado sobre o inimigo que ataca */
function inimigoAtacante(){
  const tipo=$("c-i-tipo").value, ef=$("c-i-ef").value, n=Math.max(0,num($("c-i-attr").value));
  const k=tipo==="Genjutsu"?"gen":TAI_LIKE.has(tipo)?"tai":"nin";
  const t={nome:$("c-i-nome").value.trim()||"Técnica do inimigo",rank:$("c-i-rank").value,tipo,elem:$("c-i-elem").value,classe:"Ofensivo",sangra:ef==="sangra",explosao:R.explos[ef]?ef:""};
  $("c-i-attr-n").textContent=({gen:"Genjutsu",tai:"Taijutsu",nin:"Ninjutsu"})[k]+" do inimigo";
  const A=norm({nome:"NPC / inimigo",attrs:{[k]:n},tecnicas:[t]});
  const auto=tech(A,t).poder; $("c-i-dano").placeholder=auto===Infinity?"derrota":"tabela: "+auto;
  const v=$("c-i-dano").value; if(v!=="") t.poder=Math.max(0,+v||0);
  return A;
}
function refreshAtk(){
  const A=people.find(x=>x.id===$("c-atk").value); const P=A?norm(A):null;
  fillSelect($("c-move"),[["basico","Golpe básico"]].concat((P?.tecnicas||[]).map((t,i)=>["t"+i,`${t.nome} (${t.rank})`])),true);
  fillSelect($("c-weap"),[["","Sem arma (soco, chute)"]].concat((P?.armas||[]).map((w,i)=>[String(i),`${w.nome} (+${num(w.dano)}, ${w.tipo})`])),true);
  const T=P?.tal||{}; const o=[];
  const ini=$("c-atk").value==="__npc";
  $("c-ini").hidden=!ini; $("c-move-w").hidden=$("c-atkopts").hidden=ini;
  if(T.nagashi) o.push(`<label class="c"><input type="checkbox" id="c-nag"> Chakra Nagashi (10 CH)</label>`);
  if(T.rival) o.push(`<label class="c"><input type="checkbox" id="c-rival"> Rival acertou antes (+50)</label>`);
  if(T.mestreArmas) o.push(`<label class="c">Mestre das Armas <input id="c-ma" type="number" min="0" max="50" step="10" value="0" style="width:70px"> de bônus</label>`);
  if(!ini) o.push(`<label class="c"><input type="checkbox" id="c-agua"> Tem água por perto (Suiton)</label>`);
  $("c-atkopts").innerHTML=o.join("");
  $("c-atkopts").querySelectorAll("input,select").forEach(x=>x.addEventListener("input",calc));
}
function refreshDef(){
  const D=people.find(x=>x.id===$("c-def").value); const P=D?norm(D):null; const T=P?.tal||{};
  const npc=!P;
  if(P) $("c-dhp").value=derive(P).hp; else if(defEraNpc!==npc) $("c-dhp").value="";
  fillSelect($("c-deftype"),(npc?[["","Ainda não sei (só o meu ataque)"]]:[]).concat([["esquiva","Esquiva (Velocidade)"],["bloqueio","Bloqueio físico (Força)"],["jutsu","Técnica (Nin/Tai + rank)"]]),defEraNpc===npc);
  if(defEraNpc!==npc) $("c-defforca").value="";
  defEraNpc=npc;
  fillSelect($("c-deftec"),[["","Outra (escolher o rank)"]].concat((P?.tecnicas||[]).map((t,i)=>[String(i),`${t.nome} (${t.rank})`,t]).filter(x=>x[2].tipo!=="Genjutsu")),true);
  const o=[`<label class="c"><input type="checkbox" id="c-cic"> Acertou a região da cicatriz (+50%)</label>`,`<label class="c"><input type="checkbox" id="c-shar"> Defensor com Sharingan ativo (+1 contra genjutsu)</label>`,`<label class="c"><input type="checkbox" id="c-kai" checked> Defensor detectou o genjutsu e usou o Kai</label>`];
  if(!T.cicatriz) o[0]=o[0].replace("<label","<label hidden");
  $("c-defopts").innerHTML=o.join("");
  $("c-defopts").querySelectorAll("input").forEach(x=>x.addEventListener("input",calc));
}
function critText(kind,lv,dbl){
  if(dbl&&lv==="Gravíssimo") return "Dois dados 10 com ferimento gravíssimo: o alvo perde um membro.";
  if(kind==="contundente") return lv==="Gravíssimo"?"Crítico: fratura exposta. Membro inutilizado até cirurgia; 20 de dano por turno até ser curado.":lv==="Grave"?"Crítico: fratura completa. Membro inutilizado até ser curado.":"Crítico: fratura incompleta. Usar o membro para selos ou andar dá 20 de dano; atacar ou defender com ele, +25.";
  if(kind==="queimadura") return lv==="Gravíssimo"?"Crítico: carbonização. Queimadura de 3º grau + efeito de fratura exposta.":lv==="Grave"?"Crítico: queimadura gravíssima. 3º grau + efeito de fratura completa.":"Crítico: queimadura crítica. Conta como 3º grau + efeito de fratura incompleta.";
  return lv==="Gravíssimo"?"Crítico: laceração grave. O narrador escolhe membro inutilizado ou pulmão perfurado (sufocamento), além de hemorragia.":"Crítico: hemorragia. O sangramento passa a tirar % da vida máxima por turno.";
}
/* Lado do atacante: tudo o que não depende do defensor */
function attackSide(A,dA,mv,W){
  const TA=A.tal, SA=A.sec, isT=mv.startsWith("t"), agua=$("c-agua")?.checked;
  const t=isT?tech(A,A.tecnicas[+mv.slice(1)],dA,{agua}):null;
  const rival=$("c-rival")?.checked?50:0, nag=$("c-nag")?.checked, ma=+($("c-ma")?.value||0);
  const o={t,isT,gen:!!(t&&t.gen),steps:[],notes:[],costExtra:0,phys:false,kind:"contundente"};
  if(o.gen){ o.atk=t.atk; o.atkN=t.atkN; o.poder=t.poder; o.cost=t.custo; return o; }
  if(isT){
    let base=t.poder; o.steps.push(`Poder de ${t.nome}: ${t.parts.join(" · ")} = ${t.poder}`);
    if(rival){base+=rival;o.steps.push("Rival +50");}
    if(TAI_LIKE.has(t.tipo)&&W&&num(W.dano)){base+=num(W.dano);o.steps.push(`${W.nome} +${num(W.dano)}`);}
    if(nag&&(TAI_LIKE.has(t.tipo)||W)){const nb=10*(A.attrs.nin|0)+2*num(SA.nagashi);base+=nb;o.costExtra+=10;o.steps.push(`Chakra Nagashi +${nb}`);}
    o.base=base; o.atk=t.atk; o.atkN=t.atkN; o.cost=t.custo;
    o.phys=PHYS.has(t.tipo)||!!(TAI_LIKE.has(t.tipo)&&W);
    o.kind=t.grauF||t.explosao?"queimadura":(W&&W.tipo==="cortante")||t.sangra?"cortante":"contundente";
    const exp=t.explosao?R.explos[t.explosao]:null;
    // desc = força da técnica que defendeu. A potência só vale para o que passar da defesa.
    o.total=base+(exp?exp.d:0);
    o.dmg=(p,desc=0)=>{const pct=p>=0?t.pPos:t.pNeg, e=exp?exp.d:0, b=base-desc; if(desc&&b<=0) return Math.max(0,e+b); return Math.max(0,Math.ceil(b*(1+pct*p/100)))+e;};
    if(exp) o.steps.push(`Explosão ${exp.n}: +${exp.d} de dano contundente`);
    if(t.grauF) o.burn=p=>t.elem==="Katon"?Math.max(10,10*Math.max(1,p))*t.grauF+5*num(SA.katon):Math.max(5,5*Math.max(1,p))*t.grauF;
    else if(exp) o.burn=p=>Math.max(5,5*Math.max(1,p))*exp.g;
    if(t.sangra) o.bleed=p=>Math.max(3,3*Math.max(1,p))+(t.elem==="Fūton"?2*num(SA.futon):0);
    o.formula=`Dano = ${base} × (1 + ${t.pPos}% × p)${t.pNeg!==t.pPos?` (p negativa: ${t.pNeg}% por ponto)`:""}${exp?` + ${exp.d}`:""}`;
    if(["S","S+"].includes(t.rank)) o.morte=["bad",`Rank ${t.rank}: morte instantânea se acertar, salvo se a defesa reduzir o dano ao nível de Rank A (400).`];
    if(nag&&t.elem==="Katon") o.notes.push(["","Chakra Nagashi com Katon: queimadura de 2º grau por turno."]);
    o.label=t.nome;
  } else {
    o.phys=true; o.kind=W?(W.tipo==="contundente"?"contundente":W.tipo==="explosivo"?"queimadura":"cortante"):"contundente";
    let extra=0;
    if(dA.forD){extra+=dA.forD;o.steps.push(`Força do atacante ${dA.forD>0?"+":""}${dA.forD}`);}
    if(num(SA.combate)){extra+=5*num(SA.combate);o.steps.push(`Combate +${5*num(SA.combate)}`);}
    if(W&&num(W.dano)){extra+=num(W.dano);o.steps.push(`${W.nome} +${num(W.dano)}`);}
    if(nag&&W){const nb=10*(A.attrs.nin|0)+2*num(SA.nagashi);extra+=nb;o.costExtra+=10;o.steps.push(`Chakra Nagashi +${nb} (10 CH)`);}
    if(ma){extra+=ma;o.steps.push(`Mestre das Armas +${ma}`);}
    if(rival){extra+=rival;o.steps.push("Rival +50");}
    o.atk=dA.F; o.atkN=`Força ${dA.F}`; o.cost=0;
    if(o.kind==="cortante"){ o.base=15+extra; o.dmg=(p,desc=0)=>desc?Math.max(0,15+extra-desc):15+extra; o.bleed=p=>Math.max(3,3*Math.max(1,p)); o.formula=`Dano = 15 + ${extra} = ${15+extra} (+ sangramento de 3 × p por turno)`; }
    else { o.base=15+extra; o.dmg=(p,desc=0)=>desc&&15+extra<=desc?0:15+5*Math.max(1,p)+extra-desc; o.formula=`Dano = 15 + 5 × p + ${extra}`; if(o.kind==="queimadura") o.burn=p=>Math.max(5,5*Math.max(1,p)); }
    o.total=o.base;
    o.label=W?`golpe com ${W.nome}`:"golpe básico";
    o.notes.push(["","Golpes básicos usam potência mínima 1."]);
  }
  if(o.costExtra) o.notes.push(["",`Custo extra de chakra: ${o.costExtra}.`]);
  return o;
}
/* Técnica usada para defender: quanto soma na potência (def) e quanto dano segura (forca) */
function defesaJutsu(D,dD,npc){
  const i=$("c-deftec").value, daFicha=!npc&&i!==""?D.tecnicas[+i]:null;
  const t=tech(D,daFicha||{nome:(npc&&$("c-defnome").value.trim())||"técnica defensiva",rank:$("c-defrank").value,tipo:$("c-defattr").value==="nin"?"Ninjutsu":"Taijutsu",classe:"Defensivo"},dD);
  $("c-defforca").placeholder="tabela: "+t.poder;
  const v=$("c-defforca").value;
  return {nome:t.nome,rank:t.rank,def:t.atk,defN:`${t.nome} (${t.rank}), ${t.atkN}`,forca:v!==""?Math.max(0,+v||0):t.poder,daFicha:!!daFicha};
}
function calc(){
  const out=$("c-out"), ini=$("c-atk").value==="__npc";
  const A0=ini?inimigoAtacante():people.find(x=>x.id===$("c-atk").value);
  if(!A0||(ini&&!people.length)){out.innerHTML=`<div class="empty">Cadastre um ninja para calcular um golpe.</div>`;return;}
  const npc=$("c-def").value==="__npc"||!people.some(x=>x.id===$("c-def").value);
  const A=norm(A0), dA=derive(A), TA=A.tal;
  const mv=ini?"t0":$("c-move").value, wi=ini?"":$("c-weap").value, W=wi!==""?A.armas[+wi]:null;
  const o=attackSide(A,dA,mv,W);
  $("c-weap-w").hidden=ini||(o.isT&&!TAI_LIKE.has(o.t.tipo));
  const dt=$("c-deftype").value, jut=!o.gen&&dt==="jutsu";
  // Sobre o NPC que defende: com o atributo dele a conta sai completa; sem ele, sai a tabela por potência
  const nattr=$("c-nattr").value, npcSabe=npc&&(o.gen||dt!==""), completo=!npc||(npcSabe&&nattr!=="");
  const nk=o.gen?"int":dt==="esquiva"?"vel":dt==="bloqueio"?"for":$("c-defattr").value;
  $("c-nattr-n").textContent=ATTRS.find(x=>x[0]===nk)[1]+" do NPC";
  const nfor=$("c-nfor").value, pedeForca=npcSabe&&o.phys&&dt!=="bloqueio";
  const D=npc?norm({nome:"NPC",attrs:{...(pedeForca?{for:Math.max(0,num(nfor))}:{}),[nk]:Math.max(0,num(nattr))}}):norm(people.find(x=>x.id===$("c-def").value));
  const dD=derive(D), TD=D.tal, dj=jut?defesaJutsu(D,dD,npc):null, desc=dj?dj.forca:0;
  $("c-deftype-w").hidden=o.gen;
  $("c-nattr-w").hidden=!npcSabe; $("c-nfor-w").hidden=!pedeForca;
  $("c-dhp-w").hidden=$("c-dice-w").hidden=!completo; $("c-defopts").hidden=!completo||(npc&&!o.gen);
  $("c-defnome-w").hidden=!(jut&&npc); $("c-deftec-w").hidden=!(jut&&!npc); $("c-defforca-w").hidden=!jut;
  $("c-defrank-w").hidden=$("c-defattr-w").hidden=!jut||dj.daFicha;
  const passa=desc?Math.max(0,(o.total||0)-desc):0;
  const choque=dj&&desc?`Choque de técnicas: ${o.total} do ataque − ${desc} de ${dj.nome} = ${passa} que passa da defesa`:"";
  if(!completo){
    if(o.gen){
      const t=o.t;
      out.innerHTML=`<div><h3>Ataque de ${esc(A.nome)}</h3><div class="big" style="margin-top:6px">${t.poder===Infinity?"Derrota":fmt(t.poder)}</div><div class="note">${t.poder===Infinity?"Rank S+: se funcionar, o alvo é derrotado":"dano psicológico de "+esc(t.nome)} · custo ${fmt(t.custo)} CH</div></div>
      <div class="steps">${esc(`Potência do genjutsu = 2d10 + ${t.atk} (${t.atkN}) − (11 + Inteligência do alvo)\nFunciona se p for 1 ou mais; com p 0 ou menos, o Kai quebra.\nDano psicológico: ${t.parts.join(" · ")}`)}</div>
      <div class="callout">Para citar no post: ${esc(t.nome)}, Rank ${esc(t.rank)}, ataque ${t.atk} para a potência${t.poder&&t.poder!==Infinity?`, ${fmt(t.poder)} de dano psicológico`:""}.</div>
      <div class="callout">O Kai custa ao alvo o mesmo chakra do genjutsu${TA.mGen&&A.attrs.gen>=6&&R.order[t.rank]>=3?" e 2 de Vigor (Mestre em Genjutsu)":""}. Crítico (se a intenção for dano): ${({C:"dois dados 10",B:"um dado 10",A:"um dado 10",S:"um dado 9 ou 10"})[t.rank.replace("—","")]||"não tem"}.</div>`;
      return;
    }
    const ps=[1,2,3,4,5,6,8,10], segurou=desc>0&&!passa;
    out.innerHTML=`<div><h3>Ataque de ${esc(A.nome)}</h3><div class="big" style="margin-top:6px">${fmt(o.isT?o.base:o.dmg(1))}</div><div class="note">${o.isT?`força de ${esc(o.label)} para citar no post`:`dano mínimo de ${esc(o.label)} (com p 1)`} · ataque ${o.atk} para a potência${o.cost?` · custo ${fmt(o.cost)} CH`:""}</div></div>
      <div class="steps">${esc([...o.steps,`Ataque para a potência: ${o.atkN} = ${o.atk}`,`Potência (p) = 2d10 + ${o.atk} − (11 + defesa do NPC)`,o.formula,...(choque?[choque]:[])].join("\n"))}</div>
      ${choque?`<div class="callout ${segurou?"bad":""}">${segurou?`A técnica do NPC (força ${fmt(desc)}) segura todo o ataque: nenhum dano passa.`:`A técnica do NPC segura ${fmt(desc)}. Passam ${fmt(passa)} de dano, e a potência só aumenta essa parte.`}</div>`:""}
      ${segurou?"":`<div><h3>Dano conforme a potência</h3><div class="tablewrap" style="margin-top:8px"><table><thead><tr><th>p</th>${ps.map(p=>`<th class="num">${p}</th>`).join("")}</tr></thead><tbody>
        <tr><td>Dano</td>${ps.map(p=>`<td class="num">${fmt(o.dmg(p,desc))}</td>`).join("")}</tr>
        ${o.burn?`<tr><td>Queimadura/turno</td>${ps.map(p=>`<td class="num">${fmt(o.burn(p))}</td>`).join("")}</tr>`:""}
        ${o.bleed?`<tr><td>Sangramento/turno</td>${ps.map(p=>`<td class="num">${fmt(o.bleed(p))}</td>`).join("")}</tr>`:""}
      </tbody></table></div><p class="note" style="margin-top:6px">O narrador calcula a defesa do NPC e escolhe a coluna. Se você souber o atributo do NPC, escolha a defesa dele e preencha: a conta sai completa. ${o.phys?"A resistência física do NPC (Força) ainda é descontada do dano. ":""}Um dado 10 é crítico.</p></div>`}
      ${[...(o.morte&&!segurou?[o.morte]:[]),...o.notes].map(([c,x])=>`<div class="callout ${c}">${esc(x)}</div>`).join("")}`;
    return;
  }
  // Conta completa, com os dados rolados
  const d1=Math.max(1,Math.min(10,+$("c-d1").value||1)), d2=Math.max(1,Math.min(10,+$("c-d2").value||1));
  const temHP=!npc||num($("c-dhp").value)>0, dhp=+$("c-dhp").value||(npc?Infinity:dD.hp), cic=$("c-cic")?.checked&&!$("c-cic").closest("label").hidden;
  let def, defN;
  if(o.gen){ def=(D.attrs.int|0)+(TD.calmo?1:0)+($("c-shar").checked?1:0); defN=`Inteligência ${D.attrs.int|0}${TD.calmo?" +1 Calmo":""}${$("c-shar").checked?" +1 Sharingan":""}`; }
  else if(dt==="esquiva"){def=dD.V;defN=`esquiva, Velocidade ${dD.V}`;}
  else if(dt==="bloqueio"){def=dD.F;defN=`bloqueio, Força ${dD.F}`;}
  else {def=dj.def;defN=dj.defN;}
  const p=(d1+d2+o.atk)-(11+def), crit=d1===10||d2===10, dbl=d1===10&&d2===10;
  const steps=[...o.steps,`Ataque: ${o.atkN} = ${o.atk}`,`Defesa: ${defN} = ${def}`,`p = (${d1} + ${d2} + ${o.atk}) − (11 + ${def}) = ${p}`];
  const notes=[...o.notes]; let big, sub;
  if(o.gen){
    const t=o.t, kaiAuto=dD.maxGen>R.order[t.rank], usedKai=$("c-kai").checked, works=!usedKai||(!kaiAuto&&p>0);
    big=works?"Funciona":"Quebrado"; sub=!usedKai?"sem Kai, a ilusão entra em efeito":kaiAuto?"Kai automático: o defensor usa genjutsu de rank maior":p<=0?"o Kai quebrou a ilusão":"o Kai falhou";
    if(works&&t.poder===Infinity) notes.push(["bad","Rank S+: o alvo é derrotado."]); else if(works&&t.poder) notes.push([t.poder>dhp?"bad":"",`Dano psicológico: ${fmt(t.poder)}. Se o acumulado passar do HP atual${temHP?` (${fmt(dhp)})`:""}, o alvo é derrotado.`]);
  } else {
    let dano=o.dmg(p,desc); const segurou=desc>0&&!passa;
    if(choque) steps.push(choque);
    steps.push(segurou?"Nada passou da defesa → 0":choque?`Potência só no que passou → ${dano}`:`${o.formula} → ${dano}`);
    if(o.phys&&npc&&pedeForca&&nfor==="") notes.push(["","Falta descontar a resistência física: preencha a Força do NPC, se souber."]);
    else if(o.phys&&!segurou){ let res=dD.forR; if(W&&W.perito&&num(A.sec.bukijutsu)){const ig=3*num(A.sec.bukijutsu);res-=ig;steps.push(`Bukijutsu ignora ${ig} de resistência`);} dano=Math.max(0,dano-res); steps.push(`Resistência física do defensor ${res>=0?"−":"+"}${Math.abs(res)} → ${dano}`); }
    if(cic&&!segurou){dano=Math.ceil(dano*1.5);steps.push(`Cicatriz ×1,5 → ${dano}`);}
    big=fmt(dano); sub=`dano de ${o.label}`;
    const after=dhp-dano, lv=wound(after,dD.hp).n;
    // Morte instantânea do Rank S/S+: não vale se a defesa baixou o dano para 400 ou menos
    if(o.morte&&!segurou) notes.unshift(desc&&dano<=R.poder.A?["",`Rank ${o.t.rank}: sem morte instantânea, porque a defesa baixou o dano para ${fmt(dano)} (até 400).`]:o.morte);
    if(segurou) notes.unshift(["",`${dj.nome} (força ${fmt(desc)}) segurou todo o ataque (${fmt(o.total)}).`]);
    else {
      if(!npc) notes.unshift([after<=0?"bad":"",`HP do defensor: ${fmt(dhp)} → ${fmt(after)} (${lv.toLowerCase()}).${after<=0?" Derrota: gasta Pontos de Sorte.":""}`]);
      else if(temHP) notes.unshift([after<=0?"bad":"",`HP do NPC: ${fmt(dhp)} → ${fmt(after)}.${after<=0?" NPC derrotado.":""}`]);
      if(o.burn) notes.push(["",`Queimadura: ${fmt(o.burn(p))} por turno.`]);
      if(o.bleed) notes.push(["",`Sangramento: ${fmt(o.bleed(p))} por turno.`]);
      if(crit) notes.unshift(["bad",npc?"Crítico! O efeito depende de quão ferido o NPC ficou; o narrador define.":critText(o.kind,lv,dbl)]);
    }
  }
  out.innerHTML=`<div><h3>Resultado</h3><div class="big" style="margin-top:6px">${big}</div><div class="note">${esc(sub)} · potência ${p}${crit?" · <b class='badc'>crítico</b>":""}</div></div>
    <div class="steps">${esc(steps.join("\n"))}</div>
    ${notes.map(([c,x])=>`<div class="callout ${c}">${esc(x)}</div>`).join("")}
    <p class="note">O hub assume que o golpe acertou. Danos e custos arredondam para cima.</p>`;
}
/* Nome de técnica do fórum: preenche rank, tipo e elemento sozinho */
$("c-i-nome").addEventListener("input",()=>{const r=jinfo($("c-i-nome").value); if(r){const t=fromDB(r); $("c-i-rank").value=t.rank; $("c-i-tipo").value=t.tipo; $("c-i-elem").value=t.elem;}});
$("c-defnome").addEventListener("input",()=>{const r=jinfo($("c-defnome").value); if(r){const t=fromDB(r); if(t.rank!=="E") $("c-defrank").value=t.rank; $("c-defattr").value=TAI_LIKE.has(t.tipo)?"tai":"nin";}});
$("c-deftec").addEventListener("input",()=>{$("c-defforca").value="";});
["c-move","c-weap","c-deftype","c-defrank","c-defattr","c-d1","c-d2","c-dhp","c-i-nome","c-i-tipo","c-i-rank","c-i-elem","c-i-attr","c-i-dano","c-i-ef","c-defnome","c-deftec","c-defforca","c-nattr","c-nfor"].forEach(id=>$(id).addEventListener("input",calc));
$("c-atk").addEventListener("input",()=>{const d=$("c-def").value; refreshAtk(); refreshDefensores(); if($("c-def").value!==d) refreshDef(); calc();});
$("c-def").addEventListener("input",()=>{$("c-deftec").value=""; $("c-defforca").value=""; refreshDef(); calc();});
$("c-roll").onclick=()=>{$("c-d1").value=1+Math.floor(Math.random()*10);$("c-d2").value=1+Math.floor(Math.random()*10);calc();};

/* ===== Tabelas de referência ===== */
let tbReady=false;
function tbl(head,rows,opt){opt=opt||{};return `<div class="tablewrap"><table><thead><tr>${head.map((h,i)=>`<th class="${i&&opt.num!==false?"num":""}">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td class="${i&&opt.num!==false?"num":""}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;}
function tbSection(id,title,lead,body){return `<section class="panel stack" id="${id}"><div><h2>${title}</h2>${lead?`<p class="note" style="margin-top:4px">${lead}</p>`:""}</div>${body}</section>`;}
function renderTabelas(){
  const root=$("tb-root");
  if(!tbReady){
    tbReady=true;
    const RK=["E","D","C","B","A","S","S+"];
    const zero={attrs:{nin:0,tai:0,gen:0,int:0,for:0,vel:0,sta:1,sel:0}};
    const cost=(tipo,r)=>tech(zero,{rank:r,tipo},derive(zero)).custo;
    const manut=(tipo,r)=>R.bplus(r)?Math.ceil(cost(tipo,r)*0.2):"—";
    const efeito={E:"não conta nas técnicas do turno",C:"Katon: queimadura 1º grau",B:"Katon: 2º grau",A:"Katon: 3º grau",S:"morte instantânea ao acertar","S+":"morte instantânea; precisa de preparação"};
    const nav=[["tb-calc","Calculadora rápida"],["tb-rank","Técnicas por rank"],["tb-tipo","Custo por tipo"],["tb-attr","Bônus de atributo"],["tb-manip","Manipulações"],["tb-golpe","Golpes e itens"],["tb-efeito","Queimaduras e explosões"],["tb-crit","Críticos"],["tb-cura","Cura e efeitos"],["tb-sec","Secundários"],["tb-vant","Vantagens"],["tb-conf","O que não combina"]];
    root.innerHTML=`
    <div class="panel stack"><div><h2>Tabelas de custo e dano</h2><p class="note" style="margin-top:4px">Tudo pelas regras do Dattebayo! RPG. Danos e custos sempre arredondam para cima.</p></div>
      <nav class="tb-nav" aria-label="Ir para">${nav.map(([i,n])=>`<a href="#tabelas" data-go="${i}">${n}</a>`).join("")}</nav></div>
    ${tbSection("tb-calc","Calculadora rápida","Escolha o tipo, o rank e os atributos (ou um ninja do hub). A tabela de potência embaixo muda junto.",`
      <div class="form-grid">
        <label class="f">Usar atributos de<select id="tq-who"><option value="">ninguém (digitar)</option></select></label>
        <label class="f">Tipo<select id="tq-tipo">${["Ninjutsu","Taijutsu","Nintaijutsu","Bukijutsu","Genjutsu","Fūinjutsu","Juinjutsu"].map(x=>`<option>${x}</option>`).join("")}</select></label>
        <label class="f">Rank<select id="tq-rank">${R.ranks.filter(r=>r!=="E").map(r=>`<option ${r==="C"?"selected":""}>${r}</option>`).join("")}</select></label>
        <label class="f">Ninjutsu<input id="tq-nin" type="number" min="0" max="6" value="2"></label>
        <label class="f">Taijutsu<input id="tq-tai" type="number" min="0" max="6" value="1"></label>
        <label class="f">Genjutsu<input id="tq-gen" type="number" min="0" max="6" value="1"></label>
        <label class="f">Força<input id="tq-for" type="number" min="0" max="6" value="1"></label>
        <label class="f">Poder extra<input id="tq-bonus" type="number" value="0"></label>
      </div>
      <div class="stats" id="tq-out"></div>
      <div id="tq-pot"></div>`)}
    <div class="tb-grid">
    ${tbSection("tb-rank","Técnicas por rank","Todo jutsu do mesmo rank tem o mesmo custo e poder base. Poder = dano (ofensiva) ou resistência (defensiva).",
      tbl(["Rank","Custo CH","Poder","Rank na potência","Vigor","Efeito"],RK.map(r=>[`<span class="rank ${R.bplus(r)?"hi":""}">${r}</span>`,R.cost[r],R.poder[r],R.pts[r],R.bplus(r)?"−1 ST":"—",efeito[r]||"—"]),{num:true})+
      `<ul class="note" style="margin:0;padding-left:18px"><li>Rank B ou maior: −1 de Vigor no turno em que é usado ou mantido (1 só por turno).</li><li>Manter custa 20% do custo por turno.</li><li>S e S+: se a defesa reduzir o dano a 400 (Rank A), não matam mais.</li><li>Na ficha: 30 jutsus derivados; no máximo 8 Rank A, 4 Rank S e 1 Rank S+.</li></ul>`)}
    ${tbSection("tb-tipo","Custo de chakra por tipo","O tipo muda o custo. Genjutsu tem tabela própria e causa dano psicológico.",
      tbl(["Rank","Ninjutsu","Taijutsu / Buki (−20)","Nintai (+20)","Fūin (×2 do C)","Juin (×2)","Genjutsu","Dano psicol."],RK.map(r=>[`<span class="rank ${R.bplus(r)?"hi":""}">${r}</span>`,cost("Ninjutsu",r),cost("Taijutsu",r),r==="E"?"—":cost("Nintaijutsu",r),cost("Fūinjutsu",r),cost("Juinjutsu",r),R.genCost[r],r==="S+"?"derrota":R.genDmg[r]||"—"]))+
      `<p class="note"><b>Manter por turno (Rank B+):</b> ${["B","A","S","S+"].map(r=>`${r}: ${manut("Ninjutsu",r)} nin / ${manut("Taijutsu",r)} tai`).join(" · ")}. Cooperação divide o custo. Fūin e Juin: 1 por batalha.</p>`)}
    ${tbSection("tb-attr","Bônus dos atributos","Dano citado no post = poder base + bônus do atributo + outros bônus.",
      tbl(["Pontos","Ninjutsu","Taijutsu","Genjutsu","Gen. potência","Força: dano","Força: resist."],[0,1,2,3,4,5].map(n=>[n,n?"+"+R.ninF[n]:"—",n?"+"+R.taiF[n]:"—",n?"+"+R.genF[n]:"não usa",n?"+"+R.genP[n]:"—","+"+R.forD[n],(R.forR[n]>0?"+":"")+R.forR[n]]))+
      `<p class="note">Taijutsu e Bukijutsu somam Taijutsu <b>e</b> Força. Nintaijutsu soma Ninjutsu e Força. Força acima de 5: +10 por ponto (15 com Músculos de Aço).</p>`)}
    ${tbSection("tb-manip","Manipulações e Rank —","Você escolhe o rank na hora; custa 20% a mais que uma técnica normal.",
      tbl(["Rank escolhido","Custo CH","Poder","Gen. livre: custo","Gen. livre: dano"],[["D",12,30,50,"—"],["C",50,100,80,100],["B",100,200,140,200]])+
      `<ul class="note" style="margin:0;padding-left:18px"><li>1 manipulação por turno não ocupa vaga; a partir da 2ª, usa vaga de jutsu.</li><li>Perícia Elemental libera as do elemento e dá +1 por turno.</li><li>Katon: cusparada de 5-10 m; dá para dividir dano e custo em vários projéteis.</li><li>Técnicas de rank variável (Susanoo, Shinra Tensei, "D a B") usam esta tabela.</li></ul>`)}
    ${tbSection("tb-golpe","Golpes básicos e itens","Golpes básicos não gastam chakra. Contam só os golpes por turno da Velocidade.",
      tbl(["Golpe","Dano","Força 1, p 1","p 3","p 5"],[["Contundente (soco, chute)","15 + 5×p + Força + arma",30,40,50],["Cortante (kunai, espada)","15 + Força + arma, e sangra",25,25,25],["Sangramento por turno","3 × p (mín. 3)",3,9,15]],{num:false})+
      tbl(["Item","Rank","Tipo","Espaço","Efeito"],[["Kunai","E","perfurocortante","1","golpe cortante"],["Kibaku Fuda","D","explosivo","0,25","1 papel = explosão pequena; 4 = média; 8 = grande"],["Kemuridama","E","—","1","fumaça de 5 m por até 1 turno"]],{num:false})+
      `<p class="note">O dano extra de cada arma fica na tabela de Itens, que o fórum ainda não publicou: use o valor da sua ficha. O defensor desconta a própria resistência física.</p>`)}
    ${tbSection("tb-efeito","Queimaduras e explosões","Queimadura repete todo turno. Grau do Katon: C = 1º, B = 2º, A+ = 3º.",
      tbl(["Origem","Fórmula","1º grau (p 1/3/5)","2º grau","3º grau"],[["Fogo comum ou explosão","5 × p × grau (mín. 5)",...[1,2,3].map(g=>[1,3,5].map(p=>5*p*g).join(" / "))],["Katon","10 × p × grau (mín. 10) + 5 por ponto de Katon",...[1,2,3].map(g=>[1,3,5].map(p=>10*p*g).join(" / "))]],{num:false})+
      tbl(["Explosão","Diâmetro","Dano","Queimadura"],Object.values(R.explos).map(e=>[e.n.split(" ")[0],e.n.match(/\((.+)\)/)[1],"+"+e.d,e.g+"º grau"]),{num:false})+
      `<p class="note">Sufocamento: −1 de Vigor por turno; com Vigor 0, derrota. Chakra Nagashi com Katon queima sempre em 2º grau.</p>`)}
    ${tbSection("tb-crit","Críticos","Um dado 10 na potência. Dois dados 10 com o alvo em ferimento gravíssimo: perde um membro.",
      tbl(["Ferimento depois do golpe","Contundente","Fogo ou raio","Corte"],[["Leve ou moderado","fratura incompleta","3º grau + fratura incompleta","hemorragia (sangra % da vida máx.)"],["Grave (40% a 10%)","fratura completa","3º grau + fratura completa","hemorragia"],["Gravíssimo (abaixo de 10%)","fratura exposta (20/turno)","carbonização","membro inutilizado ou pulmão perfurado"]],{num:false}))}
    ${tbSection("tb-cura","Cura e efeitos por rank","Remédios, venenos, pílulas e jutsus de buff, debuff ou cura usam a mesma escala.",
      tbl(["Rank","Cura imediata","Cura/turno","Vigor","Bônus","Penalidade"],[["D",50,25,"—","—","—"],["C",100,50,"—","+1","−1"],["B",150,75,1,"+1","−2"],["A",300,100,2,"+2","−3"],["S",450,150,3,"+3","−4"],["S+","—","—",4,"+4","−5"]])+
      `<p class="note">Cura por jutsu exige Iryō Ninjutsu e contato. Bônus de Força e Velocidade de jutsus e transformações param em +6.</p>`)}
    ${tbSection("tb-sec","Atributos secundários","Bônus por ponto; máximo 10 cada.",
      tbl(["Atributo","Efeito por ponto","Com 10 pontos"],[["Katon","+5 nas queimaduras","+50/turno"],["Fūton","+2 de sangramento/turno; +0,5 m/s","+20/turno"],["Raiton","+10 nas ofensivas","+100"],["Doton","+10 nas defensivas","+100"],["Suiton","+1 m e +5 com água externa","+10 m e +50"],["Combate","+5 em golpes e taijutsus","+50"],["Bukijutsu","ignora 3 de resistência com a arma","ignora 30"],["Nagashi","+2 no Chakra Nagashi","+20"],["Kekkaijutsu","+15 nas barreiras","+150"],["Fūinjutsu","+1 de potência a cada 5","+2"],["Yin / Yang","−2% de custo","−20%"]],{num:false}))}
    ${tbSection("tb-vant","Vantagens que mudam custo ou dano","",
      tbl(["Vantagem","Efeito"],[["Chakra Nagashi","10 CH por golpe: +10 por ponto de Ninjutsu na arma (Suiton +15, dura o turno)"],["Técnica Assinatura","−40 CH numa técnica Rank B+"],["Bom no que faz","4 HBs: −10% de custo; 3 HBs: +1 de potência"],["Perfeitamente Equilibrado","Yin = Yang: −2,5% por ponto"],["Rival","+50 na próxima técnica depois que o rival acerta"],["Mestre das Armas","+10 por arma diferente usada, até +50"],["Mestre em Ninjutsu","potência +3%/ponto nos ninjutsus; manter custa só Vigor"],["Músculos de Aço","dano e resistência 15/ponto; +4% de potência nos taijutsus"],["Mestre em Genjutsu","+1 de potência; Kai contra B+ custa 2 de Vigor"],["Cicatriz","+50% de dano recebido na região"],["Subnutrido","−1 de Força e −6 no bônus de Força"]],{num:false}))}
    </div>
    ${tbSection("tb-conf","! O que não combina","A lista completa, tirada das regras do fórum. No planejador e na ficha, o ! aparece sozinho quando a build tem dois itens daqui.",`<div class="stack tight" id="tb-conf-lista"></div>`)}`;
    root.querySelectorAll("[data-go]").forEach(a=>a.onclick=e=>{e.preventDefault(); const t=$(a.dataset.go); if(t) t.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});});
    ["tq-tipo","tq-rank","tq-nin","tq-tai","tq-gen","tq-for","tq-bonus"].forEach(id=>$(id).addEventListener("input",tqCalc));
    $("tq-who").addEventListener("input",()=>{const p=people.find(x=>x.id===$("tq-who").value); if(p){const a=norm(p).attrs; ["nin","tai","gen","for"].forEach(k=>$("tq-"+k).value=a[k]|0);} tqCalc();});
  }
  if(typeof tabelaConflitos==="function") tabelaConflitos();
  const sel=$("tq-who"), v=sel.value; sel.innerHTML=`<option value="">ninguém (digitar)</option>`+people.map(p=>`<option value="${esc(p.id)}">${esc(p.nome||"Sem nome")}</option>`).join(""); sel.value=people.some(p=>p.id===v)?v:"";
  tqCalc();
}
function tqCalc(){
  const g=id=>+$(id).value||0;
  const P={attrs:{nin:g("tq-nin"),tai:g("tq-tai"),gen:g("tq-gen"),int:0,for:g("tq-for"),vel:0,sta:1,sel:0}};
  const t=tech(P,{rank:$("tq-rank").value,tipo:$("tq-tipo").value,bonus:g("tq-bonus")});
  $("tq-out").innerHTML=`
    <div class="stat"><div class="k">Custo</div><div class="v">${fmt(t.custo)}<small> CH</small></div><div class="s">${esc(t.cParts.join(" · "))}</div></div>
    <div class="stat"><div class="k">${t.gen?"Dano psicológico":"Poder (citar no post)"}</div><div class="v">${t.poder===Infinity?"derrota":fmt(t.poder)}</div><div class="s">${esc(t.parts.join(" · "))}</div></div>
    <div class="stat"><div class="k">Ataque na potência</div><div class="v">${t.atk}</div><div class="s">${esc(t.atkN)}</div></div>
    <div class="stat"><div class="k">Manter / Vigor</div><div class="v">${t.bplus&&!t.gen?fmt(t.manut):"—"}</div><div class="s">${t.bplus?"−1 ST no turno":"não gasta Vigor"}</div></div>`;
  const ps=[-3,-1,1,2,3,4,5,6,8,10];
  $("tq-pot").innerHTML=t.gen?`<p class="note">Genjutsu: a potência só decide se a ilusão funciona (p de 1 para cima). Potência = 2d10 + ${t.atk} − (11 + Inteligência do alvo).</p>`:
    `<h3>Dano conforme a potência</h3><div style="margin-top:8px">${tbl(["p",...ps.map(String)],[["Dano",...ps.map(p=>fmt(Math.max(0,Math.ceil(t.poder*(1+2*p/100)))))]])}</div><p class="note">Potência = 2d10 + ${t.atk} − (11 + defesa). Cada ponto vale 2% do dano.</p>`;
}

/* ===== Sakki ===== */
function renderSakki(){ const o=people.map(p=>[p.id,p.nome||"Sem nome"]); fillSelect($("s-user"),o,true); fillSelect($("s-alvo"),o,true); pickPair($("s-user"),$("s-alvo")); sakki(); }
function sakki(){
  const U0=people.find(x=>x.id===$("s-user").value), V0=people.find(x=>x.id===$("s-alvo").value), out=$("s-out");
  if(!U0||!V0){out.innerHTML=`<div class="empty">Cadastre pelo menos dois ninjas.</div>`;return;}
  const U=norm(U0), V=norm(V0); const d1=Math.max(1,Math.min(10,+$("s-d1").value||1)), d2=Math.max(1,Math.min(10,+$("s-d2").value||1));
  const M=Math.max(-3,Math.min(3,Math.trunc((U.peric-V.peric)/10))); const p=d1+d2-11+M;
  let res, cls;
  if(V.tal.calmo){res="Imune (Calmo)";cls="ok";} else if(V.tal.assustado){res="Afetado (Assustado)";cls="badc";} else {res=p>0?"Afetado":"Resistiu";cls=p>0?"badc":"ok";}
  out.innerHTML=`<div><h3>Resultado</h3><div class="big ${cls}" style="margin-top:6px">${res}</div></div>
    <div class="steps">M = limitar(truncar((${U.peric} − ${V.peric}) / 10), −3, +3) = ${M}\np = ${d1} + ${d2} − 11 + ${M} = ${p}</div>
    ${!U.tal.sakki&&!U.tal.demonio?`<div class="callout">${esc(U.nome)} não tem o talento Sakki marcado na ficha.</div>`:""}
    <div class="callout">Afetado: −2 níveis em velocidade de movimento e de selos, e −2 de aptidão marcial, até o fim do próximo turno do alvo. Não muda dano, golpes ou jutsus por turno.</div>
    ${U.tal.demonio?`<div class="callout">Demônio: enquanto gasta Vigor todo turno, emite Sakki a até 10 m a cada turno.</div>`:""}`;
}
["s-user","s-alvo","s-d1","s-d2"].forEach(id=>$(id).addEventListener("input",sakki));
$("s-roll").onclick=()=>{$("s-d1").value=1+Math.floor(Math.random()*10);$("s-d2").value=1+Math.floor(Math.random()*10);sakki();};

$("btn-new").onclick=()=>{ if(!canWrite){setStatus("Você só tem acesso de leitura.",true);return;} selId="__novo"; editing=true; renderRoster(); renderEditor(blank()); };

/* ===== Planejador de build (dados oficiais em build.json) ===== */
let BD=null; const BTN=new Map(), BTS=new Map(), BHN=new Map(), BHS=new Map(), JREQ=new Map(), JH=new Map();
const TALN=Object.fromEntries(ALL_TAL), TALK=new Map(ALL_TAL.map(([k,n])=>[nkey(n),k]));
const BCAT={1:"Especiais (maestrias e conquistas)",2:"Físicas",3:"Psicológicas e Sociais",4:"Shinobi"};
const GRAD=[["sato-osa",6],["kage",6],["shinobigatana",5],["sannin",5],["shinobigashira",5],["hancho",5],["tokubetsu",3],["jonin",4],["chunin",2],["genin",1],["estudante",0],["academ",0]];
const gradLv=s=>{const k=nkey(s); if(!k) return 1; for(const [g,v] of GRAD) if(k.includes(g)) return v; return 1;};
const ATK={ninjutsu:"nin",taijutsu:"tai",genjutsu:"gen",inteligencia:"int",forca:"for",velocidade:"vel",stamina:"sta","selos de mao":"sel"};
const SECK=Object.fromEntries(SECS.map(([k,n])=>[nkey(n),k]));
const ELEMS=["katon","futon","raiton","doton","suiton"];
const RK_ORDER=["E","D","C","B","A","S","S+"];
let BS={who:"",tab:"tal",tv:1,f:"all",q:"",qf:"",hbf:"",open:"",sim:null,simOn:false,zero:{tal:{},hbs:[],tecnicas:[],build:{}}};
try{const s=JSON.parse(localStorage.getItem("hub-build")||"{}"); ["who","tab","tv"].forEach(k=>{if(s[k]!=null)BS[k]=s[k];});}catch(e){}
const bRemember=()=>{try{localStorage.setItem("hub-build",JSON.stringify({who:BS.who==="__link"?"":BS.who,tab:BS.tab,tv:BS.tv}));}catch(e){}};

async function loadBuild(){
  try{ const d=await (await fetch("build.json",{cache:"no-cache"})).json(); BD=d;
    d.t.forEach(t=>{BTN.set(nkey(t.n),t);BTS.set(t.s,t);});
    d.h.forEach(h=>{BHN.set(nkey(h.n),h);BHS.set(h.s,h); h.j.forEach(([n,r])=>{ if(!JREQ.has(nkey(n))) JREQ.set(nkey(n),r); });});
  }catch(e){ BD={t:[],h:[],erro:true}; }
  if(!$("view-build").hidden) renderBuild();
  if(!$("view-clas").hidden&&typeof renderClas==="function") renderClas(); if(!$("view-npc").hidden&&typeof renderNPC==="function") renderNPC();
  if(!editing&&selId&&!$("view-personagens").hidden) renderDetail();
  if(typeof conflitosProntos==="function") conflitosProntos();
}
function jutsuHBs(){ JH.clear(); JDB.forEach(r=>JH.set(nkey(r[0]),String(r[7]||"").split("/").map(s=>s.trim()).filter(Boolean))); }

/* O que a ficha já tem */
function ownHBs(p0){
  if(Array.isArray(p0.hbs)) return {list:p0.hbs.slice(),derived:false};
  const s=new Set();
  (p0.tecnicas||[]).forEach(t=>{const h=(JH.get(nkey(t.nome))||[])[0]; if(h) s.add(h);});
  (p0.habilidades||[]).forEach(hb=>{const k=nkey(hb.nome); const m=(BD?.h||[]).find(h=>k.startsWith(nkey(h.n))); if(m) s.add(m.n);});
  return {list:[...s],derived:true};
}
// O planejador abre no mesmo ninja que foi escolhido (ou salvo) na aba Personagens
function buildAbre(id){ if(BS.who===id) return; BS.who=id; BS.open=""; BS.sim=null; BS.simOn=false; BS.shareUrl=""; bRemember(); }
function bPerson(){
  if(BS.who==="__zero") return {id:"__zero",nome:"Simulação do zero",attrs:{nin:2,tai:0,gen:0,int:1,for:0,vel:0,sta:1,sel:1},graduacao:"Genin",cla:"",...BS.zero};
  if(BS.who==="__link"&&BS.link) return BS.link;
  return people.find(p=>p.id===BS.who)||null;
}
function bctx(p0){
  const p=norm(p0), b=p0.build||{}, useSim=BS.who==="__zero"||BS.simOn, sim=BS.sim;
  const X={p0,attrs:useSim&&sim?sim.attrs:p.attrs, grad:useSim&&sim?sim.grad:(p0.graduacao||""), cla:useSim&&sim?sim.cla:(p0.cla||""), sec:useSim&&sim?sim.sec:p.sec, peric:p.peric};
  X.ownT=new Set(); X.talL=talDaFicha(p); X.talL.forEach(x=>{ if(x.t) X.ownT.add(x.t.s); });
  // Desvantagens que esta build vai superar: continuam na ficha, mas a build é conferida sem elas
  X.supT=new Set((b.sup||[]).filter(s=>X.ownT.has(s)&&BTS.get(s)&&!BTS.get(s).v)); X.supT.forEach(s=>X.ownT.delete(s));
  const oh=ownHBs(p0); X.hbDerived=oh.derived; X.ownHList=oh.list;
  X.ownH=new Set(oh.list.map(n=>BHN.get(nkey(n))?.s||("?"+nkey(n))));
  X.ownJ=new Set((p0.tecnicas||[]).map(t=>nkey(t.nome)));
  X.planT=new Set((b.tal||[]).filter(s=>!X.ownT.has(s)&&!X.supT.has(s))); X.planH=new Set((b.hb||[]).filter(s=>!X.ownH.has(s))); X.planJ=new Set((b.j||[]).map(nkey).filter(k=>!X.ownJ.has(k)));
  X.hasT=n=>{const t=BTN.get(nkey(n)); return !!t&&(X.ownT.has(t.s)||X.planT.has(t.s));};
  X.hasH=n=>{const h=BHN.get(nkey(n)); const s=h?h.s:"?"+nkey(n); return X.ownH.has(s)||X.planH.has(s)||evoMantem(n,X);};
  X.hasJ=n=>X.ownJ.has(nkey(n))||X.planJ.has(nkey(n))||xBasico(n);
  X.tecs=[...(p0.tecnicas||[]).map(t=>({rank:t.rank,tipo:t.tipo})),...[...X.planJ].map(k=>{const r=JMAP.get(k); return r?{rank:r[1],tipo:r[2]}:null;}).filter(Boolean)];
  X.evo=p0.evo; evoNoCtx(X); // X.hbN = vagas de habilidade base ocupadas
  return X;
}

/* Requisitos: 1 = cumpre, 0 = não cumpre, 2 = conferir */
function cev(c,X){
  if(c&&typeof c==="object"){ const isO=!!c.o, rs=(c.o||c.a||[]).map(x=>cev(x,X));
    const st=isO?(rs.some(r=>r[0]===1)?1:rs.some(r=>r[0]===2)?2:0):(rs.some(r=>r[0]===0)?0:rs.some(r=>r[0]===2)?2:1);
    return [st,isO?"Um destes":"Todos estes",rs,isO]; }
  let s=String(c), neg=false, man=false; if(s[0]==="!"){neg=true;s=s.slice(1);} if(s[0]==="~"){man=true;s=s.slice(1);}
  const i=s.indexOf(":"), ty=i<0?s:s.slice(0,i), a=i<0?"":s.slice(i+1); let st=2, lb=s;
  if(ty==="?"){st=2;lb="aprovação da staff";}
  else if(ty==="i"){st=0;lb="escolher na criação do personagem";}
  else if(ty==="h"){const n=a.split(":")[0]; st=X.hasH(n)?1:BHN.has(nkey(n))?0:2; lb="habilidade base "+n;}
  else if(ty==="j"){st=X.hasJ(a)?1:0; lb="técnica "+a;}
  else if(ty==="c"){st=X.cla&&(nkey(X.cla).includes(nkey(a))||nkey(a).includes(nkey(X.cla)))?1:0; lb="clã "+a;}
  else if(ty==="a"){const [n,m]=a.split(":"); const k=ATK[nkey(n)]; st=k?((X.attrs[k]|0)>=+m?1:0):2; lb=`${n} ${m}`;}
  else if(ty==="s"){const [n,m]=a.split(":"); const k=SECK[nkey(n)]; st=k?(num(X.sec[k])>=+m?1:0):2; lb=`${n} ${m} (secundário)`;}
  else if(ty==="g"){st=gradLv(X.grad)>=gradLv(a)?1:0; lb="graduação "+a+" ou acima";}
  else if(ty==="t"){st=X.hasT(a)?1:0; lb="talento "+a;}
  else if(ty==="q"){const [rk,tp]=a.split(":"); const r=rk.replace(/^Rank\s*/,""); const need=RK_ORDER.indexOf(r);
    st=X.tecs.some(t=>RK_ORDER.indexOf(String(t.rank).replace("—",""))>=need&&(!tp||t.tipo===tp))?1:0; lb=`ter um ${tp||"jutsu"} Rank ${r} ou maior`;}
  else if(ty==="Q"){st=2; lb="quest "+a;}
  else if(ty==="hc"){const mx=+a.split(":")[0]; st=X.hbN<=mx?1:0; lb=`no máximo ${mx} habilidades base`;}
  else if(ty==="tr"){st=2; lb="ter transformação";}
  else if(ty==="m"){st=2; lb="missões: "+a.replace("x"," × ");}
  else if(ty==="k"){st=2; lb=a+" abates em PvP";}
  else if(ty==="d"){st=num(X.peric)>=+a?1:0; lb="Periculosidade "+a;}
  else if(ty==="u"){const [tp,r]=a.split(":"); st=2; lb=`capacidade de usar ${tp} Rank ${r}`;}
  else if(ty==="z"){st=2; lb=a;}
  else if(ty==="ht"){st=X.hasH(a)?2:0; lb=`habilidade base ${a} (conferir o nível)`;}
  else if(ty==="el"){const n=1+ELEMS.filter(e=>X.hasH(e)).length; st=(X.attrs.nin|0)>=n?1:0; lb=`Ninjutsu ${n} (1 + 1 por elemento que já tem)`;}
  if(neg){ st=st===2?2:1-st; lb="não ter "+lb; }
  if(man&&st===0) st=2;
  return [st,lb];
}
function evalReq(r,X){ if(!r||(Array.isArray(r)&&!r.length)) return [1,"",[],false]; return cev(Array.isArray(r)?{a:r}:r,X); }
/* Quantos requisitos (do primeiro nível) ainda faltam */
const missOf=items=>(items||[]).filter(x=>x&&x[0]===0).length;
const and=items=>items.some(x=>x[0]===0)?0:items.some(x=>x[0]===2)?2:1;
const ST_OF=n=>n===1?"ok":n===0?"no":"chk";

function talSt(t,X){
  if(X.supT.has(t.s)) return {st:"sup"}; if(X.ownT.has(t.s)) return {st:"tem"}; if(X.planT.has(t.s)) return {st:"plano"};
  const inn=Array.isArray(t.r)&&t.r.includes("i"); const r=inn?t.r.filter(x=>x!=="i"):t.r; const e=evalReq(r,X);
  return {st:inn?"cri":ST_OF(e[0]),e,inn,miss:missOf(e[3]?[e]:e[2])};
}
function hbEval(h,X){
  const tp=hbTransplante(h,X); // de outro clã, mas dá para transplantar (cla-exclusivas.js)
  if(tp){ const it=tpItens(tp,X); if(X.hbCheio(h.s)) it.push([0,"já tem 6 habilidades base (o limite)"]); return [and(it),it]; }
  const it=[]; const own=evalReq(h.r,X); if(own[3]) it.push(own); else if(own[2]&&own[2].length) it.push(...own[2]);
  const q=h.qs&&h.qs[0]; let qe=null;
  if(q){ qe=evalReq(q.r,X); it.push([qe[0],`quest ${q.n} (Rank ${q.rk}, ${q.p} posts, ${q.f})`,qe[2],false]); }
  else if(!(h.r&&(h.r.length||h.r.o))&&!h.cr) it.push([2,"sem requisito oficial listado (conferir)"]);
  if(X.hbCheio(h.s)) it.push([0,"já tem 6 habilidades base (o limite)"]);
  return [and(it),it];
}
function hbSt(h,X){ if(X.ownH.has(h.s)) return {st:"tem"}; if(X.planH.has(h.s)) return {st:"plano"}; const [s,it]=hbEval(h,X); return {st:ST_OF(s),it,miss:missOf(it)}; }
function questCard(q,X){ const e=evalReq(q.r,X);
  return `<div class="qcard"><div class="spread"><b>${esc(q.n)}</b><span class="b-pts">Rank ${esc(q.rk)} · ${q.p} post${q.p===1?"":"s"} · ${esc(q.f)}</span></div>
    ${q.t?`<p><b>Requisito:</b> ${esc(q.t)}</p>`:`<p><b>Requisito:</b> nenhum além da quest.</p>`}${reqTree(e[2])}
    ${q.v?`<p class="note">${esc(q.v)}</p>`:""}${q.rw?`<p class="note"><b>Recompensa:</b> ${esc(q.rw)}</p>`:""}
    <a class="note" href="https://dattebayo.ninja/quests/${esc(q.s)}" target="_blank" rel="noopener">Abrir a quest no fórum</a></div>`; }
function jSt(r,X){
  const k=nkey(r[0]); if(X.ownJ.has(k)) return {st:"tem"}; if(X.planJ.has(k)) return {st:"plano"}; if(xBasico(k)) return {st:"bas"};
  const it=[]; const hbs=JH.get(k)||[];
  if(hbs.length) it.push([hbs.some(h=>X.hasH(h))?1:0,"habilidade base "+hbs.join(" ou ")]);
  const q=JREQ.get(k); if(typeof q==="string") it.push(/^[^,]*\(opcional\)\s*$/i.test(q)?[1,"opcional: "+q.replace(/\s*\(opcional\)/i,"")]:[2,"conferir: "+q]); else if(q){ const e=evalReq(q,X); if(!e[3]&&e[2]&&e[2].length) it.push(...e[2]); else if(e[2]) it.push(e); }
  return {st:ST_OF(and(it)),it,miss:missOf(it)};
}

/* Desenho */
const BADGE={tem:["Tenho","own"],plano:["No plano","plan"],ok:["Pode pegar","ok"],no:["Falta requisito","no"],chk:["Conferir","chk"],cri:["Só na criação","cri"],sup:["Vai superar","plan"],bas:["Todo ninja tem","own"]};
const FILT=[["all","Todos"],["build","Na build"],["ok","Posso pegar"],["um","Falta 1 requisito"],["no","Falta requisito"],["chk","Conferir"],["cri","Só na criação"],["sup","Vai superar"],["bas","Todo ninja tem"],["conf","! Não combina"]];
/* s é o resultado de talSt/hbSt/jSt: {st, miss}, mais conf: a lista do que não combina (conflitos.js) */
const comConf=(s,kind,id,X)=>({...s,conf:typeof conflitosDe==="function"?conflitosDe(kind,id,X):[]});
const fmatch=(f,s)=>f==="all"||(f==="conf"?!!(s.conf&&s.conf.length):f==="build"?(s.st==="tem"||s.st==="plano"):f==="um"?(s.st==="no"&&s.miss===1):f===s.st);
function countSt(rows){ const c={}; rows.forEach(r=>{ const s=r.s; c[s.st]=(c[s.st]||0)+1; if(s.st==="tem"||s.st==="plano") c.build=(c.build||0)+1; if(s.st==="no"&&s.miss===1) c.um=(c.um||0)+1; if(s.conf&&s.conf.length) c.conf=(c.conf||0)+1; }); return c; }
/* Filtro de quest: "via" = só se pega por quest, "sem" = não tem quest */
const QF=[["","Com e sem quest"],["via","Só via quest"],["sem","Só sem quest"]];
const qfSelect=()=>`<select id="b-qf" aria-label="Filtrar por quest" style="max-width:220px">${QF.map(([v,n])=>`<option value="${v}"${BS.qf===v?" selected":""}>${n}</option>`).join("")}</select>`;
const badge=st=>`<span class="bdg ${BADGE[st][1]}">${BADGE[st][0]}</span>`;
const MARK=["✗","✓","?"];
function reqTree(rs){ if(!rs||!rs.length) return ""; return `<ul class="rq">${rs.map(r=>r[2]&&r[2].length?`<li class="r${r[0]}"><b>${MARK[r[0]]}</b> ${esc(r[1])}:${reqTree(r[2])}</li>`:`<li class="r${r[0]}"><b>${MARK[r[0]]}</b> ${esc(r[1])}</li>`).join("")}</ul>`; }
function rowHtml(kind,id,name,right,st,open,detail,conf){
  const cf=conf&&conf.length;
  const key=kind+":"+id;
  return `<div class="b-item${open?" open":""}"><button type="button" class="b-row" data-open="${esc(key)}" aria-expanded="${open}"><span class="b-name">${esc(name)}${cf?cfSelo(conf):""}</span><span class="b-right">${right}${badge(st)}</span></button>${open?`<div class="b-det">${cf?cfDetalhe(conf):""}${detail}</div>`:""}</div>`;
}
/* Botão de retirar uma desvantagem. Com ninja da ficha, só marca na build ("sup" = vai superar);
   na simulação do zero não existe ficha para proteger, então tira de uma vez. */
function supBtn(id,sai){ const n=esc(BTS.get(id)?.n||id);
  return sai?`<button type="button" class="btn" data-act="unsup" data-k="tal" data-id="${esc(id)}" aria-label="Manter ${n} na build">Desfazer</button>`
    :`<button type="button" class="btn" data-act="${BS.who==="__zero"?"unown":"sup"}" data-k="tal" data-id="${esc(id)}" aria-label="Retirar ${n} da build">Retirar</button>`; }
function actBtns(kind,id,st){
  const own=st==="tem", plan=st==="plano"; if(!canWrite&&BS.who!=="__zero") return `<p class="note">Você só pode ler este hub.</p>`;
  if(st==="bas") return `<div class="row"><button class="btn" data-act="own" data-k="${kind}" data-id="${esc(id)}">Pôr na ficha</button></div><p class="note">Todo ninja já tem este jutsu. Ponha na ficha se quiser usá-lo na calculadora.</p>`;
  if(kind==="tal"&&(st==="sup"||own&&BS.who!=="__zero"&&!BTS.get(id)?.v)) return `<div class="row">${supBtn(id,st==="sup")}<button class="btn" data-act="unown" data-k="tal" data-id="${esc(id)}">Já superei: tirar da ficha</button></div>`;
  return `<div class="row">${own?`<button class="btn" data-act="unown" data-k="${kind}" data-id="${esc(id)}">Tirar da ficha</button>`:`<button class="btn" data-act="own" data-k="${kind}" data-id="${esc(id)}">Já tenho</button>`}
    ${own?"":plan?`<button class="btn" data-act="unplan" data-k="${kind}" data-id="${esc(id)}">Tirar do plano</button>`:`<button class="btn primary" data-act="plan" data-k="${kind}" data-id="${esc(id)}">Pôr no plano</button>`}</div>`;
}
function chipsHtml(counts,total){ return `<div class="chips b-f">${FILT.filter(([f])=>f==="all"||counts[f]||f===BS.f).map(([f,n])=>[f,f==="ok"&&BS.tab==="j"?"Posso aprender":n]).map(([f,n])=>`<button type="button" class="fchip" data-f="${f}" aria-pressed="${BS.f===f}">${n} (${f==="all"?total:counts[f]||0})</button>`).join("")}</div>`; }

/* Várias builds no mesmo ninja.
   A build aberta fica em p0.build (como antes). As outras ficam guardadas em p0.builds,
   e p0.bAtiva diz qual posição da lista está aberta. */
const bClean=b=>({tal:[...(b?.tal||[])],hb:[...(b?.hb||[])],j:[...(b?.j||[])],sup:[...(b?.sup||[])]});
function bList(p0){
  const L=(Array.isArray(p0.builds)&&p0.builds.length?p0.builds:[{nome:"Build 1"}]).map(x=>({nome:x.nome||"Build",...bClean(x)}));
  const i=Math.max(0,Math.min(p0.bAtiva|0,L.length-1));
  L[i]={nome:L[i].nome,...bClean(p0.build)}; // a aberta sempre vem de p0.build
  return {L,i};
}
function bMulti(act,val){
  const p0=bPerson(); if(!p0) return; if(!canWrite&&p0.id!=="__zero"&&p0.id!=="__link") return;
  let {L,i}=bList(p0);
  if(act==="switch"){ i=+val; }
  else if(act==="new"){ L.push({nome:`Build ${L.length+1}`,tal:[],hb:[],j:[],sup:[]}); i=L.length-1; }
  else if(act==="dup"){ L.push({...bClean(L[i]),nome:`${L[i].nome} (cópia)`}); i=L.length-1; }
  else if(act==="del"){ if(L.length<2||!confirm(`Apagar a build “${L[i].nome}”?`)) return; L.splice(i,1); i=Math.max(0,i-1); }
  else if(act==="rename"){ L[i].nome=String(val||"").trim().slice(0,40)||`Build ${i+1}`; }
  BS.open="";
  return bSave(p0,{builds:L,bAtiva:i,build:bClean(L[i])});
}

/* A simulação está diferente da ficha? */
function simDiff(p0,sim){ const pn=norm(p0);
  return ATTRS.some(([k])=>(sim.attrs[k]|0)!==(pn.attrs[k]|0)) || (sim.grad||"")!==(p0.graduacao||"Genin") || (sim.cla||"")!==(p0.cla||"")
    || Object.keys(sim.sec).some(k=>num(sim.sec[k])!==num(pn.sec[k])); }
// Sai do planejador e mostra a ficha deste ninja na aba Personagens
function abrirFicha(id){
  selId=id; editing=false; renderRoster(); renderDetail();
  if(location.hash!=="#personagens"){ history.pushState(null,"","#personagens"); } route();
  $("detail").scrollIntoView({block:"start"}); // no celular a lista de ninjas vem antes da ficha
}
function simApply(){
  const p0=bPerson(); if(!p0||p0.id==="__zero"||!canWrite) return;
  const sim=BS.sim, r=attrRules(sim.attrs);
  if(r.msgs.length){ setStatus("Ajuste os atributos antes de aplicar: "+r.msgs[0],true); return; }
  const sec={...(p0.sec||{})}; Object.keys(sim.sec).forEach(k=>{ if(num(sim.sec[k])) sec[k]=num(sim.sec[k]); else delete sec[k]; });
  BS.simOn=false; BS.sim=null;
  bSave(p0,{attrs:{...sim.attrs},graduacao:sim.grad,cla:sim.cla,sec});
  setStatus(`Valores simulados aplicados na ficha de ${p0.nome||"ninja"}.`);
  if(p0.id!=="__link") abrirFicha(p0.id); // a build do link não tem ficha guardada para mostrar
}
function renderBuild(){
  const root=$("b-root"); if(!root) return;
  if(!BD){ root.innerHTML=`<div class="panel empty">Carregando talentos e habilidades base…</div>`; return; }
  if(BD.erro){ root.innerHTML=`<div class="panel empty">Não deu para carregar os dados do fórum. Recarregue a página.</div>`; return; }
  if(!JH.size&&JDB.length) jutsuHBs();
  if(BS.who!=="__zero"&&!(BS.who==="__link"&&BS.link)&&!people.some(p=>p.id===BS.who)) BS.who=people[0]?.id||"__zero";
  const p0=bPerson(); const pn=norm(p0);
  if(!BS.sim||BS.sim.of!==BS.who) BS.sim={of:BS.who,attrs:{...pn.attrs},grad:p0.graduacao||"Genin",cla:p0.cla||"",sec:{...pn.sec}};
  // Veio do guia de clãs ("Montar build com este clã"): simula o ninja como membro daquele clã
  if(BS.wantCla){ BS.sim.cla=BS.wantCla; BS.simOn=true; BS.simOpen=true; BS.wantCla=""; }
  const X=bctx(p0);
  const fora=claEscondidas(X), listaH=BD.h.filter(h=>!fora.h.includes(h)), listaJ=JDB.filter(r=>!fora.j(r)); // sem as HBs exclusivas de outros clãs
  // pontos
  const pts=(set,adv)=>[...set].map(s=>BTS.get(s)).filter(t=>t&&!!t.v===adv).reduce((a,t)=>a+t.c,0);
  const fT=(adv,o)=>talPontos(X.talL.filter(x=>x.vant===adv&&(!o||o.includes(x.orig)))); // talento inato do clã não gasta pontos
  const vT=fT(true), vP=pts(X.planT,true), dS=pts(X.supT,false), dT=fT(false), dP=pts(X.planT,false);
  const planned=[...[...X.planT].map(s=>["tal",s,BTS.get(s)?.n||s]),...[...X.planH].map(s=>["hb",s,BHS.get(s)?.n||s]),...[...X.planJ].map(k=>["j",JMAP.get(k)?.[0]||k,JMAP.get(k)?.[0]||k]),...[...X.supT].map(s=>["sup",s,"Superar "+(BTS.get(s)?.n||s)])];
  const opts=people.map(p=>`<option value="${esc(p.id)}"${p.id===BS.who?" selected":""}>${esc(p.nome||"Sem nome")}</option>`).join("")+`<option value="__zero"${BS.who==="__zero"?" selected":""}>Simulação do zero (não salva)</option>`+(BS.link?`<option value="__link"${BS.who==="__link"?" selected":""}>Build do link: ${esc(BS.link.nome||"Sem nome")} (não salva)</option>`:"");
  const sim=BS.sim, simOn=BS.who==="__zero"||BS.simOn;
  let html=`<div class="panel stack">
    <div class="spread"><h2>Planejador de build</h2><div class="row" style="align-items:flex-end"><label class="f" style="min-width:220px">Ninja<select id="b-who">${opts}</select></label><button type="button" class="btn primary" id="b-share">Copiar link da build</button></div></div>
    ${BS.shareUrl?`<div class="stack tight"><label class="f">Link desta build (já copiado; se não colar, copie daqui)<input id="b-share-url" readonly value="${esc(BS.shareUrl)}"></label></div>`:""}
    ${BS.who==="__link"?`<div class="box stack tight" style="border:1px solid var(--accent);border-radius:8px;padding:10px 12px"><p><b>Você está vendo uma build que alguém compartilhou.</b> Pode mexer à vontade: nada aqui é salvo até você guardar.</p><div class="row"><button type="button" class="btn primary" id="b-keep">Guardar nas minhas fichas</button></div></div>`:""}
    <p class="note">Marque o que o ninja já tem e ponha no plano o que quer pegar. O hub confere os requisitos oficiais do fórum (lidos em ${esc(BD.data.split("-").reverse().join("/"))}) contando o que já está no plano, então dá para planejar em cadeia. Os requisitos das habilidades base vêm das quests do fórum; o que depende da staff (cenas, acesso a kinjutsu, “capacidade de usar”) aparece como “Conferir”.</p>
    <div class="stats">
      <div class="stat"><div class="k">Vantagens</div><div class="v">${vT}${vP?`<small> +${vP}</small>`:""}<small> pts</small></div><div class="s">${fT(true,["inicial"])} iniciais · ${fT(true,["adquirido"])} depois${fT(true,[""])?` · ${fT(true,[""])} sem origem`:""}${vP?" + plano":""}</div></div>
      <div class="stat"><div class="k">Desvantagens</div><div class="v">${dT}${dS?`<small> −${dS}</small>`:""}${dP?`<small> +${dP}</small>`:""}<small> pts</small></div><div class="s">na ficha${dS?" − a superar":""}${dP?" + no plano":""}</div></div>
      <div class="stat"><div class="k">Habilidades base</div><div class="v ${X.hbN>6?"badc":""}">${X.hbN}<small> de 6</small></div><div class="s">${X.ownH.size} na ficha${X.planH.size?` + ${X.planH.size} no plano`:""}${X.trocas.size?` · ${X.trocas.size} ${X.trocas.size>1?"viraram":"virou"} evolução`:""}${X.extras.length?` · ${X.extras.length} extra${X.extras.length>1?"s":""}`:""}</div></div>
      <div class="stat"><div class="k">Técnicas</div><div class="v">${X.ownJ.size}${X.planJ.size?`<small> +${X.planJ.size}</small>`:""}</div><div class="s">${X.planJ.size?"na ficha + no plano":"na ficha"}${xVagas(X).usa?` · ${xVagas(X).usa} extra${xVagas(X).usa>1?"s":""}`:""}</div></div>
    </div>
    ${evoResumo(X,canWrite||BS.who==="__zero"||BS.who==="__link")}
    ${talBloco(pn,BS.who==="__zero"?"Talentos marcados como “Já tenho”":`Talentos na ficha de ${p0.nome||"ninja"}`,canWrite?{sup:X.supT,aviso:BS.who==="__zero"?"":"“Retirar” vale só nesta build, a ficha não muda"}:null)}
    ${X.hbDerived&&BS.who!=="__zero"?`<p class="note">Habilidades base deduzidas das técnicas e habilidades da ficha: ${esc(X.ownHList.join(", ")||"nenhuma")}. Use “Já tenho” na aba Habilidades base para acertar.</p>`:""}
    ${(()=>{ const {L,i}=bList(p0); const can=canWrite||BS.who==="__zero"||BS.who==="__link";
      return `<div class="row b-builds"><label class="f" style="min-width:180px">Build aberta<select id="b-bsel">${L.map((x,k)=>`<option value="${k}"${k===i?" selected":""}>${esc(x.nome)} (${x.tal.length+x.hb.length+x.j.length+x.sup.length})</option>`).join("")}</select></label>
        ${can?`<label class="f" style="min-width:160px">Nome da build<input id="b-bname" maxlength="40" value="${esc(L[i].nome)}"></label>
        <button type="button" class="btn" data-bm="new">Nova build</button><button type="button" class="btn" data-bm="dup">Duplicar</button>${L.length>1?`<button type="button" class="btn danger" data-bm="del">Apagar esta</button>`:""}`:""}</div>
      <p class="note">Cada build é um plano diferente para o mesmo ninja (por exemplo, uma focada em Ninjutsu e outra em Taijutsu). O que está em “Já tenho” vale para todas.</p>`; })()}
    ${planned.length?`<div class="stack tight"><h3>No plano</h3><div class="chips">${planned.map(([k,id,n])=>`<span class="pchip">${esc(n)}${typeof cfSelo==="function"&&k!=="sup"?cfSelo(conflitosDe(k,id,X)):""}<button type="button" aria-label="Tirar ${esc(n)} do plano" data-act="${k==="sup"?"unsup":"unplan"}" data-k="${k==="sup"?"tal":k}" data-id="${esc(id)}">×</button></span>`).join("")}</div></div>`:""}
    ${typeof cfResumo==="function"?cfResumo(X,"Não combina nesta build"):""}
    <details class="box" id="b-simbox"${BS.who==="__zero"||BS.simOpen?" open":""}><summary>Simular atributos, graduação e clã</summary>
      ${BS.who==="__zero"?"":`<label class="c" style="margin-bottom:8px"><input type="checkbox" id="b-simon"${BS.simOn?" checked":""}> Usar estes valores no lugar da ficha (só aqui, não salva)</label>`}
      <div class="form-grid">${ATTRS.map(([k,n])=>`<label class="f">${n}<input type="number" min="0" max="6" data-sa="${k}" value="${sim.attrs[k]|0}"></label>`).join("")}
        <label class="f">Graduação<select id="b-grad">${["Estudante","Genin","Chūnin","Tokubetsu Jōnin","Jōnin","Jōnin Hanchō","Sato-osa"].map(g=>`<option${gradLv(g)===gradLv(sim.grad)&&nkey(g).slice(0,4)===nkey(sim.grad).slice(0,4)?" selected":""}>${g}</option>`).join("")}</select></label>
        <label class="f">Clã<input id="b-cla" value="${esc(sim.cla)}"></label></div>
      <div class="form-grid" style="margin-top:8px">${[["katon","Katon"],["futon","Fūton"],["raiton","Raiton"],["doton","Doton"],["suiton","Suiton"],["yin","Yin"],["yang","Yang"]].map(([k,n])=>`<label class="f">${n} (secundário)<input type="number" min="0" max="10" data-ss="${k}" value="${num(sim.sec[k])}"></label>`).join("")}</div>
      ${(()=>{ const r=attrRules(sim.attrs); return `<p class="note" style="margin-top:8px">Soma dos atributos: <b class="${r.soma>ATTR_MAX_SUM?"badc":""}">${r.soma}</b> de ${ATTR_MAX_SUM}.</p>${r.msgs.map(m=>`<div class="callout">${esc(m)}</div>`).join("")}`; })()}
      ${simOn?"":`<p class="note" style="margin-top:6px">Desligado: os requisitos usam os valores da ficha.</p>`}
      ${BS.who==="__zero"?"":`<div class="row" style="margin-top:8px"><button type="button" class="btn" id="b-sim-reset">Voltar aos valores da ficha</button>${canWrite?`<button type="button" class="btn primary" id="b-sim-apply"${simDiff(p0,sim)&&!attrRules(sim.attrs).msgs.length?"":" disabled"}>Aplicar na ficha</button>`:""}</div>
      <p class="note">Nada aqui muda a ficha até você clicar em “Aplicar na ficha”.${BS.who==="__link"?"":" Aí o hub salva e abre a ficha do ninja."}</p>`}
    </details>
    <div class="spread"><nav class="tabs" aria-label="O que planejar">
      <a href="#build" data-tab="tal" aria-current="${BS.tab==="tal"?"page":"false"}">Talentos (${BD.t.length})</a>
      <a href="#build" data-tab="hb" aria-current="${BS.tab==="hb"?"page":"false"}">Habilidades base (${listaH.length})</a>
      <a href="#build" data-tab="j" aria-current="${BS.tab==="j"?"page":"false"}">Jutsus (${listaJ.length})</a></nav>
      <input id="b-q" type="search" placeholder="Buscar por nome" value="${esc(BS.q)}" style="max-width:280px"></div>
  </div>`;
  const q=nkey(BS.q);
  const body=[];
  if(BS.tab==="tal"){
    const list=BD.t.filter(t=>!!t.v===!!BS.tv);
    const rows=list.filter(t=>!BS.qf||(BS.qf==="via")===!!t.q).map(t=>({t,s:comConf(talSt(t,X),"tal",t.s,X)})).filter(r=>!q||nkey(r.t.n).includes(q));
    const counts=countSt(rows);
    const vis=rows.filter(r=>fmatch(BS.f,r.s));
    body.push(`<div class="row"><button type="button" class="btn${BS.tv?" primary":""}" data-tv="1">Vantagens (${BD.t.filter(t=>t.v).length})</button><button type="button" class="btn${BS.tv?"":" primary"}" data-tv="0">Desvantagens (${BD.t.filter(t=>!t.v).length})</button>${qfSelect()}</div>`);
    body.push(chipsHtml(counts,rows.length));
    [1,2,3,4].forEach(k=>{ const g=vis.filter(r=>r.t.k===k).sort((a,b)=>a.t.n.localeCompare(b.t.n,"pt")); if(!g.length) return;
      body.push(`<h4 class="b-grp">${BCAT[k]} <span>(${g.length})</span></h4><div class="b-list">${g.map(({t,s})=>{ const open=BS.open==="tal:"+t.s;
        const det=open?`${t.d?`<p>${esc(t.d)}</p>`:""}${t.e?`<div class="txt"><h3>Efeito</h3><p>${esc(t.e)}</p></div>`:""}${t.sp?`<p class="note"><b>Especial:</b> ${esc(t.sp)}</p>`:""}${t.rt?`<p><b>Requisito:</b> ${esc(t.rt)}</p>`:""}${s.inn?`<p class="note">Só pode ser escolhido na criação do personagem.</p>`:""}${s.e&&s.e[2]&&s.e[2].length?`<div><h3>Requisitos</h3>${reqTree(s.e[3]?[s.e]:s.e[2])}</div>`:s.st==="tem"||s.st==="plano"||s.st==="sup"?"":`<p class="note">Sem requisitos.</p>`}${t.m>1?`<p class="note">Pode ser pego até ${t.m} vezes.</p>`:""}${t.q?`<p class="note"><b>Quest:</b> <a href="https://dattebayo.ninja/quests/${esc(t.q[0])}" target="_blank" rel="noopener">${esc(t.q[1])} ${esc(t.n)}</a> · Rank ${esc(t.q[2])} · ${t.q[3]} post${t.q[3]===1?"":"s"} · ${esc(t.q[4])}</p>`:(t.v?`<p class="note">Sem quest no catálogo para pegar depois da criação.</p>`:"")}${s.st==="tem"&&(canWrite||BS.who==="__zero")?`<label class="f" style="max-width:220px">De onde veio<select data-orig="${esc(t.s)}">${talOrigOpcoes((X.talL.find(x=>x.t===t)||{}).orig)}</select></label>`:""}${actBtns("tal",t.s,s.st)}`:"";
        return rowHtml("tal",t.s,t.n,`<span class="b-pts">${t.c} pt${t.c===1?"":"s"}</span>`,s.st,open,det,s.conf); }).join("")}</div>`); });
    if(!vis.length) body.push(`<div class="empty">Nada nesse filtro.</div>`);
  } else if(BS.tab==="hb"){
    const viaQ=h=>h.qs.length>0&&!h.cr; // não dá para escolher na criação, só pela quest
    const rows=listaH.filter(h=>!BS.qf||(BS.qf==="via"?viaQ(h):!h.qs.length)).map(h=>({h,s:comConf(hbSt(h,X),"hb",h.s,X)})).filter(r=>!q||nkey(r.h.n).includes(q));
    const counts=countSt(rows);
    const vis=rows.filter(r=>fmatch(BS.f,r.s));
    body.push(`<div class="row">${qfSelect()}</div>`);
    body.push(chipsHtml(counts,rows.length));
    body.push(`<p class="note">As vagas são as do site em ${esc(BD.data.split("-").reverse().join("/"))} e mudam com o tempo. Limite: 6 habilidades base por ninja (as kekkei genkais elementais, como Bakuton e Hyōton, e o Fushi Tensei são extras e não contam). A que evolui de outra, como o Mangekyō, fica no lugar dela e não gasta vaga nova.</p>`);
    body.push(claAviso(fora,"Habilidades"));
    [...new Set(listaH.map(h=>h.k))].forEach(k=>{ const g=vis.filter(r=>r.h.k===k); if(!g.length) return;
      body.push(`<h4 class="b-grp">${esc(k)} <span>(${g.length})</span></h4><div class="b-list">${g.map(({h,s})=>{ const open=BS.open==="hb:"+h.s;
        const nj=JDB.filter(r=>(JH.get(nkey(r[0]))||[]).includes(h.n)).length;
        const own=evalReq(h.r,X), tp=hbTransplante(h,X), dono=hbClas(h).join(" ou ");
        const det=open?`${tp?`<div class="stack tight"><h3>Por transplante</h3>${reqTree(s.it||tpItens(tp,X))}<p class="note">Este ninja não é do clã ${esc(dono)}, então só pode ter esta habilidade por transplante. Cada ninja pode ter 2 habilidades transplantadas (cientistas, 3). Regra: “${esc(tp.fonte)}”</p></div><h3>Para quem é do clã ${esc(dono)}</h3>`:""}${h.rq?`<p><b>Na página da habilidade:</b> ${esc(h.rq)}</p>`:""}${own[2]&&own[2].length?`<div><h3>Para ter acesso</h3>${reqTree(own[3]?[own]:own[2])}</div>`:""}${h.qs.length?`<div class="stack tight"><h3>${h.qs.length>1?"Quests":"Quest"}</h3>${h.qs.map(q=>questCard(q,X)).join("")}</div>`:`<p class="note">Não tem quest no catálogo: vem da criação, do clã, de outras habilidades base ou de evento.</p>`}${evoDetalhe(h,X,canWrite||BS.who==="__zero"||BS.who==="__link")}${X.hbCheio(h.s)&&s.st!=="tem"&&s.st!=="plano"?`<p class="note badc">Já tem 6 habilidades base (o limite).</p>`:""}<p class="note">${nj} técnica(s) nesta habilidade base. ${h.cr?`Pode ser escolhida na criação${tp?" por quem é do clã":""}.`:"Não pode ser escolhida na criação."}</p>
          <div class="row">${actBtns("hb",h.s,s.st)}<button class="btn" data-seej="${esc(h.n)}">Ver técnicas</button></div><a class="note" href="https://dattebayo.ninja/habilidades-base/${esc(h.s)}" target="_blank" rel="noopener">Abrir no fórum</a>`:"";
        const right=`${evoEtiqueta(h,X)}${h.v?`<span class="b-pts">${esc(h.v.replace("vaga(s)","vagas").replace("1 vagas","1 vaga"))}</span>`:""}${tp?`<span class="b-pts">· só por transplante</span>`:h.cr?`<span class="b-pts">na criação</span>`:""}`;
        return rowHtml("hb",h.s,h.n,right,s.st,open,det,s.conf); }).join("")}</div>`); });
    if(!vis.length) body.push(`<div class="empty">Nada nesse filtro.</div>`);
  } else {
    const hbCount={}; listaJ.forEach(r=>(JH.get(nkey(r[0]))||[]).forEach(h=>{ if(!fora.nomes.has(nkey(h))) hbCount[h]=(hbCount[h]||0)+1; }));
    const mine=new Set(BD.h.filter(h=>X.ownH.has(h.s)||X.planH.has(h.s)).map(h=>h.n));
    if(BS.hbf&&BS.hbf!=="__mine"&&!BS.hbf.startsWith("__x")&&!hbCount[BS.hbf]) BS.hbf=""; // a habilidade filtrada ficou escondida
    let src=listaJ;
    if(BS.hbf==="__mine") src=listaJ.filter(r=>(JH.get(nkey(r[0]))||[]).some(h=>mine.has(h)));
    else if(BS.hbf.startsWith("__x")) src=listaJ.filter(xFiltra(BS.hbf));
    else if(BS.hbf) src=listaJ.filter(r=>(JH.get(nkey(r[0]))||[]).includes(BS.hbf));
    const rows=src.map(r=>({r,s:comConf(jSt(r,X),"j",r[0],X)})).filter(x=>!q||nkey(x.r[0]).includes(q));
    const counts=countSt(rows);
    const vis=rows.filter(x=>fmatch(BS.f,x.s));
    const hbNames=Object.keys(hbCount).sort((a,b)=>a.localeCompare(b,"pt"));
    body.push(`<div class="row"><select id="b-hbf" style="max-width:320px"><option value="">Todas as HBs e extras (${listaJ.length} jutsus)</option><option value="__mine"${BS.hbf==="__mine"?" selected":""}>Só das minhas HBs (na ficha e no plano)</option>${xOpcoes(BS.hbf)}<optgroup label="Por habilidade base">${hbNames.map(h=>`<option value="${esc(h)}"${BS.hbf===h?" selected":""}>${esc(h)} (${hbCount[h]})</option>`).join("")}</optgroup></select></div>`);
    body.push(BS.hbf.startsWith("__x")?xAviso(X):claAviso(fora,"Técnicas"));
    body.push(chipsHtml(counts,rows.length));
    const rk=r=>{const x=String(r).replace("—",""); const i=RK_ORDER.indexOf(x); return x==="?"?10:i<0?9:i;};
    const groups={}; vis.forEach(x=>{(groups[x.r[1]]=groups[x.r[1]]||[]).push(x);});
    Object.keys(groups).sort((a,b)=>rk(a)-rk(b)||a.localeCompare(b)).forEach(g=>{ const arr=groups[g].sort((a,b)=>a.r[0].localeCompare(b.r[0],"pt"));
      body.push(`<h4 class="b-grp">${g==="?"?"Rank a conferir":g==="—"?"Rank variável (—)":"Rank "+esc(g)} <span>(${arr.length})</span></h4><div class="b-list">${arr.map(({r,s})=>{ const open=BS.open==="j:"+r[0];
        const t=open?tech(X.p0,fromDB(r)):null;
        const det=open?`<p class="note">${esc(r[2])} · ${esc(xDe(r[0])?xRotulo(xDe(r[0])):String(r[7]||"").split("/").join(" ou "))}${r[5]&&!String(r[7]||"").includes(r[5])?" · "+esc(r[5]):""}</p>${s.it?`<div><h3>Requisitos</h3>${reqTree(s.it)||`<p>Nenhum além de uma vaga de jutsu extra.</p>`}</div>`:""}${xDe(r[0])?xDetalhe(xDe(r[0])):""}
          <p class="note">Com a ficha de ${esc(p0.nome||"")}: custo ${fmt(t.custo)} CH · ${t.gen?"dano psicológico":"poder"} ${t.poder===Infinity?"derrota":fmt(t.poder)} · ataque ${t.atk} na potência.</p>${actBtns("j",r[0],s.st)}`:"";
        return rowHtml("j",r[0],r[0],`<span class="b-pts">${xDe(r[0])?"extra · ":""}Rank ${esc(r[1])}</span>`,s.st,open,det,s.conf); }).join("")}</div>`); });
    if(!vis.length) body.push(`<div class="empty">Nada nesse filtro.</div>`);
  }
  root.innerHTML=html+`<div class="panel stack">${body.join("")}</div>`;
}

/* Ações */
async function bSave(p0,patch){
  if(p0.id==="__zero"){ Object.assign(BS.zero,patch); renderBuild(); return; }
  if(p0.id==="__link"){ Object.assign(BS.link,patch); BS.shareUrl=""; renderBuild(); return; }
  Object.assign(p0,patch); renderBuild(); if(local) persistLocal();
  if(db&&!local&&canWrite){ try{ patch.atualizado=new Date().toISOString(); await db.collection("personagens").doc(p0.id).update(patch); }
    catch(e){ if(e&&e.code==="invalid_argument") canWrite=false; setStatus("Não deu para salvar o plano: "+(e.message||e.code),true); } }
}
function bAct(act,kind,id){
  const p0=bPerson(); if(!p0) return; const X=bctx(p0);
  const b={tal:[...(p0.build?.tal||[])],hb:[...(p0.build?.hb||[])],j:[...(p0.build?.j||[])],sup:[...(p0.build?.sup||[])]};
  const rm=(arr,v)=>arr.filter(x=>nkey(x)!==nkey(v));
  if(act==="plan"){ b[kind]=rm(b[kind],id).concat([id]); return bSave(p0,{build:b}); }
  if(act==="unplan"){ b[kind]=rm(b[kind],id); return bSave(p0,{build:b}); }
  if(act==="sup"||act==="unsup"){ b.sup=rm(b.sup,id); if(act==="sup") b.sup.push(id); return bSave(p0,{build:b}); }
  const own=act==="own"; if(kind==="tal") b.sup=rm(b.sup,id);
  if(kind==="tal"){ const t=BTS.get(id); const key=TALK.get(nkey(t.n))||t.s; const tal={...(p0.tal||{})}, talOrig={...(p0.talOrig||{})}; b.tal=rm(b.tal,id);
    const peso=/^sobrepeso-(\d)0kg/.exec(t.s); // Sobrepeso é um número na ficha (0 a 3), não uma marca
    if(peso){ delete tal[t.s]; if(!own) delete talOrig.sobrepeso; return bSave(p0,{tal,talOrig,sobrepeso:own?+peso[1]:0,build:b}); }
    if(own){ tal[key]=true; talOrig[key]=talOrig[key]||(p0.id==="__zero"?"inicial":"adquirido"); } else [key,t.s].forEach(k=>{ delete tal[k]; delete talOrig[k]; });
    return bSave(p0,{tal,talOrig,build:b}); }
  if(kind==="hb"){ const h=BHS.get(id); let list=X.ownHList.filter(n=>nkey(n)!==nkey(h.n)); if(own) list.push(h.n); b.hb=rm(b.hb,id); return bSave(p0,{hbs:list,hbCount:hbVagas(list.map(nkey),p0.evo),build:b}); }
  if(kind==="j"){ let tec=(p0.tecnicas||[]).filter(t=>nkey(t.nome)!==nkey(id)); if(own){const r=JMAP.get(nkey(id)); tec.push(r?fromDB(r):{nome:id,rank:"C",tipo:"Ninjutsu"});} b.j=rm(b.j,id); return bSave(p0,{tecnicas:tec,build:b}); }
}
(function(){
  const root=$("b-root");
  root.addEventListener("click",e=>{
    if(e.target.closest("#b-share")){ shareBuild(); return; }
    if(e.target.closest("#b-keep")){ keepLinkBuild(); return; }
    if(e.target.id==="b-share-url"){ e.target.select(); return; }
    const t=e.target.closest("[data-open],[data-act],[data-tab],[data-tv],[data-f],[data-seej],[data-bm],#b-sim-apply,#b-sim-reset"); if(!t) return;
    if(t.dataset.open!=null){ BS.open=BS.open===t.dataset.open?"":t.dataset.open; renderBuild(); const el=root.querySelector(`[data-open="${CSS.escape(t.dataset.open)}"]`); if(el) el.focus(); return; }
    if(t.dataset.act){ bAct(t.dataset.act,t.dataset.k,t.dataset.id); return; }
    if(t.dataset.tab){ e.preventDefault(); BS.tab=t.dataset.tab; BS.f="all"; BS.open=""; bRemember(); renderBuild(); return; }
    if(t.dataset.tv!=null){ BS.tv=+t.dataset.tv; BS.f="all"; bRemember(); renderBuild(); return; }
    if(t.dataset.f){ BS.f=t.dataset.f; renderBuild(); return; }
    if(t.dataset.bm){ bMulti(t.dataset.bm); return; }
    if(t.id==="b-sim-apply"){ simApply(); return; }
    if(t.id==="b-sim-reset"){ BS.sim=null; renderBuild(); return; }
    if(t.dataset.seej){ BS.tab="j"; BS.hbf=t.dataset.seej; BS.f="all"; BS.open=""; renderBuild(); }
  });
  root.addEventListener("change",e=>{
    const t=e.target;
    if(t.id==="b-who"){ BS.who=t.value; BS.open=""; BS.sim=null; BS.shareUrl=""; bRemember(); renderBuild(); return; }
    if(t.dataset.orig){ const p0=bPerson(), x=bctx(p0).talL.find(x=>x.t&&x.t.s===t.dataset.orig); if(!x) return; const talOrig={...(p0.talOrig||{})}; if(t.value) talOrig[x.k]=t.value; else delete talOrig[x.k]; bSave(p0,{talOrig}); return; }
    if(t.dataset.evo){ const p0=bPerson(); if(!p0) return; const evo=(p0.evo||[]).filter(k=>k!==t.dataset.evo); if(t.checked) evo.push(t.dataset.evo);
      bSave(p0,{evo,...(Array.isArray(p0.hbs)?{hbCount:hbVagas(p0.hbs.map(nkey),evo)}:{})}); return; }
    if(t.id==="b-simon"){ BS.simOn=t.checked; renderBuild(); return; }
    if(t.id==="b-hbf"){ BS.hbf=t.value; renderBuild(); return; }
    if(t.id==="b-bsel"){ bMulti("switch",t.value); return; }
    if(t.id==="b-bname"){ bMulti("rename",t.value); return; }
    if(t.id==="b-qf"){ BS.qf=t.value; renderBuild(); return; }
    if(t.id==="b-grad"){ BS.sim.grad=t.value; renderBuild(); return; }
    if(t.id==="b-cla"){ BS.sim.cla=t.value; renderBuild(); return; }
    if(t.dataset.sa){ BS.sim.attrs[t.dataset.sa]=Math.max(0,Math.min(6,+t.value||0)); renderBuild(); return; }
    if(t.dataset.ss){ BS.sim.sec[t.dataset.ss]=Math.max(0,Math.min(10,+t.value||0)); renderBuild(); }
  });
  root.addEventListener("toggle",e=>{ if(e.target.id==="b-simbox") BS.simOpen=e.target.open; },true);
  let qt; root.addEventListener("input",e=>{ if(e.target.id!=="b-q") return; clearTimeout(qt); qt=setTimeout(()=>{ BS.q=e.target.value; renderBuild(); const i=$("b-q"); if(i){i.focus(); i.setSelectionRange(i.value.length,i.value.length);} },200); });
})();

/* ===== Compartilhar build por link =====
   Ideia: a build vira um texto (JSON), o texto é "espremido" (compressão) e
   vira letras seguras para URL (base64url). Quem abre o link faz o caminho de volta. */
const B64=bytes=>{ let bin=""; for(const b of bytes) bin+=String.fromCharCode(b); return btoa(bin).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); };
const UNB64=txt=>{ const bin=atob(txt.replace(/-/g,"+").replace(/_/g,"/")); return Uint8Array.from(bin,c=>c.charCodeAt(0)); };
async function streamBytes(bytes,stream){ return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
// Começa com "z" quando está comprimido e "j" quando não (navegadores antigos).
async function packCode(obj){
  const bytes=new TextEncoder().encode(JSON.stringify(obj));
  if(window.CompressionStream){ try{ return "z"+B64(await streamBytes(bytes,new CompressionStream("deflate-raw"))); }catch(e){} }
  return "j"+B64(bytes);
}
async function unpackCode(code){
  let bytes=UNB64(code.slice(1));
  if(code[0]==="z") bytes=await streamBytes(bytes,new DecompressionStream("deflate-raw"));
  else if(code[0]!=="j") throw new Error("formato desconhecido");
  return JSON.parse(new TextDecoder().decode(bytes));
}
// Só a lista de "no plano", limpa (texto curto, no máximo 200 de cada).
function cleanBuild(b){ const out={}; ["tal","hb","j","sup"].forEach(k=>{ if(Array.isArray(b?.[k])) out[k]=b[k].filter(x=>typeof x==="string").slice(0,200).map(x=>x.slice(0,80)); }); return out; }
// O que vai no link: a ficha (sem foto) + o plano. Se a simulação está ligada, vai o que está simulado.
function buildForLink(p0){
  const f=sanitize(p0); f.hbs=ownHBs(p0).list; f.build=cleanBuild(p0.build);
  if((BS.who==="__zero"||BS.simOn)&&BS.sim){ f.attrs={...BS.sim.attrs}; f.graduacao=BS.sim.grad; f.cla=BS.sim.cla; f.sec={...BS.sim.sec}; }
  if(BS.who==="__zero") f.nome="Build do zero";
  return {v:1,f};
}
async function copyText(txt){
  try{ await navigator.clipboard.writeText(txt); return true; }
  catch(e){ const t=document.createElement("textarea"); t.value=txt; t.style.position="fixed"; t.style.opacity="0"; document.body.appendChild(t); t.select();
    let ok=false; try{ ok=document.execCommand("copy"); }catch(_){} t.remove(); return ok; }
}
async function shareBuild(){
  const p0=bPerson(); if(!p0) return;
  const code=await packCode(buildForLink(p0));
  BS.shareUrl=location.origin+location.pathname+"?b="+code+"#build";
  const ok=await copyText(BS.shareUrl);
  renderBuild();
  setStatus(ok?"Link copiado! Cole no fórum ou mande para alguém: quem abrir vê esta mesma build.":"Não deu para copiar sozinho. Copie o link na caixa do planejador.",!ok);
}
// Quando a página abre com ?b=..., mostra essa build no planejador.
async function openSharedLink(){
  const code=new URLSearchParams(location.search).get("b"); if(!code) return;
  try{
    const d=await unpackCode(code); if(!d||!d.f) throw new Error("vazio");
    const f=sanitize(d.f); f.build=cleanBuild(d.f.build);
    if(Array.isArray(d.f.hbs)) f.hbs=d.f.hbs.filter(x=>typeof x==="string").slice(0,12).map(x=>x.slice(0,60));
    BS.link={...blank(),...f,id:"__link"}; BS.who="__link"; BS.sim=null; BS.open="";
    if(location.hash!=="#build") location.hash="#build"; else renderBuild();
    setStatus(`Abrindo a build compartilhada de ${f.nome||"um ninja"}.`);
  }catch(e){ setStatus("Esse link de build está quebrado ou incompleto. Peça para a pessoa copiar de novo.",true); }
}
function keepLinkBuild(){
  if(!BS.link) return;
  if(!local){ setStatus("Só dá para guardar fichas quando elas ficam neste navegador.",true); return; }
  const {id:_,...data}=BS.link; const id="local-"+Date.now();
  people=people.filter(p=>!String(p.id).startsWith("exemplo")).concat([{id,...data}]); persistLocal();
  BS.link=null; BS.who=id; BS.sim=null; BS.shareUrl=""; bRemember();
  history.replaceState(null,"",location.pathname+"#build");   // tira o ?b= da barra de endereço
  renderRoster(); renderBuild(); setStatus(`${data.nome||"Ninja"} foi guardado nas suas fichas.`);
}

/* ===== Backup das fichas (arquivo ou texto) ===== */
function backupData(){ return {app:"hub-shinobi",versao:1,data:new Date().toISOString(),fichas:people.filter(p=>!String(p.id).startsWith("exemplo"))}; }
function restoreBackup(txt){
  if(!local){ setStatus("O backup só funciona quando as fichas ficam neste navegador.",true); return; }
  let d; try{ d=JSON.parse(txt); }catch(e){ setStatus("Esse texto não é um backup do Hub Shinobi (não deu para ler).",true); return; }
  const list=Array.isArray(d)?d:Array.isArray(d?.fichas)?d.fichas:null;
  if(!list){ setStatus("Esse texto não é um backup do Hub Shinobi.",true); return; }
  const ok=list.filter(p=>p&&typeof p==="object"&&!Array.isArray(p)&&(typeof p.nome==="string"||typeof p.id==="string"))
    .filter(p=>!String(p.id||"").startsWith("exemplo"))
    .map((p,i)=>({...p,id:typeof p.id==="string"&&p.id&&!p.id.startsWith("__")?p.id:"local-"+Date.now()+"-"+i}));
  if(!ok.length){ setStatus("O backup não tem nenhuma ficha.",true); return; }
  const ids=new Set(ok.map(p=>p.id));
  people=people.filter(p=>!String(p.id).startsWith("exemplo")&&!ids.has(p.id)).concat(ok);
  persistLocal(); selId=ok[0].id; editing=false; renderRoster(); renderDetail(); if(!$("view-build").hidden) renderBuild();
  setStatus(`Backup restaurado: ${ok.length} ninja(s). Agora são ${people.length} no total.`);
}
$("bk-down").onclick=()=>{
  const d=backupData(); if(!d.fichas.length){ setStatus("Ainda não tem fichas suas para salvar.",true); return; }
  const url=URL.createObjectURL(new Blob([JSON.stringify(d,null,1)],{type:"application/json"}));
  const a=document.createElement("a"); a.href=url; a.download=`hub-shinobi-backup-${d.data.slice(0,10)}.json`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000); setStatus(`Arquivo de backup baixado com ${d.fichas.length} ninja(s).`);
};
$("bk-up").onclick=()=>$("bk-file").click();
$("bk-file").onchange=async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; restoreBackup(await f.text()); };
$("bk-copy").onclick=async()=>{
  const d=backupData(); if(!d.fichas.length){ setStatus("Ainda não tem fichas suas para copiar.",true); return; }
  const ok=await copyText(JSON.stringify(d)); setStatus(ok?`Backup copiado (${d.fichas.length} ninja(s)). Cole num lugar seguro, como um bloco de notas.`:"Não deu para copiar. Use “Baixar arquivo”.",!ok);
};
$("bk-restore").onclick=()=>{ const t=$("bk-text").value.trim(); if(!t){ setStatus("Cole o texto do backup na caixa primeiro.",true); return; } restoreBackup(t); $("bk-text").value=""; };

/* ===== Ler ficha pelo favorito ou console ===== */
const HUB_URL=location.origin+location.pathname;
const FORUM_ORIGIN="https://dattebayo.ninja";
const CONSOLE_SCRIPT=`(()=>{const H=${JSON.stringify(HUB_URL)},O=new URL(H).origin;if(!/(^|\\.)dattebayo\\.ninja$/.test(location.hostname)){alert("Abra a sua ficha no dattebayo.ninja e rode de novo.");return;}const D=[...document.querySelectorAll("details")].filter(d=>!d.open);D.forEach(d=>d.open=true);const t=document.body.innerText;D.forEach(d=>d.open=false);if(t.replace(/\\s+/g,"").length<300){alert("A ficha ainda não carregou. Espere um pouco e tente de novo.");return;}const w=window.open(H+"#importar","hubshinobi");if(!w){alert("O navegador bloqueou a janela do Hub. Libere pop-ups do dattebayo.ninja e tente de novo.");return;}let n=0;const i=setInterval(()=>{try{w.postMessage({tipo:"hub-shinobi-ficha",v:2,texto:t,url:location.href},O);}catch(e){}if(++n>40)clearInterval(i);},500);addEventListener("message",e=>{if(e.origin===O&&e.data==="hub-shinobi:ok")clearInterval(i);});})();`;
// O script abre as caixinhas fechadas da ficha antes de ler (texto escondido não é lido) e depois fecha de novo.
// v é a versão do script: quem tem um favorito sem v:2 recebe o aviso para arrastar o botão de novo.
let favoritoVelho=false, lastForumAt=0;
const BOOKMARKLET="javascript:"+encodeURIComponent(CONSOLE_SCRIPT);
let forumQueue=null, lastForumText="";
function importFromForum(text){
  if(!canWrite){ setStatus("Você só tem acesso de leitura.",true); return; }
  if(location.hash!=="#personagens"){ history.replaceState(null,"","#personagens"); } route();
  const nome=(heuristic(text).nome||"").trim().toLowerCase();
  const existing=nome?people.find(p=>String(p.nome||"").trim().toLowerCase()===nome):null;
  if(existing){ selId=existing.id; editing=true; renderRoster(); renderEditor(existing); }
  else { selId="__novo"; editing=true; renderRoster(); renderEditor(blank()); }
  const ta=$("imp-text"), bt=$("imp-read"), d=$("imp"); if(d) d.open=true;
  if(ta&&bt){ ta.value=text; bt.click(); setStatus(existing?`Atualizando a ficha de ${existing.nome}…`:"Lendo a ficha do fórum…"); }
}
function flushForum(){ if(forumQueue){ const t=forumQueue; forumQueue=null; importFromForum(t); } }
addEventListener("message",e=>{
  if(e.origin!==FORUM_ORIGIN||!e.data||e.data.tipo!=="hub-shinobi-ficha"||typeof e.data.texto!=="string") return;
  try{ e.source&&e.source.postMessage("hub-shinobi:ok",e.origin); }catch(_){}
  const t=e.data.texto.slice(0,60000); // O script repete o envio até receber o "ok". Só ignora a repetição seguida: importar a mesma ficha mais tarde funciona.
  const agora=Date.now(), repetida=t===lastForumText&&agora-lastForumAt<3000; lastForumAt=agora; if(repetida) return; lastForumText=t; favoritoVelho=!(e.data.v>=2);
  if(local||db) importFromForum(t); else forumQueue=t;
});

/* ===== Dados compartilhados ===== */
const LS_KEY="hubShinobi.fichas";
function lsGet(){ try{ const v=JSON.parse(localStorage.getItem(LS_KEY)||"null"); return Array.isArray(v)?v:null; }catch(e){ return null; } }
/* Guardar sem apagar o que outra aba guardou.
   Cada aba tem a sua cópia das fichas na memória. Se uma aba velha gravasse a cópia inteira dela,
   a ficha importada em outra aba sumiria. Por isso lembramos como cada ficha estava na última
   leitura (LIDAS) e só gravamos o que mudou NESTA aba; o resto vem do que está guardado agora. */
let LIDAS=new Map();
const ehExemplo=p=>String(p.id).startsWith("exemplo");
const lembrar=lista=>{ LIDAS=new Map(lista.map(p=>[p.id,JSON.stringify(p)])); };
function juntarAbas(){
  const minhas=people.filter(p=>!ehExemplo(p)), porId=new Map(minhas.map(p=>[p.id,p])), guardadas=lsGet(), ids=new Set((guardadas||[]).map(p=>p.id));
  if(!guardadas) return minhas; // nada guardado ainda (ou foi limpo): vale o que está nesta aba
  const mudou=p=>LIDAS.get(p.id)!==JSON.stringify(p);
  const lista=guardadas.filter(g=>porId.has(g.id)||!LIDAS.has(g.id))          // apagada nesta aba: sai
    .map(g=>{ const m=porId.get(g.id); return m&&(mudou(m)||LIDAS.get(g.id)===JSON.stringify(g))?m:g; });
  minhas.forEach(p=>{ if(!ids.has(p.id)&&mudou(p)) lista.push(p); });          // nova nesta aba: entra
  return lista;
}
let pediuFixo=false;
function persistLocal(){
  if(!local) return false;
  const lista=juntarAbas();
  try{ localStorage.setItem(LS_KEY,JSON.stringify(lista)); }
  catch(e){ setStatus("Não deu para guardar neste navegador (armazenamento cheio ou bloqueado). Use “Baixar arquivo” no Backup das fichas para não perder nada.",true); return false; }
  people=people.filter(ehExemplo).concat(lista); lembrar(lista);
  // Pede ao navegador para não limpar as fichas sozinho quando faltar espaço
  if(!pediuFixo&&lista.length){ pediuFixo=true; try{ navigator.storage?.persist?.().catch(()=>{}); }catch(e){} }
  return true;
}
// Outra aba guardou, mudou ou apagou uma ficha: esta aba acompanha
addEventListener("storage",e=>{
  if(e.key!==LS_KEY||!local||e.newValue==null) return;
  const lista=juntarAbas(); people=lista.length?lista:people.filter(ehExemplo); lembrar(lsGet()||[]);
  if(editing) return; // não mexe no que a pessoa está digitando
  if(!people.some(p=>p.id===selId)) selId=people[0]?.id||null;
  renderRoster(); renderDetail(); if(!$("view-build").hidden) renderBuild();
});
// O exemplo aparece para quem ainda não tem nenhuma ficha (novo ou antigo),
// até a pessoa apagar ele. Depois de apagado, não volta mais.
// Cópias salvas do exemplo antigo (Chihiro) são tiradas de quem ainda tem.
const velhoEx=p=>p&&p.jogador==="exemplo"&&/Uchiha Chihiro/.test(p.nome||"");
function useLocal(){ local=true; let saved=lsGet(); if(saved&&saved.some(velhoEx)){ saved=saved.filter(p=>!velhoEx(p)); try{localStorage.setItem(LS_KEY,JSON.stringify(saved));}catch(e){} } let apagado=false; try{apagado=localStorage.getItem(LS_EX)==="1";}catch(e){}
  people=saved&&saved.length?saved:(apagado?[]:EXEMPLO.map(x=>({...x}))); selId=people[0]?.id||null; lembrar(saved||[]);
  setStatus(saved&&saved.length?`${people.length} ninja(s) salvos neste navegador.`:saved?"Nenhuma ficha ainda. Crie a sua com + Novo ou importe do fórum.":"As fichas ficam salvas só neste navegador. Crie a sua com + Novo ou importe do fórum.");
  renderRoster(); renderDetail(); }
async function boot(){
  route(); renderRoster(); DADOS=Promise.allSettled([loadJDB(),loadBuild()]);
  (async()=>{ try{SAMPLE=await window.claude?.use?.("sample");}catch(e){SAMPLE=null;} try{MCP=await window.claude?.use?.("mcp");}catch(e){MCP=null;}
    const w=$("imp-link-w"), n=$("imp-link-note"); if(w) w.hidden=!MCP; if(n) n.hidden=!MCP; })();
  // Cada pessoa vê só as fichas guardadas no próprio navegador (localStorage).
  // Não existe banco compartilhado: nada de uma pessoa aparece para outra.
  useLocal();flushForum();openSharedLink();
}
boot();

// ===== Modo claro / escuro =====
// Sem escolha salva, o site segue o tema do sistema (celular/computador).
// Ao clicar no botão, a escolha fica guardada no navegador (localStorage).
function temaAtual(){
  const salvo=document.documentElement.dataset.theme;
  if(salvo) return salvo;
  return matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
}
function mostrarBotaoTema(){
  // O botão mostra para qual modo você VAI ao clicar.
  $("btn-tema").textContent = temaAtual()==="dark" ? "☀️ Claro" : "🌙 Escuro";
}
$("btn-tema").addEventListener("click",()=>{
  const novo = temaAtual()==="dark" ? "light" : "dark";
  document.documentElement.dataset.theme = novo;
  try{ localStorage.setItem("hub-tema",novo); }catch(e){}
  mostrarBotaoTema();
});
mostrarBotaoTema();
