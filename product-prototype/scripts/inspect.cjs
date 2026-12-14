'use strict'
module.exports = function inspect(project) {
  const d=project.delivery, issues=[], profiles=new Set(project.profiles||[])
  const tasks=d.tasks, actions=d.actions
  const add=(severity,where,problem,ids=[])=>{
    const affected=actions.filter(a=>ids.includes(a.id))
    issues.push({severity,where,problem,actions:ids,pages:[...new Set(affected.flatMap(a=>[a.page,...a.affects]))],tasks:tasks.filter(t=>t.actions.some(a=>ids.includes(a))).map(t=>t.id)})
  }
  for(const p of project.pages)if(p.kit)profiles.add(p.kit)
  if(new Set(project.pages.map(p=>p.role)).size>1)profiles.add('roles')
  if(actions.some(a=>a.affects.length))profiles.add('workflow')
  const group=(list,key)=> {
    const map=new Map()
    for(const item of list){
      const value=key(item)
      if(!map.has(value))map.set(value,[])
      map.get(value).push(item)
    }
    return map
  }
  const refs=(k,id)=>actions.filter(a=>a[k].includes(id)).map(a=>a.id)
  for(const a of actions){
    for(const [profile,flag,value,hint] of [
      ['web','batch','partialFailure','批量操作缺少部分失败后的处理方式'],
      ['web','concurrent','conflict','多端修改同一记录时未说明冲突处理'],
      ['mobile','draft','resume','中断后未说明如何恢复输入'],
      ['mobile','authorization','denied','缺少拒绝授权后的替代路径'],
      ['ai','stream','stop','流式回复未说明中断后如何处理已有内容'],
      ['ai','stream','retry','未说明重新生成如何处理原回复'],
      ['ai','citations','missingSource','引用不可用时缺少反馈或回退']
    ])if(profiles.has(profile)&&a[flag]&&!a[value])add('中',a.id,hint,[a.id])
    if(!a.failure.trim())add('高',a.id,'缺少失败后的处理方式',[a.id])
    if(a.allowedRoles&&!a.allowedRoles.includes(a.role))add('高',a.id,'页面操作角色与允许角色冲突',[a.id])
    if(a.pendingRequired&&!a.pending)add('中',a.id,'缺少提交中的反馈或重复提交策略',[a.id])
    if(a.reverseRequired&&!actions.some(b=>b.from===a.to&&b.to===a.from)&&!a.recovery)add('中',a.id,'缺少逆向流程或恢复说明',[a.id])
    for(const [key,rule] of Object.entries(a.constraints||{})){
      const field=d.fields.find(f=>f.id===key)
      if(!field||!a.fields.includes(key))add('高',a.id,'约束引用未关联字段 '+key,[a.id])
      else for(const k of ['maxLength','min','max','unit','type'])if(rule[k]!=null&&field[k]!=null&&field[k]!==rule[k])add('高',a.id+' / '+key,k+' 与字段定义不一致',[a.id])
    }
  }
  for(const f of d.fields)if(f.min>f.max||f.maxLength<0)add('高',f.id,'字段限制范围无效',refs('fields',f.id))
  for(const list of group(d.cases,c=>JSON.stringify([c.action,c.given.trim(),c.when.trim()])).values()){
    if(list.length>1)add(new Set(list.map(c=>c.then)).size>1?'高':'低',list.map(c=>c.id).join(' / '),'相同前提和操作的验收结果重复或矛盾',[list[0].action])
  }
  if(d.initialState&&d.terminalStates?.length){
    const walk=(start,from,to)=>{
      const seen=new Set(start)
      for(const state of seen)for(const a of actions)if(a[from]===state)seen.add(a[to])
      return seen
    }
    const start=walk([d.initialState],'from','to'),end=walk(d.terminalStates,'to','from')
    for(const s of d.states){
      const ids=actions.filter(a=>a.from===s||a.to===s).map(a=>a.id)
      if(!start.has(s))add('高',s,'从初始状态无法到达',ids)
      else if(!end.has(s))add('高',s,'无法到达任何结束状态',ids)
    }
  }
  for(const t of tasks){
    if(t.needsCoverage)issues.push({severity:'高',where:t.id,problem:'缺少任务专属验收依据，需明确关联用例',actions:t.actions,pages:[],tasks:[t.id]})
  }
  for(const c of d.cases)if(!tasks.some(t=>t.acceptance.includes(c.id)))add('中',c.id,'用例尚未分配给开发任务',[c.action])
  for(const item of d.findings||[]){
    if(!item.profile||profiles.has(item.profile))add(item.severity,item.where,item.problem,item.actions||[])
  }
  const impacts={}
  for(const a of actions){
    const pages=[a.page,...a.affects]
    impacts[a.id]={pages,roles:[...new Set(pages.map(id=>project.pages.find(p=>p.id===id).role))],next:actions.filter(b=>a.to&&a.to===b.from).map(b=>b.id),cases:d.cases.filter(c=>c.action===a.id).map(c=>c.id),tasks:tasks.filter(t=>t.actions.includes(a.id)).map(t=>t.id)}
  }
  for(const f of d.fields)impacts[f.id]={actions:refs('fields',f.id)}
  for(const g of d.globals)impacts[g.id]={actions:refs('rules',g.id)}
  for(const id of d.order){
    const t=tasks.find(t=>t.id===id)
    t.reviewBlocks=[...new Set([...issues.filter(i=>i.severity==='高'&&i.tasks.includes(id)).map(i=>i.where),...t.dependsOn.flatMap(x=>tasks.find(v=>v.id===x).reviewBlocks)])]
    if(t.reviewBlocks.length)t.readiness='blocked'
  }
  d.inspection={profiles:[...profiles],issues,impacts}
}
