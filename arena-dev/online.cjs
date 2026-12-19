const {chromium}=require('playwright-core')
const fs=require('fs')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage']})
 try{
  const open=async name=>{
   const p=await b.newPage({viewport:{width:900,height:540}})
   p.setDefaultTimeout(30000)
   p.on('pageerror',e=>console.error(e.message))
   p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,150))})
   await p.goto('http://127.0.0.1:8765/')
   await p.waitForSelector('#auth');await p.click('#toggle')
   await p.fill('#name',name);await p.fill('#email',name+'@example.test');await p.fill('#password','demo-password')
   await p.click('#login');await p.waitForSelector('#lobby');await p.waitForSelector('#swap:text("RANGER")')
   return p
  }
  const a=await open('Alpha'),c=await open('Bravo')
  const uid=(await c.textContent('#userid')).split(' · ')[1]
  await a.click('#friends');await a.fill('#search',uid);await a.click('#find');await a.click('#request')
  await a.waitForSelector('#msg:text("Request sent")');await a.click('#back')
  await c.click('#friends');await c.click('#requests button');await c.waitForSelector('#requests button:text("Friend")');await c.click('#back')
  console.log('PASS email signup and friends')
  await a.click('#rooms');await a.click('#create');await a.waitForSelector('#team')
  const code=(await a.textContent('#box h2')).split(' ')[1]
  await c.click('#rooms');await c.fill('#code',code);await c.click('#join')
  await a.waitForSelector('#team p:nth-child(2)');await a.click('#go')
  for(let p of [a,c])await p.waitForSelector('#score:text("R1/7")')
  await c.click('#kits button:nth-child(5)');await c.waitForSelector('#ammo:text("SVD")');console.log('PASS private room sync and remote loadout')
  for(let p of [c,a]){await p.click('#pause');await p.click('#quit')}
  for(let p of [a,c]){
   await p.click('#mode button:nth-child(2)');await p.click('#play')
   if(p===a){await p.waitForSelector('#team');await p.waitForTimeout(1000)}
  }
  for(let p of [a,c])await p.waitForSelector('#score:text("R1/7")')
  console.log('PASS ranked start')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
