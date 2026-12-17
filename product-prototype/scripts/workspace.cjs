'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {execFileSync}=require('node:child_process')
const {source,sourceSnapshot,versionKey}=require('./project.cjs')
const meta=require('../version.json')
const [cmd,folder,arg,out]=process.argv.slice(2)
const dir=path.resolve(folder||'.')
const build=path.join(__dirname,'build.cjs')
const read=f=>fs.readFileSync(path.join(dir,f),'utf8')
const write=(f,value)=>fs.writeFileSync(f,JSON.stringify(value,null,2)+'\n',{flag:'wx'})
function run(root,flag){
 execFileSync(process.execPath,[build,root,path.join(root,'index.html'),flag],{stdio:'inherit'})
}
function copy(dir,target,files){
 for(const file of files){
   const to=path.join(target,file)
   fs.mkdirSync(path.dirname(to),{recursive:true})
   fs.copyFileSync(path.join(dir,file),to,fs.constants.COPYFILE_EXCL)
 }
}
function safeNew(target){
 if(fs.existsSync(target))throw Error('请指定不存在的目标目录 '+target)
 fs.mkdirSync(target,{recursive:true})
}
function archived(root){
 const container=path.join(root,'iterations')
 if(!fs.existsSync(container))return []
 return fs.readdirSync(container,{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync(path.join(container,d.name,'snapshot.json'))).map(d=>versionKey(d.name))
}
function copyHistory(target){
 for(const v of archived(dir)){
   const sub=path.join('iterations',v)
   copy(dir,target,['snapshot.json','baseline.json','index.html'].map(f=>path.join(sub,f)))
 }
}
function snapshot(){
 run(dir,'--check')
 const {data,files}=source(dir)
 const v=versionKey(data.version)
 const root=path.join(dir,'iterations',v)
 if(fs.existsSync(root))throw Error('已存在版本 '+v)
 const temp=fs.mkdtempSync(path.join(dir,'.snapshot-'))
 execFileSync(process.execPath,[build,dir,path.join(temp,'index.html')],{stdio:'inherit'})
 fs.mkdirSync(root,{recursive:true})
 write(path.join(root,'baseline.json'),data)
 write(path.join(root,'snapshot.json'),files)
 fs.renameSync(path.join(temp,'index.html'),path.join(root,'index.html'))
 for(const f of ['index.verify.cjs','index.handoff.json','index.AI.md','AI-START.md']){
   const file=path.join(temp,f)
   if(fs.existsSync(file))fs.unlinkSync(file)
 }
 fs.rmdirSync(temp)
 console.log('已归档 '+v)
}
async function main(){
 if(cmd==='integrity'){
   const base=path.resolve(__dirname,'..')
   const list=JSON.parse(fs.readFileSync(path.join(base,'manifest.json'),'utf8'))
   const failed=Object.entries(list).filter(([k,v])=>{
     const file=path.resolve(base,k)
     return !file.startsWith(base+path.sep)||!fs.existsSync(file)||crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==v
   })
   if(failed.length)throw Error('文件缺失或已更改 '+failed.map(([k])=>k).join(', '))
   console.log('已核对 '+Object.keys(list).length+' 个文件')
   return
 }
 if(cmd==='doctor'){
   const root=path.join(__dirname,'..')
   const has=f=>fs.existsSync(path.join(root,f))
   const report={...meta,node:process.version,platform:process.platform,skillRoot:root,
    installed:['.codex','.claude','.agents'].filter(k=>fs.existsSync(path.join(require('os').homedir(),k,'skills','product-prototype','SKILL.md'))),
    writeAccess:false,browser:'未检测到本地 Playwright',agents:'由宿主确认，缺省串行'}
   try{fs.accessSync(dir,fs.constants.R_OK|fs.constants.W_OK);report.writeAccess=true}catch{}
   const files=['SKILL.md','version.json','assets/reviewer.html','assets/vendor/versions.json',...['build','verify','analysis','inspect','quality','handoff','project','workspace'].map(s=>'scripts/'+s+'.cjs'),
    ...['review','delivery','v6','v7','v8'].flatMap(s=>['js','css'].map(ext=>'assets/'+s+'.'+ext)),
    ...['vue','element-plus','icons-vue','vant','vue-element-plus-x'].flatMap(s=>['js','LICENSE.txt',...(['vue','icons-vue','vue-element-plus-x'].includes(s)?[]:['css'])].map(ext=>'assets/vendor/'+s+'.'+ext)),
    ...Array.from(fs.readFileSync(path.join(root,'SKILL.md'),'utf8').matchAll(/\]\((references\/[^)]+)\)/g),m=>m[1])]
   report.missing=files.filter(f=>!has(f))
   try{
     const pw=require(require.resolve('playwright',{paths:[dir,__dirname]}))
     report.browser=fs.existsSync(pw.chromium.executablePath())?'Chromium 可用，仍需实际运行':process.env.PROTOTYPE_BROWSER||'Playwright 已安装，需指定浏览器'
   }catch{}
   if(report.missing.length)process.exitCode=1
   return console.log(report)
 }
 if(cmd==='update'){
   const res=await fetch('https://api.github.com/repos/'+meta.repository+'/releases/latest',{signal:AbortSignal.timeout(15000)})
   if(!res.ok)throw Error('无法核实版本 '+res.status)
   const r=await res.json()
   const match=/^v?(\d+\.\d+\.\d+)$/.exec(r.tag_name)
   if(!match)throw Error('版本格式无法识别')
   console.log('当前',meta.version,'稳定版',match[1],match[1].localeCompare(meta.version,'en',{numeric:true})>0?'可更新':'无需升级',r.html_url,r.body)
   return
 }
 if(!folder)throw Error('需要项目路径')
 if(cmd==='preflight'){
   const raw=JSON.parse(read('project.json').replace(/^\uFEFF/,''))
   const previous=fs.existsSync(path.join(dir,'index.handoff.json'))?JSON.parse(read('index.handoff.json')).delivery?.schemaVersion:null
   const schema=raw.delivery?.schemaVersion||previous
   if(schema&&(!/^\d+\.\d+$/.test(schema)||schema.localeCompare(meta.schema,'en',{numeric:true})>0))throw Error('交接格式需要更新的工具 '+schema)
   console.log({project:raw.version,prior:schema||'未标记',target:meta.schema,hasOutput:fs.existsSync(path.join(dir,'index.html')),preserve:'备份源文件、评审记录和手工改动，重新构建和验证'})
   return run(dir,'--check')
 }
 if(cmd==='check')return run(dir,'--check')
 if(cmd==='snapshot')return snapshot()
 if(cmd==='restore'&&arg&&out){
   const {files}=sourceSnapshot(dir,arg)
   const target=path.resolve(out)
   for(const k of Object.keys(files))if(!/^(project\.json|app\.js|app\.css|checks\.json|modules\/[a-z][a-z0-9-]*\/(module\.json|app\.js|app\.css|checks\.json))$/.test(k))throw Error('非项目文件 '+k)
   safeNew(target)
   for(const [k,value] of Object.entries(files)){
     const dest=path.join(target,k)
     fs.mkdirSync(path.dirname(dest),{recursive:true})
     fs.writeFileSync(dest,value,{flag:'wx'})
   }
   copyHistory(target)
   run(target,'--replace')
   return
 }
 if(cmd==='pack'&&arg){
   const target=path.resolve(arg)
   const {files}=source(dir)
   if(target.startsWith(path.resolve(__dirname,'..')+path.sep))throw Error('导出目录不能在技能内部')
   safeNew(target)
   copy(dir,target,Object.keys(files))
   copyHistory(target)
   for(const file of ['verification.json','验收结果.md','development.json','implementation.json','开发对照结果.md'])if(fs.existsSync(path.join(dir,file)))copy(dir,target,[file])
   run(target,'--replace')
   fs.cpSync(path.resolve(__dirname,'..'),path.join(target,'product-prototype'),{recursive:true,filter:f=>!['node_modules','.git'].includes(path.basename(f))})
   const sums=fs.readdirSync(target,{recursive:true}).filter(f=>fs.statSync(path.join(target,f)).isFile()).map(f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(target,f))).digest('hex')+'  '+f.replaceAll('\\','/'))
   fs.writeFileSync(path.join(target,'checksums.txt'),sums.join('\n')+'\n')
   return
 }
 throw Error('doctor [dir] | update | check dir | snapshot dir | restore dir version newDir | pack dir newDir')
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
