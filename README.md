# 产品原型工作台 · Product Prototype Skill

用 Codex 或 Claude 把产品需求做成可操作、可评审、可交给研发或 AI 的离线原型。产品经理可以追踪一项操作怎样改变多张页面，汇报时可以直接演示，研发可以按动作编号查找规则、异常和验收条件。

![费用审批工作台，左侧选择页面与状态，中间操作原型，右侧查阅业务逻辑](桌面.png)

[V8.5 体验指南](确认说明.md) · [同意操作说明](approve.png) · [凭证说明](receipt.png) · [更新记录](CHANGELOG.md)

[桌面安装包](https://github.com/lanjingling1985/product-prototype/releases/latest/download/desktop.zip) · [Claude 网页上传包](https://github.com/lanjingling1985/product-prototype/releases/latest/download/product-prototype.zip) · [V8.5.0 发行说明](https://github.com/lanjingling1985/product-prototype/releases/tag/v8.5.0)

从旧项目升级时，先用 workspace.cjs preflight 检查，核对 hidden、removed 和 absent 三种断言，再复测。详见[验收说明](product-prototype/references/quality.md)。

## 安装与升级

| 平台 | 安装 | 调用 |
| --- | --- | --- |
| Codex | 解压 desktop.zip 在该目录运行下方命令 | `$product-prototype` |
| Claude Code | 同一安装器，平台选 claude | `/product-prototype` |
| Claude 网页 | 在自定义技能里上传 product-prototype.zip 并启用代码执行 | 直接描述原型任务 |

Windows PowerShell 在解压后的目录运行

```powershell
.\install.ps1 -Platform codex
```

macOS 或 Linux 的自动安装器使用 Node.js 核对文件完整性。运行

```sh
sh install.sh claude
```

可选 codex、claude 或 both。省略时自动检测，多个候选需明确选择。升级时在原命令末尾加 `-Upgrade` 或 `--upgrade`。旧内容保存在平台目录的 prototype-backups 下，检查并合并个人修改。脚本受限时可手动安装。桌面包自带离线资源，浏览器查看成品无需联网。

Claude Code 手动路径为 `~/.claude/skills/product-prototype/SKILL.md`。Claude 网页上传包应只有一个 product-prototype 目录，避免上传整个仓库。新会话中测试“做一张会议室预约确认原型，说明冲突后的恢复”。无法识别时检查是否多套了一层目录、技能是否启用、当前环境是否可读写。生成与测试需按宿主能力分别判断。[Claude Code 文档](https://code.claude.com/docs/en/skills) · [Claude 自定义技能](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills)

## 三分钟体验

下载或克隆仓库后，在浏览器中打开 [费用审批示例/index.html](费用审批示例/index.html)。浏览示例无需安装 Codex、Node.js 或启动服务器。GitHub 文件页显示源码，交互需要在本地打开。

1. 在右侧选“查逻辑”，再点高铁的“2 张”，查看凭证弹窗规则和验收示例。正常点击可核对两张票的金额。
2. 试着不填意见直接退回。填写原因后再退回，进入“补充申请”，重提后核对主管待办。
3. 重置后点击“同意”，观察提交中的按钮、跳转和“操作成功”提示。可从左侧选择超时场景测试重试。
4. 打开“流程”核对角色泳道、状态转换和决策表。使用“演示模式”讲解，退出后回到原评审现场。

对比版本时，左侧选“本次变更”，点击“审批详情”并展开右侧差异。点击顶部版本号可打开 V6.0 快照，完整归档依赖相邻 iterations 目录。

[工单协作](examples/service/index.html) 展示两个模块如何共享记录。申请端填写标题并提交，在处理端打开队列办结，再回到“我的工单”查看状态。

另有 [手机预览](手机.png) 和 [组件体验](组件体验/index.html)，后者包含 Web 客户跟进、移动预约和模拟 AI 对话。

## 使用 Skill

将仓库中的 [product-prototype](product-prototype) 整个目录放到 Codex 的用户技能目录，保留其内部结构。Windows 默认位置为 `%USERPROFILE%\.codex\skills\product-prototype`。已安装时先核对版本，避免覆盖本地修改。在新会话中可以这样提出需求。

> 使用 $product-prototype 设计会议室预约。员工可预约或取消，管理员可停用会议室。先做一张预约确认样页，说明时段冲突、重复提交及失败恢复。

完整项目可以直接指定交付范围。只要求方案或单页时，Skill 会在对应阶段停下。

## 研发与 AI 交接

| 要回答的问题 | 阅读入口 |
| --- | --- |
| 哪些工作可先做，哪些仍待确认？ | [开发交接说明](费用审批示例/index.AI.md) |
| 哪些页面、字段和测试会被影响？ | [机器可读需求](费用审批示例/index.handoff.json) |
| 实际验证了哪些行为？ | [验收结果](费用审批示例/验收结果.md) 和 [测试步骤](费用审批示例/checks.json) |
| 怎样改动页面与交互？ | [页面清单](费用审批示例/project.json)、[交互](费用审批示例/app.js)、[样式](费用审批示例/app.css) |

费用审批 V6.1 示例使用两笔模拟报销。25 条用例在本地 Chromium 原型上通过。示例没有连接真实账号、付款、生产数据或模型服务。业务确认、原型实现和测试结论分别记录。评论和走查记录保存在当前浏览器，仓库不包含多人同步服务。

## 多人协作与迭代

> 接手现有项目，先读 AI-START.md，列出已完成范围和阻塞项。按模块并行起草，统一角色、状态和数据，集成后走一次跨角色流程。

> 基于已确认版本，调整提交失败后的重试提示。先列影响页面和回归用例，保留无关交互与现有编号。

在项目根目录用 Node.js 22+ 执行。以下示例在仓库根运行，导出路径应尚不存在。

```sh
node product-prototype/scripts/workspace.cjs doctor .
node product-prototype/scripts/workspace.cjs check examples/service
node product-prototype/scripts/workspace.cjs pack examples/service ../service-transfer
node product-prototype/scripts/workspace.cjs restore 费用审批示例 V6.0 ../expense-restored
node product-prototype/scripts/workspace.cjs update
```

归档和变更步骤见[协作与迭代](product-prototype/references/lifecycle.md)。pack 输出含源文件和构建工具的目录，压缩整个目录即可换机。共享前检查历史范围。阅读版单独发送 index.html，局部导出用 AI 交接中的范围选择。查看[申请端源码](examples/service/modules/requester)、[处理端源码](examples/service/modules/processor)和[接手入口](examples/service/AI-START.md)。

## 重新构建和测试

在仓库根目录运行。构建使用 Node.js。复跑浏览器验收还需要 Playwright 和 Chromium。以下命令适用于本地测试环境，`--replace` 会更新示例生成文件，请先保留手工改动。

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node product-prototype/scripts/build.cjs 费用审批示例 费用审批示例/index.html --replace
node 费用审批示例/index.verify.cjs
node product-prototype/scripts/build.cjs 费用审批示例 费用审批示例/index.html --replace
```

最后一次构建将结果写回工作台。相关源码变更后，旧报告自动失效。详见 [验收方法](product-prototype/references/quality.md)、[交互覆盖](product-prototype/references/interactions.md) 和 [场景走查](product-prototype/references/inspection.md)。

## 组件与来源

离线组件包含 Vue、Element Plus、Vant、Element Plus X 与图标资源。具体版本及来源见 [依赖清单](product-prototype/assets/vendor/versions.json)，对应许可文件位于 [vendor](product-prototype/assets/vendor) 目录。Lucide 图标许可随工作台模板保留。
