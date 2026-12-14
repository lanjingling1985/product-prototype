const {data:db,root,page,scene,refresh,modal,toast,esc}=api
const feedback=api.feedback
db.rows??=[{id:'026',name:'林知夏',title:'上海客户拜访差旅报销',amount:'2,680.00'},{id:'027',name:'周宁',title:'上海项目交接差旅报销',amount:'2,480.00'}]
db.active??='026'
const d=db.rows.find(r=>r.id===db.active)
const q=s=>root.querySelector(s)
const labels=['待审批','已同意','已退回','提交失败','已复核']
if(scene){
  d.s=Math.max(0,labels.indexOf(scene));d.timeout=scene==='下次同意超时'
  d.comment=d.s===2?'请补充住宿说明。':d.s===1?'同意。':''
  d.draft=d.s===3?(d.draft||'费用已核对。'):''
  d.extra='';d.supplement=''
}
const s=d.s||0, pending=s===0||s===3, status=pending?'待审批':labels[s]
const nav='<nav class="tabs">'+[['inbox','待我审批'],['review','审批详情'],['done','已处理'],['edit','补充申请'],['audit','财务复核']].map(([id,t])=>'<button class="'+(id===page.id?'chosen':'')+'" data-go="'+id+'">'+t+'</button>').join('')+'</nav>'
const show=r=>'<h2>'+r.title+'</h2><p>BX-20261208-'+r.id+'　'+r.name+' · 商务部　¥'+r.amount+'　'+(r.s===3?'待审批':labels[r.s||0])+'</p>'
const brief=show(d)
function submit(id,commit){
 const btn=q('#'+id)
 api.defer(650,()=>{
   if(id==='approve'&&d.timeout){
     d.timeout=false;d.s=3;api.refresh();return
   }
   const log={reject:'退回',approve:'同意',send:'重新提交',confirm:'确认复核'}
   ;(d.log??=[]).push(log[id])
   commit()
 })
 root.querySelectorAll('textarea,button[id]').forEach(b=>b.disabled=true)
 btn.textContent='提交中…'
}
const detail='<button class="action" data-go="review">查看详情 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>'
if(['inbox','done'].includes(page.id)){
  const rows=db.rows.filter(r=>(page.id==='inbox')===(!r.s||r.s===3))
  root.innerHTML=nav+'<section data-key="list" class="work"><h1>'+page.title+' · '+rows.length+'</h1>'+ (rows.map(r=>'<div class="claim" data-id="'+r.id+'">'+show(r)+detail+'</div>').join('')||'<p>暂无记录</p>')+'</section>'
  root.querySelectorAll('.claim button').forEach(btn=>btn.onclick=()=>db.active=btn.parentElement.dataset.id)
  return
}
if(page.id==='edit'){
  root.innerHTML=nav+'<section class="work" data-key="edit"><h1>补充申请</h1>'+brief+(s===2?'<p>退回原因　'+esc(d.comment)+'</p><label>补充说明<textarea maxlength="200"></textarea></label><button class="action ok" id="send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/></svg> 重新提交</button>':'<p>当前无需补充材料。</p>'+detail)+'</section>'
  if(s===2){
    const input=q('textarea')
    input.dataset.note='edit'
    input.value=d.supplement||''
    input.oninput=()=>d.supplement=input.value
  }
  if(s===2)q('#send').onclick=()=>{
    const extra=q('textarea').value.trim()
    if(!extra)return feedback('A3','invalid')
    Object.assign(d,{s:0,extra,supplement:'',comment:'',draft:''})
    feedback('A3')
  }
  return
}
if(page.id==='audit'){
  root.innerHTML=nav+'<section class="work" data-key="audit"><h1>财务复核</h1>'+brief+(s===1?'<p>主管意见　'+esc(d.comment||'未填写')+'</p><button class="action ok" id="confirm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg> 确认复核</button>':'<p>'+(s===4?'复核已完成。':'等待主管同意。')+'</p>')+detail+'</section>'
  if(s===1)q('#confirm').onclick=()=>submit('confirm',()=>{d.s=4;feedback('A4')})
  return
}
root.innerHTML=nav+`<section data-key="summary" class="summary split">
          <div><div class="tags"><small>BX-20261208-026</small><span class="tag" id="status">待审批</span></div>
          <h1>上海客户拜访差旅报销</h1>
          <div class="person row"><span class="avatar">林</span>林知夏 · 商务部 <small>12 月 8 日 10:24 提交</small></div></div>
          <div class="amount"><small>申请金额（元）</small><strong><span>¥</span>2,680.00</strong></div>
        </section>
        <section data-key="table">
          <h2>费用明细 <span class="count">3 项</span></h2>
          <div class="table">
            <div class="tr th"><span>费用项目</span><span>发生日期</span><span>凭证</span><span>金额（元）</span></div>
            <div class="tr"><div class="row"><span class="box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/></svg></span>往返高铁</div><small class="date">12.04 – 12.06</small><button class="receipt" data-action-id="A5" data-item="train"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/></svg> 2 张</button><b>1,106.00</b></div>
            <div class="tr"><div class="row"><span class="box hotel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M10 22v-6.57"/><path d="M12 11h.01"/><path d="M12 7h.01"/><path d="M14 15.43V22"/><path d="M15 16a5 5 0 0 0-6 0"/><path d="M16 11h.01"/><path d="M16 7h.01"/><path d="M8 11h.01"/><path d="M8 7h.01"/><rect x="4" y="2" width="16" height="20" rx="2"/></svg></span>酒店住宿</div><small class="date">12.04 – 12.06</small><button class="receipt" data-action-id="A5" data-item="hotel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/></svg> 1 张</button><b>1,360.00</b></div>
            <div class="tr"><div class="row"><span class="box car"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg></span>市内交通</div><small class="date">12.05</small><button class="receipt" data-action-id="A5" data-item="car"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/></svg> 1 张</button><b>214.00</b></div>
          </div>
        </section>
        <section data-key="steps">
          <h2>审批流程</h2>
          <div class="steps">
            <div class="step done"><span class="dot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></span><div><b>提交申请</b><small>林知夏 · 已提交</small></div></div>
            <div class="connector done"></div>
            <div class="step current" id="manager" data-key="manager"><span class="dot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6h4"/></svg></span><div><b>主管审批</b><small>我 · 待审批</small></div></div>
            <div class="connector" id="next"></div>
            <div class="step" id="finance"><span class="dot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M10.1 2.182a10 10 0 0 1 3.8 0"/><path d="M13.9 21.818a10 10 0 0 1-3.8 0"/><path d="M17.609 3.721a10 10 0 0 1 2.69 2.7"/><path d="M2.182 13.9a10 10 0 0 1 0-3.8"/><path d="M20.279 17.609a10 10 0 0 1-2.7 2.69"/><path d="M21.818 10.1a10 10 0 0 1 0 3.8"/><path d="M3.721 6.391a10 10 0 0 1 2.7-2.69"/><path d="M6.391 20.279a10 10 0 0 1-2.69-2.7"/></svg></span><div><b>财务复核</b><small>陈妍 · 等待中</small></div></div>
          </div>
        </section>
        <section data-key="result">
          <div class="split" data-key="opinion"><h2><label for="memo">审批意见</label></h2><small id="count">0 / 200</small></div>
          <div id="form">
            <textarea id="memo" data-note="opinion" maxlength="200" placeholder="请输入审批意见，退回时必填"></textarea>
            <p class="err" id="error" role="alert" hidden></p>
            <div class="actions"><button class="action" id="reject"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/></svg> 退回</button><button class="action ok" id="approve"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg> 同意</button></div>
          </div>
          <p class="result" id="result" hidden></p>
        </section>
      `
if(d.id==='027'){
  q('.summary h1').textContent=d.title
  q('.summary .tags small').textContent='BX-20261208-027'
  q('.person').innerHTML='<span class="avatar">周</span>周宁 · 商务部 <small>12 月 8 日 11:30 提交</small>'
  q('.amount strong').innerHTML='<span>¥</span>'+d.amount
  q('.table .tr:nth-child(3) b').textContent='1,160.00'
  q('.steps .step small').textContent='周宁 · 已提交'
}
if(d.log?.length)q('.steps').insertAdjacentHTML('afterend','<div class="trail">本次记录　'+d.log.join(' → ')+'</div>')
root.className=s===2?'returned':pending?'':'approved'
q('#status').textContent=status
if(d.extra){
  const p=document.createElement('p')
  p.textContent='补充说明　'+d.extra
  p.className='extra'
  q('.person').after(p)
}
const memo=q('#memo'),error=q('#error')
function fail(text){error.hidden=false;error.textContent=text}
if(!pending){
  q('#manager').className='step '+(s===2?'red':'done')
  q('#manager small').textContent=s===2?'我 · 已退回':'我 · 已同意'
  q('#manager .dot').innerHTML=s===2?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
  q('#finance small').textContent='陈妍 · '+(s===2?'未进入':s===1?'待复核':'已复核')
  if(s!==2){
    q('#finance').className='step '+(s===1?'current':'done')
    q('#finance .dot').innerHTML=s===1?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6h4"/></svg>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
    q('#next').className='connector done'
  }
  q('#count').hidden=q('#form').hidden=true
  q('#result').hidden=false
  q('#result').textContent=d.comment||'未填写意见'
  q('#result').insertAdjacentHTML('afterend','<div class="actions">'+(s===2?'<button class="action" data-go="edit">补充申请 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></button>':s===1?'<button class="action" data-go="audit">财务复核 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></button>':detail.replace('review','done').replace('查看详情','已处理'))+'</div>')
}else{
  memo.value=d.draft||''
  memo.oninput=()=>{d.draft=memo.value;q('#count').textContent=memo.value.length+' / 200';if(s!==3)error.hidden=true}
  memo.oninput()
  if(s===3){fail(feedback('A2','failure'));q('#approve').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg> 重新提交';q('#reject').hidden=true}
  const decide=n=>{
    if(n===2&&!memo.value.trim()){fail(feedback('A1','invalid'));memo.focus();return}
    submit(n===2?'reject':'approve',()=>{Object.assign(d,{comment:memo.value.trim(),s:n,draft:''});feedback(n===2?'A1':'A2')})
  }
  q('#approve').onclick=()=>decide(1)
  q('#reject').onclick=()=>decide(2)
}
const tickets={
  train:'往返高铁\n北京南至上海虹桥　¥553.00\n上海虹桥至北京南　¥553.00\n合计　¥1,106.00',
  hotel:d.id==='027'?'酒店住宿\n上海住宿 2 晚，每晚 ¥580.00\n合计　¥1,160.00':'酒店住宿\n上海住宿 2 晚，每晚 ¥680.00\n合计　¥1,360.00',
  car:'市内交通\n市内用车一张　¥214.00'
}
root.querySelectorAll('.receipt').forEach(btn=>btn.onclick=()=>api.overlay('A5',tickets[btn.dataset.item]))
