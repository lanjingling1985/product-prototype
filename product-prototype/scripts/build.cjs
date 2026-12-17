'use strict'
const fs = require('node:fs')
const path = require('node:path')
const [dir, output, flag] = process.argv.slice(2)
if (!dir || !output || !/\.html$/i.test(output)) throw Error('node build.cjs <source-dir> <output.html> [--replace]')
const read = name => fs.readFileSync(path.join(dir,name),'utf8').replace(/^\uFEFF/,'')
const {source,progress}=require('./project.cjs')
const {data,app,css,files:inputs,checks}=source(dir)
new Function('api',app) // Syntax only. Business code runs in the exported page.
const {pages,flows,start} = data
const types = '页面 交互 业务 字段 数据 状态 权限 验收'.split(' ')
const ids = new Set(), valid = s=>typeof s==='string' && s.trim().length>0
function check(ok,msg){if(!ok) throw Error(msg)}
check(valid(data.title)&&Array.isArray(pages)&&pages.length&&Array.isArray(flows),'需要 title、pages、flows')
for (const p of pages) {
  check(valid(p.id)&&/^[a-z][a-z0-9-]*$/.test(p.id)&&!ids.has(p.id),'页面 ID 无效或重复 '+p.id)
  ids.add(p.id)
  check([p.group,p.title,p.role,p.summary].every(valid),'缺少页面资料 '+p.id)
  check(Array.isArray(p.notes)&&p.notes.every(n=>Array.isArray(n)&&n.length===4&&types.includes(n[0])&&n.every(valid)&&/^[a-z][a-z0-9-]*$/.test(n[1])),'标注格式错误 '+p.id)
  check(!p.states||Array.isArray(p.states)&&p.states.every(valid)&&new Set(p.states).size===p.states.length,'状态无效 '+p.id)
}
check(ids.has(start),'起始页不存在')
for (const f of flows){
  check(valid(f.title)&&Array.isArray(f.steps)&&f.steps.length,'流程为空')
  for(const [id,label] of f.steps)check(ids.has(id)&&valid(label),'流程节点无效 '+id)
}
if(data.expected)for(const id of data.expected)check(ids.has(id),'缺页 '+id)
const hash=require('node:crypto').createHash('sha256')
// Archive navigation changes independently of the executable prototype.
const {snapshots,timeline,...behavior}=data
hash.update(JSON.stringify(inputs)).update(JSON.stringify(behavior)).update(data.skillVersion)
for(const name of ['reviewer.html','delivery.js','delivery.css','review.js','review.css','v6.js','v6.css','v7.js','v7.css','v8.js','v8.css','vendor/versions.json'])hash.update(fs.readFileSync(path.join(__dirname,'../assets/',name)))
for(const name of ['quality.cjs','handoff.cjs','verify.cjs','inspect.cjs','analysis.cjs','project.cjs','build.cjs'])hash.update(fs.readFileSync(path.join(__dirname,name)))
for(const file of fs.readdirSync(path.join(__dirname,'../assets/vendor')).sort()){
 if(/\.(js|css)$/.test(file))hash.update(fs.readFileSync(path.join(__dirname,'../assets/vendor',file)))
}
const revision=hash.digest('hex')
const evidence=fs.existsSync(path.join(dir,'verification.json'))?JSON.parse(read('verification.json')):null
const report=name=>fs.existsSync(path.join(dir,name))?JSON.parse(read(name)):null
if(data.delivery)data._checks=checks
const guide=data.delivery?require('./handoff.cjs')(data,revision,evidence,report('development.json'),report('implementation.json')):''
const startGuide=data.delivery?progress(data):''
const packs={web:['vue','element-plus'],mobile:['vue','vant'],ai:['vue','element-plus','icons-vue','vue-element-plus-x']}
const bundle={}
for(const p of pages){
  if(!p.kit)continue
  check(Object.hasOwn(packs,p.kit),'未知组件库 '+p.kit)
  for(const name of packs[p.kit]){
    if(bundle[name])continue
    const base=path.join(__dirname,'../assets/vendor/',name)
    const file=ext=>fs.readFileSync(base+ext,'utf8')
    bundle[name]={js:file('.js'),css:fs.existsSync(base+'.css')?file('.css'):'',license:file('.LICENSE.txt')}
  }
}
const asset=name=>fs.readFileSync(path.join(__dirname,'../assets/',name),'utf8')
const plugins=asset('review.js').replace('/*PACKS*/',()=>JSON.stringify(packs)).replace('/*BUNDLE*/',()=>JSON.stringify(bundle).replaceAll('<','\\u003c'))
const template = fs.readFileSync(path.join(__dirname,'../assets/reviewer.html'),'utf8')
const values = {PLUGINS:plugins+'\nconst guide='+JSON.stringify(guide).replaceAll('<','\\u003c')+';\n'+asset('delivery.js')+'\n'+asset('v6.js')+'\n'+asset('v7.js')+'\n'+asset('v8.js'),EXTRA:asset('review.css')+'\n'+asset('delivery.css')+'\n'+asset('v6.css')+'\n'+asset('v7.css')+'\n'+asset('v8.css'),DATA:JSON.stringify(data).replaceAll('<','\\u003c'),APP:app.replace(/<\/script/gi,'<\\/script'),CSS:css.replace(/<\/style/gi,'<\\/style')}
const html = template.replace(/%%(DATA|APP|CSS|PLUGINS|EXTRA)%%/g,(_,key)=>values[key])
const stem=output.slice(0,-5)
const files=[[output,html]]
if(data.delivery&&checks.length){
 for(const c of checks)check(data.delivery.cases.some(t=>t.id===c.id)&&c.steps.length,'检查用例 '+c.id)
 check(new Set(checks.map(c=>c.id)).size===checks.length,'重复检查编号')
 files.push([stem+'.verify.cjs',fs.readFileSync(path.join(__dirname,'verify.cjs'),'utf8').replace('/*CHECKS*/[]',()=>JSON.stringify(checks)).replace('/*REV*/null',JSON.stringify(revision))])
}
if(guide)files.push([path.join(path.dirname(output),'AI-START.md'),startGuide],[stem+'.AI.md',guide],[stem+'.handoff.json',JSON.stringify(data,null,2)])
if(flag==='--check'){
 console.log(JSON.stringify({pages:pages.length,checks:checks.length,stale:data.delivery?.validation?.stale,issues:data.delivery?.inspection.issues,untested:data.delivery?.cases.filter(c=>c.verification!=='pass').map(c=>c.id),modules:data.delivery?.progress,delta:data.delta?.tasks},null,2))
 process.exitCode=data.delivery?.inspection.issues.some(i=>i.severity==='高')?1:0
 return
}
fs.mkdirSync(path.dirname(output),{recursive:true})
for(const [file] of files)check(flag==='--replace'||!fs.existsSync(file),'已有文件 '+file)
for(const [file,content] of files)fs.writeFileSync(file,content,{flag:flag==='--replace'?'w':'wx'})
console.log(pages.length+' pages, '+flows.length+' flows, '+pages.reduce((a,p)=>a+p.notes.length,0)+' notes')
