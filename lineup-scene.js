import * as THREE from './vendor/three/three.module.min.js';
import {GLTFLoader} from './vendor/football/GLTFLoader.js';
import {clone} from './vendor/football/SkeletonUtils.js';
import {addField} from './pitch-demo.js';
import {lightScene} from './stadium-scene.js';
import {addMappedStadium} from './mapped-stadium.js';

let modelPromise;
const model=()=>modelPromise ||= new GLTFLoader().loadAsync(new URL('./vendor/football/player-low.glb',import.meta.url).href);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const clubKits=[
  [/barcelona/i,[0x234791,0xa62440]],[/real madrid/i,[0xf1f0e9,0x353c59]],
  [/atl[eé]tico/i,[0xc92336,0xf2eee6]],[/athletic/i,[0xc92336,0xf2eee6]],
  [/betis/i,[0x248655,0xf2eee6]],[/sevilla/i,[0xf1f0e9,0xb52c35]],
  [/real sociedad/i,[0x2454a0,0xf2eee6]]
];
function kit(name,side){
  return clubKits.find(([pattern])=>pattern.test(name))?.[1]||[[0xc42e3a,0x84212b],[0xe9e9df,0x69717d]][side];
}

export function lineupPositions(team,side,length,width){
  const players=team.starters.slice(0,11), rows=(String(team.formation||'').match(/\d+/g)||[]).map(Number);
  if(rows.reduce((a,b)=>a+b,0)!==players.length-1)rows.splice(0,rows.length,...(players.length===11?[4,4,2]:[players.length-1]));
  const direction=side?-1:1, result=[];
  if(!players.length)return result;
  result.push({player:players[0],x:-direction*(length/2-5),z:0});
  let index=1;
  rows.forEach((count,row)=>{
    for(let j=0;j<count&&index<players.length;j++,index++){
      const x=direction*(-length/2+length*(.23+.62*(row+1)/(rows.length+1)));
      const z=direction*((j+1)/(count+1)-.5)*width*.9;
      result.push({player:players[index],x,z});
    }
  });
  return result;
}

export async function createLineupScene(host,match,geometry,onPlayer){
  const gltf=await model();
  if(!host.isConnected)return ()=>{};
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  host.append(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,600);
  lightScene(scene);
  const [length,width]=match.dimensions||[105,68];
  const field=new THREE.Group();field.scale.set(length/105,1,width/68);scene.add(field);addField(field);
  const stadium=geometry?addMappedStadium(scene,geometry,length,width):null;
  const actors=[],mixers=[],pickables=[],tags=[];
  const kitColors=match.teams.map((team,side)=>kit(team.name,side));
  match.teams.forEach((team,side)=>{
    for(const entry of lineupPositions(team,side,length,width)){
      const root=clone(gltf.scene),materials=new Map(),group=new THREE.Group();
      root.traverse(o=>{
        if(!o.isMesh)return;
        const old=o.material;
        if(!materials.has(old)){
          const m=old.clone(),color=({kit_shirt:kitColors[side][0],kit_collar:kitColors[side][1],
            kit_shorts:side?0x273342:kitColors[side][0],socks_solid:kitColors[side][0]})[m.name];
          if(color!==undefined){m.map=null;m.color.setHex(color);}
          materials.set(old,m);
        }
        o.material=materials.get(old);o.frustumCulled=false;o.userData.player=entry.player;pickables.push(o);
      });
      group.add(root);group.position.set(entry.x,0,entry.z);
      group.rotation.y=side?-Math.PI/2:Math.PI/2;
      if(entry.player.height>=150&&entry.player.height<=210)group.scale.setScalar(entry.player.height/180);
      scene.add(group);
      const label=document.createElement('canvas');label.width=256;label.height=64;
      const ctx=label.getContext('2d');ctx.fillStyle='#12211bea';ctx.fillRect(0,0,256,64);
      ctx.fillStyle='#eaf3e9';ctx.font='bold 23px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText((entry.player.number??'')+' '+entry.player.name,128,32,244);
      const texture=new THREE.CanvasTexture(label);texture.colorSpace=THREE.SRGBColorSpace;
      const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false}));
      tag.position.y=2.25;tag.scale.set(1.7,.425,1);tag.visible=false;group.add(tag);tags.push({tag,name:entry.player.name,texture});
      const mixer=new THREE.AnimationMixer(root),idle=gltf.animations.find(a=>a.name==='idle');
      if(idle)mixer.clipAction(idle).play();mixers.push(mixer);actors.push({group,player:entry.player});
    }
  });
  const presets={wide:[125,.95,.8],tactical:[130,1.5,0],sideline:[90,.38,1.57],goal:[75,.35,0]};
  let radius=125,phi=.95,theta=.8,target=new THREE.Vector3(),drag=null,mode='wide',raf=0,dead=false;
  const keys=new Set(),raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  function preset(name){mode=name;[radius,phi,theta]=presets[name];target.set(0,0,0);}
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  stadium?.traverse(o=>{if(o.name==='stadium-roof')o.visible=false;});
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  const visibility=new IntersectionObserver(es=>{visible=es[0].isIntersecting;});let visible=true;visibility.observe(host);
  const down=e=>{drag={x:e.clientX,y:e.clientY,moved:false};renderer.domElement.setPointerCapture(e.pointerId);};
  const move=e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.abs(dx)+Math.abs(dy)>1)drag.moved=true;
    theta-=dx*.006;phi=clamp(phi+dy*.006,.15,1.53);drag.x=e.clientX;drag.y=e.clientY;
  };
  const up=e=>{
    if(drag&&!drag.moved){
      const r=renderer.domElement.getBoundingClientRect();
      pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
      raycaster.setFromCamera(pointer,camera);
      const hit=raycaster.intersectObjects(pickables,false)[0];if(hit)onPlayer(hit.object.userData.player);
    }
    drag=null;
  };
  const wheel=e=>{e.preventDefault();radius=clamp(radius*Math.exp(e.deltaY*.001),8,260);};
  const keydown=e=>{if(['w','a','s','d','q','e'].includes(e.key.toLowerCase())){keys.add(e.key.toLowerCase());e.preventDefault();}};
  const keyup=e=>keys.delete(e.key.toLowerCase()),blur=()=>keys.clear();
  host.tabIndex=0;
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('wheel',wheel,{passive:false});
  host.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
  let last=0;
  function tick(now){
    if(dead)return;raf=requestAnimationFrame(tick);
    if(!visible||document.hidden){last=0;return;}
    const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
    const step=dt*radius*.35,forward=new THREE.Vector3(-Math.sin(theta),0,-Math.cos(theta));
    const right=new THREE.Vector3(Math.cos(theta),0,-Math.sin(theta));
    target.addScaledVector(forward,((keys.has('w')?1:0)-(keys.has('s')?1:0))*step);
    target.addScaledVector(right,((keys.has('d')?1:0)-(keys.has('a')?1:0))*step);
    target.y=clamp(target.y+((keys.has('e')?1:0)-(keys.has('q')?1:0))*step,0,50);
    camera.position.set(target.x+radius*Math.cos(phi)*Math.sin(theta),target.y+radius*Math.sin(phi),
      target.z+radius*Math.cos(phi)*Math.cos(theta));camera.lookAt(target);
    mixers.forEach(m=>m.update(dt));renderer.render(scene,camera);
  }
  raf=requestAnimationFrame(tick);
  return {
    preset,roof:show=>stadium?.traverse(o=>{if(o.name==='stadium-roof')o.visible=show;}),
    labels:show=>tags.forEach(t=>{t.tag.visible=show;}),
    focus:name=>{
      const actor=actors.find(a=>a.player.name===name);if(!actor)return;
      target.copy(actor.group.position);target.y=1.1;radius=8;phi=.32;theta=.7;mode='focus';
      tags.forEach(t=>{t.tag.visible=t.name===name;});
      host.scrollIntoView({block:'nearest',behavior:'smooth'});
    },
    destroy(){
      dead=true;cancelAnimationFrame(raf);observer.disconnect();visibility.disconnect();
      window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);
      host.removeEventListener('keydown',keydown);mixers.forEach(m=>m.stopAllAction());
      const geos=new Set(),mats=new Set();
      scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);});
      tags.forEach(t=>t.texture.dispose());
      geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());renderer.dispose();canvas.remove();
    }
  };
}
