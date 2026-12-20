import * as THREE from './vendor/three/three.module.min.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;

export function createTrackingCamera({section,stage,camera,calibration,getPlayers,getBall}){
  const q=s=>section.querySelector(s), select=q('[data-camera]');
  const settings=q('[data-camera-settings]'),pad=q('[data-flight-controls]');
  const pan=q('[data-pan]'),tilt=q('[data-tilt]'),zoom=q('[data-zoom]');
  const followSettings=q('[data-follow-settings]'),distance=q('[data-follow-distance]');
  const elevation=q('[data-follow-elevation]'),angle=q('[data-follow-angle]');
  const presets={group:[65,35,40],tactical:[90,72,0],sideline:[55,18,0],ball:[28,34,35]};
  const samples=calibration.samples, scale=calibration.scale;
  const qa=new THREE.Quaternion(),qb=new THREE.Quaternion();
  const forward=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3();
  const target=new THREE.Vector3(),focus=new THREE.Vector3(),smoothed=new THREE.Vector3();
  const keys=new Set();
  let mode=select.value,initialized=false,drag=null,resetSmooth=true;

  function setMode(next){
    if(next===mode)return;
    mode=next;select.value=next;resetSmooth=true;keys.clear();
    if(mode==='free')camera.rotation.reorder('YXZ');
    settings.hidden=mode!=='broadcast';pad.hidden=mode!=='free';
    followSettings.hidden=!presets[mode];
    restoreFollow();
    stage.classList.toggle('broadcast-camera',mode==='broadcast');
    stage.dataset.cameraMode=mode;
    section.dispatchEvent(new Event('tracking-resize'));
  }
  function free(){if(mode!=='free')setMode('free');}
  function reset(){
    pan.value='0';tilt.value='0';zoom.value='1';
    for(const e of [pan,tilt,zoom])e.dispatchEvent(new Event('input'));
    setMode('group');restoreFollow();resetSmooth=true;keys.clear();
  }
  select.addEventListener('change',()=>setMode(select.value));
  for(const [input,suffix] of [[pan,'°'],[tilt,'°'],[zoom,'×'],[distance,' m'],[elevation,'°'],[angle,'°']]){
    const show=()=>{const out=section.querySelector('[data-value="'+input.dataset.valueKey+'"]');
      if(out)out.textContent=Number(input.value).toFixed(suffix==='×'?1:0)+suffix;};
    input.addEventListener('input',show);show();
  }
  function restoreFollow(){
    if(!presets[mode])return;
    [distance,elevation,angle].forEach((input,i)=>{
      input.value=String(presets[mode][i]);input.dispatchEvent(new Event('input'));
    });
  }
  q('[data-follow-reset]').addEventListener('click',restoreFollow);
  q('[data-broadcast-reset]').addEventListener('click',()=>{
    pan.value='0';tilt.value='0';zoom.value='1';
    for(const e of [pan,tilt,zoom])e.dispatchEvent(new Event('input'));
  });
  settings.hidden=mode!=='broadcast';pad.hidden=mode!=='free';
  followSettings.hidden=!presets[mode];stage.dataset.cameraMode=mode;

  function move(x,y,z,amount){
    camera.updateMatrixWorld();
    right.setFromMatrixColumn(camera.matrixWorld,0);
    up.set(0,1,0);camera.getWorldDirection(forward);
    // Keep forward movement level so the camera stays easy to steer.
    forward.y=0;if(forward.lengthSq()>0)forward.normalize();
    camera.position.addScaledVector(right,x*amount).addScaledVector(up,y*amount).addScaledVector(forward,z*amount);
    camera.position.x=clamp(camera.position.x,-150,150);
    camera.position.z=clamp(camera.position.z,-110,110);
    camera.position.y=clamp(camera.position.y,.65,120);
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.button!==1&&e.button!==2)return;
    stage.focus({preventScroll:true});free();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan:e.button!==0||e.shiftKey};
    stage.setPointerCapture(e.pointerId);e.preventDefault();
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(drag.pan){
      camera.updateMatrixWorld();right.setFromMatrixColumn(camera.matrixWorld,0);
      up.setFromMatrixColumn(camera.matrixWorld,1);
      const speed=.035*Math.max(.35,camera.position.y/12);
      camera.position.addScaledVector(right,-dx*speed).addScaledVector(up,dy*speed);
      camera.position.y=clamp(camera.position.y,.65,120);
    }else{
      camera.rotation.order='YXZ';camera.rotation.y-=dx*.004;
      camera.rotation.x=clamp(camera.rotation.x-dy*.004,-Math.PI/2+.02,Math.PI/2-.02);
      camera.rotation.z=0;
    }
    drag.x=e.clientX;drag.y=e.clientY;
  });
  const stop=()=>{drag=null;};
  stage.addEventListener('pointerup',stop);stage.addEventListener('pointercancel',stop);
  stage.addEventListener('lostpointercapture',stop);
  stage.addEventListener('contextmenu',e=>e.preventDefault());
  stage.addEventListener('wheel',e=>{
    e.preventDefault();
    if(mode==='broadcast'){
      if(calibration.format==='quaternion'&&samples.length){
        let lo=0,hi=samples.length-1;
        while(lo<hi){const mid=Math.floor((lo+hi+1)/2);if(samples[mid][0]<=t)lo=mid;else hi=mid-1;}
        const a=samples[lo],b=samples[Math.min(lo+1,samples.length-1)];
        const f=b[0]>a[0]?clamp((t-a[0])/(b[0]-a[0]),0,1):0;
        camera.position.set(lerp(a[1],b[1],f),lerp(a[2],b[2],f),lerp(a[3],b[3],f));
        qa.fromArray(a,4);qb.fromArray(b,4);camera.quaternion.copy(qa).slerp(qb,f);
        camera.rotateY(THREE.MathUtils.degToRad(+pan.value));
        camera.rotateX(THREE.MathUtils.degToRad(+tilt.value));
        camera.fov=lerp(a[8],b[8],f);camera.zoom=+zoom.value;camera.updateProjectionMatrix();return;
      }
      zoom.value=String(clamp(+zoom.value*Math.exp(-e.deltaY*.001),.5,4));
      zoom.dispatchEvent(new Event('input'));
    }else{free();move(0,0,-Math.sign(e.deltaY),Math.min(15,Math.abs(e.deltaY)*.025));}
  },{passive:false});
  const valid=new Set(['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright','+','-']);
  stage.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();if(!valid.has(k))return;
    e.preventDefault();free();keys.add(k);
  });
  stage.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  stage.addEventListener('blur',()=>keys.clear());
  window.addEventListener('blur',()=>keys.clear());
  for(const b of pad.querySelectorAll('[data-move]')){
    const k=b.dataset.move;
    b.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(k);b.setPointerCapture(e.pointerId);});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>keys.delete(k));
    b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();keys.add(k);}});
    b.addEventListener('keyup',()=>keys.delete(k));b.addEventListener('blur',()=>keys.delete(k));
  }
  function groupCentre(){
    const players=[...getPlayers().values()];
    if(!players.length){const b=getBall();return b?focus.copy(b):focus.set(0,0,0);}
    let best=[],bestScore=-Infinity;
    const b=getBall();
    for(const p of players){
      const cluster=players.filter(o=>Math.hypot(o[2]-p[2],o[3]-p[3])<14);
      const score=cluster.length-(b?Math.hypot(p[2]-b.x,p[3]-b.z)*.035:0);
      if(score>bestScore){bestScore=score;best=cluster;}
    }
    focus.set(0,0,0);
    for(const p of best){focus.x+=p[2]/best.length;focus.z+=p[3]/best.length;}
    return focus;
  }
  function update(t,dt){
    if(mode==='broadcast'){
      const f=clamp(t*10,0,samples.length-1),i=Math.floor(f),a=samples[i],b=samples[Math.min(i+1,samples.length-1)],v=f-i;
      const at=n=>lerp(a[n],b[n],v);
      camera.position.set(at(1)*scale,at(3)*scale,-at(2)*scale);
      camera.rotation.order='YXZ';
      camera.rotation.set(at(5)+THREE.MathUtils.degToRad(+tilt.value),
        -at(4)+THREE.MathUtils.degToRad(+pan.value),0,'YXZ');
      camera.fov=at(6);camera.zoom=+zoom.value;camera.updateProjectionMatrix();
    }else if(mode==='free'){
      const k=x=>keys.has(x)?1:0;
      const step=Math.min(dt||0,.05);
      if(keys.size){
        camera.rotation.order='YXZ';
        camera.rotation.y+=(k('arrowleft')-k('arrowright'))*step*1.1;
        camera.rotation.x=clamp(camera.rotation.x+(k('arrowup')-k('arrowdown'))*step*1.1,-1.55,1.55);
        move(k('d')-k('a'),k('e')-k('q'),k('w')-k('s')+k('+')-k('-'),step*18);
      }
    }else{
      if(camera.fov!==42||camera.zoom!==1){camera.fov=42;camera.zoom=1;camera.updateProjectionMatrix();}
      if(mode==='top'){
        camera.position.set(0,170,.001);camera.lookAt(0,0,0);
      }else if(mode==='wide'){
        camera.position.set(105,115,105);camera.lookAt(0,0,0);
      }else{
        const b=getBall();
        if(mode==='ball'&&b)focus.set(b.x,0,b.z);else groupCentre();
        if(resetSmooth||!initialized)smoothed.copy(focus);
        else smoothed.lerp(focus,1-Math.exp(-Math.max(dt,.016)*3));
        target.copy(smoothed);
        const az=THREE.MathUtils.degToRad(+angle.value),el=THREE.MathUtils.degToRad(+elevation.value),d=+distance.value;
        camera.position.set(target.x+Math.sin(az)*Math.cos(el)*d,Math.sin(el)*d,
          target.z+Math.cos(az)*Math.cos(el)*d);camera.lookAt(target);
      }
    }
    resetSmooth=false;initialized=true;
  }
  return {update,reset,get mode(){return mode;}};
}

export function setupViewerFocus(section){
  const viewer=section.querySelector('[data-viewer]');
  if(!viewer)return;
  const buttons=viewer.querySelectorAll('[data-view-mode]');
  function apply(mode){
    viewer.dataset.focus=mode;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.viewMode===mode)));
    section.dispatchEvent(new Event('tracking-resize'));
  }
  async function change(mode){
    if(mode==='both'){
      if(document.fullscreenElement===viewer)await document.exitFullscreen().catch(()=>{});
      viewer.classList.remove('viewer-expanded');apply('both');return;
    }
    apply(mode);
    if(document.fullscreenElement===viewer||viewer.classList.contains('viewer-expanded'))return;
    try{
      if(!viewer.requestFullscreen)throw Error('Fullscreen unavailable');
      await viewer.requestFullscreen();
    }catch{viewer.classList.add('viewer-expanded');}
  }
  buttons.forEach(b=>b.addEventListener('click',()=>change(b.dataset.viewMode)));
  document.addEventListener('fullscreenchange',()=>{
    if(!document.fullscreenElement&&!viewer.classList.contains('viewer-expanded'))apply('both');
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&viewer.classList.contains('viewer-expanded')){
      viewer.classList.remove('viewer-expanded');apply('both');
    }
  });
}
