# 大型项目与接手

## 接手分流

先看 AI-START.md、project.json、最近版本和未提交修改。已有项目先核对源文件与交接 revision、测试证据和用户确认范围。读取目标模块及其依赖，按需追溯完整交接资料。当前交接格式见 version.json，包含 delivery.progress、delta、skillVersion，兼容旧版平铺源目录。新版重新构建旧项目需重新验收。遇到更高的未知格式先保留副本并检查迁移说明。

- 继续设计时核查 expected 与页面集、缺失的模块、动作和用例，先完成已授权、未阻塞的部分。每批次更新 checkpoint.last、checkpoint.next，记录完成项、责任人、待决策事项与建议后续，重新构建 AI-START.md。长任务中途可先更新 project.json，不要把分配等同于完成。
- 接手开发时按 handoff.md 核实实际仓库、依赖与测试，按实施顺序认领任务，写明真实实现位置和证据。原型通过只能说明模拟结果。切勿将演示接口当作可部署的实现。
- 只有 HTML 时从 prototype-data 取出需求供阅读，另存复原的源码并说明无法核实的手工改动。避免覆盖原件。

## 拆分与集成

1～5 页直接做，6～15 页分阶段完成。约 16～40 页先拆模块，41～100 页优先并行，更多页面分批集成。按角色差异、耦合和任务授权灵活调整。先交付代表页核对视觉规范。不得只为达数量复制页面。

1. 主智能体维护根 project.json、app.js、app.css、checks.json。确定页面清单 expected、模块边界、全局编号、设计规范、权限、共享记录、状态机、跨端去向与验收条件。根 app.js 在每次渲染时先执行，用 ??= 初始化共享状态。
2. 根 modules 示例为 [{"id":"requester","title":"申请端","owner":"申请组","planned":2},{"id":"processor","title":"处理端","planned":2,"dependsOn":["requester"]}]。编号小写英文开头，仅小写字母、数字和短横线。模块依赖控制集成次序，研发任务另填 dependsOn。根 pages、flows 可留空数组。delivery 的共享字段见 handoff.md。
3. 宿主支持且获授权时，为每个独立模块委派一个子智能体。给出可写路径、读共享约定、负责页面和状态、角色、输入输出、依赖版本、验收场景。回传改动文件、用例编号、未解决问题和跨模块诉求。遇到冲突先报告主智能体，只暂停受影响部分。每次只写 modules/<id>/，禁止并行写公共层、生成文件或其他模块。无委派时同样逐模块执行。
4. 每个模块需 module.json、app.js、app.css，可选 checks.json。module.json 支持 pages、flows、routes、delivery 中的 actions、cases、tasks、questions、fields、globals、findings、decisions。页面 id 与控件使用模块前缀，交接 ID 全局唯一。模块 JS 仅在自己的页面调用，CSS 加模块作用域。跨模块规则由主智能体确认并统一修改。
5. 主智能体按依赖集成。检查冲突、重号、断链、标注和未覆盖入口。实际走一条同记录的跨角色成功路径和失败恢复路径。保持交互、验收、文案、导航及设计一致。汇报已完成、未测与阻塞范围。

## 版本、归档和迁移

命令在 Skill 路径运行，P、NEW 用实际项目路径替换。

1. node scripts/workspace.cjs check P 做静态构建与走查，另用浏览器核对实际入口、漏标和状态。只在正式节点运行 node scripts/workspace.cjs snapshot P，快照目录 iterations/<version> 禁止手工覆盖。普通小改记录变化即可。
2. 根 project.json 的 version 填独立产品版本如 1.1.0，baseVersion 指向已归档的 1.0.0。在编辑前根据 inspection.impacts、角色、规则、状态与下游任务分析影响。核心流程、权限、结构或大规模删除有争议时先列出变更和风险供确认。简单调整直接在授权范围内完成。保留稳定 ID，更新 changes、history、checkpoint 和受影响的独立验收预期。
3. 按 quality.md 构建、验证、回填。输出 index.html 放在 P 下，版本记录可打开相邻 iterations 目录的归档页。只发单文件时可在当前页查看摘要，打开完整历史需携带归档目录。delta 提供新增、修改、删除及建议回归范围，源码变化可能扩大范围。另复测相邻未变路径，核实删除项没有残留入口。仅用当前 revision 的验证结果。
4. node scripts/workspace.cjs restore P 1.0.0 NEW 仅在全新目录还原源文件，保留原工作目录。重新测试后决定是否采用。node scripts/workspace.cjs pack P NEW 在新目录生成可迁移的项目、历史、构建工具和校验清单。打包前检查数据和历史适合接收者，独立管理的附件需单独核对。浏览器本地评论不随包同步。用系统 ZIP 工具压缩该目录即可迁移。
