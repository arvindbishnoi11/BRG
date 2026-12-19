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
 await p.click('#swap');await shot('ranger')
 await p.click('#armory');await p.click('[data-g="2"]')
 await p.click('#size button:last-child');await p.click('#play');await shot('deploy')
 for(let i=0;i<7;i++){
 await p.waitForFunction(n=>document.querySelector('#score').textContent.includes('R'+n+'/7'),i+1)
 if(!i){await shot('loadout');await p.evaluate(()=>window.mechanics());await shot('combat')}
 await p.evaluate(()=>window.fight());await p.keyboard.down('w');await shot('map'+i);await p.keyboard.up('w')
 await p.evaluate(()=>window.advance())
 }
 await p.waitForSelector('#box[open]');await shot('end');await p.click('#back')
 await p.waitForSelector('#lobby');if(errors.length)throw Error(errors[0])
 console.log('PASS seven rounds')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
