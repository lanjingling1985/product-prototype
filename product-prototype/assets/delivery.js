const D=project.delivery
const actionBy=id=>D.actions.find(a=>a.id===id)
const related=id=>D.actions.filter(a=>a.page===id||a.affects.includes(id))
const statusLabel={ready:'可开始',depends_on:'有前置任务',blocked:'待决策'}
function record(label,value){
  return '<div class="pair"><small>'+esc(label)+'</small><div>'+esc(value)+'</div></div>'
}
function pageButton(id){
  return '<button class="jump" data-go="'+id+'">'+esc(lookup(id).title)+' <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>'
}
const businessSelectors='button,a[href],input,textarea,select,[role="button"],[role="link"],[role="tab"],[onclick],[contenteditable="true"],[tabindex="0"],summary'
const observations=new Map()
function finding(msg,where=current.id){
  const id=where+' '+msg
  if(observations.has(id)&&!observations.get(id).done)return
  observations.set(id,{page:where,msg,done:false})
  saveGaps();displayGaps()
}
function owning(element){
  const a=element.dataset.actionId?D?.actions.find(a=>a.id===element.dataset.actionId&&a.page===current.id):D?.actions.find(a=>a.control===element.id&&a.page===current.id)
  const field=element.dataset.note
  const route=element.dataset.go
  const i=components.findIndex(c=>a?(c.action===a||a.parent&&a.parent===c.key):field?c.key===field:element===c.target)
  if(route&&lookup(route)&&project.routes?.[route])return {route}
  return i<0?null:{i}
}
function checkVisible(){
  root.querySelectorAll(businessSelectors).forEach(el=>{
    if(el.closest('.mark')||!el.getClientRects().length)return
    const gap=!owning(el)
    el.classList.toggle('missingSpec',gap)
    if(gap)finding('未找到交互说明 · '+(el.title||el.placeholder||el.innerText||el.id||el.tagName).trim().slice(0,45))
  })
}
function inspectPanel(){
  checkVisible()
  root.classList.toggle('gapMode')
  $('#gaps').setAttribute('aria-pressed',root.classList.contains('gapMode'))
  const panel=$('#gapBody')
  panel.hidden=!root.classList.contains('gapMode')
  displayGaps()
}
function routeInfo(id){
  const r=project.routes[id]
  $('#routeBody').innerHTML=record('进入「'+lookup(id).title+'」',r.rule)+record('角色限制','限定角色时，跨角色跳转会留在本页并提示“请先在目录切换角色”。')
  $('#routeBody').hidden=false
}
function exitInspect(){
  root.classList.remove('inspecting')
  $('#inspect').setAttribute('aria-pressed','false')
}
document.addEventListener('click',e=>{
  if(body.classList.contains('demo')||!root.classList.contains('inspecting'))return
  const el=e.target.closest(businessSelectors)
  if(!el||!root.contains(el)||el.closest('.mark'))return
  e.preventDefault();e.stopImmediatePropagation()
  exitInspect()
  if(innerWidth<=1080)drawer('right')
  if(el.dataset.actionId&&actionBy(el.dataset.actionId)){showRule(el.dataset.actionId);return}
  const ref=owning(el)
  if(!ref){root.classList.remove('gapMode');inspectPanel();return}
  if(ref.route){routeInfo(ref.route);return}
  if($('#filter').value){$('#filter').value='';notes()}
  for(const n of all('.component'))n.open=false
  highlight(ref.i,false)

},true)
api.feedback=(id,on='success')=>{
  const a=actionBy(id),f=a.feedback?.find(f=>f.on===on)
  if(!f){finding('待补充反馈 · '+id+' '+on);return ''}
  if(f.page!==current.id){
    if($('#actor').value&&$('#actor').value!==lookup(f.page).role)api.refresh()
    else go(f.page)
  }else if(on==='success')api.refresh()
  if(f.kind==='toast')toast(f.text,f.ms,id)
  return f.text
}
api.overlay=(id,text)=>{
  const panel=actionBy(id).overlay
  modal(panel.title,text,id)
}
function renderChecks(){
  $('#reviewTools').hidden=!D
  $('#routeBody').hidden=true
  $('#gapBody').hidden=true
  $('#gaps').setAttribute('aria-pressed','false')
  $('#gaps').onclick=inspectPanel
  $('#relations').onclick=()=>{
    const box=$('#routeBody')
    if(!box.hidden){box.hidden=true;return}
    showImpact()
  }
  if(D)checkVisible()
}
let pendingScan
new MutationObserver(()=>{
  if(!D)return
  cancelAnimationFrame(pendingScan)
  pendingScan=requestAnimationFrame(checkVisible)
}).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','disabled','data-action-id','data-go']})

function logic(id,inline=false){
  const a=actionBy(id),cases=D.cases.filter(c=>c.action===id)
  const target=inline&&(root.querySelector('#'+CSS.escape(a.control))||root.querySelector('[data-action-id="'+a.id+'"]'))
  const inactive=inline&&(!target||!target.getClientRects().length||target.disabled)
  const feedback=a.feedback||[]
  const success=feedback.filter(f=>f.on==='success').map(f=>f.description)
  const exceptions=feedback.filter(f=>f.on!=='success').map(f=>f.description)
  const roles=(a.allowedRoles||[a.role]).join('、')
  const line=(heading,items)=>{
    const values=[...new Set(items.filter(Boolean))]
    if(!values.length)return ''
    const text=values.length===1?'<p>'+esc(values[0])+'</p>':'<ol>'+values.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ol>'
    return (heading?'<strong>'+esc(heading)+'</strong>':'')+text
  }
  const extra=D.fields.filter(f=>a.fields.includes(f.id)&&!Object.values(current.fieldRefs||{}).includes(f.id))
  const rules=D.globals.filter(g=>a.rules.includes(g.id))
  const details=cases.map(c=>'<li>'+esc([c.given,c.when,c.then].join('，'))+'</li>').join('')
  const affects=a.affects.map(pageButton).join('')
  const condition=a.condition||(a.kind==='view'?'':roles+'在「'+a.from+'」状态下可操作。')
  return '<div class="logic">'+
    (inactive?'<small>当前状态不可操作</small>':'')+
    (['conflict','pending'].includes(a.decision)?'<small>'+decisions[a.decision]+'</small>':'')+
    line('操作条件',[condition])+
    line(a.kind==='view'?'':'点击后',[a.pending,a.kind==='view'?a.result:'状态变为「'+a.to+'」。'+a.result,...success])+
    (a.overlay?line(a.overlay.type+' · '+a.overlay.title,[a.overlay.content,a.overlay.close]):'')+
    line('异常处理',[a.failure,...exceptions,a.interruption])+
    (cases.length===1?line('验收预期',[cases[0].given+'，'+cases[0].when+'，'+cases[0].then]):cases.length?'<details class="examples85"><summary>验收示例 · '+cases.length+'</summary><ul>'+details+'</ul></details>':'')+
    (rules.length||extra.length||affects?'<details><summary>相关规则与页面</summary>'+rules.map(g=>'<p>'+esc(g.text)+'</p>').join('')+extra.map(f=>record(f.label,f.constraint)).join('')+'<div class="links">'+affects+'</div></details>':'')+'</div>'
}
function componentRows(){
  const rows=new Map()
  for(const [type,key,label,text] of current.notes){
    const field=D?.fields.find(f=>f.id===current.fieldRefs?.[key])
    const target=root.querySelector('[data-key="'+key+'"]')
    if(!target)throw Error(current.id+' 缺少标注位置 '+key)
    if(!rows.has(key))rows.set(key,{key,label:field?.label||label,target,parts:[],field})
    rows.get(key).parts.push({type,label,text:field?.constraint||text})
  }
  for(const a of D?.actions||[]){
    if(a.page!==current.id)continue
    const el=root.querySelector('#'+CSS.escape(a.control))
    if(el)el.dataset.logic=a.id
    const target=el?.closest('[data-control]')||el
    const row=rows.get(a.control)||{parts:[]}
    Object.assign(row,{target:target||row.target,label:a.label,action:a})
    rows.set(a.control,row)
  }
  return [...rows.values()].filter(row=>!row.action?.parent)
}
let components=[]
function highlight(i,fromNote){
  for(const el of all('#notes .selected,article .focused'))el.classList.remove('selected','focused')
  if(i<0)return
  const el=components[i]?.target,note=$('#n'+i)
  if(!note)return
  note.classList.add('selected')
  note.open=true
  const visible=!!el?.getClientRects().length
  if(visible)el.classList.add('focused')
  if(innerWidth<=1080)drawer(fromNote&&visible?null:'right')
  if(visible)el.scrollIntoView({block:'nearest'})
  if(innerWidth>1080||!fromNote||!visible)note.querySelector('summary').scrollIntoView({block:'nearest'})
}
function expandLabel85(){
 const list=all('#notes .component')
 $('#expandNotes').hidden=!list.length
 $('#expandNotes').textContent=list.every(n=>n.open)?'全部收起':'全部展开'
}
$('#expandNotes').onclick=()=>{
 const list=all('#notes .component')
 const open=!list.every(n=>n.open)
 highlight(-1)
 for(const n of list)n.open=open
 expandLabel85()
}
$('#tools85').onclick=()=>{
 const box=$('#toolsBody85')
 box.hidden=!box.hidden
 $('#tools85').setAttribute('aria-expanded',String(!box.hidden))
}
function notes(){
  highlight(-1)
  root.querySelectorAll('.mark').forEach(b=>b.remove())
  const box=$('#notes')
  box.innerHTML=''
  const filter=$('#filter').value
  components.forEach(({target,label,parts,field,action},i)=>{
    if(filter&&!parts.some(n=>n.type===filter)&&!(action&&filter==='操作'))return
    if(target){
      const mark=document.createElement('button')
      mark.type='button';mark.className='num mark'+(action||field||parts.some(p=>p.type==='交互')?' actionMark':'');mark.title=label;mark.textContent=i+1
      mark.onclick=e=>{e.preventDefault();e.stopPropagation();highlight(i,false)}
      if(target.matches('button,input,textarea,select,a')){
        if(target.parentElement.classList.contains('control-anchor')){target.parentElement.append(mark);}else{const anchor=document.createElement('span')
        anchor.className='control-anchor';target.before(anchor);anchor.append(target,mark)}
      }else target.prepend(mark)
    }
    const note=document.createElement('details')
    note.id='n'+i;note.className='component';note.ontoggle=expandLabel85
    if(action)note.dataset.action=action.id
    const desc=parts.map(n=>parts.length>1?record(n.label,n.text):'<p>'+esc(n.text)+'</p>').join('')
    const cols=current.columns?.[components[i].key]||[]
    const children=cols.map(([name,desc,id],index)=>{
      const a=id&&actionBy(id)
      return '<details class="colRule" '+(id?'data-child="'+id+'"':'')+'><summary>'+esc((i+1)+'.'+(index+1)+' '+name)+'</summary>'+record('显示规则',desc)+(a?logic(a.id,true):'')+'</details>'
    }).join('')
    const refs=field?D.actions.filter(a=>a.fields.includes(field.id)).map(a=>'<button data-locate="'+a.id+'">'+esc(a.label)+'</button>').join(''):''
    note.innerHTML='<summary><span class="num">'+(i+1)+'</span><b>'+esc(label)+'</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="component-body">'+desc+children+(refs?'<div class="links">'+refs+'</div>':'')+(action?logic(action.id,true):'')+'</div>'
    note.querySelector('summary').onclick=e=>{
      e.preventDefault()
      if(note.open){note.open=false;highlight(-1);return}
      highlight(i,false)
    }
    box.append(note)
  })
  $('#audit85').innerHTML=audit8()
  const relatedActions=D?related(current.id).filter(a=>a.page!==current.id):[]
  if(relatedActions.length&&!filter)$('#audit85').insertAdjacentHTML('beforeend','<details class="related"><summary>影响本页的其他操作</summary><div class="links">'+relatedActions.map(actionLink).join('')+'</div></details>')
  if(filter7==='changed')box.insertAdjacentHTML("afterbegin",compare7())
  else $('#audit85').insertAdjacentHTML('afterbegin',compare7())
  expandLabel85()
}
function localRules(){
  root.classList.remove('inspecting')
  components=componentRows()
  renderChecks()
  $('#inspect').hidden=!D
  $('#inspect').setAttribute('aria-pressed','false')
  $('#inspect').onclick=()=>{
    const enabled=root.classList.toggle('inspecting')
    $('#inspect').setAttribute('aria-pressed',enabled)
    if(enabled)drawer()
  }
  const kinds=new Set(components.flatMap(c=>[...c.parts.map(n=>n.type),...(c.action?['操作']:[])]))
  $('#filter').innerHTML='<option value="">全部 '+components.length+'</option>'+[...kinds].map(k=>'<option>'+k+'</option>').join('')
  notes()
  $('#toolsBody85').hidden=true
  $('#tools85').setAttribute('aria-expanded','false')
  $('.right').scrollTop=0
}
function showRule(id){
  if($('#filter').value){$('#filter').value='';notes()}
  body.classList.remove('fold')
  const i=components.findIndex(c=>c.action?.id===id||c.key===actionBy(id).parent&&!!c.key)
  for(const n of all('#notes .component'))n.open=false
  highlight(i,false)
  const child=$('[data-child="'+id+'"]')
  if(child){child.open=true;child.scrollIntoView({block:'nearest'})}
}
function actionLink(a){
  return '<button class="jump" data-locate="'+a.id+'">'+esc(a.id+' '+a.label)+' <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>'
}
function download(name,text,type){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function openExtra(mode){
  view('page');$('.layout').hidden=true;board.hidden=false;board.scrollTop=0;board.onpointerdown=null
  all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===mode))
  {
    board.innerHTML='<div class="paper"><div class="split"><h1>AI 交接</h1><div class="links"><button id="guide">交接说明</button><button id="json">需求 JSON</button></div></div><p>'+esc(D.boundary)+'</p><p>'+esc(D.basis)+'</p><p>'+esc(D.validation.target)+' · 原型已验证 '+D.cases.filter(c=>c.verification==='pass').length+' / '+D.cases.length+' · 未通过 '+D.cases.filter(c=>c.verification==='fail').length+'</p><h2>开发顺序</h2>'+D.order.map(id=>{
      const t=D.tasks.find(t=>t.id===id)
      const stage=t.deliveryStatus
      const evidence=[stage.confirmed?'需求已确认':'需求待确认',stage.prototype?'原型已实现':'原型待核实',
        {implemented:'研发已实现',in_progress:'研发进行中',unknown:'研发未核实'}[stage.development],
        {pass:'目标验收通过',fail:'目标验收失败',untested:'目标未验证'}[stage.acceptance]].map(label=>'<span>'+esc(label)+'</span>').join('')
      return '<section class="docline"><small>'+t.id+'</small><div><b>'+esc(t.title)+'</b><p class="stages74">'+evidence+'</p><p>前置 '+(t.dependsOn.join('、')||'无')+'　验收 '+(t.acceptance.join('、')||'待定义')+'</p><div class="links">'+t.actions.map(id=>actionLink(actionBy(id))).join('')+'</div>'+t.reviewBlocks.map(k=>'<p>走查未通过 · '+esc(k)+'</p>').join('')+t.openIssues.map(q=>'<p>'+q+' · '+esc(D.questions.find(v=>v.id===q).text)+'</p>').join('')+'</div><b>'+( !t.needsHandoff?'已完成':t.failedCases.length?'测试未通过':t.reviewBlocks.length?'需复核':t.assumptions.length&&t.readiness==='ready'?'含设计假设':statusLabel[t.readiness])+'</b></section>'
    }).join('')+'<h2>执行与回报</h2>'+D.instructions.map(s=>'<p>'+esc(s)+'</p>').join('')+'</div>'
    $('#json').onclick=()=>download('index.handoff.json',JSON.stringify(project,null,2),'application/json')
    $('#guide').onclick=()=>download('index.AI.md',guide,'text/markdown')
    panel7();comparison8()
  }
}

if(D){
  body.classList.add('delivery')
  const issues=D.inspection.issues
  if(issues.length){
    $('#review').insertAdjacentHTML('beforebegin','<details id="issues" class="related"><summary>走查问题 · '+issues.length+'</summary>'+issues.map(i=>record(i.severity+' · '+i.where,i.problem)+'<div class="links">'+i.actions.map(a=>actionLink(actionBy(a))).join('')+'</div>').join('')+'</details>')
  }
  $('.device').insertAdjacentHTML('beforeend','<button data-view="ai"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg> AI 交接</button>')
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-logic],[data-act],[data-locate]')
    if(!b||body.classList.contains('demo'))return
    if(b.dataset.logic&&!root.classList.contains('inspecting'))return
    e.preventDefault();e.stopImmediatePropagation()
    const a=actionBy(b.dataset.logic||b.dataset.act||b.dataset.locate)
    if(a.page!==current.id){$('#actor').value='';go(a.page)}
    else if(!board.hidden)view('page')
    root.classList.remove('inspecting');$('#inspect').setAttribute('aria-pressed','false')
    showRule(a.id)
  },true)
}
