'use strict'
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const checks=[{"id":"ReqC1","title":"全空白禁止提交","steps":[["fill","#req-title","   "],["click","#req-submit"],["assert","#req-error",{"contains":"请填写工单标题"}],["assert","#req-title",{"value":"   ","focus":true}],["hidden",".toast"]]},{"id":"ReqC2","title":"单字标题与提交反馈","steps":[["fill","#req-title"," 测 "],["press","#req-title","Enter"],["assert","#req-subject",{"textContent":"测"}],["assert","#req-status",{"contains":"待处理"}],["duration",".toast",["工单已提交",1350,2600]]]},{"id":"ReqC3","title":"40 字完整提交","steps":[["fill","#req-title","1234567890123456789012345678901234567890"],["click","#req-submit"],["assert","#req-subject",{"textContent":"1234567890123456789012345678901234567890"}],["assert","#req-status",{"contains":"待处理"}]]},{"id":"ReqC4","title":"41 字拦截并恢复","steps":[["input","#req-title","12345678901234567890123456789012345678901"],["click","#req-submit"],["assert","#req-error",{"contains":"工单标题不能超过 40 个字"}],["assert","#req-title",{"value":"12345678901234567890123456789012345678901","focus":true}],["fill","#req-title","投影仪无信号"],["assert","#req-error",{"textContent":""}],["click","#req-submit"],["assert","#req-subject",{"textContent":"投影仪无信号"}]]},{"id":"ReqC5","title":"已提交禁止重复写入","steps":[["fill","#req-title","打印机卡纸"],["click","#req-submit"],["click","#previous"],["assert","#req-title",{"value":"打印机卡纸","readOnly":true}],["assert","#req-submit",{"disabled":true}]]},{"id":"ReqC6","title":"切换页面恢复草稿","steps":[["fill","#req-title","无法连接网络"],["click",".navbtn[data-go='request-detail']"],["assert","#req-status",{"contains":"草稿"}],["click","#previous"],["assert","#req-title",{"value":"无法连接网络"}],["assert","#req-submit",{"disabled":false}]]},{"id":"AgentC1","title":"核对同一条申请的编号、标题和状态","steps":[["fill","#req-title","会议室灯具报修"],["click","#req-submit"],["click",".navbtn[data-go=agent-queue]"],["assert","#agent-count",{"innerText":"1"}],["click","#agent-open"],["assert",".agent-code",{"innerText":"WO-2107"}],["assert","#agent-subject",{"innerText":"会议室灯具报修"}],["assert","#agent-status",{"innerText":"待处理"}]]},{"id":"AgentC2","title":"办结后返回空队列、短暂提示、两端状态一致且不可重复操作","steps":[["fill","#req-title","会议室灯具报修"],["click","#req-submit"],["click",".navbtn[data-go=agent-queue]"],["click","#agent-open"],["click","#agent-finish"],["assert","#agent-count",{"innerText":"0"}],["duration",".toast",["工单已办结",1300,2500]],["removed","#agent-open"],["click",".navbtn[data-go=request-detail]"],["assert","#req-status",{"contains":"已办结"}],["assert","#req-subject",{"contains":"会议室灯具报修"}],["click",".navbtn[data-go=agent-detail]"],["assert","#agent-status",{"innerText":"已办结"}],["removed","#agent-finish"]]},{"id":"AgentC3","title":"草稿不可查看或办结","steps":[["fill","#req-title","尚未提交的申请"],["click",".navbtn[data-go=agent-queue]"],["assert","#agent-count",{"innerText":"0"}],["absent","#agent-open"],["click",".navbtn[data-go=agent-detail]"],["assert","#agent-empty",{"innerText":"暂无可查看的工单"}],["absent","#agent-subject"],["absent","#agent-finish"]]},{"id":"AgentC4","title":"未办结直接返回仍可再次打开","steps":[["fill","#req-title","会议室灯具报修"],["click","#req-submit"],["click",".navbtn[data-go=agent-queue]"],["click","#agent-open"],["click","#agent-back"],["assert","#agent-count",{"innerText":"1"}],["click","#agent-open"],["assert","#agent-status",{"innerText":"待处理"}]]}],revision="880e44c17265d979dc9698e5b6f75b33de98b6c42f7e0c161f37e75a2323c847"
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
