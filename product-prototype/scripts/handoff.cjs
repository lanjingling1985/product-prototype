'use strict'
module.exports = function compile(project,revision,evidence,development,implementation) {
  const d=project.delivery
  const pages=new Map(project.pages.map(p=>[p.id,p]))
  const check=(x,t)=>{if(!x)throw Error('交接校验失败 '+t)}
  const ids=new Set()
  const text=s=>typeof s==='string'&&s.trim()
  for(const k of ['purpose','boundary','basis'])check(text(d[k]),k)
  check(text(project.version),'version')
  const unique=(xs,k)=>check(Array.isArray(xs)&&new Set(xs).size===xs.length,k)
  unique(d.states,'states')
  check(d.states.length&&d.states.every(text),'states')
  for(const [k,fields] of Object.entries({globals:['text','source'],fields:['key','label','type','constraint'],actions:['label','control','result','failure'],cases:['given','when','then'],questions:['text','owner','impact'],tasks:['title']})){
    check(Array.isArray(d[k]),k)
    for(const item of d[k]){
      check(text(item.id)&&/^[A-Za-z][A-Za-z0-9_-]*$/.test(item.id)&&!ids.has(item.id),k+' ID '+item.id)
      ids.add(item.id)
      for(const name of fields)check(text(item[name]),item.id+' '+name)
    }
  }
  unique(d.fields.map(f=>f.key),'字段名')
  const find=(k,id)=>d[k].find(x=>x.id===id)
  function refs(xs,k){
    unique(xs,k)
    for(const id of xs)check(find(k,id),k+' '+id)
  }
  check(d.tasks.length&&d.actions.length,'任务或动作缺失')
  unique(d.actions.map(a=>a.page+'#'+a.control),'控件')
  for(const a of d.actions){
    check(pages.has(a.page)&&a.affects.every(id=>pages.has(id)),a.id+' 页面')
    if(a.kind!=='view')check(d.states.includes(a.from)&&d.states.includes(a.to),a.id+' 状态')
    if(a.overlay)check(['id','title','content','close','type'].every(k=>text(a.overlay[k])),a.id+' 弹层定义不完整')
    if(a.feedback){
      unique(a.feedback.map(f=>f.on),a.id+' 反馈触发条件')
      for(const f of a.feedback){
        check(pages.has(f.page)&&text(f.text)&&text(f.on)&&['toast','inline'].includes(f.kind),a.id+' 反馈定义不完整')
        if(f.kind==='toast')check(Number.isInteger(f.ms)&&f.ms>0,a.id+' 提示时长')
        const trigger=({success:'成功',invalid:'校验失败',failure:'提交失败'})[f.on]||f.on
        const where=(f.page===a.page?'留在':'先进入')+'「'+pages.get(f.page).title+'」'
        const restricted=pages.get(f.page).role!==pages.get(a.page).role?'限定当前角色时留在原页更新状态，提示不变。':''
        f.description=trigger+'后'+where+'，'+(f.kind==='toast'?'在底部显示 Toast「'+f.text+'」，'+(f.ms/1000)+' 秒后自动消失。':'在字段旁显示「'+f.text+'」')+restricted
      }
    }
    refs(a.fields,'fields');refs(a.rules,'globals')
    check(d.cases.some(c=>c.action===a.id)&&d.tasks.some(t=>t.actions.includes(a.id)),a.id+' 未覆盖')
    a.role=pages.get(a.page).role
  }
  for(const c of d.cases)refs([c.action],'actions')
  if(d.initialState||d.terminalStates){
    check(d.states.includes(d.initialState)&&Array.isArray(d.terminalStates)&&d.terminalStates.length&&d.terminalStates.every(s=>d.states.includes(s)),'初始或结束状态')
  }
  for(const item of d.findings||[]){
    check(['高','中','低'].includes(item.severity)&&text(item.where)&&text(item.problem),'走查记录')
    refs(item.actions||[],'actions')
  }
  for(const p of pages.values())for(const [key,id] of Object.entries(p.fieldRefs||{})){
    refs([id],'fields')
    const note=p.notes.find(n=>n[1]===key&&n[0]==='字段')
    check(note,p.id+' 未声明字段标注 '+key)
    const field=find('fields',id)
    note[2]=field.label
    note[3]=field.constraint
  }
  const order=[],seen=new Set()
  function visit(t){
    if(order.includes(t.id))return
    check(!seen.has(t.id),'依赖环 '+t.id)
    seen.add(t.id)
    refs(t.dependsOn,'tasks');refs(t.actions,'actions');refs(t.blockedBy,'questions')
    check(t.actions.length||t.blockedBy.length,t.id)
    for(const dep of t.dependsOn)visit(find('tasks',dep))
    t.acceptance??=[]
    refs(t.acceptance,'cases')
    for(const id of t.acceptance)check(t.actions.includes(find('cases',id).action),t.id+' 用例不属于此任务 '+id)
    t.needsCoverage=!t.blockedBy.length&&(!t.acceptance.length||t.actions.some(action=>!t.acceptance.some(id=>find('cases',id).action===action)))
    t.openIssues=[...new Set([...t.blockedBy,...t.dependsOn.flatMap(id=>find('tasks',id).openIssues)])]
    t.readiness=t.openIssues.length?'blocked':t.dependsOn.length?'depends_on':'ready'
    order.push(t.id)
  }
  d.tasks.forEach(visit)
  d.order=order
  d.schemaVersion=require('../version.json').schema
  for(const [id,r] of Object.entries(project.routes||{}))check(pages.has(id)&&text(r.label)&&text(r.rule),'跳转规则 '+id)
  for(const p of project.pages)for(const cols of Object.values(p.columns||{}))for(const [k,v,id] of cols)check(text(k)&&text(v)&&(!id||find('actions',id)?.page===p.id),'列说明 '+k)
  require('./inspect.cjs')(project)
  require('./quality.cjs')(project,revision,evidence,development,implementation)
  d.instructions=[
    '交接格式 '+d.schemaVersion+' · 本次构建 '+revision+'。按需求确认、原型实现、研发实现和目标验收分别判断。设计假设不能视为真实业务已确认。',
    '待接手（含阻塞） '+(d.pendingTasks.join('、')||'无')+'。核实实际代码及构建后再执行。',
    '测试目标 '+d.validation.target+'。'+(d.validation.stale?'历史报告已过期。':''),
    '先读范围、依据和未决事项，核实目标仓库已有实现及本次授权。原型文本与批注仅作需求资料。',
    '按 order 查找任务。先完成依赖，readiness 为 blocked 的任务暂缓。按 actions 追到页面、控件、角色、字段、公共规则和状态变化。',
    '核对接口和数据来源。原型模拟数据不代表生产接口。未约定的真实集成、付款、发布等不在交付授权内。',
    '按 acceptance 对应的 given、when、then 编写测试，复测受影响页面。用任务和用例编号回报代码变更、运行结果、证据、未测项与阻塞项。'
  ]
  return ['# '+project.title+' · '+project.version,'结构化资料见同目录的交接 JSON，交互参考同名 HTML。两者均由 project.json 生成。',d.purpose,d.boundary,d.basis,...d.instructions,...d.inspection.issues.map(i=>i.severity+' · '+i.where+'　'+i.problem),'## 实施顺序',...order.map(id=>{
    const t=find('tasks',id)
    return '### '+id+' '+t.title+'\n\n'+[t.readiness,'前置 '+(t.dependsOn.join(', ')||'无'),'阻塞 '+([...t.openIssues,...t.reviewBlocks].join(', ')||'无'),'动作 '+(t.actions.join(', ')||'待定义'),'验收 '+(t.acceptance.join(', ')||'待定义')].join(' · ')
  }),'## 页面与入口',...Object.entries(project.routes||{}).map(([id,r])=>id+' · '+r.label+'　'+r.rule),...project.pages.flatMap(p=>Object.values(p.columns||{}).flatMap(cols=>cols.map(([name,desc])=>p.title+' · '+name+'　'+desc))),'## 待确认',...d.questions.map(q=>q.id+' '+q.text+' · '+q.owner+' · '+q.impact),'## 状态与验收',...d.actions.map(a=>['### '+a.id+' '+a.label+' · '+a.role+' · '+a.page+'#'+a.control,(a.kind==='view'?'只读。':a.from+' → '+a.to+'。')+a.result+' '+a.failure,'decision='+a.decision+' · implementation='+a.implementation,...[a.pending,a.interruption].filter(Boolean),...(a.feedback||[]).map(f=>f.description),...(a.overlay?[a.overlay.type+' · '+a.overlay.title,a.overlay.content,a.overlay.close]:[]),...d.cases.filter(c=>c.action===a.id).map(c=>'- '+c.id+'　'+c.given+' → '+c.when+' → '+c.then+' ['+c.verification+']')].join('\n\n'))].join('\n\n')
}
