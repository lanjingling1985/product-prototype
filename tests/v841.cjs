'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {source,diff}=require('../product-prototype/scripts/project.cjs')
const compile=require('../product-prototype/scripts/handoff.cjs')
const dir='examples/service'
const base=source(dir)
const target=fs.mkdtempSync(path.resolve(process.argv[2]||'.','audit841-'))
const copy=path.join(target,'service')
fs.cpSync(dir,copy,{recursive:true})
const run=(...args)=>execFileSync(process.execPath,['product-prototype/scripts/workspace.cjs',...args,copy],{encoding:'utf8'})
const check=()=>JSON.parse(run('check'))
assert.equal(check().stale,false)
run('snapshot')
assert.equal(check().stale,false)
assert.deepEqual(check().untested,[])
fs.appendFileSync(path.join(copy,'app.js'),'\n// change\n')
assert.equal(check().stale,true)
console.log('Archive retains evidence, source edits invalidate it')
for(const edit of [
 x=>x.rulesVersion='2.0',
 x=>x.modules[1].dependsOn=[],
 x=>x.delivery.actions[0].allowedRoles.push('处理人')
]){
 const mod=structuredClone(base)
 edit(mod.data)
 const delta=diff(base,mod)
 assert(delta.pages.length&&delta.tasks.length&&delta.cases.length)
 if(mod.data.rulesVersion==='2.0')assert.equal(delta.tasks.length,3)
}
console.log('Rules, dependency, permission impact OK')
const {data,checks}=structuredClone(base)
const d=data.delivery
data._checks=checks
for(const a of d.actions){a.decision='confirmed';a.source='fixture'}
d.tasks[0].acceptance=['ReqC1']
const development={revision:'R',build:'B',tasks:{ReqT1:{status:'implemented',location:'fixture.ts'}}}
const report={revision:'R',build:'B',target:'本机测试环境 · Chromium',results:d.cases.map(c=>({id:c.id,status:c.id==='ReqC2'?'fail':'pass'}))}
compile(data,'R',null,development,report)
assert(d.pendingTasks.includes('ReqT1'))
assert(d.tasks.every(t=>t.readiness==='blocked'))
assert.equal(d.tasks[0].deliveryStatus.acceptance,'fail')
console.log('Unassigned failure blocks task and descendants')
async function test(){
 const br=await require('playwright').chromium.launch({channel:process.env.PROTOTYPE_BROWSER})
 try{
   const page=await br.newPage()
   page.setDefaultTimeout(3500)
   const verify=require('../examples/service/index.verify.cjs')
   const file=require('node:url').pathToFileURL(path.resolve(dir,'index.html')).href
   const r=await verify(page,file,[
     {steps:[['hidden','#req-submiit']]},
     {steps:[['removed','#req-submiit']]},
     {steps:[['absent','#req-submiit']]},
     {steps:[['visible','#req-submit'],['hidden','#req-submiit']]}
   ])
   assert(r.every(x=>x.status==='fail'))
   console.log('Missing controls never satisfy hidden or removed')
   await page.click('#review summary')
   await page.fill('#noteInput','回归测试')
   await page.click('#sendReview')
   const initial=await page.evaluate(()=>structuredClone(prefs.feedback[0]))
   const payload={format:'review-1',project:'demo-service',items:[initial]}
   const change=await page.evaluate(row=>{revise8(row,{done:true,state:'已处理',result:'已完成'});return row},initial)
   const merge=row=>page.evaluate(p=>merge8(p),{...payload,items:[row]})
   await merge(change)
   await merge(initial)
   assert.equal(await page.textContent('#pending'),'0')
   const variant={...change,result:'另一种意见'}
   await merge(variant)
   assert.equal(await page.textContent('#pending'),'1')
   await page.getByText('采用此版本').first().click()
   await merge(variant)
   await merge(change)
   await page.reload()
   assert.equal(await page.textContent('#pending'),'0')
   assert.equal(await page.locator('.comment').count(),1)
   console.log('New revisions, conflicts, resolution and replay OK')
 }finally{await br.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
