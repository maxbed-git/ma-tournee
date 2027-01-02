// Onglet Cotation : description des soins -> questions -> lignes à facturer. Les règles sont dans moteur.js.
// La description est lue sur l'appareil, par mots-clés ; rien n'est envoyé. Seule une cotation validée depuis la tournée est gardée (app.js).
const Cotation=(()=>{
const $=i=>document.getElementById(i),M=MOTEUR;
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const nb=n=>String(n).replace(".",","),eur=c=>c==null?"à vérifier":(c/100).toFixed(2).replace(".",",")+"\u00a0€";
const EX=["Dextro et insuline, patiente en BSC, toilette complète, dimanche matin","Pansement d'ulcère avec bandes de compression, et prise de sang","Ablation d'agrafes et Lovenox en sous-cutané","Perfusion d'antibiotique sur Picc line"];
const vide=()=>({txt:"",soins:[],f:{},inconnus:[],msg:"",on:false,edit:null,u:0,ctx:null});
let S=vide(),ask=null,zone=()=>0,snap=()=>{},keep=()=>{},next=()=>null;
const code=l=>l.code==="Nuit"?"Majoration de nuit":l.code==="Dimanche"?"Majoration dimanche, férié":l.code+(l.coef==null?"":" "+(l.half?nb(l.plein)+"/2":nb(l.coef)))+(l.q>1||/^IK/.test(l.code)?" × "+nb(l.q):"");
const mont=l=>l.cents==null?null:Math.round(l.cents*l.q);

function question(q,edit){
  const cur=S.f[q.k];
  $("ask").innerHTML=(q.sujet?`<p class="soft">${esc(q.sujet)}</p>`:"")+`<h2 tabindex="-1">${esc(q.q)}</h2>`+(q.num?`<form class="num" id="kmf"><input id="km" type="number" inputmode="decimal" step="0.1" min="0.1" max="200" required aria-label="${esc(q.q)}" value="${cur??""}"><button class="main">Valider</button></form>`
   :`<div class="opt">${q.o.map(o=>`<button data-ans="${esc(o[0])}"><b>${esc(o[1])}</b>${o[2]?`<small>${esc(o[2])}</small>`:""}</button>`).join("")}</div>`)+(edit?`<p><button class="lk" id="cancel">Garder la réponse actuelle</button></p>`:"");
  $("ask").hidden=false}

// Validée tant que les soins et les réponses sont ceux enregistrés sur la visite
const sig=x=>JSON.stringify([x.soins.map(s=>[s.id,s.n]),Object.keys(x.f).sort().map(k=>[k,String(x.f[k])])]);
const valide=()=>!!S.ctx?.rec&&sig(S)===sig(S.ctx.rec);
function draw(focus){
  const v=S.on&&valide(),n=v&&next(S.ctx);$("saisie").hidden=v;$("msg").hidden=v||!S.msg;$("from").classList.toggle("vu",v);$("valid").hidden=!v;
  if(v)$("valid").innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.7 4.7L19 7.5"/></svg><h2>Cotation validée</h2><p>${esc(S.ctx.titre)} · <b>${eur(S.ctx.rec.t)}</b>${S.ctx.rec.av?"<br>+ montants à vérifier":""}</p>${n?`<button class="main" data-a="cote" data-v="${esc(n.id)}">Coter la suivante : ${esc(n.nom)}</button>`:""}<button ${n?"":'class="main"'} data-a="totour">Retour à la tournée</button><button class="lk" id="unkeep">Annuler la validation</button>`;
  $("from").hidden=!S.ctx;if(S.ctx){$("from").querySelector("b").textContent=S.ctx.titre;$("from").querySelector("span").textContent=S.ctx.info}
  $("new").hidden=!S.on;$("home").hidden=S.on;$("care").hidden=!S.on;
  if(!S.on){$("ask").hidden=$("out").hidden=true;return}
  $("list").innerHTML=S.soins.map((s,i)=>`<div class="rw"><span>${esc(M.nom(s.id))}</span><span class="step"><button data-m="${i}" aria-label="${s.n>1?"Un de moins":"Retirer"} : ${esc(M.nom(s.id))}">${s.n>1?"−":"×"}</button><i>${s.n}</i><button data-p="${i}" aria-label="Un de plus : ${esc(M.nom(s.id))}">+</button></span></div>`).join("")||"<p>Aucun soin retenu. Ajoutez-en un ci-dessous.</p>";
  const r=S.soins.length?M.coter(S.soins,S.f,zone()):null;
  ask=S.edit&&M.F[S.edit]?{k:S.edit,...M.F[S.edit]}:r?.question||null;
  if(ask)question(ask,!!S.edit);else $("ask").hidden=true;
  $("out").hidden=!r||!!ask;
  if(r&&!ask)result(r);
  if(focus){const e=ask?$("ask").querySelector("h2"):$("out").querySelector("h2");e?.focus({preventScroll:true});(ask?$("ask"):$("out")).scrollIntoView({block:"nearest"})}
}
// Réponses durables à retenir dans la fiche : cochées d'office si elles complètent, pas si elles contredisent
const DUR={forfait:"forfait BSI",dist:"distance",km:"kilomètres",cancer:"immunodéprimé ou cancéreux"};
const neuves=()=>Object.keys(DUR).filter(k=>S.f[k]!=null&&!(k==="km"&&S.f.dist==="ifd")&&String(S.f[k])!==String(S.ctx.bill[k]??""));
function garder(){if(!S.ctx||valide())return"";const n=neuves(),ch=n.some(k=>S.ctx.bill[k]!=null);
  return(n.length?`<label class="chk"><input type="checkbox" id="ret" ${ch?"":"checked"}><span>${ch?"Mettre à jour la fiche":"Retenir pour les prochaines fois"}<small>${esc(n.map(k=>DUR[k]).join(", "))}</small></span></label>`:"")+`<button class="main" id="keepc">${S.ctx.rec?"Valider les modifications":"Valider la cotation"}</button>${S.ctx.rec?`<p class="soft">Modifiée depuis la validation. La tournée garde l'ancien montant tant que vous ne validez pas.</p>`:""}`}
function result(r){
  const rep=r.answered.map(k=>{const d=M.F[k];if(d)return[k,d.c,d.num?nb(S.f[k]):d.o.find(o=>o[0]===S.f[k])?.[1]];
    const g=M.G[k.split(":")[1]];return[k,g.n,g.o.find(o=>o[0]===S.f[k])?.[1]]});
  const ligne=(k,c,v)=>`<div class="rw"><span>${esc(c)} : <b>${esc(v)}</b></span><button class="lk" data-e="${esc(k)}" aria-label="Modifier : ${esc(c)}">Modifier</button></div>`;
  const sup=r.hyp.filter(h=>h.sup),dit=r.hyp.filter(h=>!h.sup);
  $("out").innerHTML=`<h2 tabindex="-1">${r.lignes.length?"Lignes à facturer":"Rien à facturer pour ce passage"}</h2>`+
   r.lignes.map(l=>`<div class="li"><b>${esc(code(l))}</b><span class="e">${eur(mont(l))}</span><p>${esc(l.label)}</p>${l.why?`<p class="soft">${esc(l.why)}</p>`:""}<p class="soft">${esc(l.ref)}</p></div>`).join("")+
   (r.lignes.length?`<div class="tot"><span>Total</span><span>${eur(r.total)}</span></div>`:"")+garder()+(r.lignes.length?`<button ${S.ctx&&!valide()?"":'class="main" '}id="copy">Copier les lignes</button>`:"")+
   (sup.length?`<section><h2>Supposé, à corriger si besoin</h2>${sup.map(h=>ligne(h.k,h.c,h.v)).join("")}</section>`:"")+
   (r.notes.length?`<section class="warn"><h2>À vérifier</h2><ul>${r.notes.map(n=>`<li>${esc(n)}</li>`).join("")}</ul></section>`:"")+
   (r.exclus.length?`<section><h2>Non facturé</h2><ul>${r.exclus.map(e=>`<li><b>${esc(e[0])}</b> : ${esc(e[1])}</li>`).join("")}</ul></section>`:"")+
   `<section><h2>Vos réponses</h2>${[...rep,...dit.map(h=>[h.k,h.c,h.v])].map(x=>ligne(...x)).join("")||"<p>Aucune question n'a été nécessaire.</p>"}</section>`;
  $("out").lignes=r}

const old=()=>new Date()>=new Date(2027,10,1)?"Depuis le 1er novembre 2027, l'AMI et l'AMX devaient passer à 3,45 €. Les montants affichés sont antérieurs.":"";
const say=t=>{S.msg=t;$("msg").textContent=t;$("msg").hidden=!t};
const fin=()=>{snap();draw(true)};
const lire=()=>{const t=$("txt").value.trim();if(!t){$("txt").focus();return}say(analyser(t));fin()};
function analyser(t){
  const d=M.analyse(t),m=[];
  S={...vide(),txt:t,soins:d.soins.map((s,i)=>({...s,u:"s"+(S.u+i)+"x"})),f:{...d.f,...S.ctx?.f},ctx:S.ctx,inconnus:d.inconnus,on:true,u:S.u+d.soins.length+1};
  if(d.inconnus.length)m.push("Non reconnu : "+d.inconnus.join(", ")+". Ajoutez le soin à la main s'il est cotable.");
  m.push(d.soins.length?"Lecture par mots-clés : vérifiez les soins retenus.":"Aucun soin reconnu. Précisez la description ou ajoutez le soin à la main.");
  if(old())m.push(old());return m.join(" ")}
// Depuis la tournée : même visite déjà ouverte, on retrouve les réponses ; sinon nouvelle lecture
function open(ctx,t){if(S.ctx?.key===ctx.key&&S.on){S.ctx=ctx;if(!ctx.rec)S.f={...ctx.f,...S.f};return}
  const r=ctx.rec;if(r){S={...vide(),...JSON.parse(JSON.stringify({txt:r.txt,soins:r.soins,f:r.f,u:r.u})),on:true,ctx,msg:""};return}
  S={...vide(),u:S.u,ctx};if(t){const m=analyser(t);S.msg=m}}
const liste=[...Object.keys(M.G),...Object.keys(M.HORS),...Object.keys(M.IDS)].map(id=>({id,t:M.norm(M.nom(id)+" "+(M.IDS[id]?M.IDS[id][0]+" "+(M.ROW[M.IDS[id][0]].r[4]||""):""))}));
const PAGE=`<div id="cot"><div id="from" hidden><button class="lk" data-a="totour">‹ Retour à la tournée</button><p><b></b><br><span class="soft"></span></p></div><div id="valid" role="status" hidden></div><div id="saisie"><label for="txt">Décrivez les soins faits chez le patient, sans son nom ni son adresse</label><textarea id="txt" rows="4" placeholder="Exemple : pansement d'ulcère avec bandes, prise de sang, à domicile un dimanche"></textarea>
<div class="row"><button class="main" id="go">Trouver les cotations</button><button id="new" hidden>Nouveau patient</button></div></div>
<p id="msg" class="box" role="status"></p>
<div id="home"><h2>Exemples à essayer</h2><div class="opt" id="ex">${EX.map(e=>`<button>${esc(e)}</button>`).join("")}</div></div>
<section id="ask" hidden></section><div id="out" hidden></div>
<section id="care" hidden><h2>Soins retenus</h2><div id="list"></div><label for="add">Ajouter un soin</label><input id="add" type="search" autocomplete="off"><div class="opt" id="sug"></div></section>
<p class="soft">Description lue sur cet appareil, sans aucun envoi. Seules les cotations validées depuis la tournée sont gardées, sur cet appareil. Cotations de la NGAP en vigueur au ${esc(BASE.label)}, montants du tableau d'ameli au 6 novembre 2026. Les actes de pratique avancée (IPA) ne sont pas pris en charge. Seul le texte officiel fait foi.</p></div>`;
function mount(app,getZone,onChange,onKeep,getNext){
zone=getZone;snap=onChange;keep=onKeep;next=getNext;app.innerHTML=PAGE;$("txt").value=S.txt;
$("ex").onclick=e=>{const b=e.target.closest("button");if(b){S.ctx=null;$("txt").value=b.textContent;lire()}};
$("go").onclick=lire;
$("txt").oninput=()=>{S.txt=$("txt").value};
$("new").onclick=()=>{S={...vide(),u:S.u};$("txt").value="";$("add").value="";$("sug").innerHTML="";say(old());snap();draw();$("txt").focus()};
$("ask").onclick=e=>{const b=e.target.closest("button");if(!b)return;
  if(b.id==="cancel"){S.edit=null;return fin()}
  if(b.dataset.ans!=null){S.f[ask.k]=b.dataset.ans;S.edit=null;fin()}};
$("ask").onsubmit=e=>{e.preventDefault();const v=Number($("km").value);if(v>0){S.f.km=v;S.edit=null;fin()}};
$("list").onclick=e=>{const b=e.target.closest("button");if(!b)return;const i=+(b.dataset.m??b.dataset.p),s=S.soins[i];
  if(b.dataset.p!=null)s.n=Math.min(9,s.n+1);else if(--s.n<1)S.soins.splice(i,1);snap();draw()};
$("add").oninput=()=>{const w=M.norm($("add").value).split(/\s+/).filter(Boolean);
  const r=w.length?liste.filter(x=>w.every(k=>x.t.includes(k))).slice(0,8):[];
  $("sug").innerHTML=r.map(x=>`<button data-id="${x.id}">${esc(M.nom(x.id))}${M.G[x.id]?" (à préciser)":""}</button>`).join("")||(w.length?"<p class='soft'>Aucun soin trouvé.</p>":"")};
$("sug").onclick=e=>{const b=e.target.closest("button");if(!b)return;S.soins.push({id:b.dataset.id,n:1,u:"s"+S.u+++"x"});$("add").value="";$("sug").innerHTML="";fin()};
$("out").onclick=async e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.e){const k=b.dataset.e;if(M.F[k])S.edit=k;else delete S.f[k];return fin()}
  if(b.id==="keepc"){const r=$("out").lignes,o=$("ret")?.checked?Object.fromEntries(neuves().map(k=>[k,S.f[k]])):null;
    const rec={t:r.total,av:r.lignes.some(l=>l.cents==null),forf:r.lignes.some(l=>/^BS[ABC]$/.test(l.code)),txt:S.txt,...JSON.parse(JSON.stringify({soins:S.soins,f:S.f,u:S.u}))};S.ctx={...S.ctx,rec,bill:{...S.ctx.bill,...o}};return keep(S.ctx,rec,o)}
  if(b.id==="copy"){const r=$("out").lignes,t=r.lignes.map(l=>code(l)+" : "+eur(mont(l))).join("\n")+"\nTotal : "+eur(r.total);
    try{await navigator.clipboard.writeText(t);b.textContent="Lignes copiées"}catch{b.textContent="Copie refusée par le navigateur"}}};
$("valid").onclick=e=>{if(e.target.closest("#unkeep")){S.ctx={...S.ctx,rec:null};S.msg="";keep(S.ctx,null)}};
say(S.msg||old());draw()}
const restore=d=>{if(d&&Array.isArray(d.soins))S={...vide(),...d,soins:d.soins.filter(s=>M.IDS[s.id]||M.G[s.id]||M.HORS[s.id])}};
return{mount,open,restore,state:()=>S};
})();
