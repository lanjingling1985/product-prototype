'use strict'
module.exports=function analyze(p,add){
 const d=p.delivery, get=id=>d.actions.find(a=>a.id===id)
 const requireId=id=>{if(!get(id))throw Error('业务分析引用未知动作 '+id);return get(id)}
 const scenarios=[],claims=new Map()
 for(const c of d.claims||[]){
   const a=requireId(c.action)
   if(!c.key||!c.source||c.value==null)throw Error('缺少规则名、值或依据 '+c.action)
   const key=JSON.stringify([a.id,c.when||'',c.key])
   const last=claims.get(key)
   if(last&&JSON.stringify(last.value)!==JSON.stringify(c.value)){
     add('高',a.id,'同一条件下的规则冲突 · '+c.key+' · '+last.source+'「'+JSON.stringify(last.value)+'」与'+c.source+'「'+JSON.stringify(c.value)+'」',[a.id])
   }
   claims.set(key,c)
   if(!c.when&&['from','to','role'].includes(c.key)&&a[c.key]!==c.value)
     add('高',a.id,c.source+' 中 '+c.key+' 为 '+c.value+'，原型为 '+a[c.key],[a.id])
 }
 for(const a of d.actions){
   if(a.kind==='view')continue
   const ask=(condition,text)=>{if(condition)scenarios.push({action:a.id,text})}
   ask(a.pendingRequired&&!a.timeout,'请求超时后怎样核对是否已生效，防止重复提交？')
   ask(a.affects.some(id=>p.pages.find(x=>x.id===id).role!==a.role)&&!a.sync,'其他角色何时可见更新，旧页面继续提交怎么办？')
   ask(a.concurrent&&!a.conflict,'两人同时修改同一记录时，哪次操作生效？')
   ask(a.reverseRequired&&!a.recovery,'撤销后哪些记录和计数需要恢复？')
   ask(a.from!==a.to&&!a.repeat,'再次执行「'+a.label+'」时应提示、禁止还是允许？')
   for(const f of d.fields.filter(f=>a.fields.includes(f.id)&&Number.isInteger(f.maxLength)&&f.maxLength>0))
     ask(true,f.label+'按'+(f.unit||'约定单位')+'核对 '+[f.maxLength-1,f.maxLength,f.maxLength+1].join('、')+' 的输入和粘贴结果。')
 }
 const objects=d.objects||[{id:'main',title:p.title,states:d.states,initial:d.initialState,terminal:d.terminalStates,actions:d.actions.filter(a=>a.kind!=='view').map(a=>a.id)}]
 const owned=new Set(),objectIds=new Set()
 d.lifecycles=objects.map(obj=>{
   if(!obj.id||objectIds.has(obj.id)||!obj.title||!obj.states?.length||new Set(obj.states).size!==obj.states.length||!Array.isArray(obj.actions))throw Error('业务对象定义无效 '+obj.id)
   objectIds.add(obj.id)
   const actions=obj.actions.map(requireId)
   const end=obj.terminal||[]
   if(d.objects&&(!obj.states.includes(obj.initial)||!end.length||end.some(s=>!obj.states.includes(s))))throw Error('对象起止状态无效 '+obj.id)
   for(const a of actions){
     if(owned.has(a.id))throw Error('动作重复归属 '+a.id)
     owned.add(a.id)
     if(!obj.states.includes(a.from)||!obj.states.includes(a.to))add('高',obj.title,'动作超出对象状态范围',[a.id])
     if(end.includes(a.from)&&!a.reopen)add('高',obj.title,'终态仍允许操作，需明确重开条件',[a.id])
   }
   function walk(seed,src,dst){
     const seen=new Set(seed)
     for(const s of seen)for(const a of actions)if(a[src]===s)seen.add(a[dst])
     return seen
   }
   const reached=walk([obj.initial],'from','to'),canFinish=walk(end,'to','from')
   const rows=obj.states.map(state=>{
     const ids=actions.filter(a=>a.from===state||a.to===state).map(a=>a.id)
     if(obj.initial&&end.length){
       if(!reached.has(state))add('高',obj.title+' · '+state,'无法从初始状态到达',ids)
       else if(!canFinish.has(state))add('高',obj.title+' · '+state,'无法到达结束状态',ids)
     }
     return {state,start:state===obj.initial,end:end.includes(state),incoming:actions.filter(a=>a.to===state).map(a=>a.id),outgoing:actions.filter(a=>a.from===state).map(a=>a.id)}
   })
   return {id:obj.id,title:obj.title,rows}
 })
 for(const a of d.actions)if(a.kind!=='view'&&!owned.has(a.id))add('高',a.id,'动作缺少业务对象',[a.id])
 d.scenarios=scenarios
 const checks=new Map((p._checks||[]).map(test=>[test.id,test]))
 d.outcomes=(d.effects||[]).map(effect=>{
   const a=requireId(effect.action)
   const planned=d.cases.find(c=>c.id===effect.case&&c.action===a.id)
   const steps=checks.get(effect.case)?.steps||[]
   const covered=planned&&effect.label&&Array.isArray(effect.expect)&&['assert','visible','hidden','removed','absent','duration'].includes(effect.expect[0])&&steps.some(s=>JSON.stringify(s)===JSON.stringify(effect.expect))
   if(!covered)add('高',a.id,'缺少结果断言 · '+effect.label+' · '+effect.case,[a.id])
   return {...effect,covered:!!covered}
 })
 delete p._checks
 for(const m of p.modules||[]){
   const ids=d.actions.filter(a=>p.pages.some(x=>x.module===m.id&&x.id===a.page)).map(a=>a.id)
   if(p.rulesVersion&&p.rulesVersion!==m.rulesVersion)add('高',m.id,'公共规则版本已变化，请按 '+p.rulesVersion+' 复核模块',ids)
   if(m.planned>p.pages.filter(x=>x.module===m.id).length)add('中',m.id,'仍有计划页面未集成',ids)
 }
}
