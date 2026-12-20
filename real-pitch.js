import * as THREE from './vendor/three/three.module.min.js';
import {GLTFLoader} from './vendor/football/GLTFLoader.js';
import {clone} from './vendor/football/SkeletonUtils.js';
import {addField} from './pitch-demo.js';
import {addStadium,lightScene} from './stadium-scene.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export async function initRealPitch(section,en){
  const q=s=>section.querySelector(s),tr=(a,b)=>en?b:a;
  const stage=q('[data-pitch-stage]'),video=q('[data-match-video]'),play=q('[data-play]');
  const timeline=q('[data-timeline]'),clock=q('[data-time]'),cameraSelect=q('[data-camera]');
  const speed=q('[data-speed]'),labels=q('[data-labels]');
  const loading=document.createElement('p');loading.className='pitch-loading';
  loading.textContent=tr('Cargando campo y jugadores 3D…','Loading 3D pitch and players…');stage.append(loading);
  const [gltf,track,footage]=await Promise.all([
    new GLTFLoader().loadAsync(new URL('./vendor/football/player-low.glb',import.meta.url).href),
    fetch(new URL('./content/match-tracking.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Tracking unavailable');return r.json();}),
    fetch(new URL(video.dataset.src,document.baseURI)).then(r=>{if(!r.ok)throw Error('Footage unavailable');return r.blob();})
  ]);
  // A local blob supports precise seeking even on hosts without HTTP range requests.
  video.src=URL.createObjectURL(footage);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.15;
  loading.remove();stage.append(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,500);
  lightScene(scene);addField(scene);addStadium(scene);
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.115,20,16),
    new THREE.MeshStandardMaterial({color:0xffffff,roughness:.65}));scene.add(ball);
  const shadowMat=new THREE.MeshBasicMaterial({color:0x18251a,transparent:true,opacity:.27,depthWrite:false});
  const shadowGeo=new THREE.CircleGeometry(1,20);shadowGeo.rotateX(-Math.PI/2);
  const templates=[0,1].map(team=>{
    const root=clone(gltf.scene),mats=new Map();
    root.traverse(o=>{
      if(!o.isMesh)return;
      const original=o.material;
      if(!mats.has(original)){
        const mat=original.clone(),name=original.name;
        const colors=team?{kit_shirt:0xe9e9df,kit_collar:0x777e81,kit_shorts:0x262b30,socks_solid:0xe6e5dc}:
          {kit_shirt:0xc72830,kit_collar:0x81171c,kit_shorts:0xc72830,socks_solid:0xb9222b};
        if(name in colors){mat.map=null;mat.color.setHex(colors[name]);}
        mats.set(original,mat);
      }
      o.material=mats.get(original);o.frustumCulled=false;
    });
    return root;
  });
  const clips=Object.fromEntries(gltf.animations.map(c=>[c.name,c]));
  const samples=track.frames.map(([t,players,ball])=>({t,players:new Map(players.map(p=>[p[0],p])),ball}));
  const pool=[],active=new Map();
  function makeActor(team,id){
    let actor=pool.find(a=>!a.used&&a.team===team);
    if(!actor){
      const root=clone(templates[team]),group=new THREE.Group();group.add(root);
      const shadow=new THREE.Mesh(shadowGeo,shadowMat);shadow.scale.set(.32,1,.54);shadow.position.y=.065;group.add(shadow);
      const mixer=new THREE.AnimationMixer(root),actions={};
      for(const name of ['idle','jog','sprint'])if(clips[name])actions[name]=mixer.clipAction(clips[name]);
      const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
      const texture=new THREE.CanvasTexture(canvas),tag=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false}));
      tag.position.y=2.2;tag.scale.set(.62,.62,.62);group.add(tag);
      actor={root,group,mixer,actions,tag,canvas,texture,team,used:false,mode:''};
      pool.push(actor);scene.add(group);
    }
    actor.used=true;actor.group.visible=true;actor.id=id;
    const ctx=actor.canvas.getContext('2d');ctx.clearRect(0,0,64,64);
    ctx.fillStyle=team?'#313c4b':'#aa252d';ctx.beginPath();ctx.arc(32,32,28,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff';ctx.font='bold 22px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(id),32,33);
    actor.texture.needsUpdate=true;return actor;
  }
  function setAction(a,name){
    if(a.mode===name)return;
    const next=a.actions[name]||a.actions.jog,old=a.actions[a.mode];
    if(!next)return;
    next.reset().play();if(old&&old!==next)old.crossFadeTo(next,.18,false);
    a.mode=name;
  }
  function updateActors(t,dt){
    const index=clamp(Math.floor(t*track.fps),0,samples.length-1);
    const a=samples[index],b=samples[Math.min(index+1,samples.length-1)],f=clamp((t-a.t)*track.fps,0,1);
    for(const [id,actor] of active){
      if(!a.players.has(id)){actor.used=false;actor.group.visible=false;active.delete(id);}
    }
    for(const [id,p] of a.players){
      const next=b.players.get(id)||p;
      let actor=active.get(id);
      if(actor&&actor.team!==p[1]){actor.used=false;actor.group.visible=false;active.delete(id);actor=null;}
      if(!actor){actor=makeActor(p[1],id);active.set(id,actor);}
      const x=p[2]+(next[2]-p[2])*f,z=p[3]+(next[3]-p[3])*f;
      const dx=next[2]-p[2],dz=next[3]-p[3],velocity=Math.hypot(dx,dz)*track.fps;
      actor.group.position.set(x,0,z);
      if(velocity>.25)actor.group.rotation.y=Math.atan2(dx,dz);
      actor.tag.visible=labels.checked;
      setAction(actor,velocity>4.5?'sprint':velocity>.5?'jog':'idle');
      actor.mixer.update(dt);
    }
    if(a.ball){
      const next=b.ball||a.ball;ball.visible=true;
      ball.position.set(a.ball[0]+(next[0]-a.ball[0])*f,Math.max(.115,a.ball[2]+(next[2]-a.ball[2])*f),
        a.ball[1]+(next[1]-a.ball[1])*f);
    }else ball.visible=false;
  }
  let az=.8,el=.72,distance=62,manual=false,drag=null,manualTarget=new THREE.Vector3(),last=0,visible=true;
  let target=new THREE.Vector3(),lastTarget=new THREE.Vector3();
  function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  new ResizeObserver(resize).observe(stage);resize();
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;last=0;},{rootMargin:'100px'}).observe(stage);
  function syncPlay(){play.textContent=video.paused?tr('Reproducir','Play'):tr('Pausar','Pause');
    play.setAttribute('aria-pressed',String(!video.paused));}
  video.addEventListener('play',syncPlay);video.addEventListener('pause',syncPlay);
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  video.addEventListener('ended',()=>{video.currentTime=1.5;if(!reducedMotion)video.play().catch(syncPlay);else syncPlay();});
  play.onclick=()=>{if(video.paused)video.play().catch(syncPlay);else video.pause();};
  timeline.oninput=()=>{video.currentTime=+timeline.value;};
  speed.onchange=()=>{video.playbackRate=+speed.value;};
  section.querySelector('[data-reset]').onclick=()=>{video.currentTime=1.5;manual=false;cameraSelect.value='action';az=.8;el=.72;distance=62;};
  cameraSelect.onchange=()=>{manual=false;};
  function begin(){if(!manual){manualTarget.copy(lastTarget);manual=true;}}
  stage.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];stage.setPointerCapture(e.pointerId);});
  stage.addEventListener('pointermove',e=>{if(!drag)return;begin();az-=(e.clientX-drag[0])*.008;
    el=clamp(el+(e.clientY-drag[1])*.006,.12,1.53);drag=[e.clientX,e.clientY];});
  const stop=()=>drag=null;stage.addEventListener('pointerup',stop);stage.addEventListener('pointercancel',stop);
  stage.addEventListener('wheel',e=>{e.preventDefault();begin();distance=clamp(distance*Math.exp(e.deltaY*.001),12,260);},{passive:false});
  stage.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();begin();
    if(e.key==='ArrowLeft')az-=.12;if(e.key==='ArrowRight')az+=.12;
    if(e.key==='ArrowUp')el=clamp(el-.08,.12,1.53);if(e.key==='ArrowDown')el=clamp(el+.08,.12,1.53);
    if(e.key==='+')distance=clamp(distance*.9,12,260);if(e.key==='-')distance=clamp(distance*1.1,12,260);
  });
  let lastRender=0;
  function tick(now){
    requestAnimationFrame(tick);
    if(!visible||document.hidden){last=0;return;}
    if(now-lastRender<32)return;lastRender=now;
    const dt=last?Math.min((now-last)/1000,.05):0;last=now;
    const t=clamp(video.readyState<2?1.5:video.currentTime,0,19.9);
    timeline.value=t;clock.textContent=t.toFixed(1)+' s';updateActors(t,video.paused?0:dt*video.playbackRate);
    if(!manual){
      if(cameraSelect.value==='top'){target.set(0,0,0);distance=160;az=0;el=1.54;}
      else if(cameraSelect.value==='angle'){target.set(0,0,0);distance=170;az=.75;el=.65;}
      else {
        const focus=ball.visible?ball.position:new THREE.Vector3();
        const follow=cameraSelect.value==='follow';
        const focusWeight=follow ? .8 : .35;
        target.set(focus.x*focusWeight,0,focus.z*focusWeight);distance=follow?22:62;az=.8;el=follow ? .57 : .72;
      }
    }else target.copy(manualTarget);
    lastTarget.copy(target);
    camera.position.set(target.x+Math.sin(az)*Math.cos(el)*distance,Math.sin(el)*distance+2,
      target.z+Math.cos(az)*Math.cos(el)*distance);camera.lookAt(target);renderer.render(scene,camera);
  }
  syncPlay();requestAnimationFrame(tick);
  const start=()=>{video.currentTime=1.5;if(!reducedMotion)video.play().catch(syncPlay);};
  if(video.readyState>=1)start();else video.addEventListener('loadedmetadata',start,{once:true});
}
