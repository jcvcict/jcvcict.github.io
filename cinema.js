const tr=(a,b)=>en?b:a
;(()=>{
const sections=[['Vídeo y mapa','Video and map'],['Cámara y luz','Camera and light'],['Balón','Ball'],['Jugadores','Players']]
const clips=portfolioClips
const mediaRoot=(en?'../':'')+'media/'
const editionRoot=mediaRoot+'editions/'+(en?'en':'es')+'/'
// Approximate points of interest in each clip, in seconds.
const cues=portfolioCues
let idx=0,group=-1
const v=$('#film'),list=$('#playlist')
const thumbnails=new IntersectionObserver(entries=>entries.forEach(entry=>{
 if(entry.isIntersecting){entry.target.src=entry.target.dataset.src;thumbnails.unobserve(entry.target)}
}),{root:list,rootMargin:'100px'})
function draw(){
 const item=clips[idx]
 const focus=document.activeElement
 const focusCat=focus?.dataset.cat, focusIndex=focus?.dataset.index
 $('#categories').innerHTML=[['Todos','All'],...sections].map((x,i)=>'<button aria-pressed="'+(group===i-1)+'" data-cat="'+(i-1)+'">'+x[+en]+' · '+clips.filter(c=>i===0||c[1]===i-1).length+'</button>').join('')
 thumbnails.disconnect()
 list.innerHTML=clips.map(([id,g,a,b,match],i)=>group!==-1&&g!==group?'':'<button data-index="'+i+'" aria-pressed="'+(i===idx)+'"><img data-src="'+mediaRoot+id+'.jpg" alt=""><span>'+tr(a,b)+'<em>'+match+'</em></span></button>').join('')
 list.querySelectorAll('img').forEach(img=>thumbnails.observe(img))
 const selected=list.querySelector('[aria-pressed=true]')
 if(innerWidth>900)list.scrollTop=selected.offsetTop-list.clientHeight/3
 else list.scrollLeft=selected.offsetLeft-10
 const cue=cues[idx]
 const clipUrl=(en?'../':'')+'projects/match-intelligence/clips/'+item[0]+'/'+(en?'en/':'')
 const detailTime=portfolioTiming.intro_seconds+cue[0]+0.25
 $('#reading').innerHTML='<div><small>'+cue[1+Number(en)]+'</small><h4>'+item[2+Number(en)]+'</h4></div><p>'+item[5+Number(en)]+'</p><button class="link" id="cuePoint">'+tr('Ir al detalle ampliado','Go to enlarged detail')+' · '+detailTime+' s</button><a class="link" href="'+clipUrl+'">'+tr('Abrir ficha del vídeo','Open video page')+'</a>'
 $('#cuePoint').onclick=()=>{v.pause();v.currentTime=detailTime}
 v.setAttribute('aria-label',item[2+Number(en)])
 $('#slow').setAttribute('aria-pressed',String(v.playbackRate===0.5))
 if(focusCat!==undefined) $('#categories').querySelector('[data-cat="'+focusCat+'"]')?.focus({preventScroll:true})
 if(focusIndex!==undefined) list.querySelector('[data-index="'+focusIndex+'"]')?.focus({preventScroll:true})
}
function choose(i){
 idx=i;const id=clips[i][0],src=editionRoot+id+'.mp4'
 if(v.getAttribute('src')!==src){
  v.poster=editionRoot+id+'.jpg'
  const track=v.querySelector('track')
  if(track)track.src=editionRoot+id+'.vtt'
  v.src=src;v.playbackRate=v.defaultPlaybackRate
 }
 draw();v.play().catch(()=>{})
}
list.onclick=e=>{const b=e.target.closest('button');if(b)choose(+b.dataset.index)}
$('#categories').onclick=e=>{if(e.target.dataset.cat!==undefined){group=+e.target.dataset.cat;choose(group===-1?0:clips.findIndex(c=>c[1]===group))}}
$('#nextClip').onclick=()=>{let n=idx;do n=(n+1)%clips.length;while(group!==-1&&clips[n][1]!==group);choose(n)}
$('#backSec').onclick=()=>v.currentTime=Math.max(0,v.currentTime-2)
$('#forwardSec').onclick=()=>v.currentTime=Math.min(v.duration||0,v.currentTime+2)
$('#slow').onclick=()=>{v.defaultPlaybackRate=v.playbackRate===1?.5:1;v.playbackRate=v.defaultPlaybackRate;$('#slow').setAttribute('aria-pressed',String(v.playbackRate===.5))}
window.addEventListener('language',draw);draw()
})()
