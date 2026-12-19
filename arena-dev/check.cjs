const {chromium}=require('playwright-core');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage']})
 try{
 const p=await b.newPage({viewport:{width:1120,height:650}})
 p.setDefaultTimeout(50000)
 let errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))})
 await p.goto('http://localhost:8765')
 const shot=async n=>{await p.waitForTimeout(450);await p.screenshot({path:'/tmp/proof/'+n+'.jpg'})}
 await shot('boot');await p.waitForSelector('#auth');await p.click('#toggle');await shot('auth');await p.click('#guest');await shot('lobby')
 await p.setViewportSize({width:942,height:830});await shot('ranger')
 await p.click('#custom');await shot('custom')
 const handle=p.locator('[data-id="trigger"]'),initial=await handle.boundingBox()
 await p.mouse.move(initial.x+30,initial.y+30);await p.mouse.down()
 await p.mouse.move(initial.x-25,initial.y+40,{steps:5});await p.mouse.up()
 if((await handle.boundingBox()).x>=initial.x-30)throw Error('HUD movement')
 await p.locator('#sizeHud').fill('120');await p.click('#applyHud')
 await p.click('#custom');if(await p.inputValue('#sizeHud')!=='120')throw Error('HUD save')
 await p.click('#resetHud');await p.click('#applyHud');await p.setViewportSize({width:844,height:390})
 await shot('landscape')
 await p.click('#armory');await p.click('[data-g="2"]')
 await p.click('#size button:last-child');await p.click('#play');await shot('deploy')
 for(let i=0;i<7;i++){
 await p.waitForFunction(n=>document.querySelector('#score').textContent.includes('R'+n+'/7'),i+1)
 if(!i){await shot('loadout');await p.evaluate(()=>window.mechanics());await shot('combat')}
 if(!i){
  await p.keyboard.down('w')
  if(!await p.evaluate(()=>controls().w))throw Error('keyboard input')
  await p.keyboard.up('w');await p.mouse.move(410,190);await p.mouse.down()
  await p.waitForFunction(()=>controls().shots>0);await p.mouse.down({button:'right'})
  if(!await p.evaluate(()=>controls().zoom))throw Error('mouse ADS')
  await p.mouse.up({button:'right'});await p.mouse.up()
  await p.evaluate(()=>document.exitPointerLock());await p.waitForTimeout(200)
  const cdp=await p.context().newCDPSession(p)
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  await touch('touchStart',{x:400,y:200,id:1});await touch('touchEnd')
  await p.waitForSelector('#trigger');await shot('touch')
  const finger=async(id,n)=>{const b=await p.locator(id).boundingBox();return {id:n,x:b.x+b.width/2,y:b.y+b.height/2}}
  const a=await finger('#stick',1),f=await finger('#trigger',2)
  await touch('touchStart',a);await touch('touchStart',a,f)
  const before=await p.evaluate(()=>controls().pitch)
  a.y-=33;f.y-=38;await touch('touchMove',a,f)
  console.log('Touch state',before,await p.evaluate(()=>controls()))
  await p.waitForFunction(n=>controls().pitch>n&&controls().joy>.4&&controls().fire,before,{timeout:3000})
  await touch('touchEnd')
  await p.evaluate(()=>rangeTest());await shot('headshot')
  await p.setViewportSize({width:1120,height:650})
  console.log('PASS keyboard mouse ADS multitouch drag damage and HUD')
 }
 await p.evaluate(()=>window.fight());await p.keyboard.down('w');await shot('map'+i);await p.keyboard.up('w')
 await p.evaluate(()=>window.advance())
 }
 await p.waitForSelector('#box[open]');await shot('end');await p.click('#back')
 await p.waitForSelector('#lobby');if(errors.length)throw Error(errors[0])
 console.log('PASS seven rounds')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
