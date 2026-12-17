'use strict'
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const checks=[{"id":"C1","title":"空白退回","steps":[["fill","#memo","   "],["click","#reject"],["assert","#error",{"contains":"请填写退回原因"}],["assert","#memo",{"focus":true}],["assert","#status",{"contains":"待审批"}]]},{"id":"C2","title":"退回原因与待办","steps":[["fill","#memo","缺票"],["click","#reject"],["visible",".actions [data-go=edit]"],["click",".tabs [data-go=edit]"],["assert",".work",{"contains":"缺票"}],["click",".tabs [data-go=inbox]"],["assert",".work",{"contains":"待我审批 · 1"}],["absent",".claim[data-id=\"026\"]"]]},{"id":"C3","title":"同意去向和提示时长","steps":[["click","#approve"],["assert","#title",{"contains":"已处理"}],["duration",".toast",["操作成功",1450,2400]],["assert",".work",{"contains":"已处理 · 1"}],["click",".tabs [data-go=audit]"],["visible","#confirm"]]},{"id":"C4","title":"失败重试","steps":[["click","#scenes button:nth-of-type(4)"],["assert","#error",{"contains":"提交失败，审批意见已保留，请直接重试。"}],["hidden",".toast"],["assert","#memo",{"value":"费用已核对。"}],["click","#approve"],["assert","#title",{"contains":"已处理"}],["duration",".toast",["操作成功",1450,2400]],["assert",".work",{"contains":"已处理 · 1"}]]},{"id":"C5","title":"补充后回到原申请","steps":[["fill","#memo","缺票"],["click","#reject"],["visible",".actions [data-go=edit]"],["click",".tabs [data-go=edit]"],["fill","article textarea","行程单"],["click","#send"],["visible",".claim[data-id=\"026\"]"],["click",".tabs [data-go=review]"],["assert",".extra",{"contains":"行程单"}],["click",".tabs [data-go=done]"],["assert",".work",{"contains":"暂无记录"}]]},{"id":"C6","title":"空值校验","steps":[["fill","#memo","缺票"],["click","#reject"],["visible",".actions [data-go=edit]"],["click",".tabs [data-go=edit]"],["click","#send"],["assert",".toast",{"contains":"请填写补充说明"}],["assert",".work",{"contains":"已退回"}]]},{"id":"C7","title":"财务复核","steps":[["click","#approve"],["assert","#title",{"contains":"已处理"}],["click",".tabs [data-go=audit]"],["click","#confirm"],["assert",".work",{"contains":"复核已完成"}],["removed","#confirm"],["click",".tabs [data-go=review]"],["assert","#status",{"contains":"已复核"}]]},{"id":"C8","title":"未通过不能复核","steps":[["click",".tabs [data-go=audit]"],["assert",".work",{"contains":"等待主管同意"}],["absent","#confirm"]]},{"id":"C9","title":"首尾去空白","steps":[["fill","#memo"," 缺 "],["click","#reject"],["assert","#result",{"innerText":"缺"}]]},{"id":"C10","title":"199 加一","steps":[["fill","#memo","费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费"],["input","#memo","费"],["assert","#count",{"contains":"200 / 200"}],["click","#reject"],["assert","#status",{"contains":"已退回"}]]},{"id":"C11","title":"拒绝第 201 字","steps":[["fill","#memo","费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费"],["input","#memo","末"],["assert","#memo",{"value":"费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费"}]]},{"id":"C12","title":"整段插入 201 字","steps":[["input","#memo","费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费末"],["assert","#memo",{"value":"费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费"}],["click","#reject"],["visible",".actions [data-go=edit]"],["click",".tabs [data-go=edit]"],["assert",".work",{"contains":"费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费"}]]},{"id":"C13","title":"表情计数","steps":[["input","#memo","😀"],["assert","#count",{"contains":"2 / 200"}]]},{"id":"C15","title":"全空格补充","steps":[["fill","#memo","缺票"],["click","#reject"],["visible",".actions [data-go=edit]"],["click",".tabs [data-go=edit]"],["fill","article textarea","  "],["click","#send"],["assert",".toast",{"contains":"请填写补充说明"}],["assert",".work",{"contains":"已退回"}]]},{"id":"C16","title":"补充长度上限","steps":[["fill","#memo","缺票"],["click","#reject"],["visible",".actions [data-go=edit]"],["click",".tabs [data-go=edit]"],["input","article textarea","费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费末"],["assert","article textarea",{"value":"费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费"}],["click","#send"],["visible",".claim[data-id=\"026\"]"],["click",".tabs [data-go=review]"],["assert",".extra",{"contains":"费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费费"}]]},{"id":"C17","title":"高铁逐票金额","steps":[["fill","#memo","稿"],["click",".receipt"],["assert","#detail",{"contains":"¥553.00"}],["assert","#detail",{"contains":"1,106.00"}]]},{"id":"C18","title":"凭证按行隔离","steps":[["click",".receipt"],["click","dialog .ok"],["click","[data-item=hotel]"],["assert","#detail",{"contains":"1,360.00"}],["click","dialog .ok"],["click","[data-item=car]"],["assert","#detail",{"innerText":"市内交通\n市内用车一张　¥214.00"}]]},{"id":"C19","title":"三种关闭方式","steps":[["fill","#memo","草稿"],["click",".receipt"],["click","dialog .close"],["click",".receipt"],["click","dialog .ok"],["click",".receipt"],["press","dialog","Escape"],["hidden","dialog"],["assert","#memo",{"value":"草稿"}],["assert","#status",{"contains":"待审批"}]]},{"id":"C20","title":"退回提示","steps":[["fill","#memo","缺"],["click","#reject"],["assert","#status",{"contains":"已退回"}],["duration",".toast",["已退回申请人",1450,2400]]]},{"id":"C21","title":"草稿恢复","steps":[["fill","#memo","缺票"],["click","#reject"],["visible",".actions [data-go=edit]"],["click",".tabs [data-go=edit]"],["fill","article textarea","已补"],["click",".tabs [data-go=review]"],["click",".tabs [data-go=edit]"],["assert","article textarea",{"value":"已补"}],["click","#send"],["assert","#title",{"contains":"待我审批"}],["duration",".toast",["已重新提交",1450,2400]]]},{"id":"C22","title":"复核提示","steps":[["click","#approve"],["assert","#title",{"contains":"已处理"}],["click",".tabs [data-go=audit]"],["click","#confirm"],["assert",".work",{"contains":"复核已完成"}],["duration",".toast",["复核已完成",1450,2400]]]},{"id":"C23","title":"申请人留在本页","steps":[["fill","#memo","缺票"],["click","#reject"],["visible",".actions [data-go=edit]"],["click",".tabs [data-go=edit]"],["select","#actor","申请人"],["fill","article textarea","资料"],["click","#send"],["assert",".toast",{"contains":"已重新提交"}],["assert","#title",{"contains":"补充申请"}],["assert",".work",{"contains":"待审批"}]]},{"id":"C24","title":"切页取消","steps":[["fill","#memo","暂存"],["click","#approve"],["assert","#approve",{"disabled":true}],["click",".tabs [data-go=inbox]"],["click",".tabs [data-go=review]"],["wait",null,750],["assert","#memo",{"value":"暂存"}],["assert","#status",{"contains":"待审批"}]]},{"id":"C25","title":"超时重试","steps":[["click","#scenes button:nth-of-type(6)"],["fill","#memo","重试"],["click","#approve"],["assert","#error",{"contains":"提交失败，审批意见已保留，请直接重试。"}],["assert","#memo",{"value":"重试"}],["click","#approve"],["assert","#title",{"contains":"已处理"}],["assert",".work",{"contains":"已处理 · 1"}]]},{"id":"C26","title":"多单据隔离","steps":[["click",".tabs [data-go=inbox]"],["assert",".work",{"contains":"待我审批 · 2"}],["click","[data-id=\"026\"] button"],["click","#approve"],["assert","#title",{"contains":"已处理"}],["click",".tabs [data-go=inbox]"],["assert","[data-id=\"027\"]",{"contains":"2,480.00"}],["assert","[data-id=\"027\"]",{"contains":"待审批"}],["click","[data-id=\"027\"] button"],["assert",".tags",{"contains":"027"}],["click","[data-item=hotel]"],["assert","#detail",{"contains":"1,160.00"}]]}],revision="853240fcff7071c46b977da9880455d6d38ab927242773a90e44ca22bb49743e"
async function verify(page,target,tests=checks){
 const results=[]
 for(const test of tests){
  const errors=[],onError=e=>errors.push(e.message)
  page.on('pageerror',onError)
  let n=0
  const seen=new Set()
  let positive=false
  try{
   await page.goto(target)
   if(revision&&target.startsWith('file:')&&!process.env.PROTOTYPE_TEST_TARGET){
     await page.evaluate(()=>{ localStorage.removeItem(key) })
   }
   await page.reload()
   if(revision&&target.startsWith('file:')&&!process.env.PROTOTYPE_TEST_TARGET){
     const raw=await page.locator('#prototype-data').textContent()
     if(JSON.parse(raw).delivery.revision!==revision)throw Error('构建版本不一致')
   }
   for(const [op,sel,value] of test.steps){
    n++
    const el=sel&&page.locator(sel).first()
    if(op==='click')await el.click()
    else if(op==='fill')await el.fill(value)
    else if(op==='input'){await el.focus();await page.keyboard.insertText(value)}
    else if(op==='select')await el.selectOption(value)
    else if(op==='press')await el.press(value)
    else if(op==='visible')await el.waitFor()
    else if(op==='hidden'){
      await el.waitFor({state:'hidden'})
      if(await page.locator(sel).count()!==1)throw Error('隐藏要求元素仍存在且唯一 '+sel)
    }else if(op==='removed'||op==='absent'){
      if(op==='removed'&&!seen.has(sel))throw Error('移除前未验证控件可见 '+sel)
      if(op==='absent'&&!positive)throw Error('检查不存在前请先验证页面状态')
      await el.waitFor({state:'detached'})
    }
    else if(op==='wait')await page.waitForTimeout(value)
    else if(op==='assert'){
      await page.waitForFunction(([s,v])=>{
        const e=document.querySelector(s)
        return e&&Object.entries(v).every(([k,val])=>k==='contains'?e.innerText.includes(val):k==='focus'?(e===document.activeElement)===val:e[k]===val)
      },[sel,value],{timeout:2400})
    }else if(op==='duration'){
      const t=Date.now()
      if(await el.innerText()!==value[0])throw Error('提示文案不符')
      await el.waitFor({state:'hidden',timeout:value[2]})
      if(Date.now()-t<value[1])throw Error('提示过早消失')
    }else throw Error('未知步骤 '+op)
    if(['click','fill','press','input','select','visible'].includes(op))seen.add(sel)
    if(['click','press','fill','input','select'].includes(op))positive=false
    if(['visible','assert','duration'].includes(op))positive=true
    if(op==='removed')seen.delete(sel)
   }
   if(revision&&target.startsWith('file:')&&!process.env.PROTOTYPE_TEST_TARGET){
     const gaps=await page.evaluate(()=>{
       checkVisible()
       return [...observations.values()].filter(v=>!v.done).map(v=>v.page+' · '+v.msg)
     })
     if(gaps.length)throw Error('交互漏标 '+gaps.join(' / '))
   }
   if(errors.length)throw Error(errors.join(' '))
   if(!test.steps.some(s=>['assert','visible','hidden','removed','duration'].includes(s[0])))throw Error('缺少断言')
   results.push({id:test.id,status:'pass',detail:test.title+' · '+n+' 步'})
   }catch(e){
    const [op,selector,expect]=test.steps[n-1]||[]
    let actual
    if(selector&&op==='assert'){
      actual=await page.locator(selector).first().evaluate((el,keys)=>Object.fromEntries(keys.map(k=>[k,k==='contains'?el.innerText:k==='focus'?el===document.activeElement:el[k]])),Object.keys(expect)).catch(()=>null)
    }
    const detail=test.title+' · 第 '+n+' 步 '+(actual?'预期 '+JSON.stringify(expect)+'，实际 '+JSON.stringify(actual):e.message.slice(0,220))
    results.push({id:test.id,status:'fail',detail,step:{n,op,selector,expect,actual}})
   }
  finally{page.off('pageerror',onError)}
 }
 return results
}
module.exports=verify
if(require.main===module)(async()=>{
 const pw=require('playwright')
 const opts={headless:true}
 if(process.env.PROTOTYPE_BROWSER)opts.channel=process.env.PROTOTYPE_BROWSER
 const browser=await pw.chromium.launch(opts)
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}})
  page.setDefaultTimeout(3500)
  const external=process.env.PROTOTYPE_TEST_TARGET
  if(external&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(external))throw Error('仅支持授权的本机模拟测试环境')
  const target=external||pathToFileURL(__filename.replace(/\.verify\.cjs$/,'.html')).href
  const results=await verify(page,target)
  const report={revision,time:new Date().toISOString(),target:external?'本机测试环境 · Chromium':'离线原型 · Chromium',results}
  if(external)report.build=process.env.PROTOTYPE_BUILD_ID?.trim()||null
  const out=path.dirname(__filename)
  fs.writeFileSync(path.join(out,external?'implementation.json':'verification.json'),JSON.stringify(report,null,2))
  const lines=results.map(x=>'- '+x.id+'　'+(x.status==='pass'?'通过':'失败')+'　'+x.detail)
  fs.writeFileSync(path.join(out,external?'开发对照结果.md':'验收结果.md'),['# 原型验收结果',report.target+' · '+report.time,'构建 '+revision,lines.join('\n')].join('\n\n'))
  console.log(lines.join('\n'))
  if(results.some(r=>r.status==='fail'))process.exitCode=1
 }finally{await browser.close()}
})()
