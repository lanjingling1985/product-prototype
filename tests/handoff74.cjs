'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const {source,diff,progress}=require('../product-prototype/scripts/project.cjs')
const compile=require('../product-prototype/scripts/handoff.cjs')
const root='examples/service',tmp=fs.mkdtempSync(path.join(process.argv[2]||'.','check74-'))
const base=source(root)
const edited=structuredClone(base)
const k='modules/requester/checks.json'
const list=JSON.parse(edited.files[k])
list[0].steps.push(['visible','#req-title'])
edited.files[k]=JSON.stringify(list)
const impact=diff(base,edited)
assert(impact.tasks.includes('ReqT1')&&impact.primary.includes('request-new')&&impact.cases.includes('ReqC1'))
const project=structuredClone(base.data)
project.pages.push({id:'home',group:'公共',role:'全部',title:'首页',summary:'测试',notes:[]})
project._checks=base.checks
compile(project,'test',null)
progress(project)
assert.equal(project.delivery.progress.flatMap(m=>m.pages).length,5)
assert.equal(project.delivery.progress[0].id,'_shared')
const proof={revision:'A',build:'dev1',tasks:{ReqT1:{status:'implemented',location:'src/requests.ts'}}}
const report={revision:'A',build:'dev1',target:'本机测试环境 · Chromium',results:base.data.delivery.cases.map(({id})=>({id,status:'pass'}))}
function verifyState(dev,impl){
 const data=structuredClone(base.data)
 for(const a of data.delivery.actions){a.decision='confirmed';a.source='测试样本'}
 data._checks=base.checks
 compile(data,'A',null,dev,impl)
 return data.delivery.pendingTasks
}
assert.equal(verifyState(null,null).length,3)
assert(!verifyState(proof,report).includes('ReqT1'))
assert(verifyState(proof,{...report,build:'dev2'}).includes('ReqT1'))
assert(verifyState({...proof,revision:'B'},report).includes('ReqT1'))
assert(verifyState(proof,{...report,results:[]}).includes('ReqT1'))
assert(verifyState(proof,{...report,target:'离线原型 · Chromium'}).includes('ReqT1'))
const read=f=>JSON.parse(fs.readFileSync(f))
for(const folder of [root,'费用审批示例']){
 const d=read(folder+'/index.handoff.json').delivery
 assert.equal(d.schemaVersion,'6.0')
 assert.equal(d.pendingTasks.length,d.tasks.length)
 assert.equal(d.validation.stale,false)
}
async function test(){
 const browser=await require('playwright').chromium.launch({channel:process.env.PROTOTYPE_BROWSER})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:920}})
  page.setDefaultTimeout(4500)
  await page.goto(pathToFileURL(path.resolve(root,'index.html')).href)
  await page.click('[data-view=ai]')
  assert.equal(await page.textContent('#count7'),'3 项任务 · 10 条用例')
  assert((await page.innerText('#board')).includes('研发未核实'))
  await page.selectOption('#scope7','module:processor')
  const promise=page.waitForEvent('download')
  await page.click('#export7')
  const pack=read(await (await promise).path())
  assert.equal(pack.tasks.length,2)
  assert.equal(pack.dependsOn[0].id,'ReqT1')
  assert(pack.actions.some(a=>a.id==='ReqA1'))
  assert.equal(pack.cases.length,10)
  assert(pack.pages.some(p=>p.id==='request-new'))
  await page.screenshot({path:path.join(tmp,'handoff.png')})
  await page.setViewportSize({width:390,height:844})
  await page.screenshot({path:path.join(tmp,'narrow.png')})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  const fixture=path.join(tmp,'negative')
  for(const [f,data] of Object.entries(base.files)){
    const file=path.join(fixture,f)
    fs.mkdirSync(path.dirname(file),{recursive:true})
    fs.writeFileSync(file,data)
  }
  const app=path.join(fixture,'modules/requester/app.js')
  fs.appendFileSync(app,"\napi.root.insertAdjacentHTML('beforeend','<button>漏标按钮</button>');api.toast('漏标提示');\n")
  const file=path.resolve(fixture,'index.html')
  execFileSync(process.execPath,['product-prototype/scripts/build.cjs',fixture,file])
  const verify=require(path.resolve(fixture,'index.verify.cjs'))
  const results=await verify(page,pathToFileURL(file).href,[{id:'probe',title:'反向测试',steps:[['visible','#req-title']]}])
  assert.equal(results[0].status,'fail')
  assert.match(results[0].detail,/漏标按钮/)
  assert.match(results[0].detail,/漏标提示/)
  console.log('V7.4 checks passed',tmp,results[0].detail)
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
