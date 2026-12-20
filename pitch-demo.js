import * as THREE from './vendor/three/three.module.min.js';
import {grassTexture,addStadium,lightScene} from './stadium-scene.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const bases = [
  [-46,0],[-32,-11],[-32,11],[-27,-27],[-27,27],
  [-15,0],[-7,-15],[-7,15],[15,-24],[15,24],[24,0]
];
const route = [5,7,9,10,8,6];
const smooth = x => x*x*(3-2*x);

function frameState(t, pressure) {
  const phase = t % 3, leg = Math.floor(t/3) % route.length;
  const from = route[leg], to = route[(leg+1)%route.length];
  const pass = smooth(clamp((phase-1.15)/1.85,0,1));
  const positions = [];
  for (let team=0; team<2; team++) for (let i=0; i<11; i++) {
    const [bx,bz] = bases[i], sign = team ? -1 : 1;
    const shift = Math.sin(t*.19)*7;
    let x = sign*bx + shift + Math.sin(t*.58+i*1.7+team)*2.1;
    let z = sign*bz + Math.sin(t*.44+i*.9+team)*2.2;
    if (i===0) {x=sign*bx+shift*.2;z=Math.sin(t*.3)*1.3;}
    if (pressure && team && i>0) {
      const target = bases[route[leg]];
      x = x*.78 + (target[0]+shift)*.22;
      z = z*.78 + target[1]*.22;
    }
    positions.push({x:clamp(x,-50,50),z:clamp(z,-32,32),team,number:i+1});
  }
  const a=positions[from], b=positions[to];
  const ball = {x:a.x+(b.x-a.x)*pass, z:a.z+(b.z-a.z)*pass,
    y:.19+Math.sin(pass*Math.PI)*.65};
  return {positions,ball};
}

export function addField(scene) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220,180),
    new THREE.MeshStandardMaterial({color:0x172b23,roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.09;scene.add(ground);
  const grass=grassTexture();
  const turf=[0xd4e7b5,0xb7d79d].map(color=>{
    const map=grass.clone();map.repeat.set(2,12);map.needsUpdate=true;
    return new THREE.MeshStandardMaterial({color,map,roughness:1});
  });
  for(let i=0;i<14;i++){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(7.5,68),turf[i%2]);
    m.rotation.x=-Math.PI/2;m.position.set(-52.5+3.75+i*7.5,0,0);scene.add(m);
  }
  const white=new THREE.MeshStandardMaterial({color:0xe6efdc,roughness:1});
  function line(x1,z1,x2,z2,width=.16) {
    const dx=x2-x1,dz=z2-z1;
    const m=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(dx,dz),.025,width),white);
    m.position.set((x1+x2)/2,.028,(z1+z2)/2);m.rotation.y=-Math.atan2(dz,dx);scene.add(m);
  }
  function rect(x1,z1,x2,z2) {line(x1,z1,x2,z1);line(x2,z1,x2,z2);line(x2,z2,x1,z2);line(x1,z2,x1,z1);}
  function ring(x,z,r,a=0,b=Math.PI*2) {
    const m=new THREE.Mesh(new THREE.RingGeometry(r-.08,r+.08,80,1,a,b),white);
    m.rotation.x=-Math.PI/2;m.position.set(x,.045,z);scene.add(m);
  }
  function spot(x,z) {
    const m=new THREE.Mesh(new THREE.CircleGeometry(.21,16),white);
    m.rotation.x=-Math.PI/2;m.position.set(x,.05,z);scene.add(m);
  }
  rect(-52.5,-34,52.5,34);line(0,-34,0,34);ring(0,0,9.15);spot(0,0);
  for(const sign of [-1,1]) {
    rect(sign*52.5,-20.16,sign*36,20.16);
    rect(sign*52.5,-9.16,sign*47,9.16);spot(sign*41.5,0);
    ring(sign*41.5,0,9.15,sign<0?-.99:Math.PI-.99,1.98);
    const goalX=sign*52.5,back=sign*55;
    function rod(a,b,r=.075) {
      const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),dir=to.clone().sub(from);
      const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,dir.length(),8),white);
      m.position.copy(from.add(to).multiplyScalar(.5));
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());scene.add(m);
    }
    for(const z of [-3.66,3.66]){
      rod([goalX,0,z],[goalX,2.44,z]);rod([goalX,2.44,z],[back,1.9,z]);rod([back,0,z],[back,1.9,z],.04);
    }
    rod([goalX,2.44,-3.66],[goalX,2.44,3.66]);
    rod([back,1.9,-3.66],[back,1.9,3.66],.04);
    const pts=[];
    for(let z=-3.66;z<=3.67;z+=.61) pts.push(back,0,z,back,1.9,z);
    for(let y=.4;y<1.91;y+=.38) pts.push(back,y,-3.66,back,y,3.66);
    const net=new THREE.BufferGeometry();net.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    scene.add(new THREE.LineSegments(net,new THREE.LineBasicMaterial({color:0xd9e8d8,transparent:true,opacity:.65})));
  }
}

function makePlayer(team,number) {
  const root=new THREE.Group(), kit=new THREE.MeshStandardMaterial({color:team?0x4c9dff:0xffc64a,roughness:.8});
  const dark=new THREE.MeshStandardMaterial({color:team?0x173b6d:0x51371b});
  const skin=new THREE.MeshStandardMaterial({color:[0xb97e58,0xd49d73,0x83573c][number%3]});
  function mesh(geo,mat,parent,x,y,z) {
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
  }
  const shadow=mesh(new THREE.CircleGeometry(.38,20),new THREE.MeshBasicMaterial({color:0x081b10,transparent:true,opacity:.4}),root,0,.065,0);
  shadow.rotation.x=-Math.PI/2;
  const body=new THREE.Group();root.add(body);
  mesh(new THREE.CapsuleGeometry(.22,.38,5,10),kit,body,0,1.22,0);
  mesh(new THREE.SphereGeometry(.18,12,10),skin,body,0,1.72,0);
  mesh(new THREE.SphereGeometry(.18,10,8,0,Math.PI*2,0,Math.PI/2),dark,body,0,1.79,0);
  const legs=[],arms=[];
  for(const side of [-1,1]) {
    const hip=new THREE.Group();hip.position.set(side*.115,.94,0);body.add(hip);
    mesh(new THREE.CylinderGeometry(.095,.075,.42,8),dark,hip,0,-.21,0);
    const knee=new THREE.Group();knee.position.y=-.42;hip.add(knee);
    mesh(new THREE.CylinderGeometry(.074,.057,.39,8),kit,knee,0,-.195,0);
    mesh(new THREE.BoxGeometry(.13,.1,.27),dark,knee,0,-.39,.065);
    legs.push({hip,knee});
    const arm=new THREE.Group();arm.position.set(side*.255,1.43,0);body.add(arm);
    mesh(new THREE.CylinderGeometry(.07,.06,.36,8),kit,arm,0,-.18,0);
    mesh(new THREE.SphereGeometry(.065,8,6),skin,arm,0,-.38,0);arms.push(arm);
  }
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
  const ctx=canvas.getContext('2d');ctx.fillStyle=team?'#2468bd':'#e7a719';
  ctx.beginPath();ctx.arc(32,32,27,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='bold 28px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(number),32,33);
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),depthTest:false}));
  tag.position.y=2.3;tag.scale.set(.65,.65,.65);tag.visible=false;root.add(tag);
  return {root,body,legs,arms,tag};
}

export function initPitch(section,en) {
  const stage=section.querySelector('[data-pitch-stage]');
  const play=section.querySelector('[data-play]'),cameraSelect=section.querySelector('[data-camera]');
  const speed=section.querySelector('[data-speed]'),labels=section.querySelector('[data-labels]');
  const pressure=section.querySelector('[data-pressure]');
  let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,t=0,last=0,visible=true;
  let renderer,scene,camera,players,ball,fallback,ctx;
  let yaw=.77,pitch=.65,distance=65,manual=false,drag=null;
  let lastView={x:0,z:0,d:65,az:.77,el:.65},manualTarget={x:0,z:0};
  const tr=(a,b)=>en?b:a;
  try {
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.setClearColor(0x101c1b);stage.append(renderer.domElement);
    scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(42,1,.1,500);
    lightScene(scene);addField(scene);addStadium(scene);players=[];
    for(let team=0;team<2;team++)for(let n=1;n<=11;n++){
      const p=makePlayer(team,n);players.push(p);scene.add(p.root);
    }
    ball=new THREE.Mesh(new THREE.SphereGeometry(.19,16,12),new THREE.MeshStandardMaterial({color:0xffffff}));
    scene.add(ball);
  } catch(error) {
    if(renderer?.domElement?.parentNode) renderer.domElement.remove();
    renderer=null;fallback=document.createElement('canvas');stage.append(fallback);ctx=fallback.getContext('2d');
    const note=document.createElement('p');note.className='demo-note';note.textContent=tr('Vista 2D de compatibilidad.','Compatibility 2D view.');stage.after(note);
  }
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    if(renderer){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
    else {fallback.width=w*devicePixelRatio;fallback.height=h*devicePixelRatio;}
  }
  new ResizeObserver(resize).observe(stage);resize();
  function setPlay(){play.textContent=playing?tr('Pausar','Pause'):tr('Reproducir','Play');play.setAttribute('aria-pressed',String(playing));}
  setPlay();
  play.onclick=()=>{playing=!playing;setPlay();};
  function resetCamera(){
    manual=false;yaw=.77;pitch=.65;distance=65;cameraSelect.value='action';
  }
  section.querySelector('[data-reset]').onclick=()=>{t=0;resetCamera();};
  cameraSelect.onchange=resetCameraMode;
  function resetCameraMode(){manual=false;yaw=.77;pitch=.65;distance=65;}
  function beginManual(){
    if(manual)return;
    yaw=lastView.az;pitch=lastView.el;distance=lastView.d;
    manualTarget={x:lastView.x,z:lastView.z};manual=true;
  }
  stage.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];stage.setPointerCapture(e.pointerId);});
  stage.addEventListener('pointermove',e=>{
    if(!drag)return;
    beginManual();
    yaw-=(e.clientX-drag[0])*.008;pitch=clamp(pitch+(e.clientY-drag[1])*.006,.14,1.5);
    drag=[e.clientX,e.clientY];manual=true;
  });
  const stop=()=>drag=null;
  stage.addEventListener('pointerup',stop);stage.addEventListener('pointercancel',stop);
  stage.addEventListener('wheel',e=>{e.preventDefault();beginManual();distance=clamp(distance*Math.exp(e.deltaY*.001),12,320);},{passive:false});
  stage.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;
    e.preventDefault();beginManual();
    if(e.key==='ArrowLeft')yaw-=.12;if(e.key==='ArrowRight')yaw+=.12;
    if(e.key==='ArrowUp')pitch=clamp(pitch-.08,.14,1.5);
    if(e.key==='ArrowDown')pitch=clamp(pitch+.08,.14,1.5);
    if(e.key==='+')distance=clamp(distance*.9,12,220);
    if(e.key==='-')distance=clamp(distance*1.1,12,220);
  });
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;last=0;},{rootMargin:'100px'}).observe(stage);
  function draw2d(state) {
    const w=fallback.width,h=fallback.height,scale=Math.min(w/115,h/78),ox=w/2,oy=h/2;
    ctx.fillStyle='#101c1b';ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);
    for(let i=0;i<14;i++){ctx.fillStyle=i%2?'#307f4b':'#287345';ctx.fillRect(-52.5+i*7.5,-34,7.5,68);}
    ctx.strokeStyle='#e6efdc';ctx.lineWidth=.2;ctx.strokeRect(-52.5,-34,105,68);
    ctx.beginPath();ctx.moveTo(0,-34);ctx.lineTo(0,34);ctx.arc(0,0,9.15,0,Math.PI*2);ctx.stroke();
    for(const s of [-1,1]){ctx.strokeRect(s*52.5,-20.16,-s*16.5,40.32);ctx.strokeRect(s*52.5,-9.16,-s*5.5,18.32);}
    for(const p of state.positions){ctx.fillStyle=p.team?'#4c9dff':'#ffc64a';ctx.beginPath();ctx.arc(p.x,p.z,.8,0,7);ctx.fill();
      if(labels.checked){ctx.fillStyle='white';ctx.font='1.5px Arial';ctx.fillText(p.number,p.x+1,p.z);}}
    ctx.fillStyle='white';ctx.beginPath();ctx.arc(state.ball.x,state.ball.z,.5,0,7);ctx.fill();ctx.restore();
  }
  function tick(now) {
    requestAnimationFrame(tick);
    if(!visible||document.hidden){last=0;return;}
    const dt=last?Math.min((now-last)/1000,.05):0;last=now;
    if(playing)t+=dt*Number(speed.value);
    const state=frameState(t,pressure?.value==='press');
    if(!renderer){draw2d(state);return;}
    state.positions.forEach((p,i)=>{
      const obj=players[i],prev=frameStatePrev[i];
      obj.root.position.set(p.x,0,p.z);
      const dx=p.x-prev.x,dz=p.z-prev.z;
      if(Math.abs(dx)+Math.abs(dz)>.0001)obj.root.rotation.y=Math.atan2(dx,dz);
      const stride=Math.sin(t*9+i*1.7);
      obj.legs[0].hip.rotation.x=stride*.68;obj.legs[1].hip.rotation.x=-stride*.68;
      obj.legs[0].knee.rotation.x=-Math.max(0,-stride)*.65;
      obj.legs[1].knee.rotation.x=-Math.max(0,stride)*.65;
      obj.arms[0].rotation.x=-stride*.6;obj.arms[1].rotation.x=stride*.6;
      obj.body.position.y=Math.abs(stride)*.025;obj.tag.visible=labels.checked;
    });
    frameStatePrev=state.positions;
    ball.position.set(state.ball.x,state.ball.y,state.ball.z);
    let target=new THREE.Vector3(manual?manualTarget.x:0,0,manual?manualTarget.z:0),d=distance,el=pitch,az=yaw;
    const fit=Math.max(1,1.35/camera.aspect);
    if(!manual&&cameraSelect.value==='action'){
      target.set(state.ball.x,0,state.ball.z);d=42;el=.62;az=.85;
    }
    if(!manual&&cameraSelect.value==='angle'){d=170*fit;el=.65;az=.77;}
    if(!manual&&cameraSelect.value==='top'){d=155*fit;el=1.54;az=0;}
    if(!manual&&cameraSelect.value==='follow'){target.set(state.ball.x,0,state.ball.z);d=28;el=.65;az=.9;}
    lastView={x:target.x,z:target.z,d,el,az};
    camera.position.set(target.x+Math.sin(az)*Math.cos(el)*d,Math.sin(el)*d+2,target.z+Math.cos(az)*Math.cos(el)*d);
    camera.lookAt(target);renderer.render(scene,camera);
  }
  let frameStatePrev=frameState(0,false).positions;
  requestAnimationFrame(tick);
}
