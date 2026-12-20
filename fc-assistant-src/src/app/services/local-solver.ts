import { calcular_quimica } from '../../common/utils/fc_25';
// Browser implementation of the original min/max normalization and TOPSIS score.
function value(p:any,key:string,position:string,nominal='',team:any[]=[]):number {
  if(key==='quimica')return calcular_quimica([...team,p]);
  const role=(p.rols||[]).find((r:any)=>r.name===key&&r.position===position);
  if(role)return role.behaviour==='++'?2:1;
  if((p.rols||[]).some((r:any)=>r.name===key))return 0;
  if(key==='play-styles')return (p['play-styles']||[]).some((s:any)=>(s.name||s)===nominal)?1:0;
  if(['club','nation','league','card-type','foot','principal-position'].includes(key))return p[key]===nominal?1:0;
  return Number(p.attributes?.[key]??p[key]??0)||0;
}
function accepts(p:any,r:any,pos:string):boolean{
  if(!r?.nombre)return true;
  const d=r.datos;
  if(r.tipo==='Numero'&&d&&typeof d==='object'){
    const n=value(p,r.nombre,pos),v=Number(d.valor);
    return d.operador_comparacion==='mayor'?n>=v:d.operador_comparacion==='menor'?n<=v:n===v;
  }
  if(typeof d!=='string'||!d)return true;
  if(r.nombre==='play-styles')return (p['play-styles']||[]).some((s:any)=>(s.name||s)===d);
  if(r.tipo==='Rol')return (p.rols||[]).some((s:any)=>s.name===r.nombre&&s.behaviour===d&&s.position===pos);
  return p[r.nombre]===d;
}
export function rank(players:any[],pos:string,priorities:any[]=[],requirements:any[]=[],excluded:string[]=[],budget=Infinity){
  const blocked=new Set(excluded);
  const team=players.filter(p=>blocked.has(p._id));
  const rows=players.filter(p=>p.positions?.includes(pos)&&!blocked.has(p._id)&&
    (!Number.isFinite(budget)||p.price<=budget)&&requirements.every(r=>accepts(p,r,pos)));
  if(!priorities.length)return rows.sort((a,b)=>(b.overall||0)-(a.overall||0)||a.price-b.price);
  const matrix=rows.map(p=>priorities.map(c=>value(p,c.categoria,pos,c.tipo_nominal,team)));
  const mins=priorities.map((_,j)=>matrix.reduce((m,r)=>Math.min(m,r[j]),Infinity));
  const maxs=priorities.map((_,j)=>matrix.reduce((m,r)=>Math.max(m,r[j]),-Infinity));
  return rows.map((p,i)=>{
    let plus=0,minus=0;
    priorities.forEach((c,j)=>{
      const span=maxs[j]-mins[j],w=Number(c.valor)||0;
      const n=span?(c.tipo_criterio==='coste'?(maxs[j]-matrix[i][j]):(matrix[i][j]-mins[j]))/span:0;
      plus+=(w-n*w)**2;minus+=(n*w)**2;
    });
    const a=Math.sqrt(plus),b=Math.sqrt(minus);
    return {p,score:a+b?b/(a+b):0};
  }).sort((a,b)=>b.score-a.score||b.p.overall-a.p.overall).map(x=>x.p);
}
export function buildTeam(players:any[],positions:string[],occupied:string[],priorities:any[][],ignore:number[],requirements:any[][],budget:number){
  const byId=new Map(players.map(p=>[p._id,p]));
  const pinned=occupied.map(id=>id&&id!=='-1'?byId.get(id):undefined);
  const reserved=pinned.filter(Boolean).map(p=>p._id);
  const options=positions.map((pos,i)=>{
    if(pinned[i])return [pinned[i]];
    const list=rank(players,pos,priorities[i]||[],requirements[i]||[],reserved,Infinity);
    const cheap=[...list].sort((a,b)=>a.price-b.price).slice(0,8);
    return [...new Map([...list.slice(0,36),...cheap].map(p=>[p._id,p])).values()];
  });
  let beam:{team:any[],cost:number,score:number}[]=[{team:[],cost:0,score:0}];
  for(let i=0;i<positions.length;i++){
    const next:typeof beam=[];
    for(const state of beam){
      for(let j=0;j<options[i].length;j++){
        const p=options[i][j];
        if(state.team.some(x=>x&&x.name===p.name))continue;
        const cost=state.cost+(ignore[i]===1?0:Number(p.price)||0);
        if(budget>=0&&cost>budget)continue;
        next.push({team:[...state.team,p],cost,score:state.score+(1-j/50)});
      }
      if(!options[i].length)next.push({team:[...state.team,null],cost:state.cost,score:state.score-2});
    }
    if(!next.length)return positions.map((_,j)=>pinned[j]?._id||'');
    next.sort((a,b)=>b.score-a.score||a.cost-b.cost);
    // Keep a range of costs so later positions remain affordable.
    const diverse=new Map<number,typeof next[number]>();
    for(const s of next){const bucket=budget>0?Math.floor(s.cost/Math.max(1,budget/40)):0;
      if(!diverse.has(bucket))diverse.set(bucket,s);}
    beam=[...next.slice(0,50),...diverse.values()].slice(0,100);
  }
  return beam.sort((a,b)=>b.score-a.score||a.cost-b.cost)[0].team.map(p=>p?._id||'');
}
