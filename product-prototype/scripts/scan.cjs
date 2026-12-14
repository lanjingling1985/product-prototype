'use strict'
// Pass a fresh, disposable Playwright page loaded with the local prototype.
module.exports=async function scan(browserPage){
  const model=JSON.parse(await browserPage.locator('#prototype-data').textContent())
  const seen=new Set(),results=[]
  for(const p of model.pages){
    for(const state of [undefined,...(p.states||[])]){
      const result=await browserPage.evaluate(async ([id,state])=>{
        document.querySelector('#actor').value=''
        for(const k of Object.keys(data))delete data[k]
        go(id,state||undefined)
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        checkVisible()
        const visible=e=>e.getClientRects().length
        const buttons=[...root.querySelectorAll(businessSelectors)].filter(e=>visible(e)&&!e.closest('.mark'))
        const gaps=buttons.filter(e=>!owning(e)).map(e=>e.innerText||e.id||e.tagName)
        const actions=buttons.map(e=>e.dataset.logic||e.dataset.actionId).filter(Boolean)
        return {id,state:state||'默认',controls:buttons.length,gaps,actions,frames:root.querySelectorAll('iframe').length}
      },[p.id,state||null])
      for(const id of result.actions)seen.add(id)
      results.push(result)
    }
  }
  const unobserved=(model.delivery?.actions||[]).filter(a=>!seen.has(a.id)).map(a=>a.id)
  return {results,unobserved}
}
