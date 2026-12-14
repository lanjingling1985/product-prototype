'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {pathToFileURL}=require('node:url')
const {source}=require('../product-prototype/scripts/project.cjs')
const run=(script,...args)=>execFileSync(process.execPath,['product-prototype/scripts/'+script+'.cjs',...args],{stdio:'inherit'})
const tmp=fs.mkdtempSync(path.join(process.argv[2]||'.','test-v7-'))
const write=(name,value)=>fs.writeFileSync(path.join(tmp,name),typeof value==='string'?value:JSON.stringify(value))
const modules=[]
const expected=[]
for(let i=1;i<=9;i++){
 const id='module-'+i,dir='modules/'+id+'/'
 modules.push({id,title:'组 '+i})
 fs.mkdirSync(path.join(tmp,dir),{recursive:true})
 const pages=Array.from({length:12},(_,n)=>({id:id+'-'+n,title:'任务 '+i+' / '+n,role:'角色 '+(i%3),group:id,summary:'合并测试',notes:[]}))
 expected.push(...pages.map(p=>p.id))
 write(dir+'module.json',{pages})
 write(dir+'app.js','api.root.textContent=api.page.id')
 write(dir+'app.css','')
}
const root={title:'合并压力测试',start:expected[0],version:'1.0',expected,modules}
write('app.js','')
write('app.css','')
write('project.json',{...root,modules:[...modules,modules[0]]})
assert.throws(()=>source(tmp),/重复/)
write('project.json',{...root,modules:[{...modules[0],dependsOn:['module-1']},...modules.slice(1)]})
assert.throws(()=>source(tmp),/成环/)
write('project.json',root)
run('build',tmp,path.join(tmp,'index.html'))
for(const dir of ['费用审批示例','examples/service','组件体验']){
 const build=()=>run('build',dir,path.join(dir,'index.html'),'--replace')
 build()
 if(dir!=='组件体验'){
   execFileSync(process.execPath,[path.join(dir,'index.verify.cjs')],{stdio:'inherit'})
   build()
   const d=JSON.parse(fs.readFileSync(path.join(dir,'index.handoff.json'))).delivery
   assert(d.cases.every(c=>c.verification==='pass'))
   assert.equal(d.inspection.issues.length,0)
 }
}
async function browserTest(){
 const browser=await require('playwright').chromium.launch({channel:process.env.PROTOTYPE_BROWSER})
 try{
   const errors=[]
   const page=await browser.newPage({viewport:{width:1440,height:920}})
   page.setDefaultTimeout(4000)
   page.on('pageerror',e=>errors.push(e.message))
   const visit=dir=>page.goto(pathToFileURL(path.resolve(dir,'index.html')).href)
   await visit(tmp)
   for(const id of expected){
     await page.locator('.navbtn[data-go="'+id+'"]').click()
     assert((await page.locator('article').innerText()).includes(id))
   }
   await visit('费用审批示例')
   await page.click('[data-scope=changed]')
   await page.click('.navbtn[data-go=review]')
   await page.click('.diff7 summary')
   assert((await page.innerText('.diff7')).includes('请直接重试'))
   await page.screenshot({path:path.join(tmp,'desktop.png')})
   await page.click('#history')
   await page.selectOption('#timeline7 select','V6.0')
   const popup=page.waitForEvent('popup')
   await page.click('#timeline7 a')
   const old=await popup
   await old.waitForSelector('#version',{state:'attached'})
   assert.equal(await old.textContent('#version'),'V6.0')
   await old.close()
   await page.click('#timeline7 button')
   await page.click('[data-view=ai]')
   await page.selectOption('#scope7','delta')
   assert((await page.innerText('#count7')).includes('任务'))
   const request=page.waitForEvent('download')
   await page.click('#export7')
   const pack=JSON.parse(fs.readFileSync(await (await request).path()))
   assert.equal(pack.delta.from,'V6.0')
   assert(pack.tasks.length&&pack.cases.length)
   await visit('examples/service')
   await page.click('[data-view=ai]')
   await page.selectOption('#scope7','module:requester')
   assert.equal(await page.textContent('#count7'),'1 项任务 · 6 条用例')
   await page.setViewportSize({width:390,height:844})
   await visit('examples/service')
   await page.waitForSelector('#req-title')
   await page.screenshot({path:path.join(tmp,'mobile.png')})
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   assert.deepEqual(errors,[])
   console.log('Checks passed',tmp)
 }finally{await browser.close()}
}
browserTest().catch(e=>{console.error(e);process.exitCode=1})
