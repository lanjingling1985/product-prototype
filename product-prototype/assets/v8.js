function stage8(){
 if(!D)return
 const section=document.createElement('section')
 section.className='matrix life8'
 section.innerHTML='<h2>业务对象</h2>'+D.lifecycles.map((o,i)=>'<section><h3>'+esc(o.title)+'</h3><div class="states8">'+o.rows.map((r,n)=>'<button data-object="'+i+'" data-state="'+n+'">'+esc(r.state)+(r.start?' · 初始':r.end?' · 结束':'')+'</button>').join('')+'</div><div class="stateDetail8"></div></section>').join('')
 board.querySelector('.paper').prepend(section)
 for(const group of section.querySelectorAll('section')){
   const buttons=group.querySelectorAll('button')
   for(const b of buttons)b.onclick=()=>{
     const r=D.lifecycles[b.dataset.object].rows[b.dataset.state]
     for(const node of buttons)node.setAttribute('aria-pressed',node===b)
     const actions=r.outgoing.map(actionBy)
     const roles=[...new Set(pages.map(p=>p.role))]
     group.querySelector('.stateDetail8').innerHTML='<div>来自 '+esc(r.incoming.map(id=>actionBy(id).label).join('、')||'初始记录')+'</div>'+
       (actions.length?actions.map(a=>'<div class="links">'+esc(a.role)+' '+actionLink(a)+' → '+esc(a.to)+' · '+esc(lookup(a.page).title)+'</div>').join(''):'<p>无后续状态变更</p>')+
       '<small>当前无变更操作的角色 · '+esc(roles.filter(role=>!actions.some(a=>(a.allowedRoles||[a.role]).includes(role))).join('、')||'无')+'</small>'
   }
   buttons[0]?.click()
 }
}
function comparison8(){
 const rows=D.comparison
 const stats=rows.filter(x=>x.status==='fail')
 const group=document.createElement('details')
 group.className='evidence8'
 group.innerHTML='<summary>研发对照 · '+(D.engineering.matched?esc(D.engineering.build)+' · '+stats.length+' 项不符':D.engineering.stale?'证据已过期':'未接入目标证据')+'</summary>'+
  [...stats,...rows.filter(x=>x.status!=='fail')].map(c=>'<div class="result8"><b>'+esc(c.id)+' · '+testLabels[c.status]+'</b>'+actionLink(actionBy(c.action))+record('预期',c.expected)+record('实际',c.actual)+'</div>').join('')
 $('#scope7').parentElement.after(group)
 if(D.outcomes.length)group.insertAdjacentHTML('beforebegin','<details class="evidence8"><summary>原型结果核对 · '+D.outcomes.length+'</summary>'+D.outcomes.map(e=>'<div class="result8">'+actionLink(actionBy(e.action))+record(e.case+' · '+testLabels[e.status],e.label)+'</div>').join('')+'</details>')
 if(project.modules?.length)group.insertAdjacentHTML('beforebegin','<details class="evidence8"><summary>模块分工 · 公共规则 '+esc(project.rulesVersion||'未标记')+'</summary>'+tableV6(['模块','负责人','页面','规则版本','阻塞任务'],D.progress.map(m=>[m.title,m.owner||'待分配',m.pages.length+' / '+m.planned,project.modules.find(x=>x.id===m.id)?.rulesVersion||'公共',m.blocked.join('、')||'无']))+'</details>')
}
function summary8(){
 if(!D)return
 const rows=[
  ...D.inspection.issues.map(i=>[i.severity+' · '+i.where,i.problem,i.actions]),
  ...D.questions.map(q=>['待确认 · '+q.owner,q.text,D.tasks.filter(t=>t.blockedBy.includes(q.id)).flatMap(t=>t.actions)]),
  ...D.cases.filter(c=>c.verification!=='pass').map(c=>[testLabels[c.verification]+' · '+c.id,c.then,[c.action]]),
  ...D.actions.filter(a=>a.decision==='assumed').map(a=>['假设 · '+a.label,a.result,[a.id]])
 ]
 $('#issues')?.remove()
 $('#toolsBody85').insertAdjacentHTML('beforeend','<details class="related" id="summary8"><summary>项目待核对 · '+rows.length+'</summary>'+rows.map(([name,text,ids])=>record(name,text)+'<div class="links">'+ids.map(id=>actionLink(actionBy(id))).join('')+'</div>').join('')+'</details>')
}
summary8()
function audit8(){
 if(!D)return ''
 const actions=D.actions.filter(a=>a.page===current.id).map(a=>a.id)
 const questions=D.scenarios.filter(c=>actions.includes(c.action))
 return  (questions.length?'<details class="related"><summary>推演提示 · '+questions.length+'</summary>'+questions.map(e=>record(actionBy(e.action).label,e.text)).join('')+'</details>':'')
}
const reviewStates8=['待处理','已确认','暂不采纳','已处理']
function normalize8(v){
 const state=reviewStates8.includes(v.state)?v.state:v.done?'已处理':'待处理'
 return {id:v.id||crypto.randomUUID(),parents:Array.isArray(v.parents)?v.parents.filter(x=>typeof x==='string'):[],rev:v.rev||1,page:v.page,text:v.text,component:v.component||'整页',scene:v.scene||'',version:v.version||project.version,state,done:state!=='待处理',result:v.result||''}
}
function reviewKey8(v){
 return JSON.stringify([v.id,v.page,v.version,v.component,v.scene,v.text,v.state,v.result])
}
function revise8(row,values,prior=[row]){
 const parents=new Set(prior.flatMap(v=>[...v.parents,reviewKey8(v)]))
 const rev=1+Math.max(...prior.map(x=>x.rev))
 Object.assign(row,values,{parents:[...parents],rev})
 row.done=row.state!=='待处理'
}
function merge8(payload){
 if(payload.format!=='review-1'||payload.project!==(project.projectId||title)||!Array.isArray(payload.items))throw Error('项目或格式不一致')
 const rows=payload.items.map(v=>{
   if(!v||!lookup(v.page)||typeof v.text!=='string'||!v.text.trim()||typeof v.id!=='string'||!v.id)throw Error('存在无法定位的意见，请核对项目页面')
   return normalize8(v)
 })
 const merged=prefs.feedback.slice()
 let conflicts=0
 for(const row of rows){
   const same=merged.filter(x=>x.id===row.id)
   const exact=same.find(x=>reviewKey8(x)===reviewKey8(row)&&x.rev===row.rev)
   if(exact){exact.parents=[...new Set([...exact.parents,...row.parents])];continue}
   if(same.some(x=>x.rev>row.rev&&x.parents.includes(reviewKey8(row))))continue
   const ancestors=same.filter(x=>row.rev>x.rev&&row.parents.includes(reviewKey8(x)))
   for(const x of ancestors)merged.splice(merged.indexOf(x),1)
   if(same.length>ancestors.length)conflicts++
   merged.push(row)
 }
 const added=Math.max(0,merged.length-prefs.feedback.length)
 const updated=merged.filter(x=>!prefs.feedback.includes(x)).length-added
 prefs.feedback=merged
 save();feedback()
 return '新增 '+added+' 条 · 更新 '+updated+' 条 · 并存分歧 '+conflicts+' 条'
}
function review8(){
 const items=prefs.feedback=prefs.feedback.map(normalize8)
 const here=items.filter(i=>i.page===current.id)
 $('#pending').textContent=new Set(here.filter(i=>!i.done||here.some(x=>x!==i&&x.id===i.id)).map(i=>i.id)).size
 const box=$('#reviews')
 box.innerHTML='<div class="reviewbar8"><button id="export8">导出全部</button><button id="import8">导入合并</button><input hidden type="file" id="upload8" accept=".json"></div><output id="notice8"></output>'+
 here.map(v=>'<div class="comment"><small>'+esc(v.version+' · '+v.component+' · '+(v.scene||'默认状态'))+' · 修订 '+esc(v.rev)+(items.filter(x=>x.id===v.id).length>1?' · 版本分歧':'')+'</small><p>'+esc(v.text)+'</p><select aria-label="评审状态">'+reviewStates8.map(t=>'<option '+(t===v.state?'selected':'')+'>'+t+'</option>').join('')+'</select><textarea aria-label="处理结果" placeholder="处理结果">'+esc(v.result)+'</textarea></div>').join('')
 box.querySelectorAll('.comment').forEach((el,i)=>{
   const row=here[i]
   const variants=items.filter(x=>x.id===row.id)
   if(variants.length>1){
     const choose=document.createElement('button')
     choose.className='cmd violet'
     choose.textContent='采用此版本'
     choose.onclick=()=>{
       revise8(row,{},variants)
       prefs.feedback=items.filter(x=>x.id!==row.id||x===row)
       save();feedback()
     }
     el.append(choose)
   }
   el.querySelector('select').onchange=e=>{revise8(row,{state:e.target.value});save();feedback()}
   const input=el.querySelector('textarea')
   input.oninput=()=>{
     if(!input.dataset.editing){revise8(row,{});input.dataset.editing='yes'}
     row.result=input.value;save()
   }
   input.onblur=()=>{delete input.dataset.editing}
 })
 $('#export8').onclick=()=>download('reviews.json',JSON.stringify({format:'review-1',project:project.projectId||title,items},null,2),'application/json')
 $('#import8').onclick=()=>$('#upload8').click()
 $('#upload8').onchange=async e=>{
   let msg
   try{msg=merge8(JSON.parse(await e.target.files[0].text()))}catch(err){msg='未导入 · '+err.message}
   $('#notice8').textContent=msg
 }
}
function diff8(f,render){
 let a=f.before,b=f.after
 if(f.key==='feedback'&&Array.isArray(a)&&Array.isArray(b)){
   const old=a,next=b
   const changed=(x,y)=>x.filter(v=>!y.some(w=>JSON.stringify(w)===JSON.stringify(v)))
   a=changed(old,next);b=changed(next,old)
   if(a.length===1&&b.length===1&&a[0].text!==b[0].text&&JSON.stringify({...a[0],text:''})===JSON.stringify({...b[0],text:''})){a=a[0].text;b=b[0].text}
 }
 if(typeof a!=='string'||typeof b!=='string')return '<del>'+render(a)+'</del><ins>'+render(b)+'</ins>'
 const x=Array.from(a),y=Array.from(b)
 let i=0,j=0
 while(i<Math.min(x.length,y.length)&&x[i]===y[i])i++
 while(j<Math.min(x.length,y.length)-i&&x.at(-1-j)===y.at(-1-j))j++
 const part=v=>esc(v.slice(i,v.length-j).join(''))
 return '<div class="inline8">'+esc(x.slice(0,i).join(''))+'<del>'+part(x)+'</del><ins>'+part(y)+'</ins>'+esc(x.slice(x.length-j).join(''))+'</div>'
}
