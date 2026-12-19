import {customize} from './layout.js'
import {boot,preview,mute,emote,maps,guns,start,leave,receive} from './arena.js'
import {auth,path,read,write,F} from './firebase.js'
const $=id=>document.getElementById(id),box=$('box')
let guest=false,signup=false,muted=false,me,stats,skin=1,gun=0,size=1,ranked=false,room='',off=[],playing=false,timer,toastTimer,owner=false,disconnect,matchRank=false
const tiers=['Bronze','Silver','Gold','Platinum','Diamond','Legend']
function esc(s){return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function message(s){let target=box.open?$('msg'):$('toast');if(!target)return;target.hidden=false;target.textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>target.hidden=true,4500)}
function fail(e){console.error(e);message(e.message||String(e))}
function popup(title,html,back=()=>box.close()){
 box.innerHTML='<label>BRG &nbsp; / &nbsp; STRIKEFRONT</label><h2>'+title+'</h2>'+html+'<p id="msg"></p><button class="dark" id="back">BACK</button>'
 $('back').onclick=back;box.oncancel=e=>{e.preventDefault();back()};if(!box.open)box.showModal()
}
function choose(id,values,select){
 let items=[...$(id).children];items.forEach((b,i)=>b.onclick=()=>{items.forEach(x=>x.classList.toggle('active',x===b));select(values[i]);status()});items[0].click()
}
function status(){
 $('info').textContent=ranked?'Online • Full teams required · '+(size*2)+' players':'Quick play with bots • Unlimited reserve ammo'
 $('play').textContent=ranked?'FIND RANKED MATCH':'START MATCH  ↗'
 if(!stats)return
 $('rank').textContent=tiers[Math.min(5,Math.floor(stats.rp/100))]+' · '+stats.rp+' RP'
 $('stats').textContent=stats.w+' WINS  /  '+stats.k+' KOs'
 $('armory').textContent='LOADOUT  ·  '+guns[gun][0]
}
choose('mode',[false,true],v=>ranked=v);choose('size',[1,2,4],v=>size=v)
function lobby(user){
 guest=!user;me={id:user?.uid||'guest',name:user?.displayName|| (user?'Operator':'Guest')}
 stats=JSON.parse(localStorage.getItem('brg.'+me.id)||'{"rp":0,"w":0,"k":0}')
 $('callsign').textContent=me.name;$('userid').textContent=guest?'OFFLINE PRACTICE':'ID · '+me.id
 $('userid').onclick=()=>navigator.clipboard?.writeText(me.id).then(()=>message('ID copied')).catch(fail)
 $('entry').hidden=true;$('lobby').hidden=false;status()
 if(user)write('players/'+me.id,{name:me.name}).then(async()=>{let s=await read('progress/'+me.id);if(s&&!playing){stats=s;status()}}).catch(fail)
}
async function enter(){
 const bg=new Image();bg.src='assets/login.webp'
 await Promise.all([bg.decode().catch(()=>{}),auth.authStateReady(),new Promise(r=>setTimeout(r,350))])
 if(auth.currentUser)return lobby(auth.currentUser)
 $('entry').classList.add('access');$('splash').hidden=true;$('auth').hidden=false
}
$('toggle').onclick=()=>{
 signup=!signup;$('name').hidden=!signup;$('name').required=signup;$('title').textContent=signup?'Create account':'Sign in'
 $('login').textContent=signup?'SIGN UP':'SIGN IN';$('toggle').textContent=signup?'Already registered? Sign in':'Create account'
 $('password').autocomplete=signup?'new-password':'current-password';$('error').textContent=''
}
$('auth').onsubmit=async e=>{
 e.preventDefault();$('login').disabled=true
 try{
 let name=$('name').value.trim()
 if(signup&&!name)throw Error('Choose a callsign')
 let {user}=await (signup?F.createUserWithEmailAndPassword:F.signInWithEmailAndPassword)(auth,$('email').value.trim(),$('password').value)
 if(signup)await F.updateProfile(user,{displayName:name})
 $('password').value='';lobby(user)
 }catch(e){$('error').textContent=e.code||e.message}finally{$('login').disabled=false}
}
$('guest').onclick=()=>lobby(null)
$('logout').onclick=async()=>{if(!guest)await F.signOut(auth);location.reload()}
$('sound').onclick=()=>{muted=!muted;mute(muted);$('sound').textContent=muted?'SOUND OFF':'SOUND ON'}
$('swap').onclick=()=>{skin=1-skin;$('swap').textContent=skin?'‹  RANGER  ›':'‹  VANGUARD  ›';preview(skin,gun)}
$('emote').onclick=emote
$('maps').onclick=()=>popup('Rotation',maps.map((m,i)=>'<p>0'+(i+1)+' &nbsp; / &nbsp; '+m+'</p>').join(''))
$('help').onclick=()=>popup('Controls','<p>WASD move · Shift sprint · Space jump · C crouch · R reload</p><p>Pick 1–6 before each round. G deploys a 12s barrier. H heals up to 65 HP. Hold E within 2.5m for two seconds to revive. Tab shows team stats.</p><p>Left click fires. Hold right click to zoom. Move the mouse or drag to aim. Arrow keys also aim. P opens the menu.</p><p>Touch: drag the left stick to move, drag the right side to aim. Hold FIRE and slide up toward the head. Tap Aim, Sprint or Crouch to toggle. Drag controls in Custom HUD to move them.</p><p>Eliminate the other team or lead on remaining HP at timeout. All seven rounds count.</p>')
$('armory').onclick=()=>{
 popup('Loadout',guns.map(([n,m,d,r],i)=>'<button class="'+(i===gun?'active':'dark')+'" data-g="'+i+'">'+n+' &nbsp; / &nbsp; '+m+' rounds · '+d+' DMG</button>').join(''))
 box.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{gun=+b.dataset.g;preview(skin,gun);status();box.close()})
}
function online(){if(!guest)return true;message('Sign in with email for online play');return false}
function valid(id){if(!/^[A-Za-z0-9_-]{6,128}$/.test(id)||id===me.id)throw Error('Enter another valid player ID');return id}
$('friends').onclick=async()=>{
 if(!online())return
 popup('Friends','<p>Your ID</p><input readonly value="'+esc(me.id)+'"><input id="search" placeholder="Enter exact player ID"><button id="find">FIND PLAYER</button><div id="result"></div><div id="requests"></div>')
 $('find').onclick=async()=>{try{
 const id=valid($('search').value.trim()),p=await read('players/'+id)
 if(!p)return message('No player found')
 $('result').innerHTML='<p>'+esc(p.name)+'</p><button id="request">SEND REQUEST</button>'
 $('request').onclick=()=>write('requests/'+id+'/'+me.id,true).then(()=>message('Request sent')).catch(fail)
 }catch(e){fail(e)}}
 try{
 const req=await read('requests/'+me.id)||{}
 for(let id of Object.keys(req)){
 let [p,mutual]=await Promise.all([read('players/'+id),read('requests/'+id+'/'+me.id)])
 if(!$('requests'))return
 let b=document.createElement('button');b.className='dark';b.textContent=(mutual?'✓ Friend · ':'Accept · ')+(p?.name||id)
 if(!mutual)b.onclick=()=>write('requests/'+id+'/'+me.id,true).then(()=>$('friends').click()).catch(fail)
 $('requests').append(b)
 }
 }catch(e){fail(e)}
}
const profile=()=>({...me,skin,gun})
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(7)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('')
function reset(){
 clearInterval(timer);off.splice(0).forEach(f=>f());let old=room;room=''
 if(old){const field='rooms/'+old+(owner?'':'/members/'+me.id),d=disconnect;write(field,null).then(()=>d?.cancel()).catch(console.warn)}
 disconnect=null;owner=false;playing=false;box.close()
}
function leaveGame(){leave();reset();status()}
function finish(a,b,{k,dmg,head,saves}){
 let change=matchRank?(a>b?25:a<b?-12:0):0
 stats.rp=Math.max(0,stats.rp+change);stats.k+=k;if(a>b)stats.w++
 localStorage.setItem('brg.'+me.id,JSON.stringify(stats))
 if(!guest)write('progress/'+me.id,stats).catch(fail)
 document.exitPointerLock?.()
 popup(a>b?'Victory':a<b?'Defeat':'Draw','<h2>'+a+' — '+b+'</h2><p>7 rounds · '+k+' KOs · '+dmg+' damage · '+head+' head hits · '+saves+' revives '+(matchRank?' · '+(change>0?'+':'')+change+' RP':'')+'</p>',leaveGame)
 $('back').textContent='RETURN TO LOBBY'
}
function launch(roster,isRank){
 playing=true;matchRank=isRank;box.close();clearInterval(timer)
 let host=owner||!room,local=roster.findIndex(v=>v.id===me.id),inputs={}
 let channel=room?'rooms/'+room+'/':null
 const menu=()=>{popup(channel?'Match live':'Paused',(channel?'<p>The round continues during this menu.</p>':'')+'<button id="edit">CUSTOM HUD</button><button id="quit">LEAVE MATCH</button>');$('edit').onclick=customize;$('quit').onclick=leaveGame}
 const send=data=>{if(channel)write(channel+(host?'frame':'inputs/'+me.id),JSON.parse(JSON.stringify(data))).catch(fail)}
 start({practice:!channel,host,roster,local,inputs,send,finish,menu})
 if(channel){
 if(host)off.push(F.onValue(path(channel+'inputs'),s=>Object.assign(inputs,s.val()||{}),fail))
 else off.push(F.onValue(path(channel+'frame'),s=>receive(s.val()),fail))
 }
}
function fill(list,n){
 while(list.length<2*n){let i=list.length;list.push({name:['Nova','Drift','Sol','Ash','Echo','Reef','Onyx','Lux'][i],id:'bot'+i,bot:true,gun:i%6,skin:i%2})}
 return list
}
async function roomScreen(code,create=false,queue=false){
 if(!/^[A-Z2-9]{7}$/.test(code))throw Error('Check the room code')
 const base='rooms/'+code,key=base+'/members/'+me.id
 let config
 if(create){
 config={host:me.id,size,ranked:queue}
 await write(base,{config,members:{[me.id]:profile()}})
 }else{
 config=await read(base+'/config')
 if(!config||!!config.ranked!==queue||queue&&config.size!==size)throw Error('Room unavailable')
 if(await read(base+'/roster'))throw Error('Already playing')
 if(Object.keys(await read(base+'/members')||{}).length>=config.size*2)throw Error('Room full');await write(key,profile())
 }
 room=code;owner=create
 disconnect=F.onDisconnect(path(owner?base:key));await disconnect.remove()
 popup(queue?'Ranked queue':'Room '+code,'<p>'+(queue?'Waiting for players':'Share this code with friends')+' · '+config.size+'v'+config.size+'</p><div id="team"></div>'+(owner&&!queue?'<button id="go">START WITH BOTS</button>':''),reset)
 let busy=false
 async function begin(list){
 if(busy||!owner)return;busy=true
 try{await write(base+'/roster',fill(list,config.size))}catch(e){busy=false;fail(e)}
 }
 off.push(F.onValue(path(base+'/members'),s=>{
 if(playing||!room)return
 let list=Object.entries(s.val()||{}).map(([id,p])=>({...p,id})).sort((a,b)=>a.id===config.host?-1:b.id===config.host?1:a.id.localeCompare(b.id))
 if(list.length>config.size*2||!list.some(u=>u.id===me.id)){reset();message('Room closed or full');return}
 $('team').innerHTML=list.map((v,i)=>'<p>'+(i%2?'Orange':'Blue')+'　'+esc(v.name)+'</p>').join('')
 if($('go'))$('go').onclick=()=>begin(list)
 if(queue&&list.length===config.size*2)begin(list)
 },fail))
 off.push(F.onValue(path(base+'/roster'),s=>{if(s.exists()&&!playing){let roster=s.val();if(roster.some(v=>v.id===me.id))launch(roster,queue);else reset()}},fail))
 off.push(F.onValue(path(base+'/config'),s=>{if(!s.exists()&&room&&!(playing&&box.open&&$('back')?.textContent==='RETURN TO LOBBY')){if(playing)leave();reset();message('Host left the room')}},fail))
 if(queue&&owner)timer=setInterval(()=>{if(room&&!playing)write('queue/'+size,{code,host:me.id,at:Date.now()}).catch(fail)},12000)
}
$('rooms').onclick=()=>{
 if(!online())return
 popup('Custom room','<p>Normal · '+size+'v'+size+' · Empty slots use bots</p><button id="create">CREATE ROOM</button><input maxlength="7" id="code" placeholder="7-character room code"><button id="join">JOIN ROOM</button>')
 $('create').onclick=()=>roomScreen(makeCode(),true).catch(fail)
 $('join').onclick=()=>roomScreen($('code').value.trim().toUpperCase()).catch(fail)
}
$('play').onclick=async()=>{
 if(!ranked)return launch(fill([profile()],size),false)
 if(!online())return
 $('play').disabled=true
 try{
 let q=await read('queue/'+size)
 if(q&&Date.now()-q.at<35000&&q.host!==me.id&&await read('rooms/'+q.code+'/config')&&!await read('rooms/'+q.code+'/roster'))await roomScreen(q.code,false,true)
 else{let code=makeCode();await roomScreen(code,true,true);await write('queue/'+size,{code,host:me.id,at:Date.now()})}
 }catch(e){fail(e)}finally{$('play').disabled=false}
}
boot().then(enter).catch(e=>{$('load').textContent='Load failed · '+e.message;console.error(e)})
