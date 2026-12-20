import * as THREE from './vendor/three/three.module.min.js';

// A conservative image-space retargeting aid. A single broadcast view cannot
// recover depth, so only modest joint-angle corrections are applied to the
// generic animation. The raw pose overlay remains available for inspection.
const limbs=[
  ['thigh_l','calf_l','foot_l',11,13,15],
  ['thigh_r','calf_r','foot_r',12,14,16],
  ['upperarm_l','lowerarm_l','hand_l',5,7,9],
  ['upperarm_r','lowerarm_r','hand_r',6,8,10]
];
export function poseRig(root){
  return {root,limbs:limbs.map(([a,b,c,i,j,k])=>[
    root.getObjectByName(a),root.getObjectByName(b),root.getObjectByName(c),i,j,k
  ]).filter(([a,b,c])=>a&&b&&c),saved:[]};
}
export function restorePose(rig){
  for(const [bone,q] of rig.saved)bone.quaternion.copy(q);
  rig.saved.length=0;
}
export function applyPose(rig,joints){
  if(!joints)return;
  rig.root.updateWorldMatrix(true,true);
  for(const [a,b,c,i,j,k] of rig.limbs){
    const p=joints[i],q=joints[j],r=joints[k];
    if(!p||!q||!r||Math.min(p[2],q[2],r[2])<6)continue;
    const u2=[p[0]-q[0],p[1]-q[1]],v2=[r[0]-q[0],r[1]-q[1]];
    const denom=Math.hypot(...u2)*Math.hypot(...v2);
    if(denom<16)continue;
    const desired=Math.acos(THREE.MathUtils.clamp((u2[0]*v2[0]+u2[1]*v2[1])/denom,-1,1));
    const center=new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
    const u=new THREE.Vector3().setFromMatrixPosition(a.matrixWorld).sub(center).normalize();
    const v=new THREE.Vector3().setFromMatrixPosition(c.matrixWorld).sub(center).normalize();
    const current=Math.acos(THREE.MathUtils.clamp(u.dot(v),-1,1));
    const axis=new THREE.Vector3().crossVectors(u,v);
    if(axis.lengthSq()<1e-5)continue;
    axis.normalize().applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert());
    const correction=THREE.MathUtils.clamp((desired-current)*.35,-.5,.5);
    rig.saved.push([b,b.quaternion.clone()]);
    b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,correction));
  }
}
