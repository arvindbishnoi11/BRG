// Appended only by CI to the disposable browser test copy.
window.mechanics=()=>{
 const assert=(v,msg)=>{if(!v)throw Error(msg)}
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
window.advance=()=>{state.time=-1;state.players[1].hp=0;tick(.016);state.time=0;tick(.016)}
window.fight=()=>{state.time=70;pitch=.17}
