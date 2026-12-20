import {processedMatches,selectedSequence} from './processed-config.js';
import {setupProgress} from './match-progress.js';

const en=document.documentElement.lang==='en';
const tr=(a,b)=>en?b:a;
const root=document.querySelector('[data-demo="pitch"][data-mode="tracking"]');
const viewer=root?.querySelector('[data-viewer]');
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asset=path=>new URL(path,import.meta.url);
const json=path=>fetch(asset(path)).then(r=>{if(!r.ok)throw Error(path);return r.json();});

if(viewer)boot().catch(error=>{
  console.error('Processed demonstration',error);
  const p=document.createElement('p');p.textContent=tr('No se pudo cargar la secuencia procesada.','The processed sequence could not be loaded.');
  viewer.before(p);
});

async function boot(){
  const [cases,current]=await Promise.all([processedMatches(),selectedSequence()]);
  const original=current.id==='jaen-zaragoza';
  const [track,overlay]=await Promise.all([json(current.track),json(current.overlay)]);
  track.dimensions=current.dimensions;
  root.dataset.poseDriven=String(original);
  const panel=document.createElement('section');panel.className='match-explorer mx-pipeline';
  panel.innerHTML=`
    <h2>${tr('Demostraciones del sistema','System demonstrations')}</h2>
    <p>${tr('Cada secuencia utiliza vídeo de entrada y salidas guardadas del procesamiento. Explora la detección, la calibración y el seguimiento sincronizados.','Each sequence uses input footage and saved processing outputs. Explore synchronized detection, calibration and tracking.')}</p>
    <div class="mx-case-list" role="group" aria-label="${tr('Secuencias procesadas','Processed sequences')}">
      ${cases.map((c,i)=>`<button type="button" class="mx-case ${c.id===current.id?'active':''}" data-case="${safe(c.id)}" aria-pressed="${c.id===current.id}">
        <small>${tr('Secuencia','Sequence')} ${String(i+1).padStart(2,'0')}</small>
        <strong>${safe(c.label)}</strong><span>${safe(c.version)} · ${safe(c.cameraType)}</span></button>`).join('')}
    </div>
    <div class="mx-stage-list">
      <button type="button" data-stage="input"><b>01</b><span>${tr('Entrada de vídeo','Video input')}</span></button>
      <button type="button" data-stage="camera"><b>02</b><span>${tr('Calibración del campo','Pitch calibration')}</span></button>
      <button type="button" data-stage="perception"><b>03</b><span>${tr('Percepción','Perception')}</span></button>
      <button type="button" data-stage="twin"><b>04</b><span>${tr('Gemelo digital','Digital twin')}</span></button>
    </div>
    <p class="mx-note">${tr('Se reproducen resultados calculados previamente por el sistema. Los puntos y las cámaras son estimaciones; algunas secuencias tienen calibración degradada.','These are previously computed system outputs. Points and cameras are estimates; some sequences have degraded calibration.')}</p>
    ${current.measurements?`<div class="mx-live-stats">
      <div><small>${tr('Calibración válida','Valid calibration')}</small><strong>${Math.round(current.measurements.cameraOk*100)}%</strong></div>
      <div><small>${tr('Balón disponible','Ball available')}</small><strong>${Math.round(current.measurements.ballAvailable*100)}%</strong></div>
      <div><small>${tr('Pistas, mediana','Median tracks')}</small><strong>${current.measurements.medianTracks}</strong></div>
      <div><small>${tr('Dimensiones','Dimensions')}</small><strong>${current.measurements.dimensionsStatus==='medidas'?tr('Medidas','Measured'):tr('Parciales','Partial')}</strong></div>
    </div>`:''}
    ${current.measurements?`<p class="mx-note">${tr('Extracto desde el fotograma','Excerpt starting at frame')} ${current.measurements.startFrame} · ${tr('Métricas sobre los 20 segundos mostrados.','Metrics cover the 20 seconds shown.')}</p>`:''}
    ${current.source?`<p><a href="${safe(current.source)}" target="_blank" rel="noopener noreferrer">${tr('Fuente del vídeo','Video source')} ↗</a></p>`:''}
    <details class="mx-guide" open><summary>${tr('Controles del gemelo','Digital twin controls')}</summary>
    <p>${tr('Elige cámara de grupo, balón, cenital o retransmisión. Arrastra para girar, usa la rueda para acercarte y WASD / Q / E para desplazarte en cámara libre. Amplía el vídeo o el campo con sus botones.','Choose group, ball, overhead or broadcast camera. Drag to rotate, scroll to zoom, and use WASD / Q / E to move in free camera. Expand the video or pitch with their buttons.')}</p></details>
    <div class="mx-live-stats" aria-live="off" data-stats></div>
    <p class="mx-note">${tr('Los identificadores corresponden a pistas del sistema. Los modelos 3D representan posiciones estimadas.','Identifiers correspond to system tracks. 3D models represent estimated positions.')}</p>`;
  viewer.before(panel);
  panel.querySelectorAll('[data-case]').forEach(button=>button.addEventListener('click',()=>{
    const url=new URL(location.href);
    if(button.dataset.case==='jaen-zaragoza')url.searchParams.delete('partido');
    else url.searchParams.set('partido',button.dataset.case);
    location.href=url.href;
  }));
  const query=new URL(location.href).searchParams.get('partido');
  if(query&&!cases.some(c=>c.id===query)){
    const url=new URL(location.href);url.searchParams.delete('partido');history.replaceState(null,'',url);
  }
  const video=viewer.querySelector('[data-match-video]');
  const caption=viewer.querySelector('.tracking-video .demo-note');
  if(caption)caption.textContent=current.label+' · '+tr('vídeo de entrada y detecciones','input video and detections');
  const wrap=document.createElement('div');wrap.className='mx-pose-frame';video.before(wrap);wrap.append(video);
  const canvas=document.createElement('canvas');canvas.className='mx-pose-overlay';canvas.setAttribute('aria-hidden','true');wrap.append(canvas);
  const controls=document.createElement('div');controls.className='mx-overlay-controls';
  controls.innerHTML=`<label><input type="checkbox" data-overlay checked> ${tr('Mostrar detecciones','Show detections')}</label>
    <label><input type="checkbox" data-pose> ${tr('Mostrar postura estimada','Show estimated pose')}</label>
    ${original?'':`<label><input type="checkbox" data-confidence> ${tr('Mostrar confianza','Show confidence')}</label>`}
    ${original?`<label><input type="checkbox" data-retarget checked> ${tr('Aplicar postura al modelo 3D','Apply pose to 3D model')}</label>`:''}`;
  wrap.after(controls);
  controls.querySelector('[data-retarget]')?.addEventListener('change',e=>{root.dataset.poseDriven=String(e.target.checked);});
  const boxes=controls.querySelector('[data-overlay]'),pose=controls.querySelector('[data-pose]');
  panel.querySelectorAll('[data-stage]').forEach(button=>button.addEventListener('click',()=>{
    const stage=button.dataset.stage,camera=viewer.querySelector('[data-camera]');
    boxes.checked=stage==='perception';pose.checked=stage==='perception';
    if(stage==='camera'||stage==='twin'){
      camera.value=stage==='camera'?'broadcast':'group';camera.dispatchEvent(new Event('change'));
    }
    draw();(stage==='input'||stage==='perception'?video:viewer).scrollIntoView({block:'center',behavior:'smooth'});
  }));
  const bones=[[5,6],[5,7],[7,9],[6,8],[8,10],[5,11],[6,12],[11,12],[11,13],[13,15],[12,14],[14,16],[0,5],[0,6]];
  const stats=panel.querySelector('[data-stats]');
  let last=-1;
  function displayBoxes(rows){
    // Hide near-identical rectangles in the display while preserving the
    // original detections in the exported system output.
    const area=b=>Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]);
    function overlap(a,b){
      const intersection=Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*
        Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
      return intersection/Math.max(1,area(a)+area(b)-intersection);
    }
    const shown=[];
    for(const row of [...rows].sort((a,b)=>b[2]-a[2])){
      if(!shown.some(other=>overlap(row[0],other[0])>.72))shown.push(row);
    }
    return shown;
  }
  function draw(){
    const r=wrap.getBoundingClientRect(),v=video.getBoundingClientRect(),w=v.width,h=v.height;
    if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    Object.assign(canvas.style,{width:w+'px',height:h+'px',left:(v.left-r.left)+'px',top:(v.top-r.top)+'px'});
    const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
    const scale=Math.min(w/overlay.width,h/overlay.height),ox=(w-overlay.width*scale)/2,oy=(h-overlay.height*scale)/2;
    const frame=overlay.frames[Math.min(overlay.frames.length-1,Math.round(video.currentTime*overlay.fps))];
    if(!frame)return;
    function skeleton(j){
      for(const [a,b] of bones)if(j[a]?.[2]>=4&&j[b]?.[2]>=4){
        ctx.beginPath();ctx.moveTo(ox+j[a][0]*scale,oy+j[a][1]*scale);
        ctx.lineTo(ox+j[b][0]*scale,oy+j[b][1]*scale);ctx.stroke();
      }
    }
    ctx.lineWidth=1.6;ctx.strokeStyle='#c2ff42';
    if(original){
      if(pose.checked)for(const [,j] of frame[1])skeleton(j);
    }else{
      for(const [xy,group,confidence,j] of displayBoxes(frame[1])){
        ctx.strokeStyle=group===1?'#73d6ff':group===2?'#ffcd68':'#c2ff42';
        const [x,y,x2,y2]=xy;
        if(boxes.checked){
          ctx.strokeRect(ox+x*scale,oy+y*scale,(x2-x)*scale,(y2-y)*scale);
          if(controls.querySelector('[data-confidence]')?.checked){
            ctx.font='bold 11px Arial';ctx.fillStyle=ctx.strokeStyle;
            ctx.fillText(confidence.toFixed(2),ox+x*scale,Math.max(11,oy+y*scale-3));
          }
        }
        if(pose.checked&&j.length)skeleton(j);
      }
    }
  }
  if(original)boxes.parentElement.hidden=true; // Source already contains detector annotations.
  const renderStats=()=>{
    const f=track.frames[Math.min(track.frames.length-1,Math.floor(video.currentTime*track.fps))];
    if(!f)return;
    const players=f[1],observed=players.filter(p=>p.length<5||p[4]).length;
    stats.innerHTML=`<div><small>${tr('Pistas en el campo','Pitch tracks')}</small><strong>${players.length}</strong></div>
      <div><small>${tr('Observadas','Observed')}</small><strong>${observed}</strong></div>
      <div><small>${tr('Balón','Ball')}</small><strong>${f[2]?tr('Estimado','Estimated'):tr('Sin dato','No data')}</strong></div>
      <div><small>${tr('Campo de trabajo','Working pitch')}</small><strong>${current.dimensions.join(' × ')} m</strong></div>`;
  };
  function tick(){
    const f=Math.round(video.currentTime*overlay.fps);
    if(f!==last){last=f;draw();renderStats();}
    requestAnimationFrame(tick);
  }
  boxes.addEventListener('change',draw);pose.addEventListener('change',draw);
  controls.querySelector('[data-confidence]')?.addEventListener('change',draw);
  video.addEventListener('seeked',()=>{draw();renderStats();});
  new ResizeObserver(draw).observe(wrap);requestAnimationFrame(tick);
  const progress=document.createElement('section');progress.className='mx-analysis';viewer.after(progress);
  setupProgress(progress,track,video);
}
