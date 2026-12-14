# 质量与验收

交接版本 4.0。沿用 handoff.md 的字段。增加以下内容。

- 每个动作的 decision 可填 assumed、confirmed、pending、conflict。缺省为假设。确认时用 source 写明依据。implementation 可填 unknown、planned、partial、implemented。需求确认、原型实现和真实系统是否通过测试分别记录。
- 异步动作声明 pendingRequired、pending、interruption。使用 api.defer(毫秒, 回调) 模拟单次延迟，页面重绘时自动取消。真实产品的离开和重试策略须明确约定。用 api.toast 或 api.modal 直接发出的未登记业务反馈会被记录。查漏结果保存在当前浏览器版本范围，支持关闭再查。内嵌组件、手势和外部请求必须实际验证。
- 复杂流程用 delivery.decisions 数组，每项包括 title、conditions 和 rows。conditions 的每个键对应有限枚举值数组。rows 的每行含 when（按条件顺序的值数组）、outcome、action。按业务确认的边界划分值域，检查遗漏和重叠。单表最多 1024 种组合。流程视图同时展示状态表。
- 同一数据源用稳定 ID 关联列表与详情。模拟多条记录、逆向操作和角色限制。api.data 只保存可结构化复制的状态，演示和场景预览使用快照，重绘须能恢复草稿。不要把模拟身份视为真实授权。
- 交接时核查 inspection.impacts 下的字段或规则对应的页面、角色、任务、用例和后续依赖。表单、汇总、凭证金额和说明应一致。角色有不同去向时单独写用例。

## 独立测试

在源目录提供 checks.json，数组项含 id、title、steps。用已核准的业务预期独立写断言，避免从页面配置生成预期值。例如 {"id":"C1","title":"空值校验","steps":[["click","#submit"],["assert","#error",{"contains":"请填写"}]]}。支持 click、fill、input、select、press、visible、hidden、assert、duration、wait。duration 的值为 [提示原文,最短毫秒,最长毫秒]。每条测试重新打开页面，使用独立可复现的模拟初始数据。运行环境需 Node.js、Playwright 和 Chromium，系统 Chrome 可设置 PROTOTYPE_BROWSER=chrome。

1. 运行 build.cjs 生成 HTML 和同名 .verify.cjs。推荐输出到项目源目录。
2. 运行 node index.verify.cjs。读取 verification.json 与验收结果.md，失败时保留实际失败原因并修复复测。输出目录不同则先将验证 JSON 同步至源目录。
3. 用 --replace 重新构建已确认可再生的产物，回填测试结果。版本不符的证据自动失效。无证据标为未验证。手工检查视口、交互与视觉。
4. 用户授权对照实际实现后，可用 PROTOTYPE_TEST_TARGET 指定隔离的本机模拟站点 URL。先确认业务操作全部在测试数据上执行、每条测试前可复位，并核对选择器和用例适用性。脚本默认仅支持 localhost 或 127.0.0.1 的 HTTP 测试环境。单独生成 implementation.json 和开发对照结果.md。严禁把原型报告当作实际系统验收。
