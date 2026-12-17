# 离线评审工作台

V2 兼容原清单。group 可用斜线分级。项目可附 version 字符串、history 字符串数组和 changes 数组，每条变化包含 label、before、after。角色选择限制目录和跳转，仅用于模拟。状态链接携带页面、预设场景和角色，不携带已填写的业务数据。收藏和评审意见在当前浏览器本地保存，受文件位置和浏览器策略影响。多状态页用 states 对应业务代码中的真实预设，不要虚构入口。对关键控件在其外层加独立 data-key，避免将标注按钮嵌入按钮。可选 kit 见 [组件说明](components.md)。

用 Node.js 和此 Skill 的模板生成独立 HTML，无 npm 依赖。选择用户指定的输出目录，在其中维护以下三个 UTF-8 源文件。生成工具只负责框架和打包，业务 UI、判断与测试仍由你按本次需求实现。仅打包已审阅的本地代码，用户输入和外部文案用 textContent 或 esc 转义。

## 标注结构

页面 summary 写用途，role 写角色，entryCondition 可写进入条件，pageRules 可放页面级规则文本数组。按页面阅读顺序填写 notes，字段用 fieldRefs 指向单一字段定义。同一 data-key 的说明合并为一个标注。动作可提供 condition 补充自然语言前提，状态和角色保留在结构化字段中。表格用 columns 按列排序，每项为 [名称, 显示说明, 可选动作ID]，列内动作的 parent 等于表格标注 key，column 为从 1 开始的列序号。使用 data-action-id 关联动态控件。没有标注定位的动作须补全，避免藏在无对应列的 parent 下。

交付前分别从编号、右侧说明和查逻辑模式进入，检查原型高亮、子项展开、表单未误提交、工具和评审入口可用。核对桌面及手机。仅供排查的任务编号和验证状态放入 AI 交接。

## project.json

```json
{
  "title":"会议室预约","start":"room","scope":"演示假设为单人预约固定时间段",
  "pages":[{"id":"room","title":"预约确认","group":"会议室","role":"员工",
    "summary":"确认会议室是否可用并提交预约。","states":["可预约","已占用"],
    "notes":[["业务","slot","时段冲突","已占用时禁止重复预订。"]]}],
  "flows":[{"title":"预约","steps":[["room","确认时段"]]}]
}
```

- 页面 ID 与标注目标用小写英文开头，可含数字、短横线。可用 expected 数组提供由原需求独立梳理的页面 ID，缺页会报错。source 记录单页来源，scope 说明范围与假设。
- 每条流程 steps 按先后列出 [页面 ID, 动作]。分支分行写，流程节点只定位页面，不伪造业务成功。用户要看指定节点状态时提供相应状态入口。
- 标注为 [类别, data-key, 标题, 规则]，类别限页面、交互、业务、字段、数据、状态、权限、验收。不适用时可用空数组。每种状态都要渲染对应的 data-key。将目标设在不同的内容区，避免编号堆叠。切换路由时用独立页面描述实质不同的任务。

## app.js

写函数体，模板在每次导航时传入 api。下面的最小示例仅用于说明接口。

```js
const {root, data, page, scene, go, refresh, toast, modal, esc} = api
if (page.id === 'room') {
  if (scene) data.taken = scene === '已占用'
  root.innerHTML = '<section data-key="slot"><h2>海棠厅 · 10:00 至 11:00</h2><button id="book">预订</button></section>'
  const button = root.querySelector('#book')
  button.disabled = !!data.taken
  if (data.taken) button.textContent = '已占用'
  button.onclick = () => { data.taken = true; refresh(); toast('预约成功') }
}
```

root 是当前 article，切换页面时会清空。data 是共享内存，重置或刷新浏览器会清空。page 为当前页面对象，scene 仅在指定预览状态时传入。用 go(id, 可选场景) 或 data-go 属性在演示中导航。refresh() 重绘当前页，先保存要保留的输入。modal(标题, 正文) 显示纯文本详情。事件绑定在当前元素上，避免重复注册全局监听器。异步回调应检查页面和记录仍有效。

## app.css 和生成

自定义样式限定在 article 内。可用 article 的容器查询适配手机预览。预留标注空间，避免编号遮挡点击区。文案和资源都应支持本地加载。默认模板为中文产品评审，其他语言按需在项目副本中本地化。

```text
node "<skill>/scripts/build.cjs" "<源文件目录>" "<输出目录>/index.html"
```

输出目录应已存在。确认是可重新生成且无手工修改的产物时才追加 --replace。生成前检查清单和脚本语法，标注目标在实际打开对应页面时校验。随后按 coverage.md 中的浏览器测试方法检查全部页面、状态与导出。
