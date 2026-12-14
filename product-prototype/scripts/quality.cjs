'use strict'
module.exports=function quality(project,revision,evidence){
 const d=project.delivery
 const check=(v,s)=>{if(!v)throw Error('质量检查 '+s)}
 d.revision=revision
 const valid=evidence?.revision===revision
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
   t.failedCases=t.acceptance.filter(id=>d.cases.find(c=>c.id===id).verification==='fail')
 }
 for(const [id,v] of Object.entries(q.impacts)){
   if(!v.actions)continue
   for(const k of ['cases','tasks','pages','roles'])v[k]=[...new Set(v.actions.flatMap(a=>q.impacts[a][k]))]
 }
 d.transitions=d.actions.filter(a=>a.kind!=='view').map(({id,role,from,to,label})=>({id,role,from,to,label}))
 d.schemaVersion='4.0'
}
