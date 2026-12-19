const tr=(a,b)=>en?b:a
;(()=>{
const sections=[['Gemelo digital','Digital twin'],['Cámara y luz','Camera and light'],['Balón','Ball'],['Jugadores','Players']]
const clips=[
['twin',0,'Una sola cámara','One camera','Jaén · Zaragoza','El plano de abajo me sirve para revisar el de arriba. Si un jugador quieto se desplaza en el mapa cuando gira la cámara, tengo que corregir la proyección.','I check the footage against the map below. If a stationary player moves on the map when the camera turns, I need to fix the projection.'],
['pitch',0,'El campo en 3D','The pitch in 3D','Jaén · Zaragoza','Fui reuniendo las partes del césped que aparecían en televisión. El borde irregular del modelo delata hasta dónde llegó la cámara. De lo que quedó fuera no tengo imagen.','I stitched together the patches of grass visible on TV. The irregular edge shows the limits of the camera coverage. I have no image beyond it.'],
['fly',0,'Mover la cámara virtual','Moving the virtual camera','Jaén · Zaragoza','Al cambiar el punto de vista se ven los huecos del mosaico. Puedo recorrer el campo reconstruido, pero mover la cámara virtual no descubre lo que había detrás de un jugador.','Moving the viewpoint reveals gaps in the mosaic. I can travel across the reconstructed pitch, but I cannot see behind a player in the original footage.'],
['aerial',0,'Cuatro perspectivas','Four perspectives','Simulación / Simulation','En el simulador conozco la posición de cada jugador. Puedo mirar la misma jugada desde la grada y desde arriba y comprobar cuánto se desvía mi reconstrucción.','I know each player’s position in the simulator. I can compare the same play from the stands and from above to check reconstruction errors.'],
['pan',1,'Un giro de cámara','A camera pan','SLAM · Simulación / Simulation','Durante el barrido, hasta el punto de penalti se mueve en la pantalla. Lo uso como referencia para separar el giro de la cámara del desplazamiento de los jugadores.','Even the penalty spot moves on screen during a pan. I use fixed pitch markings to separate camera motion from player movement.'],
['trail',1,'Compensar el movimiento','Motion compensation','Jaén · Zaragoza','Alineé fotogramas antes de medir las estelas. Si las líneas del césped dejan rastro, parte del movimiento que estoy midiendo todavía es de la cámara.','I aligned frames before measuring trails. When painted lines leave a trail, some of the motion I measure still comes from the camera.'],
['cuts',1,'Cuando cambia el plano','When the shot changes','Simulación / Simulation','El primer plano rompe la continuidad. Aquí detengo la proyección hasta recuperar referencias del campo. Arrastrar la última posición daría un mapa convincente y equivocado.','The close-up breaks continuity. I stop projecting until I can locate pitch markings again. Carrying the last position forward would give a convincing but misleading map.'],
['light',1,'Sol y sombra','Sun and shade','Arjonilla · Alcaudete','Aquí conviven sombras, zonas muy claras y líneas de varios colores. Una regla basada solo en el color puede confundir una marca de otro deporte con el límite del campo.','Shadows, bright areas and markings of different colours share the frame. Colour alone can mistake another sport’s markings for the touchline.'],
['lines',1,'Tres modelos de líneas','Three line models','Simulación / Simulation','Miro primero dónde termina cada línea, sobre todo cerca de la portería. Un modelo puede acertar en casi todo el césped y perder justo la esquina que necesito para calibrar.','I check line endpoints first, especially near the goal. A model can get most of the grass right and miss the one corner I need for calibration.'],
['detectores',2,'Cuatro detectores','Four detectors','Jaén · Zaragoza','Pausa el vídeo en el salto. El círculo grande es la primera opción de cada detector. Cuando señalan cuatro sitios distintos, reviso el fotograma antes de dar el balón por localizado.','Pause as the players jump. The large circle is each detector’s first choice. If they disagree, I check the frame before accepting a location.'],
['fusion',2,'¿Más candidatos ayudan?','Do more candidates help?','Jaén · Zaragoza','A la derecha aparecen más propuestas. A veces una recupera el balón y otras veces añade ruido. Por eso mido por separado si el balón está en la lista y si acierto al elegirlo.','The right panel has more candidates. They can recover the ball or just add noise. I measure finding the ball in the list separately from ranking it first.'],
['corner',2,'Tres vuelos posibles','Three possible flights','Jaén · Zaragoza','En el minuto 76 veo el centro desde un solo ángulo. Varias trayectorias en altura encajan en el mismo plano. Por eso muestro las tres hipótesis y dejo abierta la altura real.','I see the 76th-minute cross from one angle. Several flight paths fit the same view. I show three hypotheses and leave the actual height unresolved.'],
['sim',3,'Seguir al mismo jugador','Tracking one player','Simulación / Simulation','Los identificadores vienen del simulador. Me permiten saber quién sale por cada lado de un cruce y comprobar si mi algoritmo intercambia a dos compañeros.','The IDs come from the simulator. I know who comes out on each side of an overlap and can check whether my tracker swaps teammates.'],
['boxes',3,'El atasco en el área','A crowded penalty box','Jaén · Zaragoza','Fíjate en el grupo que espera el centro. Al juntarse dos cuerpos, una sola caja puede cubrirlos a ambos. Si pierdo a uno ahí, también pierdo el inicio de su desmarque.','Watch the group waiting for the cross. One box can cover two players. Losing one of them here also loses the start of their run.'],
['posefield',3,'Correr mirando atrás','Running while looking back','Jaén · Estepona','Un jugador puede correr hacia la portería con el cuerpo girado hacia el balón. Por eso separo la dirección de carrera y la orientación del torso. La cabeza tampoco me dice exactamente dónde mira.','Players can run towards goal with their torso turned towards the ball. I separate direction of travel from body orientation. Head angle alone cannot tell me where they are looking.'],
['pose',3,'Predecir la postura','Predicting pose','SkillCorner · WP07','Comparo mi predicción con dejar al jugador congelado en su última postura. Si congelarlo da menos error, el modelo pierde esa prueba. La referencia de SkillCorner también es una estimación.','I compare my prediction with freezing the last visible pose. If freezing it gives a lower error, the model loses that test. The SkillCorner reference is itself an estimate.']
]
let idx=0,group=-1
const v=$('#film'),list=$('#playlist')
function draw(){
 const item=clips[idx]
 $('#categories').innerHTML=[['Todos','All'],...sections].map((x,i)=>'<button aria-pressed="'+(group===i-1)+'" data-cat="'+(i-1)+'">'+x[+en]+' · '+clips.filter(c=>i===0||c[1]===i-1).length+'</button>').join('')
 list.innerHTML=clips.map(([id,g,a,b,match],i)=>group!==-1&&g!==group?'':'<button data-index="'+i+'" aria-pressed="'+(i===idx)+'"><img loading="lazy" src="media/'+id+'.jpg" alt=""><span>'+tr(a,b)+'<em>'+match+'</em></span></button>').join('')
 const selected=list.querySelector('[aria-pressed=true]')
 if(innerWidth>900)list.scrollTop=selected.offsetTop-list.clientHeight/3
 else list.scrollLeft=selected.offsetLeft-10
 $('#reading').innerHTML='<div><small>'+sections[item[1]][+en]+'</small><h4>'+item[2+Number(en)]+'</h4></div><p>'+item[5+Number(en)]+'</p>'
 v.setAttribute('aria-label',item[2+Number(en)])
 $('#slow').setAttribute('aria-pressed',String(v.playbackRate===0.5))
}
function choose(i){
 idx=i;const id='media/'+clips[i][0]
 if(v.getAttribute('src')!==id+'.mp4'){v.poster=id+'.jpg';v.src=id+'.mp4';v.playbackRate=v.defaultPlaybackRate}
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
