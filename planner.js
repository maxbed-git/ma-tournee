// Calcul de tournée : fonctions pures, heures en minutes depuis minuit.
const Planner=(()=>{
  const rad=d=>d*Math.PI/180;
  const known=p=>p.lat!=null&&p.lon!=null;
  const UNKNOWN=10; // minutes comptées quand une adresse n'a pas pu être localisée
  const km=(a,b)=>{ if(!known(a)||!known(b))return 0; // vol d'oiseau x 1,3 pour approcher la distance par la route
    const h=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lon-a.lon)/2)**2;
    return 1.3*12742*Math.asin(Math.sqrt(h));
  };
  const travel=(a,b,o)=>{if(a.address&&a.address===b.address)return 0;if(!known(a)||!known(b))return UNKNOWN;const d=km(a,b);return d<0.03?0:Math.ceil(d/o.speed*60+o.park)};
  // visit : {id,lat,lon,dur,from,to} ; from/to = plage d'arrivée souhaitée (null si libre)
  function simulate(list,t,pos,home,o){
    let dist=0,drive=0,late=0,wait=0;const stops=[];
    for(const v of list){
      const tr=travel(pos,v,o),arr=t+tr,beg=Math.max(arr,v.from??0),l=Math.max(0,arr-(v.to??1e9));
      dist+=km(pos,v);drive+=tr;late+=l;wait+=beg-arr;
      stops.push({v,travel:tr,arrive:arr,begin:beg,wait:beg-arr,late:l});
      t=beg+v.dur;pos=v;
    }
    const back=list.length?travel(pos,home,o):0;
    return {stops,dist:dist+(list.length?km(pos,home):0),drive:drive+back,late,wait,end:t+back};
  }
  // Priorité : aucun patient ordinaire ne passe avant, sauf s'il tient avant l'heure « pas avant » du prioritaire.
  const jumped=stops=>{let n=0;stops.forEach((p,i)=>{if(p.v.prio)for(let j=0;j<i;j++)if(!stops[j].v.prio&&stops[j].begin>=(p.v.from??0))n++});return n};
  const score=(l,t,pos,home,o)=>{const s=simulate(l,t,pos,home,o);return jumped(s.stops)*1e5+s.late*100+s.drive+s.end*.2+s.wait*.05};
  function optimize(visits,t,pos,home,o){
    if(visits.length<2)return [...visits];
    const cost=l=>score(l,t,pos,home,o);
    const due=v=>v.to??(v.from!=null?v.from+60:900);
    const improve=l=>{
      let c=cost(l),again=true;
      const attempt=n=>{const k=cost(n);if(k<c-1e-6){l=n;c=k;again=true}};
      while(again){
        again=false;
        for(let i=0;i<l.length;i++)for(let j=0;j<l.length;j++)if(i!==j){
          let n=[...l];const [x]=n.splice(i,1);n.splice(j,0,x);attempt(n);
          if(i<j){
            n=[...l];[n[i],n[j]]=[n[j],n[i]];attempt(n);
            attempt([...l.slice(0,i),...l.slice(i,j+1).reverse(),...l.slice(j+1)]);
          }
        }
      }
      return [c,l];
    };
    const insertion=src=>{
      let l=[];
      for(const v of src){
        let b=null,bc=Infinity;
        for(let i=0;i<=l.length;i++){const n=[...l.slice(0,i),v,...l.slice(i)],c=cost(n);if(c<bc){bc=c;b=n}}
        l=b;
      }
      return l;
    };
    const byDue=[...visits].sort((a,b)=>due(a)-due(b));
    const far=[...visits].sort((a,b)=>km(home,b)-km(home,a));
    return [byDue,insertion(byDue),insertion(far),insertion([...visits])].map(improve).sort((a,b)=>a[0]-b[0])[0][1];
  }
  return {UNKNOWN,km,travel,simulate,score,optimize};
})();
if(typeof module!=='undefined')module.exports=Planner;
