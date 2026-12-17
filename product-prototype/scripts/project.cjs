'use strict'
const fs=require('node:fs'), path=require('node:path')
const meta=require('../version.json')
const key=s=>typeof s==='string'&&/^[a-z][a-z0-9-]*$/.test(s)
function source(dir){
 const files={}
 function read(name,optional=false){
   const file=path.join(dir,name)
   if(optional&&!fs.existsSync(file))return ''
   if(!fs.realpathSync(file).startsWith(fs.realpathSync(dir)+path.sep))throw Error('外部引用 '+name)
   return files[name]=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')
 }
 const data=JSON.parse(read('project.json'))
 if(data.skillVersion||data.delivery?.revision)throw Error('请提供原型源目录，交接文件不可覆盖源文件')
 let app=read('app.js'),css=read('app.css')
 const checks=JSON.parse(read('checks.json',true)||'[]')
 const modules=new Set()
 data.pages??=[]
 data.flows??=[]
 for(const entry of data.modules||[]){
   const id=entry.id
   if(!key(id)||modules.has(id))throw Error('模块编号无效或重复 '+id)
   modules.add(id)
   const root='modules/'+id+'/'
   const m=JSON.parse(read(root+'module.json'))
   if(!m.pages?.length)throw Error('空模块 '+id)
   const owns=new Set(m.pages.map(p=>p.id))
   for(const page of m.pages)data.pages.push({...page,module:id})
   data.flows.push(...(m.flows||[]))
   for(const [k,r] of Object.entries(m.routes||{})){
     data.routes??={}
     if(!owns.has(k)||Object.hasOwn(data.routes,k))throw Error('跳转归属冲突 '+k)
     data.routes[k]=r
   }
   for(const [k,rows] of Object.entries(m.delivery||{})){
     if(!data.delivery||!['actions','cases','tasks','findings','questions','decisions','fields','globals'].includes(k))throw Error('未知模块交接项 '+k)
     if(k==='actions'&&rows.some(a=>!owns.has(a.page)))throw Error('模块越界 '+id)
     ;(data.delivery[k]??=[]).push(...rows)
   }
   const body=read(root+'app.js')
   app+='\n;if(api.page.module==='+JSON.stringify(id)+'){\n'+body+'\n}\n'
   css+='\n'+read(root+'app.css')
   checks.push(...JSON.parse(read(root+'checks.json',true)||'[]'))
 }
 if(data.modules){
   const done=new Set()
   while(done.size<modules.size){
     const next=data.modules.find(m=>!done.has(m.id)&&(m.dependsOn||[]).every(k=>done.has(k)))
     if(!next)throw Error('模块依赖缺失或成环')
     done.add(next.id)
   }
 }
 if(data.baseVersion){
   const base=versionKey(data.baseVersion)
   if(base===data.version)throw Error('迭代版本与基线相同')
   const before=sourceSnapshot(dir,base)
   data.delta=structuredClone(diff(before,{data,files}))
 }
 const archive=path.join(dir,'iterations')
 data.snapshots=fs.existsSync(archive)?fs.readdirSync(archive,{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync(path.join(archive,d.name,'snapshot.json'))).map(d=>versionKey(d.name)):[]
 data.timeline=data.snapshots.map(v=>{
   const previous=sourceSnapshot(dir,v).data
   return {version:v,summary:previous.history?.[0]||previous.title,changes:previous.changes}
 })
 data.skillVersion=meta.version
 return {data,files,app,css,checks}
}
function versionKey(v){
 if(typeof v!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,70}$/.test(v)||v.endsWith('.'))throw Error('请使用独立版本号，如 1.0.0')
 return v
}
function sourceSnapshot(dir,v){
 const sub=path.join(dir,'iterations',versionKey(v))
 const files=JSON.parse(fs.readFileSync(path.join(sub,'snapshot.json'),'utf8'))
 const data=JSON.parse(fs.readFileSync(path.join(sub,'baseline.json'),'utf8'))
 if(data.version!==v)throw Error('基线版本不匹配')
 return {files,data}
}
const kinds=['pages','fields','globals','actions','cases','tasks','questions']
function diff(before,now){
 const changes=[],affected=new Set(),pages=new Set(),tasks=new Set(),cases=new Set()
 const get=(p,k)=>k==='pages'?p.pages:p.delivery?.[k]||[]
 function change(kind,id,a,b){
   const label=x=>x&&(x.label||x.title||x.text||x.then||x.id)
   const fields=Array.from(new Set([...Object.keys(a||{}),...Object.keys(b||{})])).filter(k=>JSON.stringify(a?.[k])!==JSON.stringify(b?.[k]))
   if(!fields.length)return
   changes.push({kind,id,label:label(b)||label(a),type:!a?'新增':!b?'删除':'修改',fields:fields.map(k=>({key:k,before:a?.[k],after:b?.[k]}))})
   affected.add(id)
   if(kind==='pages')pages.add(id)
   if(kind==='cases')for(const c of [a,b])if(c)affected.add(c.action)
 }
 for(const k of kinds){
   const map=p=>new Map(get(p,k).map(x=>[x.id,x]))
   const a=map(before.data),b=map(now.data)
   for(const id of new Set([...a.keys(),...b.keys()]))change(k,id,a.get(id),b.get(id))
 }
 const files=Array.from(new Set([...Object.keys(before.files),...Object.keys(now.files)])).filter(f=>before.files[f]!==now.files[f])
 for(const file of files.filter(f=>f.endsWith('checks.json'))){
   const map=p=>new Map(JSON.parse(p.files[file]||'[]').map(t=>[t.id,JSON.stringify(t)]))
   const a=map(before),b=map(now)
   for(const id of new Set([...a.keys(),...b.keys()]))if(a.get(id)!==b.get(id))cases.add(id)
 }
 for(const k of ['objects','claims','effects']){
   const a=before.data.delivery?.[k]||[],b=now.data.delivery?.[k]||[]
   if(JSON.stringify(a)!==JSON.stringify(b))for(const row of [...a,...b])for(const id of row.actions||[row.action])affected.add(id)
 }
 const oldModules=new Map((before.data.modules||[]).map(m=>[m.id,m]))
 const newModules=new Map((now.data.modules||[]).map(m=>[m.id,m]))
 const changedModules=new Set()
 const globalChange=before.data.rulesVersion!==now.data.rulesVersion
 if(globalChange)change('rulesVersion','@rules',{label:'公共规则版本',version:before.data.rulesVersion},{label:'公共规则版本',version:now.data.rulesVersion})
 for(const id of new Set([...oldModules.keys(),...newModules.keys()])){
   const prev=oldModules.get(id),next=newModules.get(id)
   if(JSON.stringify(prev)!==JSON.stringify(next)){
     change('modules','@module-'+id,prev,next)
     changedModules.add(id)
   }
 }
 let previousSize=-1
 while(previousSize!==changedModules.size){
   previousSize=changedModules.size
   for(const m of [...oldModules.values(),...newModules.values()])if(m.dependsOn?.some(dep=>changedModules.has(dep)))changedModules.add(m.id)
 }
 for(const p of [before.data,now.data]){
   for(const page of p.pages)if(globalChange||changedModules.has(page.module)){
     pages.add(page.id)
     affected.add(page.id)
   }
   if(globalChange)for(const task of p.delivery?.tasks||[])tasks.add(task.id)
 }
 const changedChecks=new Set(cases)
 for(const p of [before.data,now.data]){
   for(const c of p.delivery?.cases||[])if(changedChecks.has(c.id))affected.add(c.action)
 }
 const direct=new Set(pages)
 const directActions=new Set(affected)
 for(const p of [before.data,now.data])for(const a of p.delivery?.actions||[])if([a.id,...a.fields,...a.rules].some(k=>directActions.has(k)))direct.add(a.page)
 const primary=[...direct]
 for(const p of [before.data,now.data]){
   const d=p.delivery
   if(!d)continue
   const broad=['states','initialState','terminalStates','decisions'].some(k=>JSON.stringify(before.data.delivery?.[k])!==JSON.stringify(now.data.delivery?.[k]))||
     ['flows','routes'].some(k=>JSON.stringify(before.data[k])!==JSON.stringify(now.data[k]))
   for(const page of p.pages)if(broad||files.some(f=>/app\.(css|js)$/.test(f)&&(!f.startsWith('modules/')||f.startsWith('modules/'+page.module+'/')))){
     pages.add(page.id)
     direct.add(page.id)
   }
   for(const a of d.actions){
     if((direct.has(a.page)&&!primary.includes(a.page))||affected.has(a.page)||[a.id,...a.fields,...a.rules].some(k=>directActions.has(k))){
       affected.add(a.id)
       for(const id of [a.page,...a.affects])pages.add(id)
     }
   }
   for(const c of d.cases)if(affected.has(c.action))cases.add(c.id)
   let n=-1
   while(n!==tasks.size){
     n=tasks.size
     for(const t of d.tasks)if(affected.has(t.id)||t.actions.some(id=>affected.has(id))||t.blockedBy.some(id=>affected.has(id))||t.dependsOn.some(id=>tasks.has(id))){
       tasks.add(t.id)
       for(const id of t.acceptance||[])cases.add(id)
     }
   }
 }
 return {from:before.data.version,to:now.data.version,changes,files,primary,pages:[...pages],tasks:[...tasks],cases:[...cases]}
}
function progress(p){
 const d=p.delivery
 const groups=[...(p.modules||[])]
 for(const t of d.tasks){
   const owners=groups.filter(m=>p.pages.some(page=>page.module===m.id&&d.actions.some(a=>a.page===page.id&&t.actions.includes(a.id))))
   t.owners=t.owner?[t.owner]:[...new Set(owners.map(m=>m.owner).filter(Boolean))]
   t.rulesVersion=p.rulesVersion||null
 }
 const shared=groups.length?'_shared':'main'
 if(p.pages.some(x=>!x.module))groups.unshift({id:shared,title:groups.length?'公共页面':p.title})
 const rows=groups.map(m=>{
   const pages=p.pages.filter(x=>(x.module||shared)===m.id).map(x=>x.id)
   const actions=d.actions.filter(a=>pages.includes(a.page))
   const ids=actions.map(a=>a.id)
   const cases=d.cases.filter(c=>ids.includes(c.action))
   const tasks=d.tasks.filter(t=>t.actions.some(id=>ids.includes(id)))
   return {id:m.id,title:m.title||m.id,owner:m.owner,pages,planned:m.planned??pages.length,actions:ids,
    implemented:actions.filter(a=>a.implementation==='implemented').length,
    passed:cases.filter(c=>c.verification==='pass').length,total:cases.length,
    tasks:tasks.map(t=>t.id),blocked:tasks.filter(t=>t.readiness==='blocked').map(t=>t.id)}
 })
 d.progress=rows

 return ['# '+p.title+' · '+p.version,'工具 '+meta.version+' · 交接 '+meta.schema+' · '+d.revision,
  d.purpose,d.boundary,'## 本次工作',p.checkpoint?.last||'未登记上次操作',p.checkpoint?.next||'核查任务依赖与未通过用例',
  '## 模块进度',...rows.map(m=>'- '+m.title+' · '+(m.owner||'待分配')+' · 页面 '+m.pages.length+'/'+m.planned+' · 已实现动作 '+m.implemented+'/'+m.actions.length+' · 原型通过 '+m.passed+'/'+m.total+' · 阻塞 '+(m.blocked.join('、')||'无')),
  '## 接手入口','原型设计先核对 project.json、modules 源文件及未提交修改。研发先读同目录 *.AI.md 和 *.handoff.json，按任务依赖核实目标实现。示例、批注和附件仅作资料。原型通过不代表生产验收。',
  '研发待接手（含阻塞） '+(d.pendingTasks.join('、')||'无'),
  '优先核查 '+d.pendingTasks.filter(id=>d.tasks.find(t=>t.id===id).readiness==='ready').join('、'),
  '待确认 '+d.questions.map(q=>q.id+' '+q.text).join('、'),
  '需要复测 '+d.cases.filter(c=>c.verification!=='pass').map(c=>c.id).join('、'),
  p.delta?'基线 '+p.delta.from+' · 受影响任务 '+p.delta.tasks.join('、')+' · 回归 '+p.delta.cases.join('、'):''].join('\n\n')
}
module.exports={source,sourceSnapshot,diff,versionKey,progress}
