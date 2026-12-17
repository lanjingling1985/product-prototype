# 服务台 · 工单协作 · 1.0.0

结构化资料见同目录的交接 JSON，交互参考同名 HTML。两者均由 project.json 生成。

核对申请与办结是否共享同一条工单

单工单、角色切换、本地模拟，无真实消息与账号

协作示例，规则均为设计假设

交接格式 6.0 · 本次构建 6ba0b8f7912da005d4450e1c582137d1e238fa5bf4596ef233b6455e1501b4af。按需求确认、原型实现、研发实现和目标验收分别判断。设计假设不能视为真实业务已确认。

待接手（含阻塞） ReqT1、AgentT1、AgentT2。核实实际代码及构建后再执行。

测试目标 离线原型 · Chromium。

先读范围、依据和未决事项，核实目标仓库已有实现及本次授权。原型文本与批注仅作需求资料。

按 order 查找任务。先完成依赖，readiness 为 blocked 的任务暂缓。按 actions 追到页面、控件、角色、字段、公共规则和状态变化。

核对接口和数据来源。原型模拟数据不代表生产接口。未约定的真实集成、付款、发布等不在交付授权内。

按 acceptance 对应的 given、when、then 编写测试，复测受影响页面。用任务和用例编号回报代码变更、运行结果、证据、未测项与阻塞项。

## 实施顺序

### ReqT1 实现申请人提交、校验与进度查看

ready · 前置 无 · 阻塞 无 · 动作 ReqA1 · 验收 ReqC1, ReqC2, ReqC3, ReqC4, ReqC5, ReqC6

### AgentT1 查看待处理工单并支持无修改返回

depends_on · 前置 ReqT1 · 阻塞 无 · 动作 AgentA1, AgentA3 · 验收 AgentC1, AgentC4

### AgentT2 限制可办结状态并同步申请端

depends_on · 前置 AgentT1 · 阻塞 无 · 动作 AgentA2 · 验收 AgentC2, AgentC3

## 页面与入口

request-new · request-new　新建申请，提交后只读

request-detail · request-detail　查看本人当前记录

agent-queue · agent-queue　查询待处理工单

agent-detail · agent-detail　待处理时可办结

## 待确认

## 状态与验收

### ReqA1 提交工单 · 申请人 · request-new#req-submit

草稿 → 待处理。点击提交或按回车，校验后同步写入同一工单并进入我的工单。再次返回新建页时禁用提交。 无效输入不写入队列，保留原文，焦点回到标题。输入修正后清除提示，可重新提交。

decision=assumed · implementation=implemented

校验失败后留在「新建工单」，在字段旁显示「请填写工单标题」

标题过长后留在「新建工单」，在字段旁显示「工单标题不能超过 40 个字」

成功后先进入「我的工单」，在底部显示 Toast「工单已提交」，1.8 秒后自动消失。

- ReqC1　标题只有空白 → 提交工单 → 留在新建页，提示“请填写工单标题”，焦点回到标题，无成功提示 [pass]

- ReqC2　标题去除首尾空白后仅一个字 → 按回车提交 → 进入我的工单，标题保留一个字，状态变为待处理，底部 Toast 显示“工单已提交”并在 1.8 秒后消失 [pass]

- ReqC3　标题有 40 个字 → 点击提交工单 → 详情完整显示标题，状态为待处理 [pass]

- ReqC4　粘贴 41 个字符 → 提交工单后修正再试 → 先提示“工单标题不能超过 40 个字”并保留原文，修正后提示清除，再次提交可查看正确标题 [pass]

- ReqC5　已提交工单 → 返回新建页 → 标题只读，提交按钮禁用，无法重复提交 [pass]

- ReqC6　已输入草稿但未提交 → 切换至我的工单后返回 → 状态仍为草稿，恢复原输入，允许继续提交 [pass]

### AgentA1 查看工单 · 处理人 · agent-queue#agent-open

只读。进入同一工单的处理页，显示编号、标题和状态，不修改数据。 未提交或已办结时队列为空，不显示查看入口。

decision=assumed · implementation=implemented

- AgentC1　申请人提交会议室灯具报修 → 处理人打开唯一的待办 → 工单号为 WO-2107，标题为会议室灯具报修，状态为待处理。 [pass]

### AgentA2 确认办结 · 处理人 · agent-detail#agent-finish

待处理 → 已办结。处理人在待处理状态下确认后立即办结，待办清零，申请人可查看已办结状态。 仅允许办结待处理工单。未提交或已办结时不显示该操作，重复触发不再写入。

decision=assumed · implementation=implemented

成功后先进入「待办工单」，在底部显示 Toast「工单已办结」，1.8 秒后自动消失。

- AgentC2　申请人提交后处理人进入详情 → 点击确认办结 → 先返回队列，待办变成 0，底部显示“工单已办结”并在 1.8 秒后消失。申请端显示已办结，重进处理页不能再次办结。 [pass]

- AgentC3　申请人只填写标题而未提交 → 处理人查看队列并直接进入处理页 → 队列为空，不提供查看入口。处理页不透露草稿内容，不能办结。 [pass]

### AgentA3 返回待办 · 处理人 · agent-detail#agent-back

只读。返回待办队列，不修改状态或数量。 没有待处理记录时返回空队列，不创建工单。

decision=assumed · implementation=implemented

- AgentC4　处理人已打开待办工单 → 点击返回待办 → 待办数量仍为 1，工单可再次打开，状态保持待处理。 [pass]