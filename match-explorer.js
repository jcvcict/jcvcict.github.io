import {createLineupScene,lineupPositions} from './lineup-scene.js';

const section=document.querySelector('[data-demo="pitch"][data-mode="tracking"]');
const en=document.documentElement.lang==='en';
const tr=(es,english)=>en?english:es;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const base=new URL('./',import.meta.url);
const load=name=>fetch(new URL('content/'+name,base)).then(r=>{if(!r.ok)throw Error(name);return r.json();});
const url=s=>typeof s==='string'&&s.startsWith('https://')?escape(s):'';
const link=(s,label)=>url(s)?`<a href="${url(s)}" target="_blank" rel="noopener noreferrer">${escape(label)} ↗</a>`:'';
const root=section?.querySelector('[data-viewer]');

if(root)boot().catch(error=>{
  console.error('Match explorer',error);
  const p=document.createElement('p');p.textContent=tr('No se pudo cargar el catálogo de partidos.','The match catalogue could not be loaded.');
  root.before(p);
});

async function boot(){
  const [matches,stadiums,portraits,track,pose]=await Promise.all([
    load('match-catalog.json'),load('match-stadiums.json'),load('match-portraits.json'),
    load('match-tracking.json'),load('match-pose.json')]);
  const panel=document.createElement('section');panel.className='match-explorer';
  panel.innerHTML=`
    <h2>${tr('Explorador de partidos','Match explorer')}</h2>
    <p>${tr('Selecciona una ficha, consulta las alineaciones y explora el estadio. El tramo con seguimiento permite comparar el vídeo y el movimiento estimado.','Select a fixture, inspect lineups and explore the stadium. The tracked sequence compares footage with estimated movement.')}</p>
    <div class="mx-filters">
      <label>${tr('Buscar equipo o estadio','Search team or stadium')}<input type="search" data-search placeholder="${tr('Barcelona, Madrid…','Barcelona, Madrid…')}"></label>
      <label>${tr('Partido','Match')}<select data-matches></select></label>
    </div>
    <div data-match-summary aria-live="polite"></div>
    <details class="mx-guide" open><summary>${tr('Controles del campo y del vídeo','Pitch and video controls')}</summary>
      <p>${tr('Elige una cámara para seguir al grupo o al balón. Arrastra para girar, usa la rueda para acercarte y enfoca el campo para moverte con WASD y subir o bajar con Q/E en cámara libre. Amplía el campo o el vídeo con sus botones.','Choose a camera to follow the group or ball. Drag to rotate, scroll to zoom, and focus the field to move with WASD and rise or descend with Q/E in free camera. Expand the field or video using its buttons.')}</p>
      <label class="mx-pose-toggle"><input type="checkbox" data-retarget checked> ${tr('Aplicar postura estimada a los modelos 3D','Apply estimated pose to 3D models')}</label>
      <p class="mx-note">${tr('ViTPose+ estima articulaciones en imagen. La corrección de los modelos es parcial y no recupera profundidad ni rostros.','ViTPose+ estimates joints in image space. Model correction is partial and does not recover depth or faces.')}</p>
      <p class="mx-note">${link('https://github.com/ViTAE-Transformer/ViTPose','ViTPose')} · © ${link('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')} · ODbL</p>
    </details>`;
  root.before(panel);
  section.dataset.poseDriven='true';
  panel.querySelector('[data-retarget]').addEventListener('change',e=>{section.dataset.poseDriven=String(e.target.checked);});
  const search=panel.querySelector('[data-search]'),select=panel.querySelector('[data-matches]');
  const summary=panel.querySelector('[data-match-summary]');
  const alternate=document.createElement('div');alternate.className='mx-alternate';alternate.hidden=true;root.after(alternate);
  const lineups=document.createElement('section');lineups.className='mx-lineups';lineups.hidden=true;alternate.after(lineups);
  const analysis=document.createElement('section');analysis.className='mx-analysis';root.after(analysis);
  // Keep the tracked analysis before the alternative match view.
  root.after(analysis,alternate,lineups);
  const video=root.querySelector('[data-match-video]');
  const wrap=document.createElement('div');wrap.className='mx-pose-frame';
  video.before(wrap);wrap.append(video);
  const overlay=document.createElement('canvas');overlay.className='mx-pose-overlay';overlay.setAttribute('aria-hidden','true');wrap.append(overlay);
  const poseLabel=document.createElement('label');poseLabel.className='mx-pose-toggle';
  poseLabel.innerHTML=`<input type="checkbox" data-pose> ${tr('Mostrar postura estimada (ViTPose+)','Show estimated pose (ViTPose+)')}`;
  wrap.after(poseLabel);
  const toggle=poseLabel.querySelector('input');
  let poseFrame=-1;
  const bones=[[5,6],[5,7],[7,9],[6,8],[8,10],[5,11],[6,12],[11,12],[11,13],[13,15],[12,14],[14,16],[0,5],[0,6]];
  function drawPose(){
    const rect=wrap.getBoundingClientRect(),vr=video.getBoundingClientRect();
    const w=vr.width,h=vr.height;if(!w||!h)return;
    const dpr=Math.min(devicePixelRatio,2);
    overlay.width=Math.round(w*dpr);overlay.height=Math.round(h*dpr);
    Object.assign(overlay.style,{width:w+'px',height:h+'px',left:(vr.left-rect.left)+'px',top:(vr.top-rect.top)+'px'});
    const ctx=overlay.getContext('2d');ctx.scale(dpr,dpr);
    if(!toggle.checked)return;
    const scale=Math.min(w/pose.width,h/pose.height),ox=(w-pose.width*scale)/2,oy=(h-pose.height*scale)/2;
    const frame=pose.frames[Math.min(pose.frames.length-1,Math.floor(video.currentTime*pose.fps))];
    if(!frame)return;
    ctx.lineWidth=1.6;ctx.strokeStyle='#c2ff42';ctx.fillStyle='#ffdf75';
    for(const [,j] of frame[1]){
      for(const [a,b] of bones){if(j[a][2]<4||j[b][2]<4)continue;
        ctx.beginPath();ctx.moveTo(ox+j[a][0]*scale,oy+j[a][1]*scale);
        ctx.lineTo(ox+j[b][0]*scale,oy+j[b][1]*scale);ctx.stroke();}
      for(const [x,y,c] of j){if(c<4)continue;ctx.beginPath();ctx.arc(ox+x*scale,oy+y*scale,2,0,Math.PI*2);ctx.fill();}
    }
  }
  toggle.addEventListener('change',()=>{overlay.hidden=!toggle.checked;drawPose();});
  overlay.hidden=true;
  new ResizeObserver(drawPose).observe(wrap);
  function poseTick(){
    const f=Math.floor(video.currentTime*pose.fps);
    if(toggle.checked&&f!==poseFrame){poseFrame=f;drawPose();}
    requestAnimationFrame(poseTick);
  }
  requestAnimationFrame(poseTick);
  video.addEventListener('seeked',drawPose);
  const special='tracked';
  const trackedLabel=tr('Jaén – Zaragoza · seguimiento 20 s','Jaén – Zaragoza · 20 s tracking');
  const byId=new Map(matches.map(m=>[m.id,m]));
  const requested=new URL(location.href).searchParams.get('partido');
  let initial=byId.has(requested)?requested:special;
  function matchUrl(id){
    const u=new URL(location.href);
    if(id===special||!id)u.searchParams.delete('partido');else u.searchParams.set('partido',id);
    return u;
  }
  const title=m=>m.teams.map(t=>t.name).join(' – ');
  const featured=m=>/^(FC Barcelona|Real Madrid|Atlético de Madrid|Athletic Club)$/.test(m.teams[0].name)&&
    /^(FC Barcelona|Real Madrid|Atlético de Madrid|Athletic Club)$/.test(m.teams[1].name);
  function options(){
    const term=norm(search.value),previous=select.value||initial;
    const filtered=matches.filter(m=>norm([title(m),m.stadium,m.date,m.competition].join(' ')).includes(term));
    const ordered=[...filtered.filter(featured),...filtered.filter(m=>!featured(m))];
    select.innerHTML=( !term?`<option value="tracked">${escape(trackedLabel)}</option>`:'')+
      ordered.map(m=>`<option value="${m.id}">${escape(title(m))} · ${escape(m.score||'—')} · ${escape(m.date||'')}</option>`).join('');
    if([...select.options].some(o=>o.value===previous))select.value=previous;
    if(!select.options.length)select.innerHTML=`<option value="">${tr('Sin resultados','No results')}</option>`;
    initial=special;
    show();
  }
  let scene=null,request=0,selectedPlayer=null;
  function portrait(p){
    const credit=portraits[norm(p.name)];
    return credit?`<img loading="lazy" src="${escape(new URL(credit.image,base).href)}" alt="">`:
      `<span class="mx-initials">${escape(p.name.split(/\s+/).slice(0,2).map(s=>s[0]).join(''))}</span>`;
  }
  function playerDetail(p){
    selectedPlayer.innerHTML=`${portrait(p)}<div><strong>${escape(p.name)}</strong>
      <p>${p.number!=null?'#'+escape(p.number)+' · ':''}${escape(p.position||tr('Posición sin especificar','Position unspecified'))}
      ${p.height?' · '+escape(p.height)+' cm':''}</p>
      <button type="button" data-focus-player>${tr('Acercar en 3D','Focus in 3D')}</button>
      ${(()=>{const c=portraits[norm(p.name)];return c?`<small>${escape(c.author)} · ${link(c.source,'Wikimedia Commons')} · ${link(c.licenseUrl,c.license)} · ${tr('recorte','cropped')}</small>`:'';})()}</div>`;
    selectedPlayer.querySelector('[data-focus-player]').onclick=()=>scene?.focus?.(p.name);
  }
  function renderLineups(m){
    const geom=stadiums[m.stadium],dims=m.dimensions||[105,68];
    alternate.innerHTML=`<div class="mx-scene-grid"><div>
      <h3>${tr('Estadio y once en 3D','Stadium and starting XI in 3D')}</h3>
      <div class="mx-scene" data-scene aria-label="${tr('Campo 3D interactivo','Interactive 3D pitch')}"></div>
      <div class="mx-scene-controls">
      <label>${tr('Cámara','Camera')} <select data-scene-camera>
      <option value="wide">${tr('General','Wide')}</option><option value="tactical">${tr('Cenital','Overhead')}</option>
      <option value="sideline">${tr('Banda','Sideline')}</option><option value="goal">${tr('Portería','Goal')}</option></select></label>
      <button type="button" data-scene-full>${tr('Ampliar campo','Expand pitch')}</button>
      ${geom? `<label><input type="checkbox" data-roof> ${tr('Cubierta aproximada','Approximate roof')}</label>`:''}
      <label><input type="checkbox" data-names> ${tr('Nombres en el campo','Pitch labels')}</label>
      </div>
      <p class="mx-note">${tr('Arrastra para girar, usa la rueda para acercarte y enfoca el campo para moverte con WASD y Q/E. Selecciona un jugador para acercar la cámara.','Drag to orbit, scroll to zoom, and focus the pitch to move with WASD and Q/E. Select a player to focus the camera.')}</p>
      <p class="mx-note">${geom?tr('Contorno y orientación cartografiados. Gradas y cubierta aproximadas.','Mapped outline and orientation. Stands and roof are approximate.'):tr('Sin contorno cartografiado disponible. Se muestra el terreno.','No mapped footprint available. The pitch is shown.')}
      ${geom?`© ${link('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')} · ODbL · ${link(geom.source,tr('Contorno','Outline'))}`:''} · ${link(geom?.pitch?.source,tr('Terreno OSM','OSM pitch'))}
      ${geom?.structures?.length?` · ${link(geom.structures[0].source,tr('Volumen cartografiado','Mapped structure'))}`:''}
      ${m.dimensionSource?link(m.dimensionSource,tr('Medidas publicadas','Published dimensions')):''}
      ${tr('Modelos corporales genéricos; altura ajustada cuando consta en la ficha.','Generic body models, scaled to recorded height when available.')}</p>
      </div><div><h3>${tr('Vídeo del partido','Match video')}</h3><div data-external-video class="mx-external-video"></div></div></div>`;
    const videoBox=alternate.querySelector('[data-external-video]');
    const id=(()=>{try{const u=new URL(m.video);return u.hostname==='youtu.be'?u.pathname.slice(1):['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname)?u.searchParams.get('v'):null;}catch{return null;}})();
    videoBox.innerHTML=`<p>${tr('Fuente de vídeo de la ficha. La vista táctica representa el once inicial y no está sincronizada con la retransmisión.','Video source from the fixture record. The tactical view shows the starting XI and is not synchronized to the broadcast.')}</p>
      ${id&&/^[\w-]{11}$/.test(id)?`<button type="button" class="mx-video-preview" data-embed>
        <img loading="lazy" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="">
        <span>▶ ${tr('Reproducir vídeo','Play video')}</span></button>`:''}
      <p>${link(m.video,m.videoChannel||tr('Abrir fuente de vídeo','Open video source'))||tr('Sin vídeo enlazado.','No video linked.')}</p>`;
    videoBox.querySelector('[data-embed]')?.addEventListener('click',()=>{
      const frame=document.createElement('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1';
      frame.title=title(m);frame.allow='accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      frame.allowFullscreen=true;videoBox.querySelector('[data-embed]').replaceWith(frame);
    });
    lineups.innerHTML=`<h3>${tr('Alineaciones','Lineups')}</h3>
      <p class="mx-note">${tr('Disposición táctica orientativa según el orden del once y la formación registrada. Selecciona un jugador para ver su ficha.','Approximate tactical placement from lineup order and recorded formation. Select a player to inspect their details.')}</p>
      <div class="mx-lineup-grid"><div class="mx-board" data-board></div><div data-rosters></div></div>
      <div class="mx-player-detail" data-player-detail></div>`;
    selectedPlayer=lineups.querySelector('[data-player-detail]');
    const board=lineups.querySelector('[data-board]'),rosters=lineups.querySelector('[data-rosters]');
    board.innerHTML='<div class="mx-board-line"></div><div class="mx-board-circle"></div>';
    m.teams.forEach((team,side)=>{
      for(const {player:p,x,z} of lineupPositions(team,side,...dims)){
        const b=document.createElement('button');b.type='button';b.className='mx-board-player side-'+side;
        b.style.left=(50+x/dims[0]*92)+'%';b.style.top=(50+z/dims[1]*88)+'%';
        b.title=p.name;b.innerHTML=portrait(p)+`<span>${escape(p.number??'')}</span>`;
        b.addEventListener('click',()=>playerDetail(p));board.append(b);
      }
      const block=document.createElement('div');block.className='mx-roster';
      block.innerHTML=`<h4>${escape(team.name)} · ${escape(team.formation||'—')}</h4>
        <p>${escape(team.coach||'')}</p><div class="mx-roster-list"></div>`;
      const list=block.querySelector('.mx-roster-list');
      for(const p of team.starters){
        const b=document.createElement('button');b.type='button';b.innerHTML=portrait(p)+
          `<span><b>${escape(p.name)}</b><small>${p.number!=null?'#'+escape(p.number)+' · ':''}${escape(p.position||'')}</small></span>`;
        b.addEventListener('click',()=>playerDetail(p));list.append(b);
      }
      if(team.subs.length){
        const details=document.createElement('details');details.innerHTML=`<summary>${tr('Suplentes','Substitutes')} (${team.subs.length})</summary>`;
        for(const p of team.subs){const b=document.createElement('button');b.type='button';b.className='mx-sub';
          b.textContent=(p.number!=null?'#'+p.number+' · ':'')+p.name;b.addEventListener('click',()=>playerDetail(p));details.append(b);}
        block.append(details);
      }
      rosters.append(block);
    });
    const first=m.teams[0].starters[0];if(first)playerDetail(first);
    const host=alternate.querySelector('[data-scene]'),token=request;
    createLineupScene(host,m,geom,playerDetail).then(s=>{
      if(token!==request){s.destroy?.();return;}scene=s;
      alternate.querySelector('[data-scene-camera]').onchange=e=>scene.preset?.(e.target.value);
      alternate.querySelector('[data-roof]')?.addEventListener('change',e=>scene.roof?.(e.target.checked));
      alternate.querySelector('[data-names]')?.addEventListener('change',e=>scene.labels?.(e.target.checked));
    }).catch(()=>{host.textContent=tr('El navegador no pudo iniciar WebGL.','WebGL could not be started in this browser.');});
    alternate.querySelector('[data-scene-full]').onclick=()=>{if(host.requestFullscreen)host.requestFullscreen().catch(()=>{});};
  }
  function show(){
    request++;scene?.destroy?.();scene=null;
    const tracked=select.value===special,m=byId.get(select.value);
    root.hidden=!tracked;analysis.hidden=!tracked;alternate.hidden=!m;lineups.hidden=!m;
    if(!tracked)video.pause();
    if(tracked){
      summary.innerHTML=`<h3>${escape(trackedLabel)}</h3><p>${tr('Vídeo real con posiciones estimadas. Marcador y alineaciones no confirmados en este tramo.','Real footage with estimated positions. Score and lineups are unconfirmed for this sequence.')}
      ${link(stadiums['Nuevo Estadio Municipal de La Victoria']?.source,'OpenStreetMap')}</p>`;return;
    }
    if(!m){summary.textContent=tr('No hay partidos para esta búsqueda.','No matches for this search.');return;}
    summary.innerHTML=`<div class="mx-match-head"><strong>${escape(m.teams[0].name)}</strong>
      <b class="mx-score">${escape(m.score||'—')}</b><strong>${escape(m.teams[1].name)}</strong></div>
      <p>${escape([m.competition,m.round,m.date,m.stadium,m.city].filter(Boolean).join(' · '))}</p>
      ${m.halfTime?`<p>${tr('Descanso','Half-time')} · ${escape(m.halfTime)}</p>`:''}
      <p><a href="${escape(matchUrl(m.id).href)}">${tr('Enlace a este partido','Link to this match')}</a></p>
      <details><summary>${tr('Fuentes y eventos','Sources and events')}</summary>
      <p>${m.sources.map(s=>link(s.url,s.title)).filter(Boolean).join(' · ')}</p>
      <ul>${m.events.map(e=>`<li>${escape([e.minute,e.type,e.team,e.detail].filter(Boolean).join(' · '))}</li>`).join('')}</ul></details>`;
    renderLineups(m);
  }
  search.addEventListener('input',()=>{options();history.replaceState(null,'',matchUrl(select.value));});
  select.addEventListener('change',()=>{show();history.pushState(null,'',matchUrl(select.value));});
  window.addEventListener('popstate',()=>{
    const id=new URL(location.href).searchParams.get('partido');
    search.value='';select.value='';initial=byId.has(id)?id:special;options();
  });
  options();
  setupProgress(analysis,track,video);
}

function setupProgress(host,track,video){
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
    <p class="mx-note">${tr('Cálculo sobre coordenadas estimadas en un campo de 105 × 68 m. El avance es el porcentaje de longitud hacia la portería elegida. La línea discontinua proyecta 0,5 s mediante un ajuste lineal de las últimas observaciones continuas. Se omite si faltan datos o la velocidad es excesiva. El sentido se selecciona manualmente y el cálculo no estima posesión ni probabilidad de gol.','Computed from estimated coordinates on a 105 × 68 m pitch. Progress is the percentage of pitch length towards the selected goal. The dashed line projects 0.5 s using a linear fit to recent continuous observations. It is omitted when data is missing or speed is excessive. Direction is selected manually and the calculation does not estimate possession or scoring probability.')}</p>`;
  const q=s=>host.querySelector(s),direction=q('[data-direction]'),start=q('[data-start]'),end=q('[data-end]');
  const map=q('[data-map]'),chart=q('[data-chart]'),metrics=q('[data-metrics]');
  const valid=track.frames.filter(f=>f[2]&&Math.abs(f[2][0])<=52.5&&Math.abs(f[2][1])<=34);
  const px=x=>20+(x+52.5)/105*320,pz=z=>15+(z+34)/68*208;
  const progress=x=>Math.max(0,Math.min(100,(+direction.value*x+52.5)/105*100));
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
    const p=recent.at(-1),x=Math.max(-52.5,Math.min(52.5,p[2][0]+vx*.5));
    const z=Math.max(-34,Math.min(34,p[2][1]+vz*.5));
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
