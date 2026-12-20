const en=document.documentElement.lang==='en';
const tr=(a,b)=>en?b:a;
export function setupProgress(host,track,video){
  const [length,width]=track.dimensions||[105,68];
  host.innerHTML=`<h3>${tr('Progreso de la jugada','Attack progression')}</h3>
    <p>${tr('Posición estimada del balón respecto a la portería elegida. Los huecos indican ausencia de una estimación.','Estimated ball position relative to the selected goal. Gaps indicate missing estimates.')}</p>
    <div class="mx-scene-controls">
      <label>${tr('Sentido de ataque','Attacking direction')} <select data-direction>
      <option value="1">${tr('Hacia la derecha','To the right')}</option>
      <option value="-1">${tr('Hacia la izquierda','To the left')}</option></select></label>
      <label>${tr('Inicio del intervalo','Interval start')} <input type="range" min="0" max="19.5" step=".1" value="0" data-start></label>
      <label>${tr('Fin del intervalo','Interval end')} <input type="range" min=".1" max="19.9" step=".1" value="19.9" data-end></label>
      <label class="mx-pose-toggle"><input type="checkbox" data-forecast checked> ${tr('Proyectar 0,5 s','Project 0.5 s')}</label>
    </div>
    <div class="mx-analysis-grid">
      <div><h4>${tr('Recorrido en el campo','Path on the pitch')}</h4>
      <svg data-map viewBox="0 0 360 238" role="img" aria-label="${tr('Trayectoria estimada del balón','Estimated ball path')}"></svg></div>
      <div><h4>${tr('Avance territorial por tiempo','Territorial progress over time')}</h4>
      <svg data-chart viewBox="0 0 420 238" role="img" aria-label="${tr('Gráfico de avance territorial','Territorial progress chart')}"></svg></div>
    </div>
    <p class="mx-metrics" data-metrics></p>
    <p class="mx-note">${tr('El avance se calcula sobre la longitud estimada del campo hacia la portería elegida. La línea discontinua proyecta 0,5 s mediante un ajuste lineal de las últimas observaciones continuas. Se omite si faltan datos o la velocidad es excesiva. El sentido se selecciona manualmente y el cálculo no estima posesión ni probabilidad de gol.','Progress uses the estimated pitch length towards the selected goal. The dashed line projects 0.5 s using a linear fit to recent continuous observations. It is omitted when data is missing or speed is excessive. Direction is selected manually and the calculation does not estimate possession or scoring probability.')}</p>`;
  const q=s=>host.querySelector(s),direction=q('[data-direction]'),start=q('[data-start]'),end=q('[data-end]');
  const map=q('[data-map]'),chart=q('[data-chart]'),metrics=q('[data-metrics]');
  const valid=track.frames.filter(f=>f[2]&&Math.abs(f[2][0])<=length/2&&Math.abs(f[2][1])<=width/2);
  const px=x=>20+(x+length/2)/length*320,pz=z=>15+(z+width/2)/width*208;
  const progress=x=>Math.max(0,Math.min(100,(+direction.value*x+length/2)/length*100));
  const cy=p=>195-p*1.65,cx=t=>42+t/track.duration*358;
  function segments(rows,point){
    const groups=[];let current=[],last=-1;
    for(const row of rows){
      if(last>=0&&row[0]-last>.21){if(current.length)groups.push(current);current=[];}
      current.push(point(row));last=row[0];
    }
    if(current.length)groups.push(current);
    return groups.map(g=>`<polyline points="${g.join(' ')}" fill="none" stroke="#c2ff42" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  }
  function forecast(t){
    if(!q('[data-forecast]').checked)return null;
    const last=valid.findLastIndex(f=>f[0]<=t+.001);
    if(last<2||t-valid[last][0]>.11)return null;
    const recent=[valid[last]];
    for(let i=last-1;i>=0&&recent.length<6;i--){
      if(recent[0][0]-valid[i][0]>.21)break;
      recent.unshift(valid[i]);
    }
    if(recent.length<3)return null;
    const mean=recent.reduce((s,f)=>s+f[0],0)/recent.length;
    const variance=recent.reduce((s,f)=>s+(f[0]-mean)**2,0);
    const velocity=axis=>recent.reduce((s,f)=>s+(f[0]-mean)*f[2][axis],0)/variance;
    const vx=velocity(0),vz=velocity(1);
    if(!Number.isFinite(vx)||Math.hypot(vx,vz)>35)return null;
    const p=recent.at(-1),x=Math.max(-length/2,Math.min(length/2,p[2][0]+vx*.5));
    const z=Math.max(-width/2,Math.min(width/2,p[2][1]+vz*.5));
    return {from:p,to:[p[0]+.5,[x,z]]};
  }
  function draw(){
    if(+start.value>=+end.value)end.value=String(Math.min(19.9,+start.value+.1));
    const from=+start.value,to=+end.value,rows=valid.filter(f=>f[0]>=from&&f[0]<=to);
    const t=video.currentTime||0;
    const near=valid.reduce((best,f)=>Math.abs(f[0]-t)<Math.abs((best?.[0]??Infinity)-t)?f:best,null);
    const point=near&&Math.abs(near[0]-t)<=.21?near:null;
    const prediction=forecast(t);
    map.innerHTML=`<rect x="20" y="15" width="320" height="208" rx="3" fill="#26613f" stroke="#e0e9d8"/>
      ${Array.from({length:7},(_,i)=>`<rect x="${20+i*320/7}" y="15" width="${320/14}" height="208" fill="#ffffff0b"/>`).join('')}
      <g fill="none" stroke="#dce8d6" stroke-width="1.3">
      <path d="M180 15V223 M20 60h50v118H20 M340 60h-50v118h50 M20 91h18v56H20 M340 91h-18v56h18"/>
      <circle cx="180" cy="119" r="28"/></g>
      ${segments(rows,f=>px(f[2][0])+','+pz(f[2][1]))}
      ${prediction?`<path d="M${px(prediction.from[2][0])} ${pz(prediction.from[2][1])}L${px(prediction.to[1][0])} ${pz(prediction.to[1][1])}" stroke="#ffdb75" stroke-width="2.5" stroke-dasharray="5 4"/><circle cx="${px(prediction.to[1][0])}" cy="${pz(prediction.to[1][1])}" r="4" fill="#ffdb75"/>`:''}
      ${point?`<circle cx="${px(point[2][0])}" cy="${pz(point[2][1])}" r="5" fill="#fff" stroke="#18251a" stroke-width="2"/>`:''}`;
    chart.innerHTML=`<g stroke="#ffffff30" stroke-width="1">
      ${[0,25,50,75,100].map(p=>`<path d="M42 ${cy(p)}H400"/>`).join('')}</g>
      <g fill="currentColor" font-size="12">
      ${[0,25,50,75,100].map(p=>`<text x="36" y="${cy(p)+4}" text-anchor="end">${p}%</text>`).join('')}
      ${[0,5,10,15,20].map(v=>`<text x="${cx(v)}" y="218" text-anchor="middle">${v}s</text>`).join('')}</g>
      <rect x="${cx(from)}" y="30" width="${Math.max(0,cx(to)-cx(from))}" height="165" fill="#baff4310"/>
      ${segments(rows,f=>cx(f[0])+','+cy(progress(f[2][0])))}
      <path d="M${cx(Math.min(track.duration,t))} 30V195" stroke="#fff" stroke-dasharray="4 3"/>
      ${point?`<circle cx="${cx(point[0])}" cy="${cy(progress(point[2][0]))}" r="4" fill="white"/>`:''}`;
    let distance=0;
    for(let i=1;i<rows.length;i++)if(rows[i][0]-rows[i-1][0]<=.21)
      distance+=Math.hypot(rows[i][2][0]-rows[i-1][2][0],rows[i][2][1]-rows[i-1][2][1]);
    const delta=rows.length>1?+direction.value*(rows.at(-1)[2][0]-rows[0][2][0]):null;
    metrics.textContent=`${from.toFixed(1)}–${to.toFixed(1)} s · `+
      (delta===null?tr('Sin suficientes observaciones','Insufficient observations'):
      `${tr('Avance neto','Net advance')} ${delta>=0?'+':''}${delta.toFixed(1)} m · ${tr('Recorrido estimado','Estimated path')} ${distance.toFixed(1)} m`)+
      (point?` · ${tr('Posición actual','Current position')} ${progress(point[2][0]).toFixed(1)}%`:'')+
      (prediction?` · ${tr('Proyección +0,5 s','Projection +0.5 s')} ${progress(prediction.to[1][0]).toFixed(1)}%`:'');
  }
  [direction,start,end,q('[data-forecast]')].forEach(el=>el.addEventListener('input',draw));
  video.addEventListener('timeupdate',draw);video.addEventListener('seeked',draw);
  chart.addEventListener('click',e=>{
    const r=chart.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*420;
    video.currentTime=Math.max(0,Math.min(track.duration,(x-42)/358*track.duration));draw();
  });
  draw();
}
