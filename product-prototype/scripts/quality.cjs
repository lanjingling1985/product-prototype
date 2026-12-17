'use strict'
module.exports=function quality(project,revision,evidence,development,implementation){
 const d=project.delivery
 const check=(v,s)=>{if(!v)throw Error('质量检查 '+s)}
 d.revision=revision
 const valid=evidence?.revision===revision&&evidence.target==='离线原型 · Chromium'
 for(const a of d.actions){
   a.decision??='assumed'
   a.implementation??='unknown'
   check(['assumed','confirmed','pending','conflict'].includes(a.decision)&&['unknown','implemented','partial','planned'].includes(a.implementation),a.id)
   if(a.decision==='confirmed')check(a.source?.trim(),a.id+' 缺确认依据')
 }
 for(const c of d.cases){
   const result=valid?evidence.results?.find(r=>r.id===c.id):null
   c.verification=result?.status==='pass'?'pass':result?.status==='fail'?'fail':'untested'
   if(result)c.evidence=result.detail
   else delete c.evidence
 }
 d.validation={target:valid?evidence.target:'未验证',time:valid?evidence.time:null,stale:!!evidence&&!valid}
 const q=d.inspection
 const problem=(id,msg,actions)=>q.issues.push({severity:'高',where:id,problem:msg,actions,pages:[...new Set(actions.flatMap(k=>q.impacts[k].pages))],tasks:d.tasks.filter(t=>actions.some(a=>t.actions.includes(a))).map(t=>t.id)})
 for(const a of d.actions){
   if(['pending','conflict'].includes(a.decision))problem(a.id,'业务决策未完成',[a.id])
   if(a.pendingRequired&&!(a.pending&&a.interruption))problem(a.id,'缺少处理中或中断说明',[a.id])
 }
 for(const table of d.decisions||[]){
   const keys=Object.keys(table.conditions)
   let combinations=[[]]
   for(const k of keys){
     const domain=table.conditions[k]
     check(Array.isArray(domain)&&domain.length&&domain.every(x=>typeof x==='string')&&combinations.length*domain.length<=1024,'决策表维度')
     combinations=combinations.flatMap(row=>domain.map(v=>[...row,v]))
   }
   for(const row of table.rows){
     check(row.when.length===keys.length&&row.when.every((v,i)=>table.conditions[keys[i]].includes(v))&&row.outcome&&q.impacts[row.action]?.pages,'决策表引用')
   }
   for(const combination of combinations){
     const hits=table.rows.filter(r=>r.when.every((s,i)=>s===combination[i]))
     if(hits.length!==1)problem(table.title,(hits.length?'条件冲突':'条件遗漏')+' · '+combination.join(' / '),[...new Set(table.rows.map(r=>r.action))])
   }
 }
 for(const id of d.order){
   const t=d.tasks.find(x=>x.id===id)
   t.reviewBlocks=[...new Set([...t.reviewBlocks,...q.issues.filter(i=>i.severity==='高'&&i.tasks.includes(id)).map(i=>i.where),...t.dependsOn.flatMap(k=>d.tasks.find(x=>x.id===k).reviewBlocks)])]
   if(t.reviewBlocks.length)t.readiness='blocked'
   t.assumptions=t.actions.filter(id=>d.actions.find(a=>a.id===id).decision==='assumed')
   t.unassigned=d.cases.filter(c=>t.actions.includes(c.action)&&!d.tasks.some(other=>other.acceptance.includes(c.id))).map(c=>c.id)
   t.failedCases=[...t.acceptance,...t.unassigned].filter(id=>d.cases.find(c=>c.id===id).verification==='fail')
 }
 for(const [id,v] of Object.entries(q.impacts)){
   if(!v.actions)continue
   for(const k of ['cases','tasks','pages','roles'])v[k]=[...new Set(v.actions.flatMap(a=>q.impacts[a][k]))]
 }
 d.transitions=d.actions.filter(a=>a.kind!=='view').map(({id,role,from,to,label})=>({id,role,from,to,label}))
 const build=development?.revision===revision&&typeof development.build==='string'&&development.build.trim()
 const matched=!!build&&implementation?.build===build&&implementation.revision===revision&&implementation.target==='本机测试环境 · Chromium'
 d.engineering={build:build||null,matched,stale:!!((development&&!build)||(implementation&&!matched))}
 d.comparison=d.cases.map(c=>{
   const result=matched?implementation.results?.find(r=>r.id===c.id):null
   return {id:c.id,action:c.action,expected:c.then,actual:result?.detail||'未验证',status:result?.status||'untested',step:result?.step}
 })
 for(const item of d.outcomes)item.status=item.covered?d.cases.find(c=>c.id===item.case).verification:'untested'
 for(const id of d.order){
   const t=d.tasks.find(t=>t.id===id)
   const entry=build&&development.tasks?.[id]
   const status=entry?.status
   const implemented=status==='implemented'&&typeof entry.location==='string'&&entry.location.trim()
   const state=t.actions.map(a=>d.actions.find(x=>x.id===a))
   const values=[...t.acceptance,...t.unassigned].map(k=>matched&&implementation.results?.find(r=>r.id===k)?.status)
   const acceptance=values.includes('fail')?'fail':values.length&&!t.unassigned.length&&!t.needsCoverage&&values.every(v=>v==='pass')?'pass':'untested'
   t.deliveryStatus={
     confirmed:state.length>0&&state.every(a=>a.decision==='confirmed'),
     prototype:state.length>0&&state.every(a=>a.implementation==='implemented'),
     development:implemented?'implemented':status==='in_progress'?'in_progress':'unknown',
     location:implemented?entry.location:null,acceptance
   }
   t.needsHandoff=!(t.deliveryStatus.confirmed&&implemented&&acceptance==='pass'&&
     t.readiness!=='blocked'&&!t.failedCases.length&&t.dependsOn.every(k=>!d.tasks.find(x=>x.id===k).needsHandoff))
 }
 d.pendingTasks=d.order.filter(id=>d.tasks.find(t=>t.id===id).needsHandoff)
}
