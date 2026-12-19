;(()=>{
const roster=[
[0,'Erling Haaland',82,89,97,76,96,2],
[1,'Harry Kane',58,71,96,92,86,3],
[2,'Julián Álvarez',36,87,85,84,76,3],
[3,'Kylian Mbappé',96,98,93,85,79,2],
[4,'Lautaro Martínez',52,84,90,79,85,2],
[5,'Robert Lewandowski',42,72,93,81,84,1],
[7,'Álvaro Morata',21,79,80,73,83,2]]
let players,weights,budget,count,editing,profile
const profiles=[[25,35,15,15,10],[60,26,6,6,2],[5,18,44,8,25],[7,38,5,45,5]]
const fields=()=>en?['Pace','Finishing','Passing','Strength','Chemistry']:['Ritmo','Remate','Pase','Físico','Química']
const cost=p=>p[2]+' k'
const name=p=>p[1].split(' ').at(-1)
const photo=p=>'<img alt="" src="'+(en?'../':'')+'portraits/'+p[0]+'.jpg">'
const summary=r=>r.team.map(name).join(' + ')
const num=n=>n.toFixed(2).replace('.',en?'.':',')
function rank(){
 const options=[]
 function add(team){
 const price=team.reduce((s,p)=>s+p[2],0)
 const stats=weights.map((_,j)=>team.reduce((s,p)=>s+p[j+3],0)/team.length)
 const values=stats.map((x,j)=>x/(j===4?3:100))
 const plus=Math.hypot(...values.map((x,i)=>(1-x)*weights[i]))
 const minus=Math.hypot(...values.map((x,i)=>x*weights[i]))
 options.push({team,price,stats,values,score:100*minus/(plus+minus)})
 }
 players.forEach((p,i)=>{if(count===1)add([p]);else players.slice(i+1).forEach(q=>add([p,q]))})
 return options.sort((a,b)=>b.score-a.score||a.price-b.price)
}
const choices=(arr,sel,key)=>arr.map((label,j)=>'<button data-'+key+'="'+j+'" aria-pressed="'+(j===sel)+'">'+label+'</button>').join('')
function slider(key,i,label,x,min,max,unit=''){
 const id=key+i
 return '<label class="dial"><span>'+label+'<output id="o'+id+'">'+x+unit+'</output></span><input type="range" min="'+min+'" max="'+max+'" value="'+x+'" data-'+key+'="'+i+'" id="'+id+'"></label>'
}
function controls(){
 $('#controlPanel').innerHTML='<small>'+tr('Delanteros','Forwards')+'</small><div class="picks">'+choices(['4–3–3 · 1 '+tr('punta','striker'),'4–4–2 · 2 '+tr('puntas','strikers')],count-1,'count')+'</div>'+slider('budget',0,tr('Presupuesto','Budget'),budget,10,200,' k')+'<small>'+tr('Estilo de juego','Playing style')+'</small><div class="picks">'+choices(en?['Balanced','Counter','Possession','Crosses']:['Equilibrado','Contraataque','Posesión','Centros'],profile,'profile')+'</div>'+fields().map((f,i)=>slider('weight',i,f,weights[i],0,100)).join('')
 const note=document.createElement('p')
 note.className='notice'
 note.textContent=tr('Al menos un criterio debe tener peso. Si todos llegan a cero, el último vuelve a 1.','At least one criterion needs a weight. If all reach zero, the last returns to 1.')
 $('#controlPanel').append(note)
}
function outcome(){
 const ranking=rank(),ok=ranking.filter(x=>x.price<=budget),[best,other]=ok,champ=ranking[0]
 const floor=Math.min(...ranking.map(x=>x.price))
 let why=''
 if(!best){
 $('#outcome').innerHTML='<h4>'+tr('Faltan ','You need another ')+(floor-budget)+' k</h4><p>'+tr('La opción más económica cuesta ','The cheapest option costs ')+floor+' k.</p><button class="btn" data-fund="'+floor+'">'+tr('Usar presupuesto mínimo','Use minimum budget')+'</button>'
 }else{
 if(other){
 const contrib=r=>r.values.map((x,i)=>weights[i]**2*((1-best.score/100)**2*x*x-(best.score/100)**2*(1-x)**2))
 const u=contrib(best),v=contrib(other),diff=u.map((x,i)=>x-v[i])
 const j=diff.indexOf(Math.max(...diff)),l=diff.indexOf(Math.min(...diff))
 const fmt=x=>String(x).replace('.',en?'.':',')
 const stat=i=>fields()[i].toLowerCase()+' ('+fmt(best.stats[i])+' '+tr('frente a','vs')+' '+fmt(other.stats[i])+')'
 if(Math.abs(best.score-other.score)<1e-8)why=tr('Empate con ','Tied with ')+summary(other)+(best.price<other.price?tr('. Gana por precio.','. Lower price wins.'):tr('. Mismo precio y puntuación.','. Same price and score.'))
 else why=tr('La diferencia con ','The difference with ')+summary(other)+tr(' está sobre todo en ',' comes mainly from ')+stat(j)+'. '+(diff[l]<-1e-8?tr('A cambio, cedes en ','You give up ')+stat(l)+'.':'')
 }else why=tr('Es la única opción que entra en tu presupuesto.','This is the only option within your budget.')
 if(champ.price>budget&&champ.score>best.score)why+=' '+summary(champ)+(count===2?tr(' puntúan mejor, pero superan el límite en ',' score higher but exceed your budget by '):tr(' puntúa mejor, pero supera el límite en ',' scores higher but exceeds your budget by '))+(champ.price-budget)+' k.'
 $('#outcome').innerHTML='<div class="winner">'+best.team.map(p=>'<div>'+photo(p)+'<strong>'+p[1]+'</strong></div>').join('')+'</div><div class="totals"><b>'+num(best.score)+' / 100</b><span>'+best.price+' k · '+tr('Sobran ','Left ')+(budget-best.price)+' k</span></div><p>'+why+'</p><div class="shortlist">'+ok.slice(0,3).map((r,i)=>'<div><span>'+(i+1)+'. '+summary(r)+'</span><span>'+r.price+' k</span><strong>'+num(r.score)+'</strong></div>').join('')+'</div>'
 }
 $('#squad').innerHTML='<h4>'+tr('Cambia los datos de un jugador','Edit a player')+'</h4><div class="roster">'+players.map((p,i)=>'<button data-player="'+i+'" aria-pressed="'+(editing===i)+'">'+photo(p)+'<strong>'+name(p)+'</strong><span>'+cost(p)+'</span></button>').join('')+'</div>'
}
function edit(){
 const p=players[editing]
 $('#editing').innerHTML='<strong>'+p[1]+'</strong><div>'+[tr('Precio','Price'),...fields()].map((f,i)=>slider('attr',i,f,p[i+2],i===0?1:0,i===5?3:100,i===0?' k':'')).join('')+'</div>'
}
function render(){controls();outcome();edit()}
function reset(){players=roster.map(p=>p.slice());budget=85;profile=0;count=1;editing=0;weights=profiles[0].slice();render()}
$('#resetDemo').onclick=reset
$('.try').addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return
 const d=button.dataset
 if('player'in d){editing=+d.player;all('[data-player]').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));edit();return}
 if('count'in d)count=+d.count+1
 else if('profile'in d){profile=+d.profile;weights=profiles[profile].slice()}
 else if('fund'in d)budget=+d.fund
 else return
 controls();outcome()
 const key='count'in d?'count':'profile'in d?'profile':null
 if(key) $('#controlPanel').querySelector('[data-'+key+'="'+d[key]+'"]')?.focus({preventScroll:true})
 else $('#budget0')?.focus({preventScroll:true})
})
$('.try').addEventListener('input',e=>{
 const el=e.target,d=el.dataset,x=+el.value
 if('weight'in d){weights[+d.weight]=x;if(!weights.some(Boolean)){el.value=1;weights[+d.weight]=1}
 profile=-1;all('[data-profile]').forEach(b=>b.setAttribute('aria-pressed','false'))}
 else if('budget'in d)budget=x
 else if('attr'in d)players[editing][+d.attr+2]=x
 else return
 $('#o'+el.id).textContent=el.value+(('budget'in d||d.attr==='0')?' k':'')
 outcome()
})
window.addEventListener('language',render);reset()
})()
