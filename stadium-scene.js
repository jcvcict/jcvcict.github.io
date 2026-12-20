import * as THREE from './vendor/three/three.module.min.js';

// Seeded textures and stadium geometry keep the scene independent of external services.
function random(seed=84){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
export function grassTexture(){
  const c=document.createElement('canvas');c.width=c.height=512;
  const ctx=c.getContext('2d'),rng=random();
  ctx.fillStyle='#477c39';ctx.fillRect(0,0,512,512);
  for(let i=0;i<105000;i++){
    const x=rng()*512,y=rng()*512,v=Math.floor(rng()*55);
    ctx.strokeStyle='rgb('+(40+v)+','+(83+v)+','+(30+Math.floor(v*.65))+')';
    ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rng()-.5)*2,y-1-rng()*3);ctx.stroke();
  }
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=8;return texture;
}
export function addStadium(scene){
  const rng=random(33),n=320;
  // Sample the perimeter by distance so seats are evenly spaced on straight stands.
  function point(i,offset,y){
    const a=59+offset,b=40+offset,r=12+offset,h=2*(a-r),v=2*(b-r),arc=Math.PI*r/2;
    const lengths=[h,arc,v,arc,h,arc,v,arc];
    let d=((i/n)%1+1)%1*lengths.reduce((s,x)=>s+x,0),part=0;
    while(part<7&&d>lengths[part]){d-=lengths[part];part++;}
    let x,z;
    if(part===0){x=-a+r+d;z=-b;}
    else if(part===2){x=a;z=-b+r+d;}
    else if(part===4){x=a-r-d;z=b;}
    else if(part===6){x=-a;z=b-r-d;}
    else {
      const corner=(part-1)/2,angle=-Math.PI/2+corner*Math.PI/2+d/r;
      const cx=corner<2?a-r:-a+r,cz=corner===0||corner===3?-b+r:b-r;
      x=cx+Math.cos(angle)*r;z=cz+Math.sin(angle)*r;
    }
    return new THREE.Vector3(x,y,z);
  }
  function band(inner,outer,y1,y2,material){
    const pos=[],indices=[];
    for(let i=0;i<=n;i++){
      const a=point(i,inner,y1),b=point(i,outer,y2);
      pos.push(a.x,a.y,a.z,b.x,b.y,b.z);
      if(i<n){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setIndex(indices);g.computeVertexNormals();scene.add(new THREE.Mesh(g,material));
  }
  const concrete=new THREE.MeshStandardMaterial({color:0x626c70,roughness:.93,side:THREE.DoubleSide});
  const dark=new THREE.MeshStandardMaterial({color:0x26343e,roughness:.8,side:THREE.DoubleSide});
  const roof=new THREE.MeshStandardMaterial({color:0x9caab2,metalness:.45,roughness:.48,side:THREE.DoubleSide});
  band(-1,1,0,1.1,dark);
  const seatsSurface=new THREE.MeshStandardMaterial({color:0x753038,roughness:.95,side:THREE.DoubleSide});
  for(let r=0;r<17;r++)band(r*.68+1,(r+1)*.68+1,1.1+r*.43,1.1+(r+1)*.43,seatsSurface);
  band(12.6,14,8.4,8.4,dark);
  for(let r=0;r<13;r++)band(14+r*.7,14+(r+1)*.7,9+r*.49,9+(r+1)*.49,seatsSurface);
  band(23.1,24.5,15.4,17,dark);band(13,25,18.5,19.5,roof);
  // Seat backs and spectators are instanced for a manageable draw count.
  const count=n*30,seat=new THREE.InstancedMesh(new THREE.BoxGeometry(.52,.38,.45),
    new THREE.MeshStandardMaterial({roughness:.86}),count);
  const crowd=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.18,.28,2,5),
    new THREE.MeshStandardMaterial({roughness:.9}),count);
  const palette=[0x8d2327,0xa83235,0xc3b9a2,0x35485b,0x737c84,0x283642];
  const matrix=new THREE.Matrix4(),quat=new THREE.Quaternion(),scale=new THREE.Vector3(1,1,1);
  let k=0,c=0;
  for(let r=0;r<30;r++)for(let i=0;i<n;i++){
    const upper=r>=17,rr=upper?r-17:r,off=upper?14+rr*.7:1+rr*.68;
    const y=upper?9+rr*.49:1.1+rr*.43;
    const p=point(i+.5,off+.35,y+.18);
    const tangent=point(i+.6,off,y).sub(point(i+.4,off,y));
    quat.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(-tangent.z,tangent.x));
    matrix.compose(p,quat,scale);seat.setMatrixAt(k,matrix);
    seat.setColorAt(k++,new THREE.Color(r%3===0?0x832329:0x9d3035));
    if(rng()<.72){
      p.y+=.32;matrix.compose(p,quat,scale);crowd.setMatrixAt(c,matrix);
      crowd.setColorAt(c++,new THREE.Color(palette[Math.floor(rng()*palette.length)]));
    }
  }
  crowd.count=c;seat.instanceMatrix.needsUpdate=crowd.instanceMatrix.needsUpdate=true;
  scene.add(seat,crowd);
  const steel=new THREE.MeshStandardMaterial({color:0x677780,metalness:.55,roughness:.5});
  const lights=new THREE.MeshBasicMaterial({color:0xfff1d0});
  const poleGeo=new THREE.CylinderGeometry(.13,.2,5,6);
  const lampGeo=new THREE.BoxGeometry(1.2,.3,.45);
  for(let i=0;i<n;i+=4){
    const p=point(i,24,17);
    const pole=new THREE.Mesh(poleGeo,steel);pole.position.copy(p);pole.position.y=19;scene.add(pole);
    const lamp=new THREE.Mesh(lampGeo,lights);lamp.position.copy(p);lamp.position.y=21.4;scene.add(lamp);
  }
}
export function lightScene(scene){
  scene.background=new THREE.Color(0x9fbacd);scene.fog=new THREE.Fog(0x9fbacd,130,320);
  scene.add(new THREE.HemisphereLight(0xd9edff,0x68705b,2.1));
  const sun=new THREE.DirectionalLight(0xffefd7,2.4);sun.position.set(45,90,35);scene.add(sun);
}
