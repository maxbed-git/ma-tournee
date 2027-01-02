// Onglet Actes : recherche dans la nomenclature NGAP (données dans nomenclature.js).
const Actes=(()=>{
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
// œ et æ restent sur un seul caractère pour que le surlignage garde les bonnes positions
const norm=s=>[...s].map(c=>c.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace("’","'").replace("œ","o").replace("æ","a").slice(0,1)||" ").join("");
const num=n=>String(n).replace(".",",");
const eur=c=>c==null?"à vérifier":(c/100).toFixed(2).replace(".",",")+"\u00a0€";
const price=(r,z)=>{const v=r[2];if(v==null)return null;if(Array.isArray(v))return v[z];const k=D.keys[r[1].split(" ")[0]][z];return Math.round(Math.round(v*100)*k/100)};
const code=r=>typeof r[2]==="number"?r[1].replace(" ou ","/")+" "+num(r[2]):r[1];

const D=BASE,ACTS=D.acts.flatMap((c,ci)=>c.s.flatMap(([s,art,rows])=>rows.map(r=>{
  const codes=typeof r[2]==="number"?r[1].split(" ou ").map(k=>k+" "+num(r[2])).join(" "):r[1];
  const type=norm(c.c+" "+s),acte=norm(r[0]+" "+(r[4]||"")+" "+codes+" "+(r[5]?.ap?"accord préalable":"")+(r[5]?.neuf?" nouveau":""));
  return{ci,c:c.c,s,art,r,type,acte,code:norm(codes)}})));

const CODE=/\b([a-z]{2,3}) ?(\d+(?:[.,]\d+)?)$/;
const STOP=new Set(["de","du","des","la","le","les","un","une","a","au","en","et","ou","par","pour","sur","d","l"]);
const words=q=>norm(q).replace(/[.,](?=\D|$)/g," ").split(/[\s']+/).filter(w=>w&&!STOP.has(w)).map(w=>w.length>3?w.replace(/[sx]$/,""):w);
const hit=(text,w)=>{ // début de mot ; les sigles courts exigent le mot entier
  let i=-1;while((i=text.indexOf(w,i+1))>-1){if(i&&/[a-z0-9,]/.test(text[i-1]))continue;if(w.length>2||!/[a-z0-9,]/.test(text[i+w.length]||" "))return true}return false};
const search=(q,mode)=>{
  const m=norm(q).trim().match(CODE);
  if(m&&ACTS.some(a=>a.code.startsWith(m[1]+" "))&&mode!=="type"){const t=m[1]+" "+m[2].replace(".",",").replace(/,0+$/,"");return ACTS.filter(a=>(" "+a.code+" ").includes(" "+t+" "))}
  const ws=words(q);if(!ws.length)return q.trim()?[]:ACTS;
  return ACTS.filter(a=>{const t=mode==="type"?a.type:mode==="acte"?a.acte:a.acte+" "+a.type;return ws.every(w=>hit(t,w)||w.includes("oe")&&hit(t,w.replace("oe","o")))})};
const hl=(s,q)=>{const n=norm(s),on=new Array(s.length).fill(0);
  for(const w of words(q)){if(w.length<2)continue;let i=-1;while((i=n.indexOf(w,i+1))>-1)if(!i||!/[a-z0-9]/.test(n[i-1]))on.fill(1,i,i+w.length)}
  let o="",p=0;[...s].forEach((ch,i)=>{if(on[i]!==p){o+=on[i]?"<mark>":"</mark>";p=on[i]}o+=esc(ch)});return o+(p?"</mark>":"")};

const md=s=>esc(s).replace(/ (?=[€%:;!?»])/g,"\u00a0").replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
const doc=secs=>secs.map(([t,ps])=>{let h="",ul=false;for(const p of ps){const li=p.startsWith("- ");if(li!==ul){h+=li?"<ul>":"</ul>";ul=li}h+=li?`<li>${md(p.slice(2))}</li>`:`<p>${md(p)}</p>`}return`<section><h2>${esc(t)}</h2>${h}${ul?"</ul>":""}</section>`}).join("");

const s={q:"",mode:"tout",cat:-1,view:"actes"};
const row=(a,z)=>{const r=a.r,o=r[5]||{},k=r[1].split(" ")[0],calc=typeof r[2]==="number";
  return`<details class="ac"><summary><span>${s.mode==="type"?esc(r[0]):hl(r[0],s.q)}${o.neuf?' <span class="tag">Nouveau 2027</span>':""}${o.ap?' <span class="tag">Accord préalable</span>':""}</span><span class="cot"><b>${esc(code(r))}</b><span>${eur(price(r,z))}</span></span></summary><p>${r[3]?esc(r[3]):"Aucune condition particulière relevée dans le texte consulté."}</p>${r[1].includes("AMX")?"<p>AMI hors dépendance, AMX pour un patient en forfait BSA, BSB ou BSC.</p>":""}${calc?`<p>${esc(k)} ${num(r[2])} × ${eur(D.keys[k][z])} = ${eur(price(r,z))}</p>`:""}<p class="soft">${esc(a.art)}</p></details>`};
const seg=(act,cur,opts)=>`<div class="seg">${opts.map(([v,l])=>`<button data-a="${act}" data-v="${v}" aria-pressed="${v===cur}">${l}</button>`).join("")}</div>`;
const body=z=>{
  if(s.view==="regles")return doc(D.rules)+`<h2>Version</h2><p>NGAP en vigueur au ${esc(D.label)}.</p>`+doc(D.sources);
  const q=s.q.trim();
  if(!q&&s.cat<0)return`<div class="cats">${D.acts.map((c,i)=>`<button data-a="acat" data-v="${i}">${esc(c.c)}<small>${esc(c.s.map(x=>x[0]).join(", "))}</small></button>`).join("")}</div>`;
  const found=q?search(s.q,s.mode):ACTS.filter(a=>a.ci===s.cat);
  let h=q?seg("amode",s.mode,[["tout","Tout"],["acte","Par acte"],["type","Par type"]])+`<p class="soft" role="status">${found.length} résultat${found.length>1?"s":""}</p>`:`<button data-a="acat" data-v="-1">Toutes les catégories</button>`,c,t=null;
  // une bulle par sous-catégorie : bandeau de titre, puis ses actes
  for(const a of found){const cat=a.c!==c;if(cat||a.s!==t){if(t!=null)h+="</section>";if(cat)h+=`<h2>${esc(a.c)}</h2>`;c=a.c;t=a.s;
    const n=found.filter(x=>x.c===c&&x.s===t).length;h+=`<section class="sg"><h3><span>${esc(t)}</span><small>${n} acte${n>1?"s":""}</small></h3>`}h+=row(a,z)}
  return found.length?h+"</section>":h+"<p>Essayez un mot plus court, par exemple « perfusion », ou une cotation comme « AMI 4 ».</p>"};
const head=()=>`<h1>Nomenclature infirmière</h1><input id="aq" type="search" autocomplete="off" aria-label="Rechercher un acte" placeholder="Pansement, prise de sang, AMI 4…" value="${esc(s.q)}">${seg("aview",s.view,[["actes","Actes"],["regles","Règles et sources"]])}`;
return{s,head,body,seg,search,price,ACTS};
})();
