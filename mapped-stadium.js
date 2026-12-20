import * as THREE from './vendor/three/three.module.min.js';

// The footprint and pitch bearing come from OSM. Tier elevations, seating and
// roof details are illustrative because the map does not measure them.
export function addMappedStadium(scene, geometry, length=105, width=68) {
  const group=new THREE.Group();scene.add(group);
  const outline=geometry.outline, n=240;
  const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
  function boundary(angle) {
    const ray=[Math.cos(angle),Math.sin(angle)];
    let distance=Infinity;
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length],edge=[b[0]-a[0],b[1]-a[1]];
      const den=cross(ray,edge);if(Math.abs(den)<1e-8)continue;
      const t=cross(a,edge)/den,u=cross(a,ray)/den;
      if(t>0&&u>=0&&u<=1)distance=Math.min(distance,t);
    }
    return Number.isFinite(distance)?distance:Math.max(length,width)*.65;
  }
  const rays=Array.from({length:n},(_,i)=>{
    const a=2*Math.PI*i/n,c=Math.cos(a),s=Math.sin(a);
    const inner=Math.min((length/2+2)/Math.max(Math.abs(c),1e-6),
                         (width/2+2)/Math.max(Math.abs(s),1e-6));
    return {c,s,inner,outer:Math.max(inner+.5,boundary(a))};
  });
  function point(i,t,y){
    const r=rays[i%n],d=r.inner+(r.outer-r.inner)*t;
    return new THREE.Vector3(r.c*d,y,r.s*d);
  }
  function strip(t1,t2,y1,y2,material){
    const vertices=[],indices=[];
    for(let i=0;i<=n;i++){
      const a=point(i,t1,y1),b=point(i,t2,y2);
      vertices.push(a.x,a.y,a.z,b.x,b.y,b.z);
      if(i<n){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);g.computeVertexNormals();const mesh=new THREE.Mesh(g,material);
    if(material===roof)mesh.name='stadium-roof';group.add(mesh);
  }
  const concrete=new THREE.MeshStandardMaterial({color:0x9ca5a6,roughness:.9,side:THREE.DoubleSide});
  const seat=new THREE.MeshStandardMaterial({color:0x536d78,roughness:.85,side:THREE.DoubleSide});
  const roof=new THREE.MeshStandardMaterial({color:0x657785,metalness:.35,roughness:.55,side:THREE.DoubleSide});
  strip(0,1,-.03,-.03,concrete);
  for(let row=0;row<20;row++){
    const t=row/20, next=(row+1)/20, y=1+row*.43;
    strip(t,next,y,y,row%5===0?concrete:seat);
    strip(next,next,y,y+.43,concrete);
  }
  strip(1,1,0,10.2,concrete);
  strip(.66,1.015,10.4,11.1,roof);
  const count=n*18*4, chairs=new THREE.InstancedMesh(new THREE.BoxGeometry(.48,.16,.44),seat,count);
  const matrix=new THREE.Matrix4(),rotation=new THREE.Quaternion(),scale=new THREE.Vector3(1,1,1);
  let k=0;
  for(let row=0;row<18;row++)for(let i=0;i<n;i++){
    const a=point(i,(row+.6)/20,1.18+row*.43),b=point(i+1,(row+.6)/20,1.18+row*.43);
    const tangent=b.clone().sub(a);
    rotation.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(-tangent.z,tangent.x));
    for(let j=0;j<4;j++){
      const p=a.clone().lerp(b,(j+.5)/4);
      matrix.compose(p,rotation,scale);chairs.setMatrixAt(k++,matrix);
    }
  }
  group.add(chairs);
  const mappedMaterial=new THREE.MeshStandardMaterial({color:0x929fa5,roughness:.82,side:THREE.DoubleSide});
  for(const part of geometry.structures||[]){
    const shape=new THREE.Shape();
    part.outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
    const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{
      depth:part.height-part.bottom,bevelEnabled:false
    }),mappedMaterial);
    mesh.rotation.x=-Math.PI/2;mesh.position.y=part.bottom;
    if(part.bottom>3)mesh.name='stadium-roof';
    group.add(mesh);
  }
  return group;
}
