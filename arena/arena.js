import {settings,layout} from './layout.js'
import {hold} from './pose.js'
import * as T from './three.module.min.js'
import {GLTFLoader,clone} from './load.js'
const $=s=>document.getElementById(s), V=T.Vector3, scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.04,350),renderer=new T.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true})
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,1.35,1650/innerWidth));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize()
const sun=new T.DirectionalLight(0xffe8cd,2.15),rim=new T.DirectionalLight(0x76dfff,2.8)
sun.position.set(4,8,4);rim.position.set(-3,2,-3);scene.add(sun,rim,new T.HemisphereLight(0xfffaff,0x898097,1.85))
import {atmosphere} from './sky.js'
const sky=atmosphere(scene),loader=new GLTFLoader()
const hdSize=[2415396,1337344,2438276,3439688,5811556,13478180,12502952]
const smoothSize=[676192,630168,1226740,707328,1273440,3115152,4029104]
let hd=localStorage.getItem('brg.visual')!=='smooth'
function quality(){
 $('quality').textContent=hd?'HD':'SMOOTH';$('quality').title='Switch HD or Smooth map textures'
}
quality()
$('quality').onclick=()=>{hd=!hd;quality();localStorage.setItem('brg.visual',hd?'hd':'smooth')}
function progress(map,n,task){
 const val=Math.round(n)
 $(map?'bar':'progress').value=val;$(map?'pct':'percent').textContent=val+'%'
 $(map?'task':'load').textContent=task
}
const delay=ms=>new Promise(r=>setTimeout(r,ms))
async function art(src){const image=new Image();image.src='assets/'+src+'.webp';await image.decode()}

async function glb(key,report=()=>{}){
 const full=typeof key==='number'&&hd
 const size=full?hdSize[key]:({crew:2655416,guns:1915248})[key]||smoothSize[key]
 const n=Math.ceil(size/750000),pieces=Array(n)
 let next=0,total=0
 async function read(){
  while(next<n){
   const i=next++,part=String(i).padStart(2,'0')
   const url=full?'hd/'+key+'.'+part:'assets/'+key+'.glb'+(n===1?'':'.'+part)
   let r=await fetch(url)
   if(!r.ok)throw Error('Missing asset '+url)
   pieces[i]=await r.arrayBuffer();total+=pieces[i].byteLength
   report(Math.min(1,total/size))
  }
 }
 await Promise.all(Array.from({length:Math.min(5,n)},read))
 return loader.parseAsync(await new Blob(pieces).arrayBuffer(),'')
}
export const maps=['Labyrinth','Frostline','Old Town','Crossroads','Canal Ward','Château','Ark Harbor']
export const guns=[['M4A1',30,24,.104,65],['SCAR-H',24,32,.15,70],['MP5',36,18,.074,38],['M1014',7,81,.64,15],['SVD',10,73,.58,100],['Desert Eagle',8,51,.32,48]]
let crew,weapons,hero,display,arena,nav,units=[],state=null,net,local=0,round=-1,loading=false,t=0,prev=0,sendAt=0,show=true,zoom=false,audio,muted=false,finished=false,token=0
export function mute(m){muted=m}
function sound(freq,dur=.09){
 if(muted||!window.AudioContext)return
 audio??=new AudioContext()
 const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
 osc.type='triangle';osc.frequency.value=freq;osc.frequency.exponentialRampToValueAtTime(freq*.18,now+dur)
 gain.gain.value=.24;gain.gain.exponentialRampToValueAtTime(.001,now+dur)
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(now+dur)
}
function mesh(geo,color){return new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.58}))}
function model(skin,gun,team){
 const root=new T.Group(),body=clone(crew.scene),mix=new T.AnimationMixer(body),actions={}
 body.getObjectByName('Ranger').visible=skin===1
 body.getObjectByName('Vanguard').visible=skin!==1
 body.traverse(o=>{if(o.isMesh)o.frustumCulled=false})
 for(const clip of crew.animations)actions[clip.name]=mix.clipAction(clip)
 const rifle=weapons.scene.getObjectByName('Weapon'+gun).clone()
 rifle.material=new T.MeshStandardMaterial({color:0x394456,roughness:.4,metalness:.32})
 rifle.rotation.y=Math.PI;rifle.position.set(-.16,1.285,.47)
 const stripe=mesh(new T.BoxGeometry(.045,.065,.16),team?0xff602d:0x33eeff);rifle.add(stripe)
 const flash=mesh(new T.OctahedronGeometry(.09),0xffbd2d);flash.material.emissive.set(0xff912a);flash.position.set(-.16,1.29,gun===5?.68:.95)
 const shadow=new T.Mesh(new T.CircleGeometry(.46,24),new T.MeshBasicMaterial({color:0x061420,transparent:true,opacity:.54}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.025
 const marker=mesh(new T.OctahedronGeometry(.09),team?0xff632f:0x27deff);marker.position.y=2.06;marker.material.emissive.copy(marker.material.color)
 const mount=new T.Group();mount.add(rifle,flash)
 root.add(body,mount,marker,shadow);scene.add(root)
 const grip=hold(root,body,gun,rifle,flash)
 let current
 return {root,marker,flash,gun,pose(name,dt,v={}){
  const action=actions[name==='Idle'?'Aim':name]||actions.Idle
  if(current!==action){
   current?.fadeOut(.14);current=action;action.reset().fadeIn(.14).play()
   if(name==='Down'){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true}
  }
  mount.visible=name!=='Down'&&name!=='Emote'&&!v.heal
  // Hold a tucked stride in the air, then blend back into the running loop.
  if(v.j>.05&&name==='Run')action.time=.13+Math.min(.14,v.j*.13)
  action.timeScale=v.j>.05&&name==='Run'?0:name==='Run'?(v.sprint?1.19:.93):name==='Walk'?(v.back?-1.55:1.55):name==='Crouch'&&!v.moving?0:1
  mix.update(dt)
  if(mount.visible)grip(name,dt,v)
 },dispose(){scene.remove(root);mix.stopAllAction();[stripe,flash,marker,shadow].forEach(m=>{m.geometry.dispose();m.material.dispose()});rifle.material.dispose()}}
}
let emoteUntil=0
export function emote(){emoteUntil=t+3}
export function preview(skin,gun){
 hero?.dispose();hero=model(skin,gun,0);hero.marker.visible=hero.flash.visible=false;hero.root.rotation.y=-.38
}
export async function boot(){
 const start=performance.now()
 const backgrounds=Promise.all(['login','deck','drop'].map(art))
 progress(false,4,'Preparing operators')
 crew=await glb('crew',v=>progress(false,4+v*44,'Loading operators'))
 weapons=await glb('guns',v=>progress(false,51+v*33,'Loading weapons'))
 progress(false,89,'Preparing lobby')
 await backgrounds
 display=new T.Group();scene.add(display)
 const base=mesh(new T.CylinderGeometry(1.16,1.26,.12,64),0x283846);base.position.y=-.07;display.add(base)
 for(let r of [1,1.09]){let ring=new T.Mesh(new T.TorusGeometry(r,.008,6,84),new T.MeshBasicMaterial({color:0xffad43}));ring.rotation.x=Math.PI/2;display.add(ring)}
 preview(1,0)
 display.visible=false;display.children.forEach(x=>x.visible=false)
 progress(false,95,'Compiling shaders')
 await renderer.compileAsync(scene,camera)
 progress(false,100,'Ready')
 requestAnimationFrame(loop)
 await delay(Math.max(0,1500-(performance.now()-start)))
}
const keys={},joy={x:0,z:0}
let chosen=0,showTable=false,signals={g:0,h:0},walls=[]
const validGun=n=>Number.isInteger(n)&&n>=0&&n<guns.length
const kitButtons=guns.map(([name,capacity,damage,delay],i)=>{
 const b=document.createElement('button')
 b.innerHTML='<b>'+(i+1)+'　'+name+'</b><small>'+capacity+' MAG · '+damage+' DMG</small><meter min="0" max="15" value="'+1/delay+'"></meter>'
 b.onclick=()=>{chosen=i;sound(710)}
 $('kits').appendChild(b);return b
})
function skill(k){if(!loading&&state?.phase==='fight'&&state.time<=75)signals[k]++}
$('wall').onclick=()=>skill('g')
$('med').onclick=()=>skill('h')
$('table').onclick=()=>showTable=!showTable
$('save').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.KeyE=true}
$('save').onlostpointercapture=()=>keys.KeyE=false
const inWall=(w,x,z,pad=.23)=>Math.abs((x-w.x)*Math.cos(w.a)-(z-w.z)*Math.sin(w.a))<1.7+pad&&Math.abs((x-w.x)*Math.sin(w.a)+(z-w.z)*Math.cos(w.a))<.11+pad
function clearBarriers(){
 for(const m of walls){scene.remove(m);m.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 walls=[]
}
function drawWalls(){
 const active=state.walls||[]
 if(walls.length!==active.length||active.some((w,i)=>walls[i]?.name!==w.id)){
  clearBarriers()
  for(const w of active){
   const m=new T.Group();m.name=w.id;m.position.set(w.x,w.y,w.z);m.rotation.y=w.a
   for(let j=-2;j<=2;j++){
    const panel=mesh(new T.BoxGeometry(.66,2.18-Math.abs(j)*.11,.18),w.team===local%2?0x087298:0xbb4128)
    panel.position.set(j*.68,1.04,0);panel.material.emissive.setHex(w.team===local%2?0x063e54:0x500e08)
    const rim=mesh(new T.BoxGeometry(.65,.045,.21),0xffffff);rim.position.y=.91-Math.abs(j)*.055;panel.add(rim);m.add(panel)
   }
   scene.add(m);walls.push(m)
  }
 }
 active.forEach((w,i)=>walls[i].visible=w.ttl>1||Math.sin(t*28)>-.25)
}
function updateHUD(ps,p){
 const buying=state.phase==='fight'&&state.time>75
 $('brief').hidden=!buying;$('tools').hidden=buying
 if(buying){
  $('deadline').textContent=maps[round].toUpperCase()+'   /   CHOOSE A WEAPON   ·   '+Math.ceil(state.time-75)+'s'
  kitButtons.forEach((b,i)=>b.classList.toggle('active',i===chosen))
 }
 $('wall').textContent='G · Wall ×'+p.wall
 $('med').textContent=p.heal>0?'Healing '+p.heal.toFixed(1):'H · Kit ×'+p.kit
 $('save').textContent=p.rev>0?'Reviving '+p.rev.toFixed(1):'E · Revive'
 $('save').hidden=ps.length===2
 $('squad').textContent=ps.map((v,i)=>i%2===local%2?(v.bleed>0?'✚ '+Math.ceil(v.bleed)+'s':v.hp+' HP')+'  '+net.roster[i].name:'').filter(Boolean).join('\n')
 $('board').hidden=!(showTable||keys.Tab||state.phase==='end')
 if(!$('board').hidden){
  $('board').textContent='PLAYER                  KO   DMG   HS   SAVES\n'+ps.map((v,i)=>(i%2===local%2?'◆ ':'◇ ')+net.roster[i].name.slice(0,16).padEnd(18)+[v.k,v.dmg,v.head,v.saves].map(x=>String(x).padStart(6)).join('')).join('\n')
 }
 hud.classList.toggle('buying',buying)
 for(const id of ['scope','duck','sprint'])$(id).classList.toggle('on',id==='scope'?zoom:!!keys[$(id).dataset.key])
}
let yaw=0,pitch=0,fire=false
const hud=$('hud'),stick=$('stick'),drags=new Map(),pulses=new Set()
const live=()=>state?.phase==='fight'&&!loading&&!finished&&!$('box').open&&!$('editor').open
function resetStick(){joy.x=joy.z=0;stick.firstChild.style.transform=''}
function clear(){
 for(const k in keys)keys[k]=false
 fire=zoom=showTable=false;resetStick();drags.clear();pulses.clear()
}
addEventListener('blur',clear)
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)clear()})
addEventListener('keydown',e=>{
 if(!state||$('box').open||$('editor').open)return
 if(!/^(Key[WASDCREGHP]|ShiftLeft|ShiftRight|Space|Tab|Escape|Digit[1-6]|Arrow(Up|Left|Down|Right))$/.test(e.code))return
 e.preventDefault()
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)pause();return}
 if(!live())return
 if(!e.repeat){
  if(e.code==='KeyG')skill('g')
  if(e.code==='KeyH')skill('h')
  if(/^Digit[1-6]$/.test(e.code)&&state.time>75)chosen=Number(e.code.at(-1))-1
  if(['Space','KeyR'].includes(e.code)&&state.time<=75)pulses.add(e.code)
 }
 keys[e.code]=true
})
addEventListener('keyup',e=>keys[e.code]=false)
function turn(x,y,touch=false){
 const ratio=settings[zoom?'scope':'look']/100*(touch?1.65:1)
 yaw-=x*(zoom?.0014:.0034)*ratio
 pitch=T.MathUtils.clamp(pitch-y*(zoom?.0016:.003)*ratio,-.72,.72)
}
hud.addEventListener('mousedown',e=>{
 if(!live()||state.time>75||e.target.closest('button,#stick,#brief'))return
 e.preventDefault()
 if(e.button===0){fire=true;pulses.add('shoot')}
 if(e.button===2)zoom=true
 if(!document.pointerLockElement&&hud.requestPointerLock){
  try{hud.requestPointerLock()?.catch(()=>{})}catch{}
 }
})
addEventListener('mousemove',e=>{
 if(live()&&(document.pointerLockElement||fire||zoom)&&!drags.size)turn(e.movementX,e.movementY)
})
addEventListener('mouseup',e=>{if(e.button===0)fire=false;if(e.button===2)zoom=false})
document.oncontextmenu=e=>{if(state)e.preventDefault()}
function moveTouch(e){
 const d=drags.get(e.pointerId)
 if(!d)return
 if(d.key==='stick'){
  const b=stick.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*2-1,z=1-(e.clientY-b.top)/b.height*2,l=Math.max(1,Math.hypot(x,z))
  joy.x=x/l;joy.z=z/l;stick.firstChild.style.transform='translate('+joy.x*84+'%,'+-joy.z*84+'%)'
 }else if(d.key==='shoot'||d.key==='look')turn(e.clientX-d.x,e.clientY-d.y,true)
 d.x=e.clientX;d.y=e.clientY
}
hud.addEventListener('pointerdown',e=>{
 if(!live()||state.time>75)return
 const el=e.target.closest('button,#stick'),key=el?.dataset.key
 if(!key&&(el||e.pointerType==='mouse'))return
 e.preventDefault()
 if(key==='scope'){zoom=!zoom;return}
 if(key==='KeyC'||key==='ShiftLeft'){keys[key]=!keys[key];return}
 if(key){keys[key]=true;if(key!=='stick')pulses.add(key)}
 drags.set(e.pointerId,{key:key||'look',x:e.clientX,y:e.clientY})
 ;(el||hud).setPointerCapture(e.pointerId);moveTouch(e)
})
hud.addEventListener('pointermove',moveTouch)
function release(e){
 const d=drags.get(e.pointerId);if(!d)return
 drags.delete(e.pointerId)
 if(d.key==='stick')resetStick()
 keys[d.key]=false
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])hud.addEventListener(event,release)
function input(){
 const down=k=>!!keys[k]||pulses.has(k)
 const cmd={pick:chosen,round,g:signals.g,h:signals.h,help:!!keys.KeyE,x:joy.x+Number(!!keys.KeyD)-Number(!!keys.KeyA),z:joy.z+Number(!!keys.KeyW)-Number(!!keys.KeyS),yaw,pitch,f:fire||down('shoot'),c:!!keys.KeyC,r:down('KeyR'),j:down('Space'),s:!!(keys.ShiftLeft||keys.ShiftRight)}
 pulses.clear();return cmd
}
function pause(){if(finished)return;clear();document.exitPointerLock?.();net?.menu()}
$('pause').onclick=pause
function grid([x,z,w,h,a]){
 const at=(X,Z)=>Math.round((Z-z)*2)*w+Math.round((X-x)*2),px=q=>x+(q%w)/2,pz=q=>z+Math.floor(q/w)/2
 const all=a.map((v,i)=>v==null?-1:i).filter(i=>i>=0)
 function field(q){
  let d=new Int32Array(a.length).fill(-1),list=[q];d[q]=0
  for(let u of list)for(let v of [u-w,u+1,u+w,u-1])if(a[v]!=null&&d[v]<0&&Math.abs(a[u]-a[v])<.46&&Math.abs(v%w-u%w)<=1){list.push(v);d[v]=d[u]+1}
  return {d,list}
 }
 let center=all.reduce((u,v)=>Math.hypot(u%w-w/2,u/w-h/2)<Math.hypot(v%w-w/2,v/w-h/2)?u:v)
 const ends=field(center).list
 let left=ends[Math.floor(ends.length*.72)],side=field(left),right=side.list.find(q=>side.d[q]>=58)||side.list.at(-1)
 const bases=[left,right].map(q=>field(q).list)
 return {at,px,pz,w,a,field,bases}
}
function clearWorld(){
 clearBarriers();showTable=false;$('board').hidden=$('brief').hidden=$('tools').hidden=true
 $('squad').textContent=$('numbers').textContent='';signals={g:0,h:0}

 for(let u of units)u.dispose();units=[]
 if(arena){scene.remove(arena);arena.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(let m of [].concat(o.material)){m.map?.dispose();m.dispose()}}});arena=null}
}
async function loadRound(r){
 document.exitPointerLock?.();chosen=net.roster[local].gun
 loading=true;round=r;clearWorld();let id=++token
 const begin=performance.now()
 $('deploy').hidden=false;$('abort').hidden=true
 $('route').textContent='ROUND 0'+(r+1)+'  /  07     •     '+(hd?'HD':'SMOOTH')
 $('place').textContent=maps[r];progress(true,0,'Preparing map')
 $('match').textContent=''
 try{
 const [map,data]=await Promise.all([glb(r,v=>{if(id===token)progress(true,Math.round(v*86),v===1?'Decoding textures':'Loading terrain')}),fetch('assets/'+r+'.json').then(r=>r.json())])
 if(id!==token)return
 arena=map.scene;nav=grid(data);scene.add(arena);sky.open(r,sun)
 arena.traverse(o=>{if(o.isMesh)for(let m of [].concat(o.material)){if(/^sky/i.test(m.name)){m.visible=false;continue}
 m.side=T.DoubleSide;m.metalness=0;m.roughness=1
 if(m.map)m.map.anisotropy=Math.min(hd?8:2,renderer.capabilities.getMaxAnisotropy())}})
 const {bases,px,pz,a}=nav
 units=net.roster.map((u,i)=>model(u.skin,u.gun,i%2))
 const list=net.roster.map((u,i)=>{
  let team=i%2,q=bases[team][[0,17,34,56][i>>1]],op=bases[1-team][0],x=px(q),z=pz(q)
  const prior=state.players?.[i]
  return {gun:u.gun,wall:1,kit:1,heal:0,bleed:0,rev:0,saves:prior?.saves||0,head:prior?.head||0,dmg:prior?.dmg||0,x,z,y:a[q],yaw:Math.atan2(x-px(op),z-pz(op)),hp:100,ammo:guns[u.gun][1],cd:0,re:0,j:0,vy:0,pose:'Aim',shots:0,k:state.players?.[i]?.k||0}
 })
 progress(true,94,'Preparing teams')
 await renderer.compileAsync(scene,camera)
 if(id!==token)return
 progress(true,100,'Ready')
 await delay(Math.max(0,1350-(performance.now()-begin)))
 if(id!==token)return
 $('deploy').hidden=true
 if(net.host){state.players=list;state.walls=[];state.time=82;state.phase='fight';state.r=r;state.note=''}
 yaw=(net.host?list:state.players)[local].yaw;pitch=0;loading=false;clear();signals={g:0,h:0};$('numbers').replaceChildren();$('lastHit').textContent='';layout()
 }catch(e){if(id===token){console.error(e);$('task').textContent='Map unavailable · '+e.message;$('abort').hidden=false;$('abort').onclick=()=>{ $('deploy').hidden=true;pause() }}}
}
export function start(opts){
 net=opts;local=opts.local;finished=false;round=-1;show=false;hero.root.visible=display.visible=false
 $('lobby').hidden=true;$('hud').hidden=false;scene.background=new T.Color(0x9cc2d2);scene.fog=new T.FogExp2(0xb5cccf,.012);rim.intensity=.45
 state={players:[],score:[0,0],r:0};if(net.host)loadRound(0);else{loading=true;$('match').textContent='Waiting for host'}
}
export function receive(s){
 if(!net||net.host||!s||finished)return
 state=s;if(s.phase==='done'){finish();return}
 if(round!==s.r)loadRound(s.r)
}
export function leave(){
 $('deploy').hidden=true;sky.close(sun);document.exitPointerLock?.();clear();token++;clearWorld();state=null;net=null;loading=false;show=true;display.visible=hero.root.visible=true;scene.background=null;scene.fog=null;rim.intensity=2.8
 $('hud').hidden=true;$('lobby').hidden=false;camera.fov=56;camera.updateProjectionMatrix()
}
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
function visible(p,q){
 let n=Math.ceil(dist(p,q)*3)
 for(let i=1;i<n;i++){let f=i/n,y=nav.a[nav.at(p.x+(q.x-p.x)*f,p.z+(q.z-p.z)*f)]
 if(y==null||y>p.y+1+(q.y-p.y)*f||(state.walls||[]).some(w=>inWall(w,p.x+(q.x-p.x)*f,p.z+(q.z-p.z)*f,.09)))return false}
 return true
}
function bot(i,p){
 if(state.time>73.5)return {}
 let pool=state.players.map((q,k)=>({q,k})).filter(({q,k})=>k%2!==i%2&&q.hp>0).sort((a,b)=>dist(p,a.q)-dist(p,b.q))
 if(!pool.length)return {}
 let q=pool[0].q,u=units[i],d=dist(p,q),gun=p.gun
 if(d<Math.min(34,guns[gun][4])&&visible(p,q)){
  let err=(Math.sin(t*3.3+i*6)*.105+Math.cos(2*t+i)*.071)
  return {yaw:Math.atan2(p.x-q.x,p.z-q.z)+err,z:d>13?.65:0,f:t%2.5<1.5,pitch:Math.atan2(q.y-p.y-.2,d)}
 }
 let {at,px,pz,w}=nav,v=at(p.x,p.z)
 if(!u.path||u.next<t){u.path=nav.field(at(q.x,q.z)).d;u.next=t+.65}
 let next=[v-w,v+w,v-1,v+1].filter(n=>u.path[n]>=0&&Math.abs(nav.a[n]-nav.a[v])<.46).sort((a,b)=>u.path[a]-u.path[b])[0]
 if(next==null)return {}
 return {yaw:Math.atan2(p.x-px(next),p.z-pz(next)),z:1}
}
function tick(dt){
 if(state.phase==='end'){
  if((state.time-=dt)<=0){
   if(round===6){state.phase='done';net.send(state);finish()}
   else loadRound(round+1)
  }return
 }
 const ps=state.players
 state.time-=dt
 if(state.time>75){
  ps.forEach((p,i)=>{
   const u=net.roster[i],cmd=net.inputs[u.id]
   let pick=i===local?chosen:u.bot?(i+round)%6:cmd?.round===round?cmd.pick:p.gun
   if(validGun(pick)){p.gun=pick;p.ammo=guns[pick][1]}
  });return
 }
 state.walls=(state.walls||[]).filter(w=>(w.ttl-=dt)>0)
 for(const v of ps)if(v.bleed>0)v.bleed=Math.max(0,v.bleed-dt)

 ps.forEach((p,i)=>{
  if(p.hp<=0)return
  let u=net.roster[i],cmd=i===local?input():u.bot?bot(i,p):net.inputs[u.id]||{}
  if(!u.bot&&cmd.round!==round)return
  const [name,cap,power,delay,range]=guns[p.gun],x=T.MathUtils.clamp(+cmd.x||0,-1,1),z=T.MathUtils.clamp(+cmd.z||0,-1,1)
  const buddy=ps.find((v,k)=>k%2===i%2&&v.bleed>0&&dist(p,v)<2.5&&visible(p,v))
  if(buddy&&(cmd.help||u.bot)){
   p.rev+=dt;p.pose='Crouch'
   if(p.rev>=2){buddy.hp=45;buddy.bleed=0;buddy.pose='Aim';p.rev=0;p.saves++;state.note=u.name+' · REVIVE'}
   return
  }
  p.rev=0
  if(cmd.h&&cmd.h!==p.lastH){
   p.lastH=cmd.h
   if(p.hp<100&&p.kit&&!p.heal){p.heal=2.4;p.kit--}
  }
  if(p.heal>0){
   p.heal=Math.max(0,p.heal-dt);p.pose='Reload'
   if(!p.heal)p.hp=Math.min(100,p.hp+65)
   return
  }
  p.yaw=Number.isFinite(cmd.yaw)?cmd.yaw:p.yaw
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),speed=(cmd.c?2:cmd.s?7:u.bot?3.65:z<=0||cmd.f?2.7:5)*dt/Math.max(1,Math.hypot(x,z))
  if(cmd.g&&cmd.g!==p.lastG&&p.wall){
   p.lastG=cmd.g
   let w={x:p.x-2*s,z:p.z-2*c,y:p.y,a:p.yaw,team:i%2,id:'w'+i,ttl:12}
   if(nav.a[nav.at(w.x,w.z)]!=null&&!ps.some(v=>inWall(w,v.x,v.z))){
    state.walls.push(w);p.wall--
   }
  }
  function move(X,Z){if(state.walls.some(w=>inWall(w,X,Z)))return;let y=nav.a[nav.at(X,Z)];if(y!=null&&Math.abs(y-p.y)<.46){p.x=X;p.z=Z;p.y=y}}
  move(p.x+speed*(x*c-z*s),p.z);move(p.x,p.z+speed*(-x*s-z*c))
  if(cmd.j&&p.j===0)p.vy=5.3
  p.vy-=dt*14;p.j=Math.max(0,p.j+p.vy*dt);if(p.j===0)p.vy=0
  p.pitch=+cmd.pitch||0;p.moving=!!(x||z);p.sprint=!!cmd.s;p.back=z<0
  p.pose=cmd.c?'Crouch':p.j>.05?'Run':p.moving?(z>0&&!cmd.f||cmd.s?'Run':'Walk'):'Aim'
  p.cd-=dt
  if(p.re>0){p.re-=dt;p.pose='Reload';if(p.re<=0)p.ammo=cap;return}
  if(!p.ammo||(cmd.r&&p.ammo<cap)){p.re=1.6;return}
  if(!cmd.f||p.cd>0)return
  p.cd=delay;p.ammo--;p.shots++;p.cdMax=delay
  let target=-1,best=range,head=false
  const ray=u.bot?null:sight(p,p.yaw,p.pitch)
  ps.forEach((q,k)=>{
   if(k%2===i%2||q.hp<=0)return
   let dx=q.x-p.x,dz=q.z-p.z,d=-dx*s-dz*c,side=Math.abs(dx*c-dz*s)
   let height=p.y+p.j+1.43+Math.tan(p.pitch)*d-q.y-q.j
   if(ray){
    const beam=ray.cam.clone().lerp(ray.goal,(d+ray.back)/(ray.forward+ray.back))
    side=Math.abs((beam.x-q.x)*c-(beam.z-q.z)*s)
    height=beam.y-q.y-q.j
   }
   const crown=q.pose==='Crouch'?1.43:q.pose==='Run'?1.71:1.83
   const high=height>crown-.31
   const width=high?.21+d*.004:.37+d*.008
   if(d>0&&d<best&&side<width+(p.gun===3?d*.045:0)&&height>0&&height<crown+.06&&visible(p,q)){
    target=k;best=d;head=high&&side<.21+d*.004
   }
  })
  if(target>=0){
   let q=ps[target],loss=Math.min(q.hp,Math.round(power*(head?1.8:1)*(u.bot?.58:1)))
   q.hp-=loss;p.victim=target;p.hit=p.shots;p.dmg+=loss;p.lastDamage=loss;p.critical=head;if(head)p.head++
   if(!q.hp&&ps.some((v,k)=>k!==target&&k%2===target%2&&v.hp>0)){q.bleed=12;q.heal=0;q.rev=0}
   if(!q.hp){q.pose='Down';p.k++;state.note=u.name+'  ›  '+net.roster[target].name}
  }
 })
 let hp=[0,0];ps.forEach((p,i)=>hp[i%2]+=p.hp)
 if(!hp[0]||!hp[1]||state.time<=0){
  let winner=hp[0]===hp[1]?-1:Number(hp[1]>hp[0])
  if(winner>=0)state.score[winner]++
  clear();document.exitPointerLock?.();state.phase='end';state.winner=winner;state.time=3
 }
}
function finish(){if(finished)return;finished=true;net.finish(state.score[local%2],state.score[1-local%2],state.players[local])}
// Use the same shoulder camera ray for the crosshair and host hit tests.
function sight(p,yaw,pitch){
 const c=Math.cos(yaw),s=Math.sin(yaw),f=Math.cos(pitch)
 const dir=new V(-s*f,Math.sin(pitch),-c*f),eye=new V(p.x,p.y+(p.pose==='Crouch'?1.1:1.43)+p.j,p.z)
 const offset=new V(c*.57,.36,-s*.57).addScaledVector(dir,-2.65)
 let cam=eye.clone(),back=0
 for(let i=1;i<=14;i++){
  let point=eye.clone().addScaledVector(offset,i/14)
  if(nav.a[nav.at(point.x,point.z)]==null)break
  cam=point;back=2.65*f*i/14
 }
 return {eye,cam,goal:eye.clone().addScaledVector(dir,14),back,forward:14*f}
}
function draw(dt){
 let ps=state.players,p=ps[local],team=local%2
 if(!p||units.length!==ps.length)return
 updateHUD(ps,p);drawWalls()
 const ctx=$('radar').getContext('2d');ctx.clearRect(0,0,158,158)
 let q=nav.at(p.x,p.z);ctx.fillStyle='#75909d80'
 for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++)if(nav.a[q+i+j*nav.w]!=null)ctx.fillRect(78+i*4,78+j*4,4,4)
 ps.forEach((v,i)=>{
  let u=units[i]
  if(v.gun!==u.gun&&validGun(v.gun)){u.dispose();units[i]=u=model(net.roster[i].skin,v.gun,i%2)}
  u.root.position.set(v.x,v.y+v.j,v.z);u.root.rotation.y=(i===local?yaw:v.yaw)+Math.PI
  u.pose(v.pose,dt,v);u.marker.visible=i!==local&&(v.hp>0||v.bleed>0&&i%2===team)&&(team===i%2||visible(p,v))
  if(u.shots!==v.shots&&v.shots){
   u.last=t;if(i===local||dist(p,v)<22)sound(i===local?205:98)
   if(i===local&&v.hit===v.shots){
    sound(v.critical?1190:710,.07)
    $('cross').style.color='orange';$('cross').textContent='×';setTimeout(()=>{$('cross').style.color='';$('cross').textContent='+'},145)}
  }
  u.shots=v.shots;u.flash.visible=t-u.last<.06
  if(v.hp>0&&(i%2===team||visible(p,v))){ctx.fillStyle=i===local?'white':i%2===team?'cyan':'coral';ctx.beginPath();ctx.arc(79+(v.x-p.x)*8,79+(v.z-p.z)*8,4,0,7);ctx.fill()}
 })
 ctx.strokeStyle='white';ctx.beginPath();ctx.moveTo(79,79);ctx.lineTo(79-Math.sin(yaw)*18,79-Math.cos(yaw)*18);ctx.stroke()
 if(units[local].hp>p.hp){$('damage').style.opacity=.8;setTimeout(()=>$('damage').style.opacity=0,110)}
 units[local].hp=p.hp
 const {cam,eye,goal}=sight(p,yaw,pitch)
 units[local].root.visible=!zoom&&cam.distanceTo(eye)>.63
 // A nearby teammate behind the local player must not fill the camera.
 units.forEach((u,i)=>{
  if(i===local||i%2!==team)return
  const v=ps[i]
  u.root.visible=Math.hypot(v.x-cam.x,v.z-cam.z)>.97&&dist(p,v)>.45
 })
 camera.position.copy(cam);camera.lookAt(goal);camera.fov=zoom?36:65;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 if(p.hit&&units[local].hit!==p.hit){
  units[local].hit=p.hit
  const victim=ps[p.victim]
  if(victim){
   const screen=new V(victim.x,victim.y+victim.j+1.96,victim.z).project(camera)
   const el=document.createElement('strong')
   el.className=p.critical?'critical':''
   el.textContent=(p.critical?'HEADSHOT  ':'')+p.lastDamage
   el.style.left=T.MathUtils.clamp(50+screen.x*50+(p.hit%3-1)*4,13,87)+'%'
   el.style.top=T.MathUtils.clamp(50-screen.y*50,18,88)+'%'
   $('numbers').append(el);setTimeout(()=>el.remove(),1600)
   const last=$('lastHit');last.textContent=(p.critical?'HEADSHOT':'HIT')+'  ·  '+p.lastDamage+' DMG'
   last.style.color=p.critical?'#ff9977':'#ffde8d'
  }
 }
 $('score').textContent=state.score[team]+'　 R'+(round+1)+'/7 · '+Math.min(75,Math.max(0,Math.ceil(state.time)))+'s　 '+state.score[1-team]
 $('life').textContent='✚ '+p.hp+' HP　 /　 '+p.k+' KOs'
 $('ammo').textContent=guns[p.gun][0]+'　'+(p.re>0?'RELOAD':p.ammo+' / ∞')
 $('feed').textContent=state.note||maps[round]
 $('match').textContent=state.phase==='end'?(state.winner<0?'DRAW':state.winner===team?'ROUND WON':'ROUND LOST'):state.time>75?'':p.bleed>0?'DOWN · '+Math.ceil(p.bleed)+' s':!p.hp?'ELIMINATED':''
}
function loop(ms){
 requestAnimationFrame(loop)
 const dt=Math.min((ms-prev)/1000,.1);prev=ms;t+=dt
 if(show){
  if($('lobby').hidden)return
  hero.pose(t<emoteUntil?'Emote':'Idle',dt);hero.root.rotation.y=.46+.15*Math.sin(t*.7)
  camera.position.set(.21,1.17,2.8);camera.lookAt(.13,.92,0)
 }else if(!loading&&!finished){
  if(live())turn(540*dt*((+!!keys.ArrowRight)-(+!!keys.ArrowLeft)),420*dt*((+!!keys.ArrowDown)-(+!!keys.ArrowUp)))
  if(net.practice&&($('box').open||$('editor').open))return
  if(net.host)tick(dt)
  if(loading||finished||!net)return
  if(t>sendAt){net.send(net.host?state:input());sendAt=t+.09}
  sky.move(camera,t);draw(dt)
 }
 renderer.render(scene,camera)
}
