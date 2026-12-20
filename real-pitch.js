import * as THREE from './vendor/three/three.module.min.js';
import {GLTFLoader} from './vendor/football/GLTFLoader.js';
import {clone} from './vendor/football/SkeletonUtils.js';
import {addField} from './pitch-demo.js';
import {addStadium,lightScene} from './stadium-scene.js';
import {createTrackingCamera,setupViewerFocus} from './tracking-camera.js';
import {addMappedStadium} from './mapped-stadium.js';
import {poseRig,restorePose,applyPose} from './pose-retarget.js';
import {selectedSequence} from './processed-config.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export async function initRealPitch(section,en){
  const q=s=>section.querySelector(s),tr=(a,b)=>en?b:a;
  const sequence=await selectedSequence(),original=sequence.id==='jaen-zaragoza';
  const asset=path=>new URL(path,import.meta.url);
  const stage=q('[data-pitch-stage]'),video=q('[data-match-video]'),play=q('[data-play]');
  const timeline=q('[data-timeline]'),clock=q('[data-time]'),cameraSelect=q('[data-camera]');
  const speed=q('[data-speed]'),labels=q('[data-labels]');
  const loading=document.createElement('p');loading.className='pitch-loading';
  loading.textContent=tr('Cargando campo y jugadores 3D…','Loading 3D pitch and players…');stage.append(loading);
  const [gltf,track,footage,calibration,stadiums,poses]=await Promise.all([
    new GLTFLoader().loadAsync(new URL('./vendor/football/player-low.glb',import.meta.url).href),
    fetch(asset(sequence.track)).then(r=>{if(!r.ok)throw Error('Tracking unavailable');return r.json();}),
    fetch(asset(sequence.video)).then(r=>{if(!r.ok)throw Error('Footage unavailable');return r.blob();}),
    fetch(asset(sequence.camera)).then(r=>{if(!r.ok)throw Error('Camera calibration unavailable');return r.json();}),
    fetch(new URL('./content/match-stadiums.json',import.meta.url)).then(r=>r.json()).catch(()=>({})),
    original?fetch(new URL('./content/match-pose.json',import.meta.url)).then(r=>r.json()).catch(()=>null):Promise.resolve(null)
  ]);
  // A local blob supports precise seeking even on hosts without HTTP range requests.
  video.src=URL.createObjectURL(footage);
  if(!original){video.removeAttribute('poster');video.setAttribute('aria-label',sequence.label);}
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.15;
  loading.remove();stage.append(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,500);
  lightScene(scene);
  const field=new THREE.Group();scene.add(field);addField(field);
  if(!original)field.scale.set(sequence.dimensions[0]/105,1,sequence.dimensions[1]/68);
  const beforeStadium=new Set(scene.children);
  const mapped=original&&stadiums['Nuevo Estadio Municipal de La Victoria'];
  if(mapped)addMappedStadium(scene,mapped);else if(original)addStadium(scene);
  const stadiumMaterials=new Set();
  for(const object of scene.children)if(!beforeStadium.has(object))object.traverse(o=>{
    if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])stadiumMaterials.add(m);
  });
  // The reconstructed broadcast rig sits above the near stand. Cut away that
  // stand in the broadcast view so its geometry cannot block the pitch.
  const nearStandCut=new THREE.Plane(new THREE.Vector3(0,0,-1),34);
  renderer.localClippingEnabled=true;
  let stadiumCut=false;
  function updateStadiumCut(enabled){
    if(stadiumCut===enabled)return;
    stadiumCut=enabled;
    for(const m of stadiumMaterials){m.clippingPlanes=enabled?[nearStandCut]:null;m.needsUpdate=true;}
  }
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
      actor={root,group,mixer,actions,tag,canvas,texture,team,rig:poseRig(root),used:false,mode:''};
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
  let currentPlayers=new Map();
  function updateActors(t,dt){
    const index=clamp(Math.floor(t*track.fps),0,samples.length-1);
    const a=samples[index],b=samples[Math.min(index+1,samples.length-1)],f=clamp((t-a.t)*track.fps,0,1);
    currentPlayers=a.players;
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
      restorePose(actor.rig);actor.mixer.update(dt);
      if(section.dataset.poseDriven==='true'&&poses){
        const frame=poses.frames[Math.min(poses.frames.length-1,Math.floor(t*poses.fps))];
        const joints=frame?.[1].find(([key])=>key==='v'+id)?.[1];
        applyPose(actor.rig,joints);
      }
    }
    if(a.ball){
      const next=b.ball||a.ball;ball.visible=true;
      ball.position.set(a.ball[0]+(next[0]-a.ball[0])*f,Math.max(.115,a.ball[2]+(next[2]-a.ball[2])*f),
        a.ball[1]+(next[1]-a.ball[1])*f);
    }else ball.visible=false;
  }
  let last=0,visible=true;
  const controller=createTrackingCamera({section,stage,camera,calibration,
    getPlayers:()=>currentPlayers,getBall:()=>ball.visible?ball.position:null});
  setupViewerFocus(section);
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    const broadcast=controller.mode==='broadcast',aspect=16/9;
    const width=broadcast?Math.min(w,h*aspect):w,height=broadcast?width/aspect:h;
    renderer.setSize(Math.round(width),Math.round(height),false);
    renderer.domElement.style.width=width+'px';renderer.domElement.style.height=height+'px';
    camera.aspect=width/height;camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);section.addEventListener('tracking-resize',resize);resize();
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;last=0;},{rootMargin:'100px'}).observe(stage);
  function syncPlay(){play.textContent=video.paused?tr('Reproducir','Play'):tr('Pausar','Pause');
    play.setAttribute('aria-pressed',String(!video.paused));}
  video.addEventListener('play',syncPlay);video.addEventListener('pause',syncPlay);
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  video.addEventListener('ended',()=>{video.currentTime=1.5;if(!reducedMotion)video.play().catch(syncPlay);else syncPlay();});
  play.onclick=()=>{if(video.paused)video.play().catch(syncPlay);else video.pause();};
  timeline.oninput=()=>{video.currentTime=+timeline.value;};
  speed.onchange=()=>{video.playbackRate=+speed.value;};
  section.querySelector('[data-reset]').onclick=()=>{video.currentTime=1.5;controller.reset();};
  let lastRender=0;
  function tick(now){
    requestAnimationFrame(tick);
    if(!visible||document.hidden){last=0;return;}
    if(now-lastRender<32)return;lastRender=now;
    const dt=last?Math.min((now-last)/1000,.05):0;last=now;
    const t=clamp(video.readyState<2?1.5:video.currentTime,0,19.9);
    timeline.value=t;clock.textContent=t.toFixed(1)+' s';updateActors(t,video.paused?0:dt*video.playbackRate);
    controller.update(t,dt);
    updateStadiumCut(controller.mode==='broadcast'||(controller.mode==='free'&&
      camera.position.z>34&&camera.position.y<24&&Math.abs(camera.position.x)<70));
    renderer.render(scene,camera);
    if(stage.dataset.renderedMode!==controller.mode)stage.dataset.renderedMode=controller.mode;
    if(stage.dataset.rendered!==String(renderer.info.render.triangles))stage.dataset.rendered=String(renderer.info.render.triangles);
  }
  syncPlay();requestAnimationFrame(tick);
  const start=()=>{video.currentTime=1.5;if(!reducedMotion)video.play().catch(syncPlay);};
  if(video.readyState>=1)start();else video.addEventListener('loadedmetadata',start,{once:true});
}
