const $=id=>document.getElementById(id)
const defaults={look:100,scope:100,mode:'Auto',items:{}}
export const settings=JSON.parse(localStorage.getItem('brg.layout')||'null')||structuredClone(defaults)
const positions={stick:[14,69],trigger:[88,66],scope:[93,39],jump:[75,74],duck:[65,74],reload:[79,46],sprint:[14,41],wall:[34,92],med:[45,92],save:[56,92],table:[67,92],life:[15,92],ammo:[86,92],radar:[11,14],score:[50,8]}
const labels={stick:'Move',trigger:'Fire',scope:'Aim',jump:'Jump',duck:'Crouch',reload:'Reload',sprint:'Sprint',wall:'G · Wall ×1',med:'H · Kit ×1',save:'E · Revive',table:'Tab · Stats',life:'100 HP / 0 KOs',ammo:'M4A1  30 / ∞',radar:'Radar',score:'0   R1/7 · 75s   0'}
const editor=$('editor'),hud=$('hud')
let touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
function mode(){
 hud.classList.toggle('mobile',settings.mode==='Touch'||settings.mode==='Auto'&&touch)
}
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch){touch=true;mode()}},true)
function place(el,id,config){
 const [x,y,s,o]=config.items[id]||[...positions[id],100,100]
 el.classList.add('movable')
 el.style.cssText='left:'+x+'%;top:'+y+'%;--size:'+s/100+';opacity:'+o/100
 const r=el.getBoundingClientRect()
 if(r.width){
  const dx=Math.min(49,50*r.width/innerWidth+.3),dy=Math.min(49,50*r.height/innerHeight+.3)
  el.style.left=Math.min(100-dx,Math.max(dx,x))+'%'
  el.style.top=Math.min(100-dy,Math.max(dy,y))+'%'
 }
}
export function layout(){
 mode()
 for(const id in positions)place($(id),id,settings)
}
layout()
let draft,selected,drag
function select(id){
 selected=id
 const [, ,s,o]=draft.items[id]??=[...positions[id],100,100]
 $('sizeHud').value=s;$('alphaHud').value=o
 $('selected').textContent=labels[id]+' · '+s+'%'
 for(const el of $('samples').children)el.classList.toggle('chosen',el.dataset.id===id)
}
function render(){
 for(const el of $('samples').children)place(el,el.dataset.id,draft)
}
function refresh(){
 for(const k of ['look','scope'])$(k+'Speed').value=draft[k]
 $('device').value=draft.mode;select('trigger');render()
}
for(const id in positions){
 const el=document.createElement('button')
 el.className='sample '+(id==='stick'||id==='trigger'||id==='radar'?'large':'')+(id==='stick'||$(id).closest('#touch')||id==='radar'?' circle':'')
 el.textContent=labels[id];el.dataset.id=id;el.dataset.key=$(id).dataset.key||''
 $('samples').append(el)
 el.onpointerdown=e=>{
  e.preventDefault();select(id);el.setPointerCapture(e.pointerId)
  const rect=el.getBoundingClientRect()
  drag={id:e.pointerId,x:rect.left+rect.width/2-e.clientX,y:rect.top+rect.height/2-e.clientY}
 }
 el.onpointermove=e=>{
  if(drag?.id!==e.pointerId||selected!==id)return
  const item=draft.items[id]
  item[0]=(e.clientX+drag.x)*100/innerWidth;item[1]=(e.clientY+drag.y)*100/innerHeight
  place(el,id,draft);item[0]=parseFloat(el.style.left);item[1]=parseFloat(el.style.top)
 }
 el.onlostpointercapture=()=>drag=null
}
for(const k of ['look','scope'])$(k+'Speed').oninput=e=>draft[k]=+e.target.value
$('device').onchange=e=>draft.mode=e.target.value
for(const [k,i] of [['sizeHud',2],['alphaHud',3]])$(k).oninput=e=>{draft.items[selected][i]=+e.target.value;select(selected);render()}
$('resetHud').onclick=()=>{draft=structuredClone(defaults);refresh()}
$('applyHud').onclick=()=>{Object.assign(settings,draft);localStorage.setItem('brg.layout',JSON.stringify(settings));editor.close();layout()}
$('cancelHud').onclick=()=>editor.close()
$('fold').onclick=()=>{$('panel').hidden=!$('panel').hidden}
export function customize(){
 $('box').close();draft=structuredClone(settings);$('panel').hidden=false;editor.showModal();refresh()
}
$('custom').onclick=customize
addEventListener('resize',()=>{layout();if(editor.open)render()})
