// Appended only by CI to the disposable browser test copy.
window.mechanics=()=>{
 const assert=(v,msg)=>{if(!v)throw Error(msg)}
 window.restoreBots=(()=>{const original=bot;bot=()=>({});return ()=>bot=original})()
 const p=state.players[0],q=state.players[2]
 chosen=4;state.time=79;tick(.01);assert(p.gun===4,'selection')
 state.time=70
 let cell=nav.bases[0].find(k=>nav.a[k+4]!=null&&nav.a[k+1]!=null&&nav.a[k+2]!=null&&nav.a[k+3]!=null)
 p.x=nav.px(cell);p.z=nav.pz(cell);p.y=nav.a[cell];yaw=-Math.PI/2
 for(let i=1;i<state.players.length;i++)if(inWall({x:p.x+2,z:p.z,a:yaw},state.players[i].x,state.players[i].z))state.players[i].x=p.x
 signals.g++;tick(.01);assert(!p.wall&&state.walls.length===1,'barrier')
 assert(!visible(p,{x:p.x+3,z:p.z,y:p.y}),'barrier blocks fire')
 p.hp=23;signals.h++;tick(.01);p.heal=.01;tick(.02);assert(p.hp===88&&!p.kit,'heal')
 q.hp=0;q.bleed=8;q.x=p.x;q.z=p.z;q.y=p.y;keys.KeyE=true;p.rev=1.99;tick(.02);keys.KeyE=false
 assert(q.hp===45&&p.saves===1,'revive')
}
window.advance=()=>{window.restoreBots?.();state.time=-1;state.players[1].hp=0;tick(.016);state.time=0;tick(.016)}
window.fight=()=>{state.time=70;pitch=.17}
window.controls=()=>({w:keys.KeyW,joy:joy.z,fire:fire||keys.shoot,zoom,pitch,shots:state.players[0].shots})
window.rangeTest=()=>{
 const [p,q]=state.players
 const k=nav.bases[0].find(k=>[0,1,2,3,4,5,6,7,8].every(j=>nav.a[k+j]!=null&&Math.abs(nav.a[k+j]-nav.a[k])<.4))
 if(k===undefined)throw Error('No lane')
 state.walls=[];yaw=-Math.PI/2;pitch=0;state.time=70
 Object.assign(p,{x:nav.px(k),z:nav.pz(k),y:nav.a[k],gun:0,cd:0,ammo:30,hp:100,heal:0,re:0,j:0})
 Object.assign(q,{x:p.x+4,z:p.z+.57*10/16.65,y:p.y,j:0,hp:100,pose:'Aim'})
 for(let i=2;i<state.players.length;i++)state.players[i].hp=0
 clear()
 const ray=sight(p,yaw,0)
 q.z=ray.cam.z+(p.z-ray.cam.z)*(4+ray.back)/(14+ray.back)
 pitch=-.07;fire=true;tick(.01)
 if(p.critical||p.lastDamage!==24||q.hp!==76)throw Error('body damage '+p.lastDamage)
 p.cd=0;turn(0,-25,true);tick(.01);fire=false
 if(!p.critical||p.lastDamage!==43)throw Error('head damage '+p.lastDamage)
 draw(.01)
 if(!$('lastHit').textContent.includes('43 DMG')||!$('numbers').textContent.includes('HEADSHOT'))throw Error('missing damage')
}
