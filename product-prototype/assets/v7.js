const delta7=project.delta
let filter7='all'
function pageMark7(p){
 if(!delta7?.pages.includes(p.id))return ''
 return delta7.changes.find(c=>c.kind==='pages'&&c.id===p.id)?.type||(delta7.primary.includes(p.id)?'修改':'关联')
}
function showPage7(p){
 if(filter7==='all')return true
 if(filter7==='changed')return !!pageMark7(p)
 return !!(D&&D.actions.some(a=>a.page===p.id&&(a.decision!=='confirmed'||D.tasks.some(t=>t.actions.includes(a.id)&&t.readiness==='blocked'))))
}
function compare7(){
 if(!delta7?.pages.includes(current.id))return ''
 const ids=new Set([current.id])
 for(const a of D?.actions||[])if(a.page===current.id||a.affects.includes(current.id)){
   for(const id of [a.id,...a.fields,...a.rules,...D.cases.filter(c=>c.action===a.id).map(c=>c.id)])ids.add(id)
 }
 const items=delta7.changes.filter(c=>ids.has(c.id))
 function value(v){
   if(Array.isArray(v))return v.map(value).join('、')
   if(v&&typeof v==='object'){
     if(v.kind&&v.on&&v.text)return esc((v.kind==='toast'?'短提示':'行内提示')+'「'+v.text+'」'+(v.ms?' · '+v.ms/1000+' 秒':''))
     return Object.entries(v).map(([k,s])=>esc(labels[k]||k)+' · '+value(s)).join('<br>')
   }
   return esc(v??'无')
 }
 const labels={constraint:'限制',result:'结果',failure:'失败',text:'内容',then:'预期',given:'条件',when:'操作',feedback:'反馈',label:'名称'}
 return '<details class="related diff7"><summary>本次变更 · '+esc(delta7.from)+' → '+esc(project.version)+'</summary>'+
 (items.map(c=>'<b>'+esc(c.type+' · '+c.label)+'</b>'+c.fields.map(f=>'<p>'+esc(labels[f.key]||f.key)+'</p><del>'+value(f.before)+'</del><ins>'+value(f.after)+'</ins>').join('')).join('')||'<p>关联回归，核对前后路径与交互。</p>')+'</details>'
}
function subset7(scope){
 const m=D.progress.find(m=>'module:'+m.id===scope)
 const delta=scope==='delta'?delta7:undefined
 const ids=new Set(m?m.tasks:delta?delta.tasks:D.tasks.filter(t=>scope==='open'?(t.readiness==='blocked'||t.actions.some(id=>actionBy(id).implementation!=='implemented')||t.acceptance.some(id=>D.cases.find(c=>c.id===id).verification!=='pass')):t.acceptance.some(id=>delta7.cases.includes(id))).map(t=>t.id))
 const tasks=D.tasks.filter(t=>ids.has(t.id))
 const actions=D.actions.filter(a=>tasks.some(t=>t.actions.includes(a.id))||delta?.pages.includes(a.page))
 const cases=D.cases.filter(c=>actions.some(a=>a.id===c.action)||delta?.cases.includes(c.id))
 return {scope,version:project.version,revision:D.revision,schemaVersion:D.schemaVersion,boundary:D.boundary,delta,
  pages:pages.filter(p=>actions.some(a=>a.page===p.id||a.affects.includes(p.id))||m?.pages.includes(p.id)||delta?.pages.includes(p.id)),
  order:D.order.filter(id=>ids.has(id)),tasks,actions,cases,questions:D.questions,globals:D.globals,fields:D.fields,
  dependsOn:D.tasks.filter(t=>!ids.has(t.id)&&tasks.some(i=>i.dependsOn.includes(t.id))),regression:scope==='regression'?delta7.cases:undefined}
}
function panel7(){
 const modes=[['open','待接手任务'],...(delta7?[['delta','本次迭代'],['regression','回归用例']]:[]),...D.progress.map(m=>['module:'+m.id,m.title])]
 $('#guide').closest('.split').insertAdjacentHTML('afterend','<div class="handoff7"><select id="scope7" aria-label="交接范围">'+modes.map(([id,t])=>'<option value="'+esc(id)+'">'+esc(t)+'</option>').join('')+'</select><span id="count7"></span><button id="export7">导出选中范围</button></div>')
 const scope=$('#scope7')
 scope.onchange=()=>{
   const pack=subset7(scope.value)
   $('#count7').textContent=pack.tasks.length+' 项任务 · '+pack.cases.length+' 条用例'
   $('#export7').onclick=()=>download('handoff-'+scope.value.replace(':','-')+'.json',JSON.stringify(pack,null,2),'application/json')
 }
 scope.onchange()
}
if(D){
 $('#find').insertAdjacentHTML('afterend','<div id="tabs7"><button data-scope="all" aria-pressed="true">全部</button>'+(delta7?'<button data-scope="changed">本次变更</button>':'')+'<button data-scope="pending">待确认</button></div>')
 for(const b of all('#tabs7 button'))b.onclick=()=>{filter7=b.dataset.scope;for(const item of all('#tabs7 button'))item.setAttribute('aria-pressed',item===b);menu()}
}
function history7(){
 const dialog=document.createElement('dialog')
 dialog.id='timeline7'
 const versions=[project.version,...(project.snapshots||[]).filter(v=>v!==project.version)]
 dialog.innerHTML='<div class="split"><strong>版本记录</strong><button>关闭</button></div><select aria-label="查看版本">'+versions.map(v=>'<option>'+esc(v||'初版')+'</option>').join('')+'</select><section></section>'
 document.body.append(dialog)
 dialog.onclose=()=>dialog.remove()
 dialog.querySelector('button').onclick=()=>dialog.close()
 const select=dialog.querySelector('select')
 select.onchange=()=>{
   const item=project.timeline?.find(i=>i.version===select.value)
   const here=select.selectedIndex===0
   dialog.querySelector('section').innerHTML=(here?(project.history||[]).map(v=>'<p>'+esc(v)+'</p>').join(''):'')+
    (here?project.changes||[]:item?.changes||[]).map(c=>'<p><b>'+esc(c.label)+'</b><br>'+esc(c.before)+' → '+esc(c.after)+'</p>').join('')+
    (here&&delta7?delta7.changes.map(c=>'<p>'+esc(c.type+' · '+c.label)+'</p>').join(''):'')+
    (here?'':'<p>'+esc(item?.summary||'已归档')+'</p><a href="iterations/'+encodeURIComponent(select.value)+'/index.html" target="_blank" rel="noopener">打开归档原型</a>')
 }
 select.onchange()
 dialog.showModal()
}
