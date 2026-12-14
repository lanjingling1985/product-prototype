const {page,mountKit}=api
if(page.kit==='web'){
 mountKit(`<h2>客户跟进</h2><el-input v-model="q" clearable placeholder="搜索公司" style="max-width:260px"></el-input>
 <el-table :data="rows.filter(r=>r.name.includes(q))" empty-text="暂无相关客户">
 <el-table-column prop="name" label="客户" min-width="130"></el-table-column>
 <el-table-column label="负责人" prop="owner" width="96"></el-table-column>
 <el-table-column label="跟进阶段" min-width="112"><template #default="{row}"><el-tag :type="row.done?'success':'warning'">{{row.done?'已回访':'待回访'}}</el-tag></template></el-table-column>
 <el-table-column label="操作" width="108"><template #default="{row}"><el-button link type="primary" @click="row.done=!row.done">{{row.done?'撤销':'完成回访'}}</el-button></template></el-table-column>
 </el-table>`,({ref})=>({q:ref(''),rows:ref(['星海科技','海明商贸','北辰设计','飞鸟文化','远洋工作室','长风智能'].map((name,i)=>({name,owner:['章晨','陈楠'][i%2],done:i%3===2})))}),
 'body{padding:24px;--el-color-primary:#2866c2}h2{margin:0 0 16px}.el-table{margin-top:18px}.el-table .el-table__cell{padding:15px 0}')
}
if(page.kit==='mobile'){
 mountKit(`<main><h2>到店预约</h2><van-cell title="门店" value="海棠路店" icon="shop-o"></van-cell>
 <van-cell title="服务项目" value="产品体验" icon="calendar-o"></van-cell>
 <h3>到店时间</h3><van-tabs v-model:active="day" @change="time=''" color="#087c6d"><van-tab v-for="d in days" :title="d"></van-tab></van-tabs>
 <van-radio-group v-model="time" :disabled="booked"><van-cell v-for="t in times" :title="t" clickable @click="!booked&&(time=t)"><template #right-icon><van-radio :name="t"></van-radio></template></van-cell></van-radio-group>
 <p v-if="booked" role="status">预约成功 · {{days[day]}} {{time}}</p>
 <van-button block type="primary" :disabled="!time" @click="booked=!booked">{{booked?'取消预约':'确认预约'}}</van-button></main>`.replace('<van-tab v-for','<van-tab :disabled="booked" v-for'),
 ({ref})=>({time:ref(''),day:ref(0),booked:ref(false),days:['今天','明天','后天'],times:['14:00','15:30','17:00']}),
 'body{background:#f2f6f5;--van-primary-color:#087c6d}main{max-width:410px;margin:auto;padding:20px}h2{margin-top:0}.van-button{margin-top:22px}p{color:#087c6d}')
}
if(page.kit==='ai'){
 mountKit(`<h2>业务助手 <small>模拟对话</small></h2>
 <div class="stream">
 <bubble v-for="(item,i) in msgs" :key="i" :placement="item.mine?'end':'start'" :content="item.text" :loading="item.loading"></bubble>
 </div>
 <el-button text type="primary" @click="sources=!sources">参考资料 · 2</el-button>
 <p v-if="sources">客户回访清单 · 6 家客户<br>工作日历 · 3 个可用时段</p>
 <div class="send"><el-input v-model="q" placeholder="询问今日跟进安排" @keyup.enter="send"></el-input><el-button type="primary" @click="send">{{busy?'停止':'发送'}}</el-button></div>
 <el-button v-if="!busy" text @click="retry">重新生成</el-button>`,
 ({ref})=>{
 const q=ref(''),sources=ref(false),busy=ref(false),msgs=ref([{mine:true,text:'今天有哪些待办？'},{text:'还有 4 家客户需要回访。建议先联系星海科技和海明商贸。'}])
 let timer
 function run(){
   busy.value=true;msgs.value.push({text:'',loading:true})
   timer=setTimeout(()=>{msgs.value.pop();msgs.value.push({text:'根据回访清单，上午可联系 2 家客户，下午再安排 2 家。'});busy.value=false},1100)
 }
 function send(){if(busy.value){clearTimeout(timer);busy.value=false;msgs.value.pop();msgs.value.push({text:'已停止生成'});return}
 if(!q.value.trim())return;msgs.value.push({mine:true,text:q.value.trim()});q.value='';run()}
 return {q,msgs,busy,send,sources,retry(){msgs.value.pop();run()}}
 },'body{padding:20px 6%;--el-color-primary:#4857b9}small{font-weight:400;color:#6d7583;font-size:12px}.stream{min-height:240px;display:grid;gap:16px;align-content:start}.send{display:flex;gap:10px;margin:12px 0}.send>*{min-width:0}p{color:#586178}')
}
