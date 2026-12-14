const packs=/*PACKS*/,bundle=/*BUNDLE*/
function mountKit(markup,setup,css='',onAction=()=>{}){
  const names=packs[current.kit]
  if(!names)throw Error('需要设置 page.kit')
  const frame=document.createElement('iframe')
  frame.title=current.title
  frame.setAttribute('sandbox','allow-scripts')
  root.innerHTML='<div data-key="preview" class="kit"></div>'
  root.firstChild.append(frame)
  frame.onAction=onAction
  const script=str=>'<script>'+str.replace(/<\/script/gi,'<\\/script')+'<\/script>'
  frame.srcdoc='<!doctype html><meta charset="utf-8"><style>body{margin:0;font:14px/1.6 system-ui;color:#203043}*{box-sizing:border-box}'+names.map(n=>bundle[n].css).join('\n')+css+'</style><div id="app">'+markup+'</div>'+names.map(n=>script(bundle[n].js+(n==='icons-vue'?'\nwindow.iconsVue=ElementPlusIconsVue':''))).join('')+script('const app=Vue.createApp({setup(){const emit=(action,value)=>parent.postMessage({action,value},"*");return ('+setup.toString()+')(Vue,emit)}});if(window.ElementPlus)app.use(ElementPlus);if(window.vant)app.use(vant);if(window.ElementPlusX)for(const [k,v] of Object.entries(ElementPlusX))if(v&&(v.setup||v.render))app.component(k,v);app.mount("#app");new ResizeObserver(()=>parent.postMessage({height:document.body.scrollHeight},"*")).observe(document.body)')
}
window.addEventListener('message',e=>{
  const fr=root.querySelector('.kit iframe')
  if(!fr||fr.contentWindow!==e.source||!e.data)return
  if(e.data.height)fr.style.height=Math.min(Math.max(200,Number(e.data.height)),20000)+'px'
  else if(e.data.action)fr.onAction(e.data.action,e.data.value)
})
api.mountKit=mountKit
const key='prototype:v6:'+project.version+':'+location.pathname+':'+title
let prefs={stars:[],feedback:[],closed:[]}
try{Object.assign(prefs,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{toast('当前环境仅在本次预览保留记录')}}
const roles=[...new Set(pages.map(p=>p.role))]
let sceneName='',deviceId='desktop'
function menu(){
  const term=$('#find').value.trim().toLowerCase(),role=$('#actor').value
  const list=pages.filter(p=>showPage7(p)&&(!role||p.role===role)&&[p.title,p.id,p.group,p.role].join(' ').toLowerCase().includes(term))
  const line=p=>'<div class="entry"><button data-go="'+p.id+'" class="navbtn '+(p===current?'on':'')+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg> '+esc(p.title)+(pageMark7(p)?'<small>'+pageMark7(p)+'</small>':'')+'</button><button title="收藏页面" class="star" aria-pressed="'+prefs.stars.includes(p.id)+'" data-star="'+p.id+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/></svg></button></div>'
  function tree(items,path=''){
    const map=new Map()
    for(const p of items){
      const k=p.group.slice(path.length).split('/')[0]
      if(!map.has(k))map.set(k,[])
      map.get(k).push(p)
    }
    return [...map].map(([k,arr])=>{
      const parent=path+k
      return '<details data-path="'+esc(parent)+'" '+(term||!prefs.closed.includes(parent)?'open':'')+'><summary>'+esc(k)+'</summary>'+arr.filter(p=>p.group===parent).map(line).join('')+tree(arr.filter(p=>p.group!==parent),parent+'/')+'</details>'
    }).join('')
  }
  const fav=list.filter(p=>prefs.stars.includes(p.id))
  $('#catalog').innerHTML=(fav.length?'<h3>收藏</h3>'+fav.map(line).join(''):'')+(tree(list)||'<p>未找到页面</p>')
  for(const b of all('[data-star]'))b.onclick=()=>{const id=b.dataset.star;prefs.stars=prefs.stars.includes(id)?prefs.stars.filter(s=>s!==id):[...prefs.stars,id];save();menu()}
  for(const d of all('#catalog details'))d.ontoggle=()=>{if(term||!d.isConnected)return;const k=d.dataset.path;prefs.closed=prefs.closed.filter(s=>s!==k);if(!d.open)prefs.closed.push(k);save()}
}
function feedback(){
  const items=prefs.feedback.filter(i=>i.page===current.id)
  $('#reviews').innerHTML=items.map(i=>'<div class="comment"><small>'+esc(i.component||'整页')+' · '+esc(i.scene||'默认状态')+' · '+esc(i.version)+'</small><p>'+esc(i.text)+'</p><button data-review="'+prefs.feedback.indexOf(i)+'">'+(i.done?'已处理 · 重新打开':'待处理 · 标记完成')+'</button></div>').join('')
  $('#pending').textContent=items.filter(i=>!i.done).length
  for(const b of all('[data-review]'))b.onclick=()=>{const item=prefs.feedback[b.dataset.review];item.done=!item.done;save();feedback()}
}
function sync(id,scene){
  if(id!==current.id||scene)sceneName=scene||''
  if(scene===undefined)sceneName=''
  $('#noteInput').value=''
  all('#scenes button').forEach(b=>b.classList.toggle('on',sceneName===b.textContent))
  try{history.replaceState(null,'','#'+new URLSearchParams({page:id,scene:sceneName,role:$('#actor').value}))}catch{}
  feedback()
}
function size(id){
  deviceId=id
  const w={desktop:0,tablet:768,phone:390,custom:Math.max(280,Math.min(Number($('#width').value)||390,2200))}[id]
  $('#width').value=w||900
  root.style.width=w?w+'px':'100%'
  root.style.maxWidth=w?'none':'900px'
  root.style.zoom=$('#zoom').value
  for(const b of all('.viewbar [data-device]'))b.classList.toggle('on',b.id===id)
}
function graph(mode){
  const paper=$('.paper')
  paper.insertAdjacentHTML('afterbegin','<div class="mapbar"><button title="缩小"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="8" x2="14" y1="11" y2="11"/></svg></button><button title="重置比例">100%</button><button title="放大"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/></svg></button></div>')
  let scale=1
  const content=document.createElement('div');content.className='mapbody'
  while(paper.children.length>3)content.appendChild(paper.children[3])
  paper.appendChild(content)
  if(mode==='flow'){
    content.innerHTML=flows.map(f=>{
      const lanes=[...new Set(f.steps.map(([id])=>lookup(id).role))]
      return '<h2>'+esc(f.title)+'</h2><div class="lanes" style="grid-template-columns:105px repeat('+f.steps.length+',155px)">'+lanes.map((r,y)=>'<strong style="grid-row:'+(y+1)+';grid-column:1">'+esc(r)+'</strong>').join('')+f.steps.map(([id,label],i)=>'<button style="grid-column:'+(i+2)+';grid-row:'+(lanes.indexOf(lookup(id).role)+1)+'" data-go="'+id+'"><b>'+(i+1)+' · '+esc(label)+'</b><small>'+esc(lookup(id).title)+'</small></button>').join('')+'</div>'
    }).join('')
    for(const lane of content.querySelectorAll('.lanes')){
      const points=[...lane.querySelectorAll('button')]
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
      svg.setAttribute('width',lane.offsetWidth);svg.setAttribute('height',lane.offsetHeight)
      points.slice(1).forEach((n,i)=>{
        const from=points[i],x=from.offsetLeft+from.offsetWidth,y=from.offsetTop+from.offsetHeight/2,u=n.offsetLeft,v=n.offsetTop+n.offsetHeight/2
        const path=document.createElementNS(svg.namespaceURI,'path')
        path.setAttribute('d','M'+x+' '+y+' H'+(x+u)/2+' V'+v+' H'+(u-2)+' m-5 -4 l5 4 -5 4')
        svg.append(path)
      })
      lane.prepend(svg)
    }
  }
  all('.mapbar button').forEach((b,i)=>b.onclick=()=>{scale=i===1?1:Math.min(2,Math.max(.4,scale+(i-1)*.1));content.style.zoom=scale;all('.mapbar button')[1].textContent=Math.round(scale*100)+'%'})
  board.onpointerdown=e=>{if(e.target.closest('button')||e.pointerType!=='mouse')return;const {clientX:x,clientY:y}=e,l=board.scrollLeft,t=board.scrollTop;board.setPointerCapture(e.pointerId);board.onpointermove=m=>{board.scrollLeft=l+x-m.clientX;board.scrollTop=t+y-m.clientY}}
  board.onlostpointercapture=()=>board.onpointermove=null
}
