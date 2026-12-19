import {Vector3 as V,Quaternion as Q,MathUtils} from './three.module.min.js'
const pos=o=>o.getWorldPosition(new V())
function direct(bone,from,to){
 const parent=bone.parent.getWorldQuaternion(new Q())
 const delta=new Q().setFromUnitVectors(from.normalize(),to.normalize())
 bone.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent))
 bone.updateMatrixWorld(true)
}
// Two-link arm solver. Both targets are relative to the weapon, even during recoil.
function arm(body,side,sign){
 const bone=n=>body.getObjectByName('mott_var01'+side+n)
 const upper=bone('Arm'),lower=bone('ForeArm'),hand=bone('Hand')
 const a=pos(upper).distanceTo(pos(lower)),b=pos(lower).distanceTo(pos(hand))
 const rest=[upper,lower,hand].map(o=>o.quaternion.clone())
 const palm=new V(sign*.08,-.1,.025).applyQuaternion(hand.getWorldQuaternion(new Q()).invert())
 return (root,target,finger)=>{
  ;[upper,lower,hand].forEach((o,i)=>o.quaternion.copy(rest[i]))
  upper.updateMatrixWorld(true)
  const start=pos(upper),axis=target.sub(start)
  const d=MathUtils.clamp(axis.length(),Math.abs(a-b)+.001,a+b-.001)
  axis.normalize()
  const pole=new V(sign*.65,-1,-.38).applyQuaternion(root.quaternion)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const along=(a*a-b*b+d*d)/(2*d)
  const elbow=axis.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
  direct(upper,pos(lower).sub(start),elbow)
  direct(lower,pos(hand).sub(pos(lower)),axis.multiplyScalar(d).add(start).sub(pos(lower)))
  direct(hand,palm.clone().applyQuaternion(hand.getWorldQuaternion(new Q())),finger)
 }
}
export function hold(root,body,gun,rifle,flash){
 const right=arm(body,'Right',-1),left=arm(body,'Left',1)
 const shoulder=body.getObjectByName('mott_var01RightArm')
 const length=[.91,.94,.62,1.01,1.18,.32][gun]
 const offset=[.19,.22,.09,.22,.29,.1][gun]
 const mount=rifle.parent
 rifle.rotation.y=[0,5].includes(gun)?0:Math.PI
 rifle.position.set(0,-.045,offset)
 flash.position.set(0,0,length*.5+offset)
 let dip=0,tilt=0
 return (name,dt,v)=>{
  root.updateMatrixWorld(true)
  const run=name==='Run',reload=v.re>0?Math.sin(Math.PI*v.re/1.6):0
  const kick=Math.max(0,1-(v.cdMax-v.cd)/.115)||0
  dip=MathUtils.damp(dip,(run?.24:name==='Idle'?.33:0)+reload*.56+(v.j||0)*.17,14,dt)
  tilt=MathUtils.damp(tilt,(v.pitch||0)+kick*.08-dip,18,dt)
  const origin=root.worldToLocal(pos(shoulder))
  mount.rotation.set(-tilt,dip*.88,-reload*.56,'YXZ')
  mount.position.copy(origin).add(new V(.052,-.08-.14*dip,.01))
  mount.translateZ(.235-kick*.038)
  mount.updateMatrixWorld(true)
  const point=(x,y,z)=>mount.localToWorld(new V(x,y,z))
  const grip=(solve,wrist,palm)=>solve(root,wrist,palm.sub(wrist))
  grip(right,point(-.04,-.084,-.116),point(-.01,-.058,-.02))
  const reach=gun===5?.035:.18
  grip(left,point(.10,-.086,reach-.035-reload*.11),point(.022,-.03,reach+.035-reload*.11))
 }
}
