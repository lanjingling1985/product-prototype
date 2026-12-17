const testLabels={pass:'已验证',fail:'未通过',untested:'未验证'}
const decisions={assumed:'设计假设',confirmed:'已确认',pending:'待确认',conflict:'存在冲突'}
const built={unknown:'实现待核对',implemented:'原型已实现',partial:'部分实现',planned:'待实现'}
let runId=0,pendingTimer,preview,demonstration
const trail=[]
function locationInfo(){
 return {page:current.id,actor:$('#actor').value,focus:$('#notes .component[open]')?.id,y:$('.scroll').scrollTop,side:$('.right').scrollTop,scene:sceneName}
}
function remember(){
 if(body.classList.contains('demo'))return
 trail.push(locationInfo())
 if(trail.length>40)trail.shift()
 $('#previous').disabled=false
}
function restore(loc){
 $('#actor').value=loc.actor
 render(loc.page)
 sync(loc.page,loc.scene)
 view('page')
 for(const el of all('#notes .component'))el.open=el.id===loc.focus
 $('.scroll').scrollTop=loc.y;$('.right').scrollTop=loc.side
}
function snapshot(){return {loc:locationInfo(),db:structuredClone(data),trail:trail.slice()}}
function rollback(copy){
 for(const k of Object.keys(data))delete data[k]
 Object.assign(data,copy.db)
 trail.splice(0,trail.length,...copy.trail)
 $('#previous').disabled=!trail.length
 restore(copy.loc)
}
function choosePreview(id,scene){
 preview??=snapshot()
 $('#endPreview').hidden=false
 render(id,scene)
}
function toggleDemo(){
 if(demonstration){
   const old=demonstration;demonstration=null
   rollback(old)
 }else{
   demonstration=snapshot()
   if(pendingTimer)render(current.id)
   view('demo')
 }
}
api.defer=(ms,fn)=>{
 if(pendingTimer)return
 const token=runId
 pendingTimer=setTimeout(()=>{
   pendingTimer=null
   if(token===runId)fn()
 },ms)
}
function cancelDeferred(){
 runId++;clearTimeout(pendingTimer);pendingTimer=null
 clearTimeout(timer);$('.toast').textContent=''
}
function tableV6(head,rows){
 return '<div class="scrollTable"><table><thead><tr>'+head.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function flowTables(){
 if(!D)return
 const table=document.createElement('section')
 table.className='matrix'
 table.innerHTML='<h2>状态转换</h2>'+tableV6(['当前状态','角色','操作','下一状态'],D.transitions.map(x=>[x.from,x.role,x.label,x.to]))+(D.decisions||[]).map(t=>'<h2>'+esc(t.title)+' · 决策表</h2>'+tableV6([...Object.keys(t.conditions),'结果'],t.rows.map(r=>[...r.when,r.outcome]))).join('')
 board.querySelector('.paper').append(table);stage8()
}
function searchAll(){
 const term=$('#find').value.trim().toLowerCase()
 $('#matches').replaceChildren()
 if(!term)return
 const role=$('#actor').value
 const add=(page,label,key,action)=>{
   if(role&&lookup(page).role!==role)return
   const b=document.createElement('button')
   b.textContent=lookup(page).title+' · '+label
   b.onclick=()=>{
     go(page)
     if(action)showRule(action)
     else highlight(components.findIndex(c=>c.key===key),false)
     if(/^C\d/.test(label))for(const item of all('#notes .component[open] details'))item.open=true
   }
   $('#matches').append(b)
 }
 const has=x=>JSON.stringify(x).toLowerCase().includes(term)
 for(const p of pages)for(const n of p.notes)if(has(n))add(p.id,n[2],n[1])
 if(!D)return
 for(const a of D.actions){
   if(has([a.id,a.label,a.control,a.result,a.feedback,a.failure,a.overlay,a.sync,a.repeat,...D.scenarios.filter(x=>x.action===a.id),...D.fields.filter(f=>a.fields.includes(f.id)),...D.globals.filter(g=>a.rules.includes(g.id))]))add(a.page,a.label,null,a.id)
   for(const c of D.cases.filter(c=>c.action===a.id))if(has(c))add(a.page,c.id+' '+c.when,null,a.id)
 }
}
function showImpact(){
 const box=$('#routeBody')
 box.innerHTML='<select aria-label="选择影响来源" id="impactChoice">'+[...D.actions,...D.fields,...D.globals].map(x=>'<option value="'+x.id+'">'+esc(x.id+' '+(x.label||x.source))+'</option>').join('')+'</select><div id="impactResult"></div>'
 const select=$('#impactChoice')
 select.onchange=()=>{
   const id=select.value,m=D.inspection.impacts[id]
   const affected=new Set(m.tasks)
   for(const k of D.order)if(D.tasks.find(t=>t.id===k).dependsOn.some(dep=>affected.has(dep)))affected.add(k)
   $('#impactResult').innerHTML='<div class="links">'+(m.actions||[id]).map(i=>actionLink(actionBy(i))).join('')+'</div>'+record('涉及页面',m.pages.map(i=>lookup(i).title).join('、'))+record('角色',m.roles.join('、'))+record('复测用例',m.cases.join('、'))+record('任务及后续依赖',[...affected].join('、'))
 }
 select.value=related(current.id)[0]?.id||D.actions[0].id
 select.onchange()
}
function reviewScope(){
 const c=$('#notes .component[open]')
 return c?c.querySelector('summary b').textContent:'整页'
}
function displayGaps(){
 const list=[...observations.values()]
 $('#gapLabel').textContent='查漏'+(list.some(i=>!i.done)?' · '+list.filter(i=>!i.done).length:'')
 $('#gapBody').innerHTML=list.map((i,n)=>record(lookup(i.page)?.title||i.page,i.msg)+'<button class="gapToggle" data-gap="'+n+'">'+(i.done?'重新打开':'关闭问题')+'</button>').join('')||'<p>当前可见控件未发现缺标。未触发的反馈和内嵌内容仍需验证。</p>'
 for(const b of all('[data-gap]'))b.onclick=()=>{
   const item=list[Number(b.dataset.gap)]
   item.done=!item.done;saveGaps();displayGaps()
 }
}
function saveGaps(){prefs.observations=Array.from(observations);save()}
for(const pair of prefs.observations||[])observations.set(...pair)
displayGaps()
$('#previous').onclick=()=>{if(trail.length)restore(trail.pop());$('#previous').disabled=!trail.length}
$('#endPreview').onclick=()=>{if(preview)rollback(preview);preview=null;$('#endPreview').hidden=true}
$('#magnify').onclick=()=>body.classList.toggle('reading')
$('#markMode').onchange=e=>{
 body.dataset.mark=e.target.value
 body.classList.toggle('marks',e.target.value!=='off')
 $('#toggle').setAttribute('aria-pressed',body.classList.contains('marks'))
}
