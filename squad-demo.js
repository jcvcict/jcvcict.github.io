const ATTR = [
  ['Velocidad','Pace','physical'],['Resistencia','Stamina','physical'],
  ['Fuerza','Strength','physical'],['Remate','Finishing','attack'],
  ['Regate','Dribbling','technique'],['Pase','Passing','technique'],
  ['Visión','Vision','technique'],['Decisiones','Decisions','mental'],
  ['Colocación','Positioning','defence'],['Entrada','Tackling','defence'],
  ['Juego aéreo','Heading','defence'],['Reflejos','Reflexes','defence']
];
const GROUPS=[['attack','Ataque','Attack'],['technique','Técnica','Technique'],
  ['defence','Defensa','Defence'],['physical','Físico','Physical'],['mental','Mentalidad','Mental']];
// Illustrative prices and attributes, not Football Manager database ratings.
const PLAYER_NAMES=[
  'Thibaut Courtois','Alisson Becker','Virgil van Dijk','Rúben Dias','William Saliba',
  'Alessandro Bastoni','Achraf Hakimi','Alphonso Davies','Jules Koundé','Nuno Mendes',
  'Rodri','Declan Rice','Joshua Kimmich','Pedri','Jude Bellingham','Nicolò Barella',
  'Kevin De Bruyne','Bruno Fernandes','Vinícius Júnior','Mohamed Salah','Kylian Mbappé',
  'Ousmane Dembélé','Erling Haaland','Harry Kane','Lautaro Martínez','Robert Lewandowski',
  'Federico Valverde','John Stones','Theo Hernández','Marc-André ter Stegen'
];
const POSITION_OVERRIDES={4:'CB',8:'FB CB',17:'AM',24:'ST',26:'CM',27:'CB DM',28:'FB'};
// Prices are in millions and attributes use a 1–20 scale.
const RAW=[
  ['Adrián Vega','GK',8,8,12,11,3,5,11,8,15,16,5,12,17],
  ['Leo Campos','GK',4,7,10,9,2,4,9,7,12,13,4,10,14],
  ['Dario Montes','CB',10,12,15,17,5,7,11,10,15,17,17,16,5],
  ['Hugo Ríos','CB',8,11,14,16,4,6,12,10,14,16,16,15,4],
  ['Nico Vidal','CB FB',9,15,13,13,5,10,12,10,14,15,15,13,5],
  ['Bruno Serra','CB',5,9,12,15,3,6,9,8,12,14,14,14,4],
  ['Iván Costa','FB',9,17,15,11,6,13,14,12,13,13,10,11,4],
  ['Álex Prado','FB',7,16,15,10,5,12,13,11,13,14,9,10,4],
  ['Joel Marín','FB W',11,18,14,10,9,15,13,11,13,10,8,9,5],
  ['Mario Soler','FB',4,13,12,11,4,9,10,8,11,12,10,9,3],
  ['Gael Romero','DM CB',10,12,16,16,6,8,14,12,16,16,16,15,5],
  ['Pablo León','DM',7,12,14,13,5,9,14,12,15,15,14,13,5],
  ['Enzo Lara','CM DM',12,15,16,13,10,13,17,16,16,13,12,10,5],
  ['Iker Díaz','CM',9,14,15,11,10,13,16,15,15,11,10,9,4],
  ['Sergio Alba','CM AM',13,13,14,11,14,16,16,16,16,10,8,9,4],
  ['Martín Rey','CM DM',5,12,13,12,7,10,12,11,12,11,11,9,4],
  ['Dani Ferrer','AM',14,14,13,10,15,17,16,17,16,8,7,7,4],
  ['Leo Fuentes','AM W',10,16,13,10,13,15,14,14,14,8,6,7,4],
  ['Óscar Luna','W',12,18,14,9,13,17,12,13,13,7,6,7,4],
  ['Teo Marín','W',9,17,15,10,11,15,13,12,13,8,7,8,4],
  ['Adrián Cruz','W ST',12,17,13,12,16,15,10,11,13,7,6,11,4],
  ['Héctor Peña','W',5,15,12,9,9,13,10,9,11,6,5,6,3],
  ['Marcos Gil','ST',14,15,14,16,18,12,10,11,16,7,5,16,4],
  ['Samuel Roca','ST',10,13,13,17,16,10,9,10,15,7,5,17,4],
  ['Lucas Cano','ST W',11,18,15,12,14,14,10,11,14,7,5,11,4],
  ['Álvaro Rey','ST',6,12,11,15,13,9,8,8,12,6,4,14,3],
  ['Dani Puig','CM AM',7,13,14,10,11,13,14,13,13,9,8,8,4],
  ['Hugo Costa','CB DM',6,11,13,15,4,8,11,9,13,14,14,13,4],
  ['Nora Vidal','FB W',6,16,13,10,9,13,11,10,12,10,8,8,4],
  ['Iria Soler','GK',5,8,11,10,3,5,10,8,13,14,4,11,15]
];
const ROLE={
  GK:{11:8,8:4,7:3,2:2,5:2},CB:{8:5,9:5,10:4,2:3,7:3},
  FB:{0:4,1:4,9:3,5:3,8:3,7:2},DM:{8:4,9:4,5:4,7:4,1:2},
  CM:{5:5,6:4,7:4,1:3,8:2},AM:{6:5,5:4,4:3,7:4,3:2},
  W:{0:5,4:5,5:2,3:3,1:2,7:2},ST:{3:6,10:3,0:3,7:3,4:2,2:2}
};
const FORM={
  '4-3-3':[['GK',12,50],['FB',28,12],['CB',27,36],['CB',27,64],['FB',28,88],
    ['DM',44,50],['CM',59,30],['CM',59,70],['W',77,15],['ST',86,50],['W',77,85]],
  '4-2-3-1':[['GK',12,50],['FB',28,12],['CB',27,36],['CB',27,64],['FB',28,88],
    ['DM',46,33],['DM',46,67],['W',71,14],['AM',67,50],['W',71,86],['ST',87,50]],
  '3-5-2':[['GK',12,50],['CB',28,22],['CB',25,50],['CB',28,78],
    ['FB',51,10],['CM',52,30],['DM',43,50],['CM',52,70],['FB',51,90],['ST',84,34],['ST',84,66]]
};
const PRESETS={balanced:[50,50,50,50,50],attack:[85,65,25,55,55],
  defence:[25,45,90,65,60],possession:[45,90,40,45,70]};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export function initSquad(section,en) {
  const q=s=>section.querySelector(s), tr=(a,b)=>en?b:a;
  const initial=()=>RAW.map(([,roles,cost,...attrs],id)=>({
    name:PLAYER_NAMES[id],roles:(POSITION_OVERRIDES[id]||roles).split(' '),cost,attrs,id
  }));
  const positionName=role=>({
    GK:tr('Portero','Goalkeeper'),CB:tr('Central','Centre-back'),FB:tr('Lateral','Full-back'),
    DM:tr('Mediocentro defensivo','Defensive midfielder'),CM:tr('Centrocampista','Central midfielder'),
    AM:tr('Mediapunta','Attacking midfielder'),W:tr('Extremo','Winger'),ST:tr('Delantero','Striker')
  })[role];
  const positionShort=role=>en?role:({GK:'POR',CB:'DFC',FB:'LAT',DM:'MCD',CM:'MC',AM:'MP',W:'EXT',ST:'DEL'})[role];
  let players=initial(),weights=PRESETS.balanced.slice(),timer;
  const formation=q('[data-formation]'),style=q('[data-style]'),budget=q('[data-budget]');
  const groupOf=ATTR.map(a=>a[2]);
  function score(p,role) {
    let sum=0,total=0;
    for(const [idx,base] of Object.entries(ROLE[role])) {
      const group=GROUPS.findIndex(g=>g[0]===groupOf[+idx]);
      const w=base*(.25+weights[group]/50);
      sum+=p.attrs[+idx]*w;total+=w;
    }
    return Math.round((sum/total-1)/19*1000)/10;
  }
  function search() {
    const slots=FORM[formation.value].map(([role,x,y],index)=>({role,x,y,index,
      candidates:players.filter(p=>p.roles.includes(role)).map(p=>({p,s:score(p,role)}))
        .sort((a,b)=>b.s-a.s)}));
    const order=slots.slice().sort((a,b)=>a.candidates.length-b.candidates.length);
    const limit=+budget.value;
    let beam=[{mask:0n,cost:0,score:0,chosen:[]}];
    for(let depth=0;depth<order.length;depth++){
      const slot=order[depth],remaining=order.slice(depth+1),next=new Map();
      for(const state of beam)for(const {p,s} of slot.candidates){
        const bit=1n<<BigInt(p.id),mask=state.mask|bit,cost=state.cost+p.cost;
        if((state.mask&bit)||cost>limit)continue;
        let min=0,possible=true;
        for(const r of remaining){
          let cheapest=Infinity;
          for(const c of r.candidates)if(!(mask&(1n<<BigInt(c.p.id))))cheapest=Math.min(cheapest,c.p.cost);
          min+=cheapest;if(cost+min>limit){possible=false;break;}
        }
        if(!possible)continue;
        const value=state.score+s,old=next.get(mask);
        if(!old||value>old.score)next.set(mask,{mask,cost,score:value,
          chosen:[...state.chosen,{slot,p,s}]});
      }
      // Retain a range of costs so cheaper combinations remain available.
      const buckets=new Map(),ranked=[...next.values()].sort((a,b)=>b.score-a.score||a.cost-b.cost);
      beam=[];
      for(const state of ranked){
        const bucket=Math.floor(state.cost/3),n=buckets.get(bucket)||0;
        if(n>=24)continue;
        buckets.set(bucket,n+1);beam.push(state);
        if(beam.length>=1800)break;
      }
      if(!beam.length)return null;
    }
    return beam.sort((a,b)=>b.score-a.score||a.cost-b.cost)[0];
  }
  function render() {
    q('[data-budget-value]').textContent=budget.value+' M';
    const result=search(),pitch=q('[data-squad-pitch]'),status=q('[data-squad-status]');
    pitch.replaceChildren();
    if(!result){
      status.textContent=tr('No se encontró una alineación. Aumenta el presupuesto o cambia la formación.',
        'No lineup found. Increase the budget or change the formation.');
      return;
    }
    for(const {slot,p,s} of result.chosen){
      const el=document.createElement('div');el.className='squad-player';
      el.style.left=slot.x+'%';el.style.top=slot.y+'%';
      const badge=document.createElement('b');badge.textContent=positionShort(slot.role);badge.title=positionName(slot.role);
      const name=document.createElement('span');name.textContent=p.name+' · '+s.toFixed(1);
      el.append(badge,name);pitch.append(el);
    }
    status.textContent=tr('Coste total','Total cost')+' '+result.cost+' M · '+
      tr('Puntuación media','Average score')+' '+(result.score/11).toFixed(1)+'/100';
  }
  function weightControls(){
    const host=q('[data-weights]');host.replaceChildren();
    GROUPS.forEach(([key,es,eng],i)=>{
      const label=document.createElement('label'),name=document.createElement('span'),out=document.createElement('output');
      name.textContent=tr(es,eng);out.textContent=weights[i];
      const input=document.createElement('input');input.type='range';input.min=0;input.max=100;input.value=weights[i];
      input.oninput=()=>{weights[i]=+input.value;out.textContent=input.value;style.selectedIndex=-1;schedule();};
      label.append(name,out,input);host.append(label);
    });
  }
  function roster() {
    const host=q('[data-roster]'),table=document.createElement('table');
    const header=table.createTHead().insertRow();
    for(const text of [tr('Jugador','Player'),tr('Posición','Position'),tr('Precio (M)','Price (M)'),...ATTR.map(a=>tr(a[0],a[1]))]){
      const th=document.createElement('th');th.textContent=text;header.append(th);
    }
    const body=table.createTBody();
    for(const p of players){
      const row=body.insertRow();
      for(const value of [p.name,p.roles.map(positionName).join(' / '),p.cost,...p.attrs])row.insertCell().textContent=value;
    }
    host.replaceChildren(table);
  }
  const editor=q('[data-edit-player]'),editFields=q('[data-edit-fields]');
  function editorOptions(){
    const selected=editor.value||'0';editor.replaceChildren();
    for(const p of players){const option=document.createElement('option');option.value=p.id;option.textContent=p.name;editor.append(option);}
    editor.value=selected;
  }
  function editPlayer(){
    const p=players[+editor.value];editFields.replaceChildren();
    const fields=[[tr('Precio (M)','Price (M)'),p.cost,-1],
      ...ATTR.map((a,i)=>[tr(a[0],a[1]),p.attrs[i],i])];
    for(const [name,value,index] of fields){
      const label=document.createElement('label'),input=document.createElement('input');
      label.textContent=name;input.type='number';input.min=1;input.max=index<0?100:20;input.value=value;
      input.onchange=()=>{
        const n=clamp(Math.round(Number(input.value)||1),1,+input.max);input.value=n;
        if(index<0)p.cost=n;else p.attrs[index]=n;
        roster();render();
      };
      label.append(input);editFields.append(label);
    }
  }
  editor.onchange=editPlayer;
  function schedule(){clearTimeout(timer);timer=setTimeout(render,100);}
  formation.onchange=render;budget.oninput=()=>{q('[data-budget-value]').textContent=budget.value+' M';schedule();};
  style.onchange=()=>{weights=PRESETS[style.value].slice();weightControls();render();};
  q('[data-squad-reset]').onclick=()=>{
    players=initial();formation.value='4-3-3';style.value='balanced';budget.value=100;
    weights=PRESETS.balanced.slice();weightControls();roster();editorOptions();editPlayer();render();
  };
  weightControls();roster();editorOptions();editPlayer();render();
}
