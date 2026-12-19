import { chromium } from 'playwright'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 p.on('pageerror',console.log);p.on('console',m=>console.log(m.text().slice(0,400)))
 await p.goto('http://127.0.0.1:4173');await p.waitForTimeout(1400)
 await p.screenshot({path:'/tmp/home.png'})
 const pic=await p.evaluate(()=>document.querySelector('#globe canvas')?.toDataURL('image/webp',.96))
 if(pic)writeFileSync('public/backup.webp',Buffer.from(pic.split(',')[1],'base64'))
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(600);await p.screenshot({path:'/tmp/mobile.png'})
 await p.click('#demo',{timeout:4000});await p.waitForTimeout(500);await p.screenshot({path:'/tmp/demo.png'})
}finally{await browser.close()}
