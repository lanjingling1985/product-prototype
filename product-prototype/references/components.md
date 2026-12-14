# 离线组件与风格选择

先看项目已有组件和品牌。新项目根据任务选择，单个项目保持排版和交互语言一致。轻量页面不需要外部依赖时省略 kit。不同库使用独立 iframe；只加载当前项目实际引用的库。使用 project.json 中每页的 kit 选择。

| kit | 来源 | 适用控件及风格 |
| --- | --- | --- |
| web | [Element Plus](https://element-plus.org/) | 企业后台。白底、蓝灰层级、紧凑表格，支持筛选、批量、表单校验 |
| mobile | [Vant](https://github.com/youzan/vant) | 生活服务。高对比文字、青绿主操作、长列表分组、适合触摸的操作区 |
| ai | [Element Plus X](https://github.com/HeJiaYue520/Element-Plus-X) 与 Element Plus | 对话、提示、附件和生成状态。正文中性、靛蓝强调、来源可查、支持中断重试 |

交互示例见 [三种业务页面](../assets/kit-examples.js)。只取所需分支，替换业务数据、事件和状态。使用 api.mountKit(模板字符串, setup函数, 局部CSS, 动作回调)。setup 在隔离框内执行，参数为 Vue 和 emit。不要依赖外层变量。通过 emit('事件名',普通数据) 返回动作，在动作回调中校验名称和数据，再调用 api.go 或更新 api.data。模板只写可信的开发内容，不拼接用户输入。隔离区标注使用 data-key 为 preview 的外层锚点，精确标注多个控件优先使用原生 HTML 包裹控件。外层页面切换会重建组件，跨页状态需自行保存。

不使用 CDN。依赖清单在 assets/vendor/versions.json，含上游来源、版本、发布包完整性，许可与运行文件同目录。Vant 保留内嵌字体并停用外网回退，移除外部源映射。核对 npm 的稳定版、官方发布说明与 Vue 兼容性后提出建议。升级时保留历史版本，用离线预览复测三套控件及原有项目，不直接覆盖既有交付。
