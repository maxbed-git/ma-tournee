{
const $=s=>document.querySelector(s),KEY='tournee-v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const mins=s=>{if(!s)return null;const [h,m]=s.split(':');return h*60+ +m};
const hm=t=>{t=Math.round(t);return `${Math.floor(t/60)%24}:${String(t%60).padStart(2,'0')}`};
const span=t=>t<60?`${Math.round(t)} min`:`${Math.floor(t/60)} h ${String(Math.round(t%60)).padStart(2,'0')}`;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const WD=['D','L','M','M','J','V','S'],WN=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const ALL=[0,1,2,3,4,5,6];
const P=(name,address,lat,lon,days,...passes)=>({id:uid(),name,address,lat,lon,days,note:'',sample:true,passes:passes.map(([care,dur,from,to])=>({id:uid(),care,dur,from,to}))});
const samples=()=>({home:{address:'Place Graslin, Nantes',lat:47.2130,lon:-1.5627},start:'06:45',speed:25,park:4,days:{},patients:[
 P('Mme Lucas','Rue Paul-Bellamy, Nantes',47.2255,-1.5565,ALL,['Glycémie et insuline',10,'07:00','07:45'],['Glycémie et insuline',10,'18:30','19:30']),
 P('M. Ferrand','Quai de la Fosse, Nantes',47.2095,-1.5670,ALL,['Prise de sang à jeun',10,'07:00','08:30']),
 P('Mme Aubry','Boulevard des Anglais, Nantes',47.2275,-1.5760,ALL,['Toilette et aide au lever',35,'08:00','10:00']),
 P('M. Keller','Rue du Maréchal-Joffre, Nantes',47.2200,-1.5455,ALL,['Pansement',25,'','']),
 P('Mme Sorel','Boulevard Ernest-Dalby, Nantes',47.2235,-1.5330,ALL,['Injection d’anticoagulant',10,'','12:00']),
 P('M. Diallo','Chaussée de la Madeleine, Nantes',47.2095,-1.5480,ALL,['Préparation du pilulier',15,'',''])]});
let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch{}
S=S||samples();
S.cotFrom??=iso(new Date()); // premier jour suivi par la cotation : avant, rien n'est « à coter »
let saveOk=true;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));saveOk=true}catch{saveOk=false}};
let removing=null,busy=false,tab='tour',date=iso(new Date()),draft=null,view=null,listY=0,found=null,msg='',err='',find='',billOpen=false,undo=null,timer;
const toast=(t,u,more='')=>{undo=u;$('#toast').innerHTML=`<span>${esc(t)}</span>${more}${u?'<button data-a="undo">Annuler</button>':''}`;$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,3000)};
const change=(t,f,more)=>{const old=JSON.stringify(S);f();save();draw();toast(t,()=>{S=JSON.parse(old);save();draw()},more)};
const dayOf=k=>{const [y,m,d]=k.split('-');return new Date(y,m-1,d)};
const day=()=>S.days[date]??={order:[],done:{},skip:[]};
const opt=()=>({speed:+S.speed||25,park:+S.park||0});
// Un passage avec une date est un soin unique ; sans date, il suit les jours de la semaine du patient
const regular=p=>p.passes.filter(x=>x.date==null),single=p=>p.passes.filter(x=>x.date!=null).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
const due=p=>p.passes.filter(x=>x.date!=null?x.date===date:p.days.includes(dayOf(date).getDay()));
const visits=()=>S.patients.flatMap(p=>due(p).filter(x=>!p.off||day().done[x.id]!=null).map(x=>({id:x.id,p,address:p.address,care:x.care,single:x.date!=null,lat:p.lat,lon:p.lon,dur:+x.dur||10,from:mins(x.from),to:mins(x.to)})));
function plan(force){
  const D=day(),all=visits(),act=all.filter(v=>!D.skip.includes(v.id)),by=new Map(act.map(v=>[v.id,v]));
  const done=act.filter(v=>D.done[v.id]!=null).sort((a,b)=>D.done[a.id]-D.done[b.id]),todo=act.filter(v=>D.done[v.id]==null);
  const last=done.at(-1);let t=last?D.done[last.id]:mins(S.start)??420;const pos=last||S.home;
  let list=D.order.map(i=>by.get(i)).filter(v=>v&&D.done[v.id]==null);
  if(force||list.length!==todo.length){list=Planner.optimize(todo,t,pos,S.home,opt());D.order=list.map(v=>v.id);save()}
  const score=l=>Planner.score(l,t,pos,S.home,opt());
  const best=force||list.length<2||score(list)<=score(Planner.optimize(todo,t,pos,S.home,opt()))+1e-6;
  if(!last&&list[0]?.from!=null)t=Math.max(t,list[0].from-Planner.travel(pos,list[0],opt()));
  return {D,best,done,list,skipped:all.filter(v=>D.skip.includes(v.id)),start:t,r:Planner.simulate(list,t,pos,S.home,opt()),last};
}
// Photos aériennes de l'IGN (Géoplateforme, libre et sans clé). Hors ligne, le fond reste uni.
const TILE='https://data.geopf.fr/wmts?SERVICE=WMTS&amp;REQUEST=GetTile&amp;VERSION=1.0.0&amp;LAYER=ORTHOIMAGERY.ORTHOPHOTOS&amp;STYLE=normal&amp;FORMAT=image/jpeg&amp;TILEMATRIXSET=PM';
function tiles(cx,cy,zf,W,H){ // cx, cy : centre en Mercator (0 à 1) ; zf : zoom d'affichage
  const z=Math.min(19,Math.max(0,Math.round(zf+1.1))),n=2**z,t=256*2**(zf-z),out=[];
  const X=x=>W/2+(x/n-cx)*n*t,Y=y=>H/2+(y/n-cy)*n*t;
  for(let y=Math.max(0,Math.floor(cy*n-H/2/t));y<Math.min(n,cy*n+H/2/t);y++)for(let x=Math.floor(cx*n-W/2/t);x<cx*n+W/2/t;x++)
    out.push(`<image href="${TILE}&amp;TILEMATRIX=${z}&amp;TILEROW=${y}&amp;TILECOL=${(x%n+n)%n}" x="${X(x).toFixed(2)}" y="${Y(y).toFixed(2)}" width="${(t+.6).toFixed(2)}" height="${(t+.6).toFixed(2)}" preserveAspectRatio="none"/>`);
  return out.join('');
}
let ground={key:'',node:null}; // couche photo gardée d'un affichage à l'autre pour éviter clignotement et téléchargements
function keepGround(){
  const g=$('#ground');if(!g)return;
  const key=g.innerHTML;
  if(ground.key===key&&ground.node)g.replaceWith(ground.node);else ground={key,node:g};
}
function mapSvg(pl){
  const num=[...pl.done,...pl.list].map((v,i)=>[v,i+1]).filter(([v])=>v.lat!=null),at=S.home.lat!=null,pts=[...(at?[S.home]:[]),...num.map(x=>x[0])];if(!num.length)return '';
  const W=Math.min(760,$('#app').clientWidth||innerWidth)-32,H=230,m=26;
  const X=pts.map(p=>(p.lon+180)/360),Y=pts.map(p=>(1-Math.asinh(Math.tan(p.lat*Math.PI/180))/Math.PI)/2);
  const x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),cx=(x0+x1)/2,cy=(y0+y1)/2;
  const k=Math.min((W-2*m)/(x1-x0||1e-9),(H-2*m)/(y1-y0||1e-9),256*2**17),zf=Math.log2(k/256);
  const q=pts.map((_,i)=>[W/2+(X[i]-cx)*k,H/2+(Y[i]-cy)*k]);
  const seen=new Map();q.slice(at?1:0).forEach((p,i)=>{const s=p.map(n=>n.toFixed(0)).join();seen.set(s,[...(seen.get(s)||[]),num[i][1]])});
  return `<div id="map"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Plan de la tournée, trajets à vol d’oiseau"><g id="ground">${tiles(cx,cy,zf,W,H)}</g>${[['#000a',6],['#fff',2.5]].map(([c,w])=>`<polyline points="${(at?[...q,q[0]]:q).map(p=>p.map(n=>n.toFixed(1)).join()).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`).join('')}${
   [...seen].map(([s,n])=>{const [x,y]=s.split(',').map(Number),l=n.join('·'),w=Math.max(28,l.length*9+12),ok=n.every(i=>i<=pl.done.length);return `<rect x="${x-w/2}" y="${y-14}" width="${w}" height="28" rx="14" fill="${ok?'var(--line)':'var(--bg)'}" stroke="var(--soft)"/><text x="${x}" y="${y+5}" text-anchor="middle" font-size="15" font-weight="600" fill="var(--ink)">${l}</text>`}).join('')
  }${at?`<path d="M${q[0][0]-15} ${q[0][1]+1}l15-14 15 14h-4v12h-22v-12z" fill="var(--go)" stroke="var(--bg)" stroke-width="1.5"/>`:''}</svg><small>Photo © IGN</small></div>`;
}
const NAV={google:'Google Maps',waze:'Waze',apple:'Plans'};
const navApp=()=>NAV[S.nav]?S.nav:'google';
const goBtn=(p,text='Y aller')=>{
  const q=encodeURIComponent(p.address||`${p.lat},${p.lon}`);
  const url={google:`https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=driving`,
    waze:`https://waze.com/ul?${p.lat!=null&&!p.sample&&!/rue|commune/.test(p.approx||'')?`ll=${p.lat}%2C${p.lon}`:`q=${q}`}&navigate=yes`,
    apple:`https://maps.apple.com/?daddr=${q}&dirflg=d`}[navApp()];
  return `<a class="go" href="${url}" target="_blank" rel="noopener" aria-label="Y aller avec ${NAV[navApp()]}">${text}</a>`;
};
const TEL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h3.2l1.6 4.4-2.1 1.5a12 12 0 0 0 6.4 6.4l1.5-2.1L21 14.8V18a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/></svg>';
const CIV=/^(?:mme|mlle|mr|m|madame|mademoiselle|monsieur)\.?\s+/i;
const full=p=>[p.name,p.first].map(x=>(x||'').trim()).filter(Boolean).join(' ');
// Carte de visite : identité, adresse et téléphone seulement, jamais les soins ni la note
function vcard(p){
  const e=s=>String(s||'').trim().replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n'),name=p.name.trim(),civ=(name.match(CIV)||[''])[0].trim(),a=(p.address||'').trim(),
    m=a.match(/^(.*?)[,\s]*\b(\d{5})\s+(.+)$/),c=!m&&a.match(/^(.+),\s*([^,]+)$/),[street,city,code]=m?[m[1],m[3],m[2]]:c?[c[1],c[2],'']:[a,'',''],tel=dial(p.tel);
  return ['BEGIN:VCARD','VERSION:3.0',`N:${e(name.replace(CIV,''))};${e(p.first)};;${e(civ)};`,`FN:${e([civ,p.first,name.replace(CIV,'')].filter(x=>x?.trim()).join(' '))}`,
    ...(tel?[`TEL;TYPE=${/^(0|\+33|0033)[67]/.test(tel)?'CELL':'HOME'}:${tel}`]:[]),...(a?[`ADR;TYPE=HOME:;;${e(street)};${e(city)};;${code};`]:[]),'END:VCARD',''].join('\r\n');
}
const dial=t=>String(t||'').trim().replace(/\(0\)/g,'').replace(/(?!^\+)\D/g,'');
const telText=t=>/^0\d{9}$/.test(dial(t))?dial(t).replace(/(..)(?=.)/g,'$1 '):String(t).trim();
const callBtn=(p,text='')=>dial(p.tel)?`<a class="call" href="tel:${dial(p.tel)}" aria-label="Appeler ${esc(full(p))}">${TEL}${text}</a>`:'';
const when=x=>x.from&&x.to?` (${x.from} – ${x.to})`:x.from?` (après ${x.from})`:x.to?` (avant ${x.to})`:'';
const dateText=k=>k?dayOf(k).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short',...(k.slice(0,4)===iso(new Date()).slice(0,4)?{}:{year:'numeric'})}):'';
const daysText=p=>!regular(p).length?'':p.days.length===7?'tous les jours':[1,2,3,4,5,6,0].filter(d=>p.days.includes(d)).map(d=>WN[d].slice(0,3)).join(', ');
const sw=p=>`<button class="sw" role="switch" aria-checked="${!p.off}" aria-label="${esc(full(p))} dans la tournée" data-a="power" data-v="${p.id}"><span>${p.off?'Arrêt':'Marche'}</span><i></i></button>`;
// Réponses de cotation qui ne changent pas d'un passage à l'autre, gardées dans la fiche
const BILL=['forfait','dist','cancer'],billText=(k,v)=>MOTEUR.F[k].o.find(o=>o[0]===v)?.[1];
const bill=p=>{const b=p.bill||{},o={};for(const k of BILL)if(billText(k,b[k]))o[k]=b[k];if(o.dist&&o.dist!=='ifd'&&+b.km>0&&+b.km<=200)o.km=+b.km;return o};
const billList=b=>[b.forfait&&`Forfait BSI : ${billText('forfait',b.forfait)}`,b.dist&&`Distance : ${billText('dist',b.dist)}${b.km?`, ${String(b.km).replace('.',',')} km aller`:''}`,b.cancer&&`Immunodéprimé ou cancéreux : ${billText('cancer',b.cancer)}`].filter(Boolean);
const billForm=d=>{const b=d.bill||{};return `<details class="bill" id="bill" ${billOpen?'open':''}><summary><span>Facturation (facultatif)<small>${BILL.some(k=>b[k])?'Renseignée':'Pour ne plus répondre à ces questions à chaque cotation'}</small></span></summary>
  ${BILL.map(k=>`<label for="b${k}">${k==='dist'?'Distance du cabinet':MOTEUR.F[k].c}</label><select id="b${k}" data-b="${k}"><option value="">À demander à chaque fois</option>${MOTEUR.F[k].o.map(o=>`<option value="${o[0]}" ${b[k]===o[0]?'selected':''}>${esc(o[1])}</option>`).join('')}</select>${k==='dist'?`<div id="kmbox" ${b.dist&&b.dist!=='ifd'?'':'hidden'}><label for="bkm">Kilomètres, aller simple</label><input id="bkm" data-b="km" type="number" inputmode="decimal" step="0.1" min="0.1" max="200" value="${esc(b.km)}"></div>`:''}`).join('')}</details>`};
function fiche(p){
  return `<button class="lk" data-a="back">‹ Tous les patients</button>
  <div class="top fname"><h2>${esc(full(p))}</h2>${sw(p)}</div>
  <div class="acts">${callBtn(p,'Appeler')}${goBtn(p)}<button data-a="edit" data-v="${p.id}">Modifier</button></div>
  <dl><dt>Téléphone</dt><dd>${dial(p.tel)?esc(telText(p.tel)):'<span class="soft">Non renseigné</span>'}</dd>
  <dt>Adresse</dt><dd>${esc(p.address)}${p.lat==null?'<div class="hot">Adresse non localisée</div>':p.approx?`<div class="soft">Position approchée : ${APPROX[p.approx]}</div>`:''}</dd>
  ${p.passes.length?'':'<dt>Soins</dt><dd class="soft">Aucun soin</dd>'}${regular(p).length?`<dt>Soins réguliers</dt><dd>${regular(p).map(x=>`<div>${esc(x.care)}${when(x)} · ${esc(x.dur)} min</div>`).join('')}<div class="soft">${daysText(p)||'aucun jour choisi'}</div></dd>`:''}
  ${single(p).length?`<dt>Soins uniques</dt><dd>${single(p).map(x=>`<div><b>${dateText(x.date)}</b> : ${esc(x.care)}${when(x)} · ${esc(x.dur)} min${S.days[x.date]?.done[x.id]!=null?' <span class="tag">Fait</span>':x.date<iso(new Date())?' <span class="tag">Date passée</span>':''}</div>`).join('')}</dd>`:''}${billList(bill(p)).length?`<dt>Facturation</dt><dd>${billList(bill(p)).map(t=>`<div>${esc(t)}</div>`).join('')}</dd>`:''}${p.note?`<dt>Note</dt><dd class="pre">${esc(p.note)}</dd>`:''}</dl>`;
}
const CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.7 4.7L19 7.5"/></svg>';
const UNDO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5L4 9l4 4"/><path d="M4.5 9H14a5.5 5.5 0 0 1 0 11H9"/></svg>';
// Jours fériés nationaux (Pâques par l'algorithme de Meeus)
const ferie=d=>{
  const y=d.getFullYear(),a=y%19,b=y/100|0,c=y%100,h=(19*a+b-(b>>2)-((b-((b+8)/25|0)+1)/3|0)+15)%30,l=(32+2*(b%4)+2*(c>>2)-h-c%4)%7,m=(a+11*h+22*l)/451|0,n=h+l-7*m+114;
  const easter=new Date(y,(n/31|0)-1,n%31+1),key=x=>x.getMonth()*100+x.getDate();
  return [1,401,408,614,715,1001,1011,1125,...[1,39,50].map(k=>key(new Date(y,easter.getMonth(),easter.getDate()+k)))].includes(key(d))};
// Moment du passage au sens de la NGAP ; rien à moins de 15 min d'une limite, car « Fait » est souvent touché en partant
const moment=(k,t)=>{const h=t/60,d=dayOf(k);if([5,8,20,23].some(x=>Math.abs(h-x)<.25))return null;return h>=23||h<5?'n2':h>=20||h<8?'n1':d.getDay()===0||ferie(d)?'dim':'jour'};
// De la tournée à la cotation : les soins faits chez le même patient à moins de 30 min d'écart forment un seul passage
function coteFrom(id){
  const {done,D}=plan(),v=done.find(x=>x.id===id);if(!v)return;
  const rec=recOf(D,id),same=done.filter(x=>rec?rec.ids.includes(x.id):x.p===v.p&&Math.abs(D.done[x.id]-D.done[id])<30),t=D.done[same[0].id],q=moment(date,t),ids=same.map(x=>x.id),b=bill(v.p),
    deja=(D.cot||[]).some(r=>r.forf&&!r.ids.some(i=>ids.includes(i))&&v.p.passes.some(x=>r.ids.includes(x.id))),care=[...new Set(same.map(x=>String(x.care||'').trim()).filter(Boolean))].join(', ');
  Cotation.open({key:[date,hm(t),...ids,care].join('|'),date,ids,pid:v.p.id,bill:b,rec,f:{...b,...(q?{quand:q}:{}),...(deja?{deja:'oui'}:{})},titre:full(v.p),
    info:`${dayOf(date).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}${ferie(dayOf(date))?' (férié)':''}, fait à ${hm(t)}${same.length>1?` · ${same.length} soins du même passage réunis`:''}`},care);
}
// Cotations enregistrées d'une journée : une par passage, même si elle réunit plusieurs soins
const recOf=(D,id)=>(D.cot||[]).find(r=>r.ids.includes(id));
const euro=c=>(c/100).toFixed(2).replace('.',',')+'\u00a0€';
const on=(k,f)=>{const d=date;date=k;try{return f()}finally{date=d}};
const bilan=k=>on(k,()=>{const D=day(),ids=visits().filter(v=>D.done[v.id]!=null&&!D.skip.includes(v.id)).map(v=>v.id),r=(D.cot||[]).filter(r=>r.ids.some(i=>ids.includes(i)));return {n:ids.length,reste:ids.filter(i=>!recOf(D,i)).length,t:r.reduce((s,r)=>s+r.t,0),av:r.some(r=>r.av)}});
const KEEP=31,ago=n=>{const d=new Date();return iso(new Date(d.getFullYear(),d.getMonth(),d.getDate()-n))};
// Les détails de cotation de plus d'un mois sont effacés : ils ne sont plus consultables
for(const k in S.days)if(k<ago(KEEP))delete S.days[k].cot;
const previous=()=>Object.keys(S.days).filter(k=>k<iso(new Date())&&k>=S.cotFrom&&k>=ago(KEEP)).sort().reverse().map(k=>[k,bilan(k)]).filter(([,b])=>b.n);
// r absent : la validation est annulée
const nextCote=ctx=>on(ctx.date,()=>{const {done,D}=plan(),v=done.find(v=>!recOf(D,v.id));return v&&{id:v.id,nom:full(v.p)}});
function keepCote(ctx,r,retenir){
  date=ctx.date;const D=day();clearTimeout(timer);$('#toast').hidden=true;
  D.cot=[...(D.cot||[]).filter(o=>!o.ids.some(i=>ctx.ids.includes(i))),...(r?[{ids:ctx.ids,...r}]:[])];
  const p=retenir&&S.patients.find(p=>p.id===ctx.pid);if(p)p.bill=bill({bill:{...p.bill,...retenir}});
  save();draw();scrollTo(0,0);
}
let tourY=0;
function tour(){
  const today=iso(new Date()),past=date<today,now=new Date(),pl=plan(),{r,done,list,D}=pl,n=done.length+list.length;
  const days=ALL.map(i=>{const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i);return [iso(d),i?d.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric'}):'Aujourd’hui']});
  $('#head').innerHTML=`<h1>Tournée de ${WN[dayOf(date).getDay()]}</h1><div class="days">${[...(past?[[date,dateText(date)]]:[]),...days].map(([k,l])=>`<button data-a="day" data-v="${k}" aria-pressed="${k===date}">${l}</button>`).join('')}</div>
  ${past?'':S.sat!==false?mapSvg(pl):''}${n&&!past?`<div class="sum"><span><b>${n}</b> visites</span>${list.length?`<span>${done.length?'reste ':''}<b>${r.dist.toFixed(1).replace('.',',')}</b> km</span><span>retour vers <b>${hm(r.end)}</b></span>`:'<span><b>Tournée terminée</b></span>'}</div>`:''}`;
  keepGround();
  const missing=[...(S.home.lat==null?[{name:LIEUX[depart()].toLowerCase()}]:[]),...new Set([...done,...list].filter(v=>v.lat==null).map(v=>v.p))];
  const B=bilan(date),prev=date===today?previous():[],late=prev.filter(([,b])=>b.reste).at(-1);
  const coteBtn=v=>{const r=recOf(D,v.id),a=r&&done.findIndex(x=>r.ids.includes(x.id)),t=r&&(done[a]===v?euro(r.t)+(r.av?' +':''):`avec le ${a+1}`);
    return r?`<button class="ct" data-a="cote" data-v="${v.id}" aria-label="Coté, ${t} : revoir ${esc(full(v.p))}"><small>${CHECK}Coté</small>${t}</button>`:`<button data-a="cote" data-v="${v.id}" aria-label="Coter ${esc(full(v.p))}">Coter</button>`};
  const suivi=`${B.n?`<p id="suivi">${B.reste?`À coter : <b>${B.reste}</b>${B.t?' · ':''}`:'Tout est coté'}${B.reste&&!B.t?'':B.reste?`Coté : <b>${euro(B.t)}</b>`:` : <b>${euro(B.t)}</b>`}${B.av?' <span class="soft">(+ montants à vérifier)</span>':''}</p>`:''}`,rappel=late?`<div class="row"><button data-a="day" data-v="${late[0]}">Il reste des soins à coter : ${dateText(late[0])}</button></div>`:'';
  if(past){const no=list.length;$('#app').innerHTML=`<button class="lk" data-a="day" data-v="${today}">‹ Revenir à aujourd’hui</button>${suivi}<ol>${done.map((v,i)=>item(v,i)).join('')}</ol>${no?`<p class="soft">${no} visite${no>1?'s':''} non validée${no>1?'s':''} ce jour-là.</p>`:''}`;return}
  function item(v,i,s){return `<li class="v ${s?'':'done'}"><div><time>${hm(s?s.begin:D.done[v.id])}</time><div class="soft">${s?v.dur+' min':'fait'}</div></div><div>${s?callBtn(v.p):''}<strong>${i+1}. ${esc(full(v.p))}</strong>${v.single?' <span class="tag">Soin unique</span>':''}<div>${esc(v.care)}</div>${s?`<div class="soft">${esc(v.p.address)}</div>`:''}${s&&v.p.note?`<div class="soft">${esc(v.p.note)}</div>`:''}${
    s?`${v.from!=null||v.to!=null?`<div class="soft">Arrivée souhaitée ${v.from!=null&&v.to!=null?`entre ${hm(v.from)} et ${hm(v.to)}`:v.to!=null?`avant ${hm(v.to)}`:`après ${hm(v.from)}`}</div>`:''}${s.late?`<div class="hot">En retard de ${span(s.late)}</div>`:''}</div>
    <div class="acts bar">${date===today?`<button data-a="done" data-v="${v.id}">Fait</button>`:''}${goBtn(v.p)}<button data-a="up" data-v="${v.id}" aria-label="Avancer" ${list[0]===v?'disabled':''}>↑</button><button data-a="down" data-v="${v.id}" aria-label="Reculer" ${list.at(-1)===v?'disabled':''}>↓</button><button data-a="skip" data-v="${v.id}">Retirer</button></div>`
    :`</div><div class="dn">${coteBtn(v)}${past?'':`<button data-a="undone" data-v="${v.id}" aria-label="Annuler : remettre ${esc(full(v.p))} à faire">${UNDO}</button>`}</div>`}</li>`}
  $('#app').innerHTML=`${S.patients.some(p=>p.sample)?'<p class="soft">Patients fictifs, positions approximatives. <button data-a="wipe">Effacer les exemples</button></p>':''}
  ${saveOk?'':'<p class="hot">Ce navigateur ne permet pas d’enregistrer : vos saisies seront perdues à la fermeture.</p>'}
  ${missing.length?`<p class="hot">Adresse non localisée, trajet compté ${Planner.UNKNOWN} min : ${missing.map(p=>esc(full(p))).join(', ')}</p>`:''}
  ${n?`${pl.best?'':'<div class="row"><button class="main" data-a="optim">Recalculer le meilleur ordre</button></div>'}${list.length&&!pl.last?`<p>Départ du ${LIEUX[depart()].toLowerCase()} à <b>${hm(pl.start)}</b><br><span class="soft">${esc(S.home.address)}</span></p>`:''}
  ${late?rappel:''}${list.length&&B.reste?`<button class="lk" data-a="faites">${B.n} visite${B.n>1?'s':''} faite${B.n>1?'s':''}, ${B.reste} à coter ↓</button>`:''}
  ${list.length?`<ol>${r.stops.map((s,i)=>(s.wait>=20?`<li class="gap">${s.wait>=60?'Pause possible':'Attente'} : ${span(s.wait)}</li>`:'')+item(s.v,done.length+i,s)).join('')}</ol>
  <p class="soft">Trajets estimés à partir des distances et de votre vitesse moyenne, sans le trafic.</p>`:''}
  ${done.length?`<h2 id="faites">Visites faites</h2>${suivi}<ol>${done.map((v,i)=>item(v,i)).join('')}</ol>`:''}`:'<h2>Aucune visite ce jour</h2><p>Ajoutez vos patients, la tournée se calcule toute seule.</p><button class="main" data-a="new">Ajouter un patient</button>'}
  ${!n&&late?rappel:''}${prev.length?`<h2>Jours précédents</h2><div class="prev">${prev.map(([k,b])=>`<button data-a="day" data-v="${k}"><span>${dateText(k)}</span><span>${b.reste?`<b>${b.reste} à coter</b>`:euro(b.t)}</span></button>`).join('')}</div>`:''}
  ${pl.skipped.length?`<h2>Retirées ce jour</h2>${pl.skipped.map(v=>`<div class="v"><time>–</time><div><strong>${esc(full(v.p))}</strong><div>${esc(v.care)}</div><div class="acts"><button data-a="unskip" data-v="${v.id}">Remettre</button></div></div></div>`).join('')}`:''}`;
}
// iOS impose sa largeur aux champs d'heure : le cadre est porté par une boîte qui, elle, respecte la colonne
const box=(type,html)=>type==='time'||type==='date'?`<span class="tm">${html}</span>`:html;
const locate=(o,pre)=>`<label for="${pre}address">Adresse</label><input id="${pre}address" data-f="address" value="${esc(o.address)}" autocomplete="off"><div class="row" style="margin-top:8px"><button data-a="geo">Localiser l’adresse</button></div><div class="found">${(found||[]).map((f,i)=>`<button data-a="pick" data-v="${i}">${esc(f.label)}${f.approx?`<small>${f.hint?esc(f.hint)+' : ':''}${f.approx==='commune'?'rue':'numéro'} absent${f.approx==='commune'?'e':''} de la base, position approchée</small>`:''}</button>`).join('')}</div>${msg?`<p class="hot" role="alert">${esc(msg)}</p>`:''}${o.lat!=null?`<p class="soft" id="located">${o.approx?'Position approchée : '+APPROX[o.approx]:'Adresse localisée'}</p>`:''}`;
// Classement A à Z sans tenir compte de la civilité : « Mme Aubry » est à A
const sortName=p=>p.name.trim().replace(CIV,'')+' '+(p.first||'').trim();
// Date et heures : valeur posée après affichage (data-val), jamais en attribut, sinon « Réinitialiser » ferait revenir l'ancienne
const bloodMax=()=>S.blood||'09:45';
const passForm=(x,i)=>{
  const one=x.date!=null,F={date:['Date','date'],dur:['Durée (min)','number'],from:['Pas avant','time'],to:['Au plus tard','time']};
  return `<div class="pass"><label for="care${i}">Soin</label><input id="care${i}" data-i="${i}" data-f="care" value="${esc(x.care)}">${one?`<label class="chk"><input type="checkbox" id="blood${i}" data-a="blood" data-v="${i}" ${x.blood?'checked':''}>Prise de sang<span class="soft">avant ${bloodMax().replace(/^0/,'')}</span></label>`:''}<div class="fields ${one?'two':''}">${(one?['date','dur','from','to']:['dur','from','to']).map(f=>{const [l,t]=F[f];
    return `<div><label for="${f+i}">${l}</label>${box(t,`<input id="${f+i}" type="${t}" data-i="${i}" data-f="${f}" ${f==='dur'?`min="1" inputmode="numeric" value="${esc(x[f])}"`:`data-val="${esc(x[f])}"`}>`)}</div>`}).join('')}</div>
  <div class="row pa"><button data-a="clr" data-v="${i}" id="clr${i}" ${x.from||x.to?'':'hidden'}>Effacer les heures</button><button data-a="rmpass" data-v="${i}">Retirer ce soin</button></div></div>`};
// Liste compacte : interrupteur, nom, une ligne de soins (heures d'abord, pour rester lisibles si le texte est coupé), appel, itinéraire
const PIN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21c-4.5-4.2-7-7.7-7-11a7 7 0 0 1 14 0c0 3.3-2.5 6.8-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const row=p=>{
  const care=(x,d='')=>{const h=[d,x.from&&x.to?`${x.from}–${x.to}`:when(x).slice(2,-1)].filter(Boolean).join(' ');return (h?`<b>${h}</b> `:'')+esc(x.care)};
  const l=[...regular(p).map(x=>care(x)),...single(p).filter(x=>x.date>=iso(new Date())).map(x=>care(x,dateText(x.date)))];
  return `<li class="v ${p.off?'off':''}">${sw(p)}<div class="tx"><strong><button class="open" data-a="open" data-v="${p.id}">${esc(full(p))}</button></strong><div>${p.off?'<b>Arrêt</b> · ':''}${l.join(' · ')||(p.passes.length?'Aucun soin à venir':'Aucun soin')}</div></div>${callBtn(p)}${goBtn(p,PIN)}</li>`};
// Recherche dans la liste : nom, prénom, adresse ou téléphone, sans tenir compte des accents
const plain=t=>String(t||'').normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']/g,' ').toLowerCase();
function plist(){
  const q=plain(find).split(/\s+/).filter(Boolean),n=find.replace(/[\s.\-]/g,''),found=S.patients.filter(p=>{const t=plain(full(p)+' '+(p.address||''));return q.every(w=>t.includes(w))||/^\+?\d{2,}$/.test(n)&&dial(p.tel).includes(n)});
  return found.length||!q.length?`<ol>${found.sort((a,b)=>!!a.off-!!b.off||sortName(a).localeCompare(sortName(b),'fr',{sensitivity:'base',numeric:true})).map(row).join('')}</ol>`:`<p role="status">Aucun patient trouvé pour « ${esc(find.trim())} ».</p>`;
}
// Le champ de recherche est au-dessus du début de la liste : on le découvre en tirant la liste vers le bas
function toTop(){const f=$('.find');scrollTo(0,f&&!find?f.getBoundingClientRect().bottom+scrollY-parseFloat(getComputedStyle(document.body).paddingTop):0)}
function patients(){
  $('#head').innerHTML=`<h1>${draft?(draft.isNew?'Nouveau patient':'Modifier le patient'):'Patients'}</h1>`;
  const seen=!draft&&view&&S.patients.find(p=>p.id===view);
  if(seen){$('#head').innerHTML='<h1>Fiche patient</h1>';$('#app').innerHTML=fiche(seen);return}
  if(!draft){$('#app').innerHTML=`<button class="main fab" data-a="new" aria-label="Ajouter un patient"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>${S.patients.length?'':'<h2>Aucun patient</h2><p>Ajoutez votre premier patient avec le bouton « + » en bas à droite.</p>'}${S.patients.length?`<div class="find"><input id="pq" type="search" enterkeyhint="search" autocomplete="off" aria-label="Rechercher un patient" placeholder="Rechercher un patient" value="${esc(find)}"></div>`:''}<div id="plist">${plist()}</div>`;return}
  const d=draft;
  $('#app').innerHTML=`<h2>${d.isNew?'Nouveau patient':'Modifier le patient'}</h2><label for="pname">Nom ou initiales</label><input id="pname" data-f="name" value="${esc(d.name)}" autocomplete="off"><label for="pfirst">Prénom (facultatif)</label><input id="pfirst" data-f="first" value="${esc(d.first)}" autocomplete="off"><label for="ptel">Téléphone</label><input id="ptel" type="tel" data-f="tel" value="${esc(d.tel)}" autocomplete="off">${locate(d,'p')}
  <h2>Soins</h2>${d.passes.length?'':'<p class="soft">Aucun soin pour l’instant.</p>'}
  ${regular(d).length?`<h3>Soins réguliers</h3><label>Jours de passage</label><div class="wd">${[1,2,3,4,5,6,0].map(i=>`<button data-a="wd" data-v="${i}" aria-label="${WN[i]}" aria-pressed="${d.days.includes(i)}">${WD[i]}</button>`).join('')}</div>${d.passes.map((x,i)=>x.date==null?passForm(x,i):'').join('')}`:''}
  ${single(d).length?`<h3>Soins uniques</h3>${d.passes.map((x,i)=>x.date!=null?passForm(x,i):'').join('')}`:''}
  <details class="add"><summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Ajouter un soin</summary><div><button data-a="addpass">Soin régulier<small>Chaque semaine, les mêmes jours</small></button><button data-a="addone">Soin unique<small>Une seule fois, à une date précise</small></button></div></details>
  <label for="pnote">Note (code d’entrée, étage, matériel)</label><textarea id="pnote" data-f="note" rows="2">${esc(d.note)}</textarea>
  ${billForm(d)}
  ${err?`<p class="hot" role="alert">${esc(err)}</p>`:''}<div class="row" style="margin-top:16px"><button class="main" data-a="savep">Enregistrer</button><button data-a="cancel">Annuler</button></div>
  ${d.isNew?'':`<button class="vcf" data-a="contact">Ajouter aux contacts</button><p class="soft" style="margin:6px 0 0">Safari s’ouvre avec la fiche : touchez « Ajouter à mes contacts », puis enregistrez.</p><button class="del" data-a="del" data-v="${d.id}">Supprimer ce patient</button>${removing===d.id?`<div class="box" role="alertdialog" aria-labelledby="rmq"><p id="rmq"><b>Supprimer ${esc(full(d))} ?</b><br>Sa fiche et ses passages seront effacés. Pour le garder en mémoire, utilisez plutôt Marche/Arrêt.</p><div class="row"><button data-a="keep" id="keep">Annuler</button><button class="danger" data-a="delok" data-v="${d.id}">Supprimer</button></div></div>`:''}`}`;
}
// Cabinet et domicile : S.home est l'adresse de départ en cours, S.places garde les deux
const LIEUX={cab:'Cabinet',dom:'Domicile'},depart=()=>LIEUX[S.from]?S.from:'cab';
const adresse=k=>k===depart()?S.home:S.places?.[k]?.address?S.places[k]:null;
const setDepart=(k,h)=>{const old=depart();S.places={...S.places,[old]:S.home,[k]:h};S.home=h;S.from=k;reorder()};
let home=null,lieu=null,backup='',sec='';
// Réglages : un menu de thèmes, puis une page par thème
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const SECS={
  tour:['Ma tournée','<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',()=>`Départ du ${LIEUX[depart()].toLowerCase()} à ${hm(mins(S.start)??420)}, ${esc(S.speed)} km/h`],
  carte:['Carte et itinéraire','<path d="M20 4L4 11l7 2 2 7z"/>',()=>`${NAV[navApp()]}, carte ${S.sat===false?'désactivée':'activée'}`],
  soins:['Soins et cotation','<path d="M17 6.5A6.5 6.5 0 1 0 17 17.5M4 10.5h9M4 13.5h9"/>',()=>`Prise de sang avant ${bloodMax().replace(/^0/,'')}, ${ZONES[+S.zone||0]}`],
  look:['Apparence','<circle cx="12" cy="12" r="8.5"/><path d="M9 9h.01M15 9h.01M8.5 14h.01M13 16h.01"/>',()=>`${STYLES[S.style]?STYLES[S.style][0]:'Classique'}, mode sombre ${{dark:'activé',light:'désactivé'}[S.theme]||'automatique'}`],
  data:['Sauvegarde','<path d="M12 4v10M8 10.5l4 4 4-4M5 19h14"/>',()=>'Copier ou restaurer mes données'],
  priv:['Confidentialité','<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',()=>'Ce qui est gardé ou envoyé']};
const ZONES=['Métropole','DROM et Mayotte'];
const ligne=(id,t,aide,type,val)=>`<div class="ln"><label for="s${id}">${t}${aide?`<small>${aide}</small>`:''}</label>${box(type,`<input id="s${id}" type="${type}" data-s="${id}" ${type==='number'?'inputmode="numeric"':''} value="${esc(val)}">`)}</div>`;
const PAGES={
  tour(){
    lieu??=depart();home??={...(adresse(lieu)||{address:'',lat:null,lon:null})};const d=depart(),nom=LIEUX[lieu].toLowerCase();
    return `<h3>Départ et retour</h3><div class="blc">${Actes.seg('lieu',lieu,Object.entries(LIEUX))}<p class="${lieu===d?'soft':'hot'}">${lieu===d?`La tournée part du ${nom} et y revient.`:`Adresse du ${nom} à renseigner. En attendant, la tournée part toujours du ${LIEUX[d].toLowerCase()}.`}</p>${locate(home,'h').replace('>Adresse<',`>Adresse du ${nom}<`)}<button class="main" data-a="savehome">Enregistrer le ${nom}</button></div>
  <h3>Calcul des trajets</h3><div class="blc">${ligne('start','Heure de début','','time',S.start)}${ligne('speed','Vitesse moyenne (km/h)','Ville 20 à 25, campagne 45 à 55','number',S.speed)}${ligne('park','Stationnement (min)','Ajouté à chaque trajet','number',S.park)}</div>`},
  carte:()=>`<h3>Bouton « Y aller »</h3><div class="blc">${Actes.seg('nav',navApp(),Object.entries(NAV))}<p class="soft">L’itinéraire s’ouvre directement dans l’application choisie.</p></div>
  <h3>Carte en haut de la tournée</h3><div class="blc"><div class="ln"><span>Afficher la carte<small>Sans elle, aucune photo aérienne n’est chargée</small></span><button class="sw" role="switch" aria-checked="${S.sat!==false}" aria-label="Afficher la carte" data-a="sat" data-v="${S.sat===false?1:0}"><i></i></button></div></div>`,
  soins:()=>`<h3>Prise de sang</h3><div class="blc">${ligne('blood','Heure maxi','','time',bloodMax())}<p class="soft">Appliquée quand vous cochez « Prise de sang » dans un soin unique. Les soins déjà enregistrés gardent leur heure.</p></div>
  <h3>Tarifs des actes</h3><div class="blc">${Actes.seg('zone',String(+S.zone||0),ZONES.map((z,i)=>[String(i),z]))}</div>`,
  look:()=>`<h3>Style</h3><div class="blc deux">${Actes.seg('style',STYLES[S.style]?S.style:'classique',Object.entries(STYLES).map(([k,[n,...c]])=>[k,`<span class="dots" aria-hidden="true">${c.map(x=>`<i style="background:${x}"></i>`).join('')}</span>${n}`]))}</div>
  <h3>Mode sombre</h3><div class="blc">${Actes.seg('theme',S.theme||'auto',[['auto','Auto'],['dark','Activé'],['light','Désactivé']])}<p class="soft">Auto suit le réglage de l’iPhone.</p></div>`,
  data:()=>`<div class="blc"><p>Vos données sont seulement sur cet appareil. Faites une sauvegarde chaque semaine et gardez-la en lieu sûr.</p><button class="main" data-a="export">Créer et copier une sauvegarde</button></div>
  <h3>Texte de la sauvegarde</h3><div class="blc"><label for="bk">À conserver, ou à coller ici pour restaurer</label><textarea id="bk" rows="5">${esc(backup)}</textarea><button data-a="import">Restaurer ce texte</button><p class="soft">Restaurer remplace toutes les données de l’application.</p></div>`,
  priv:()=>`<div class="blc"><p>Les fiches restent dans ce navigateur, sur cet appareil.</p><p>« Localiser l’adresse » et l’enregistrement d’un patient envoient uniquement l’adresse au service public de l’IGN, la carte lui demande les images de la zone de la tournée, et « Y aller » transmet l’adresse à l’application d’itinéraire choisie.</p><p>Le bouton téléphone transmet le numéro à l’application Téléphone.</p><p>« Ajouter aux contacts » ouvre Safari avec le nom, l’adresse et le numéro, jamais les soins ni la note ; rien n’est envoyé sur internet, mais Safari peut en garder la trace dans son historique.</p><p>Les informations de facturation et les cotations enregistrées restent sur cet appareil et dans vos sauvegardes ; le détail des cotations est effacé après un mois.</p><p>Préférez des initiales et gardez le code de verrouillage de l’iPhone actif.</p></div>`};
function settings(){
  $('#head').innerHTML='<h1>Réglages</h1>';const c=SECS[sec];
  $('#app').innerHTML=`<div class="sets">${c?`<button class="lk" data-a="sec" data-v="">‹ Réglages</button><h2>${c[0]}</h2>${PAGES[sec]()}`
    :`<h2>Réglages</h2>${Object.entries(SECS).map(([k,[t,i,r]])=>`<button class="set" data-a="sec" data-v="${k}"><span class="ic">${svg(i)}</span><span><strong>${t}</strong><small>${r()}</small></span>${svg('<path d="M9 5l7 7-7 7"/>')}</button>`).join('')}`}</div>`;
}
const shot=()=>hot?.snapshot(()=>({tab,actes:Actes.s,cot:Cotation.state(),draft,view,home,lieu,sec,backup,date}));
// La validation affichée suit toujours ce qui est enregistré sur la visite
function cotation(){const c=Cotation.state().ctx;if(c)c.rec=recOf(S.days[c.date]||{},c.ids[0])||null;$('#head').innerHTML='<h1>Aide à la cotation</h1>';Cotation.mount($('#app'),()=>+S.zone||0,shot,keepCote,nextCote)}
function actes(){$('#head').innerHTML=Actes.head();$('#app').innerHTML=Actes.body(+S.zone||0)}
const STYLES={classique:['Classique','#f4f4f6','#a9a9b0','#2b5c8a'],tropical:['Tropical','#00a79d','#ff7a59','#ffc93c'],bonbon:['Bonbon','#ffb3d9','#a892ff','#8fe6c9'],electrique:['Électrique','#2b3bff','#ff4d6d','#c8ff3d']};
const ICON={
  tour:'<circle cx="6" cy="18.5" r="2.5"/><circle cx="18" cy="5.5" r="2.5"/><path d="M8.5 18.5H15a3.5 3.5 0 0 0 0-7H9a3 3 0 0 1 0-6h6.5"/>',
  patients:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
  cotation:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/>',
  actes:'<path d="M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2v-14C17 4.500 14 5 12 6.500zM12 6.500v14"/>',
  settings:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'};
function draw(){
  document.documentElement.dataset.mode=S.theme||'auto';document.documentElement.dataset.style=STYLES[S.style]?S.style:'classique';
  ({tour,patients,cotation,actes,settings})[tab]();
  document.querySelectorAll('[data-val]').forEach(e=>e.value=e.dataset.val);
  $('#nav').innerHTML=[['tour','Tournée'],['patients','Patients'],['cotation','Cotation'],['actes','Actes'],['settings','Réglages']].map(([k,l])=>`<button data-a="tab" data-v="${k}" ${k===tab?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${l}</button>`).join('');
}
const target=()=>tab==='settings'?home:draft;
const fetchGeo=async params=>{
  const r=await fetch('https://data.geopf.fr/geocodage/search?'+new URLSearchParams(params),{signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('geocodage');
  return (await r.json()).features.filter(f=>f.properties?.label);
};
// Numéro saisi en début d'adresse : « 8 rue… », « 8 bis rue… »
const houseNo=q=>{const m=q.match(/^\s*(\d{1,4})\s*(bis|ter|quater|[a-d](?=[\s,]))?(?=[\s,])/i);return m?{n:+m[1],s:(m[2]||'').toLowerCase()}:null};
// La base nationale n'a pas tous les numéros : on garde toujours celui qui a été saisi, et on signale la position approchée.
async function search(q){
  const no=houseNo(q),cp=q.match(/\b\d{5}\b/)?.[0];
  return (await fetchGeo({q,limit:5})).map(({properties:p,geometry:g})=>{
    const f={label:p.label,score:p.score??0,lon:g.coordinates[0],lat:g.coordinates[1],approx:''};
    if(cp&&p.postcode!==cp)f.score=0; // autre commune que celle demandée : à confirmer
    if(p.type==='municipality'){if(/[a-z]/i.test(q.replace(p.city||'','').replace(/\d/g,''))){f.hint=p.label;f.label=q.trim();f.approx='commune';f.score=0}return f}
    const got=(p.housenumber||'').toLowerCase().replace(/\s/g,'');
    if(no&&got!==no.n+no.s){
      const street=p.street||p.name;
      f.label=`${no.n}${no.s?' '+no.s:''} ${street} ${p.postcode} ${p.city}`;
      if(parseInt(got)!==no.n){f.approx='rue';f.near={n:no.n,street,postcode:p.postcode,city:p.city,citycode:p.citycode}}
    }
    return f;
  });
}
// Numéro absent : position déduite des numéros voisins de la même rue, sinon milieu de la rue
async function refine(f){
  const w=f.near;if(!w)return f;
  const one=async n=>{
    if(n<1)return null;
    const [x]=await fetchGeo({q:`${n} ${w.street} ${w.postcode} ${w.city}`,citycode:w.citycode,limit:1}),p=x?.properties;
    return p?.type==='housenumber'&&parseInt(p.housenumber)===n&&p.street===w.street?x.geometry.coordinates:null;
  };
  try{for(const d of [2,1,4,6]){
    const c=(await Promise.all([one(w.n-d),one(w.n+d)])).filter(Boolean);
    if(c.length)return {...f,lon:+(c.reduce((a,x)=>a+x[0],0)/c.length).toFixed(6),lat:+(c.reduce((a,x)=>a+x[1],0)/c.length).toFixed(6),approx:'voisins'};
  }}catch{}
  return f;
}
const place=(o,f)=>{Object.assign(o,{address:f.label,lat:f.lat,lon:f.lon,approx:f.approx});delete o.asked};
const APPROX={voisins:'numéro absent de la base nationale, position déduite des numéros voisins',rue:'numéro absent de la base nationale, position au milieu de la rue',commune:'rue absente de la base nationale, position au centre de la commune'};
// Localise à l'enregistrement ; à défaut, la fiche est gardée avec un trajet forfaitaire. Faux si la saisie a changé entre-temps.
async function autoLocate(o){
  if(o.lat!=null)return true;
  busy=true;msg='Recherche de l’adresse…';draw();const q=o.address;let f,all=[];
  try{all=await search(q.trim());f=all[0];if(f?.score>=.7)f=await refine(f)}catch{}
  busy=false;msg='';
  if(target()!==o)return false;
  if(o.address!==q){draw();return false}
  if(f?.score>=.7)place(o,f);
  else if(all.length&&o.asked!==q){ // résultat douteux : on fait choisir, un second enregistrement passe outre
    o.asked=q;found=all;msg='Adresse à confirmer : choisissez ci-dessus, ou enregistrez à nouveau pour garder votre saisie sans position.';draw();return false;
  }
  delete o.asked;return true;
}
const saved=o=>o.lat!=null?`Enregistré${o.approx?', position approchée':''} : ${o.address}`:`Enregistré, adresse non localisée : trajet compté ${Planner.UNKNOWN} min`;
async function geo(){
  const o=target(),q=o.address.trim();found=null;
  if(q.length<3){msg='Saisissez d’abord une adresse.';return draw()}
  msg='Recherche…';draw();
  try{
    const f=await search(q);if(target()!==o||o.address.trim()!==q)return;found=f;
    msg=found.length?'':'Adresse introuvable. Ajoutez la ville ou le code postal.';
  }catch{msg=`Recherche d’adresse indisponible ici. Vous pouvez quand même enregistrer : ${tab==='settings'?'les trajets depuis et vers ce départ seront comptés':'le trajet sera compté'} ${Planner.UNKNOWN} min.`}
  if(target()===o)draw();
}
const A={
  open:v=>{listY=scrollY;removing=null;view=v;draw();toTop()},back:()=>{view=null;draw();scrollTo(0,listY)},
  lieu:v=>{if(busy||v===lieu)return;const h=adresse(v);lieu=v;home=found=null;msg='';if(h&&v!==depart())change(`Départ du ${LIEUX[v].toLowerCase()}`,()=>setDepart(v,h));else draw()},
  sec:v=>{if(busy)return;sec=v;lieu=home=found=null;msg='';draw();scrollTo(0,0)},
  tab:v=>{tab=v;find=sec='';view=draft=lieu=home=found=removing=null;msg='';draw();toTop()},day:v=>{const away=v<iso(new Date())||date<iso(new Date());date=v;draw();if(away)scrollTo(0,0)},undo:()=>{$('#toast').hidden=true;if(tab==='settings')lieu=home=found=null;undo?.()},
  optim:()=>{const old=[...day().order];plan(true);draw();toast('Ordre recalculé',()=>{day().order=old;save();draw()})},
  done:v=>change('Visite faite',()=>{const d=new Date();day().done[v]=d.getHours()*60+d.getMinutes()+d.getSeconds()/60},`<button data-a="cote" data-v="${esc(v)}">Coter</button>`),
  faites:()=>$('#faites').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}),
  cote:v=>{$('#toast').hidden=true;if(tab==='tour')tourY=scrollY;coteFrom(v);tab='cotation';msg='';draw();scrollTo(0,0)},totour:()=>{tab='tour';draw();scrollTo(0,tourY)},
  undone:v=>change('Visite remise à faire',()=>{delete day().done[v];if(day().cot)day().cot=day().cot.filter(r=>!r.ids.includes(v));day().order.unshift(v);day().order=[...new Set(day().order)]}),
  skip:v=>change('Visite retirée ce jour',()=>day().skip.push(v)),unskip:v=>change('Visite remise',()=>{const D=day();D.skip=D.skip.filter(x=>x!==v);D.order=[]}),
  up:v=>move(v,-1),down:v=>move(v,1),
  wipe:()=>change('Exemples effacés',()=>{S.patients=S.patients.filter(p=>!p.sample);S.days={}}),
  new:()=>{find='';billOpen=false;view=removing=null;tab='patients';found=null;msg='';draft={id:uid(),isNew:true,name:'',first:'',tel:'',address:'',lat:null,lon:null,days:[...ALL],note:'',passes:[]};draw();toTop()},
  edit:v=>{billOpen=false;removing=null;draft=JSON.parse(JSON.stringify(S.patients.find(p=>p.id===v)));found=null;msg='';draw();toTop()},
  del:v=>{removing=v;draw();$('#keep').focus({preventScroll:true});$('.box').scrollIntoView({block:'nearest'})},keep:()=>{removing=null;draw()},
  delok:v=>{removing=draft=view=found=null;msg='';change('Patient supprimé',()=>{const ids=S.patients.find(p=>p.id===v)?.passes.map(x=>x.id)||[];for(const k in S.days)if(S.days[k].cot)S.days[k].cot=S.days[k].cot.filter(r=>!r.ids.some(i=>ids.includes(i)));S.patients=S.patients.filter(p=>p.id!==v)});toTop()},
  contact:()=>{
    const p=draft;if(!p.name.trim())return toast('Indiquez un nom ou des initiales');
    // L'iPhone ne laisse pas une application web installée ouvrir une fiche contact : Safari, lui, sait le faire
    const u=new URL('contact.html#'+btoa(String.fromCharCode(...new TextEncoder().encode(vcard(p)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),location.href).href;
    if(navigator.standalone&&u.startsWith('https:')){toast('Ouverture dans Safari…');location.href='x-safari-'+u}else window.open(u,'_blank','noopener');
  },
  cancel:()=>{draft=found=removing=null;msg='';draw();toTop()},wd:v=>{v=+v;draft.days=draft.days.includes(v)?draft.days.filter(d=>d!==v):[...draft.days,v];draw()},
  addpass:()=>{draft.passes.push({id:uid(),care:'',dur:15,from:'',to:''});draw()},rmpass:v=>{draft.passes.splice(v,1);draw()},
  addone:()=>{draft.passes.push({id:uid(),care:'',dur:15,from:'',to:'',date:''});draw()},clr:v=>{const x=draft.passes[v];x.from=x.to='';x.blood=false;draw()},
  blood:v=>{
    const x=draft.passes[v];x.blood=!x.blood;
    if(x.blood){x.care=x.care.trim()||'Prise de sang';x.to=x.max=bloodMax()}
    else{if(x.to===x.max)x.to='';if(x.care==='Prise de sang')x.care=''}
    draw();$('#blood'+v)?.focus({preventScroll:true})},
  acat:v=>{Actes.s.cat=+v;draw();toTop()},amode:v=>{Actes.s.mode=v;draw()},aview:v=>{Actes.s.view=v;draw()},
  sat:v=>{S.sat=v==='1';save();draw()},
  style:v=>{S.style=v;save();draw()},
  theme:v=>{S.theme=v;save();draw()},
  zone:v=>{S.zone=+v;save();draw()},
  geo,pick:async v=>{
    if(busy)return;const o=target();let f=found[v];busy=true;f=await refine(f);busy=false;
    if(target()!==o)return;place(o,f);found=null;msg='';draw();
  },
  nav:v=>{S.nav=v;save();draw()},
  power:v=>{const p=S.patients.find(p=>p.id===v);change(p.off?`${full(p)} est de nouveau dans la tournée`:`${full(p)} est à l’arrêt, sa fiche est conservée`,()=>{p.off=!p.off;reorder()})},
  savep:async()=>{
    if(busy)return;
    msg='';removing=null;const d=draft;
    if(!d.name.trim())err='Indiquez un nom ou des initiales.';
    else if(d.tel?.trim()&&(dial(d.tel).length<3||/^0[1-9]/.test(dial(d.tel))&&dial(d.tel).length!==10))err='Vérifiez le téléphone : un numéro français compte 10 chiffres.';
    else if(regular(d).length&&!d.days.length)err='Choisissez au moins un jour de passage pour les soins réguliers.';
    else if(single(d).some(x=>!x.date))err='Choisissez la date du soin unique.';
    else if(single(d).some(x=>x.date<iso(new Date())&&S.patients.find(p=>p.id===d.id)?.passes.find(o=>o.id===x.id)?.date!==x.date))err='La date du soin unique est déjà passée.';
    else if(d.passes.some(x=>x.from&&x.to&&x.from>x.to))err='« Pas avant » doit précéder « Au plus tard ».';
    else if(!d.address.trim()&&d.lat==null)err='Indiquez une adresse.';
    if(err)return draw();
    if(!await autoLocate(d))return;
    delete d.isNew;delete d.sample;d.bill=bill(d);d.passes.forEach(x=>x.care=x.care.trim()||'Soin');
    draft=found=null;change(saved(d),()=>{const i=S.patients.findIndex(p=>p.id===d.id);i<0?S.patients.push(d):S.patients[i]=d;for(const k in S.days)S.days[k].order=[]});toTop();
  },
  savehome:async()=>{
    if(busy)return;const h=home,k=lieu;msg=h.address.trim()?'':'Indiquez une adresse.';if(msg)return draw();
    if(!await autoLocate(h))return;
    home=found=null;change(saved(h),()=>setDepart(k,h));
  },
  export:async()=>{backup=JSON.stringify(S);draw();try{await navigator.clipboard.writeText(backup);toast('Sauvegarde copiée')}catch{$('#bk').select();toast('Copiez le texte affiché')}},
  import:()=>{let n;try{n=JSON.parse($('#bk').value);if(!Array.isArray(n.patients)||!n.home?.address||!n.patients.every(p=>Array.isArray(p.passes)&&Array.isArray(p.days)))throw 0;n.days??={};n.cotFrom??=iso(new Date())}catch{return toast('Ce texte n’est pas une sauvegarde valide')}home=lieu=null;backup='';change('Sauvegarde restaurée',()=>S=n)}
};
function reorder(){for(const k in S.days)S.days[k].order=[]}
function move(v,k){const D=day(),l=plan().list.map(x=>x.id),i=l.indexOf(v);[l[i],l[i+k]]=[l[i+k],l[i]];D.order=l;save();draw()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b){err='';A[b.dataset.a](b.dataset.v)}});
document.addEventListener('error',e=>{if(e.target.tagName==='image'){e.target.remove();ground.key=''}},true); // image absente : fond uni
const typed=e=>{const {f,i,s}=e.target.dataset,v=e.target.value;
  // « Réinitialiser » vide le champ mais laisse l'horloge de l'iPhone ouverte : quitter le champ la referme
  if(!v&&/^(time|date)$/.test(e.target.type)&&matchMedia('(pointer:coarse)').matches)setTimeout(()=>e.target.blur());
  if(s==='blood'){if(v){S.blood=v;save()}}
  else if(s){if(v!==''&&(s==='start'||+v>=(s==='speed'?1:0))){S[s]=v;for(const k in S.days)S.days[k].order=[];save()}}
  else if(f){const o=target();if(i!=null){const x=o.passes[i];x[f]=v;if(f==='to'&&!v&&x.blood){x.blood=false;$('#blood'+i).checked=false}if($('#clr'+i))$('#clr'+i).hidden=!x.from&&!x.to}else{o[f]=v;if(f==='address'){o.lat=o.lon=null;o.approx='';$('#located')?.remove()}}}
  else if(e.target.dataset.b){(draft.bill??={})[e.target.dataset.b]=v;if(e.target.dataset.b==='dist')$('#kmbox').hidden=!v||v==='ifd'}
  else if(e.target.id==='bk')backup=v;
  else if(e.target.id==='pq'){find=v;$('#plist').innerHTML=plist()} // le champ reste en place, clavier ouvert
  else if(e.target.id==='aq'){ // le champ n'est pas redessiné, pour garder le clavier ouvert
    Object.assign(Actes.s,{q:v,view:'actes'});$('#app').innerHTML=Actes.body(+S.zone||0);
    document.querySelectorAll('[data-a=aview]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==='actes'));
  }
  shot()};
document.addEventListener('input',typed);
document.addEventListener('toggle',e=>{if(e.target.id==='bill')billOpen=e.target.open},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='pq')e.target.blur()});
// L'iPhone signale parfois l'effacement d'une date ou d'une heure par « change » seulement
document.addEventListener('change',e=>{if(!/^(time|date)$/.test(e.target.type))return;typed(e);if(e.target.dataset.s&&!e.target.value)e.target.value=e.target.dataset.s==='blood'?bloodMax():S[e.target.dataset.s]});
const hot=window.claude?.hot;let w=innerWidth;
addEventListener('resize',()=>{if(innerWidth!==w){w=innerWidth;if(tab==='tour')draw()}});
const boot=d=>{if(d?.tab){Object.assign(Actes.s,d.actes);Cotation.restore(d.cot);tab=d.tab;draft=d.draft;view=d.view||null;home=d.home;lieu=d.lieu||null;sec=d.sec||'';backup=d.backup||'';date=d.date||date}draw()};
hot?.ready?hot.ready(boot):boot(hot?.data);
if('serviceWorker' in navigator&&self===top)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
