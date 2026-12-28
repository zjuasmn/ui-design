# 交互模式与组件选择

> **来源**：Apple HIG Patterns、Components、Inputs 各页（2026-12-28 获取）。本文件把规范整理成“什么时候用什么、为什么、常见怎么错”的决策参考；每个主题附官方链接。

---

## 1. 先决定：是否需要打断？

设计交互时，从最小打扰开始逐级上升，而不是先想“用哪个弹窗”。

| 信息/任务性质 | 优先方式 | 避免 |
|---|---|---|
| 状态变化、可立即查看的信息 | 就地状态、标签、徽标、内容内反馈 | 弹窗/警报 |
| 成功完成常规操作 | 静默或轻微反馈；用户预期会自动成功 | 每次都庆祝/确认 |
| 结果重要且需要确认（如支付） | 明确的结果反馈，必要时 sheet | 只靠 toast 承载后果 |
| 用户主动发起的关联选择 | action sheet（iOS/iPadOS）或确认对话；菜单用于“用户打开后选择” | 用警报提供多个选项 |
| 范围明确、与当前任务相关的短流程 | sheet、popover | 做成应用内应用 |
| 复杂/长时间任务 | 全屏模态、新窗口、专用视图 | 塞进 sheet |
| 关键、需要立即处理的异常 | alert，只保留必要信息和行动 | 常见/可撤销操作也弹警报 |
| 用户需要知道但不能打断 | 通知、状态区、后续提醒 | 用营销或低优先级信息突破 Focus |

**决策顺序**：先问“用户此刻需要知道/做什么？”→ 再问“最小足够的形式是什么？”→ 最后选择组件。不要因为组件库里有 Alert 就先用 Alert。

---

## 2. 反馈：让用户知道发生了什么

来源：[Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)、[Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)、[Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators)

- 反馈的**强度**应与信息的重要性匹配：状态可以被动显示；可能造成数据丢失的警告才需要打断。
- 反馈应可访问：不要只用颜色；可结合文本、声音、触觉等，让关闭声音/看不见屏幕/使用 VoiceOver 的人都能获得信息。
- 把状态反馈放在相关对象附近，例如未读数量、最近更新时间、同步状态；这样不用离开上下文。
- 警报只用于**关键且最好可行动**的信息。它天然打断用户，用多了会失去分量。
- 只有**意外且不可逆**的数据丢失才需要警告；用户主动执行、结果可预期（例如把文件移到废纸篓）不需要每次都警告。
- 只为足够重要的完成结果提供确认；人们通常预期操作会成功，只在失败时需要知道。
- 不能执行命令时，说明为什么，并给出下一步。
- 设计判断：不要用 toast 来承载“必须被看到”的错误或不可逆后果；toast 适合短暂、非关键的状态。

---

## 3. 加载：别让人盯着空白

来源：[Loading](https://developer.apple.com/design/human-interface-guidelines/loading)、[Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators)

- **尽快显示内容**：先给占位文本/图形/动画，再替换为真实内容。空白容易被当成故障。
- 等待时让人能做别的事：后台加载，同时允许查看其他内容或操作。
- 如果等待不可避免且很长，提供有价值的内容（提示、预览、玩法/功能引导），并尽量准确估时。
- 安装/首次启动时尽量把可玩/可用内容随包提供；大资源后台下载。
- 进度指示：
  - 已知时长用 determinate（进度条/环）；未知用 indeterminate（spinner）。
  - 尽量提供 determinate；如果从 indeterminate 变为可估时，可切换为 determinate。
  - 不要从圆形 spinner 切到条形进度条；形状变化会打断理解。
  - 进度必须真实、平滑，不能“前 90% 五秒、最后 10% 五分钟”。
  - 保持指示运动；停滞时要解释发生了什么。
  - 能安全中断就提供 Cancel；中断会丢失进度时需提示。
  - 状态文字要具体（“正在总结要点”，而不是泛泛的“Processing…”）。
- watchOS：尽量避免进度指示，优先即时显示内容或承诺稍后通知；若只等一两秒，指示器好过空白。
- 游戏：自定义加载视图可以更贴合世界观，但必须让等待可理解、可预期。

---

## 4. 引导与首次使用

来源：[Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding)、[Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help)、[Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)

- 最理想的是让人直接体验就能理解；如果必须引导，要做到**快、有趣、可选**。
- 引导发生在启动完成之后，不属于启动过程；不要用启动屏做品牌展示。
- **边做边学**：让人在安全的交互中尝试任务，而不是看长说明。
- 用情境化提示（tip）替代一次性长教程：在用户处于相关任务时教一个动作。
- 若提供独立教程，允许跳过；跳过之后不要反复弹出，但要让人以后能在帮助/账号/设置里找到。
- 只教你的产品，不教系统/设备怎么用。
- 许可与免责声明放在 App Store 或合规位置，不要塞进引导流程；必须展示时融入得自然。
- 推迟非必要设置：给合理默认值，让人先体验。
- 如果权限是功能运行所必需，可在引导中请求并解释好处；否则在首次使用相关功能时再请求。
- 评分、购买等请求放在用户已获得体验价值之后。

---

## 5. 模态（Modality）

来源：[Modality](https://developer.apple.com/design/human-interface-guidelines/modality)、[Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)、[Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers)

**何时使用**：需要确保关键信息被看到、确认/修改刚发生的操作、聚焦一个范围明确的任务、提供沉浸或高度专注的体验。

**规则**

- 只有明确收益时才使用模态。模态把用户从当前情境中拉出来，并且需要显式关闭。
- 模态任务尽量简单、短小、单一；不要做成“应用里的应用”，避免多层嵌套让对方忘记来路。
- 给用户**明显的关闭方式**：使用平台惯例，例如 iOS/iPadOS 的关闭按钮或下滑、macOS/tvOS 的主内容区按钮。提供标题说明当前任务。
- 若关闭可能丢失用户内容，先确认并给出解决选项（保存/丢弃/取消）。
- 一次只显示一个模态视图；警报可以盖在其他模态上，但不要同时显示多个警报。需要新模态时，先关闭当前模态。
- 全屏模态适合媒体浏览、相机、多步复杂任务；visionOS 中全屏模态在 Shared Space 里表现为填满窗口，进入 Full Space 后可更沉浸。

**四类容器怎么选**

| 组件 | 用途 | 避免 | 关键规则 | 来源 |
|---|---|---|---|---|
| **Alert 警报** | 关键、需要立刻知道的信息或确认 | 仅告知信息、常见可撤销动作、启动时弹窗、卖弄/冗余提示 | 标题具体；最多三个按钮；破坏性动作配 Cancel；默认按钮在尾部/顶部；不使用“确定”掩盖后果 | [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts) |
| **Action sheet** | 用户主动动作后的相关选项 | 菜单式命令、过多/可滚动选项 | 与警报区分：它给出多个相关选择；破坏性选项放顶部；Cancel 在底部；watchOS 最多四个按钮（含 Cancel） | [Action sheets](https://developer.apple.com/design/human-interface-guidelines/action-sheets) |
| **Sheet** | 范围明确、与当前情境相关的任务/信息收集 | 复杂或冗长的完整流程；模态套模态 | iOS/iPadOS 可模态或非模态；macOS/tvOS/visionOS/watchOS 始终模态；单视图时 Cancel 在左、Done 在右；不要同时出现 Cancel、Done、Back | [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) |
| **Popover** | 锚定在控件旁的小型临时信息/功能 | 紧凑宽度的 iOS/iPadOS、警告、级联/嵌套 popover、大量内容 | 一次一个；箭头指向来源；自动关闭的非模态 popover 要自动保存工作；仅在宽视图使用；macOS 可允许 detach 成面板 | [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers) |
| **Window / Panel** | 复杂、长时间、需要持续交互的任务；macOS 常见 | 短小一次性任务 | 把任务留在独立窗口；需要反复输入并观察结果的用 panel；模态用 sheet | [Modality](https://developer.apple.com/design/human-interface-guidelines/modality) |

**Alert 的文案与按钮**

- 标题直接说清发生了什么、为何发生，避免“错误”“错误 329347”这类无信息标题；标题最多约两行。
- 信息文本只在增加价值时出现；不要在文案里解释按钮（按钮本身应清楚）。
- 按钮用动词/动词短语，最多三个；破坏性操作明确指出后果（Delete、Erase）；取消按钮永远叫 Cancel。
- 用户主动选择破坏性操作（如 Empty Trash）时，不必把它标成 destructive 样式，因为这是用户本来的意图；但若用户没预期会删除，必须用破坏性样式并给 Cancel。
- 不要自动把 Cancel 设为默认；如果希望用户读清后再决定，可以不给默认按钮。
- 提供其他取消方式（Esc、Command-.- 等）。

**Sheet 的细节**

- 复杂/长时间流程用全屏模态、新窗口或专用体验替代 sheet。
- 一次只显示一个 sheet；新 sheet 出现前关闭旧的。
- iOS/iPadOS：可调整大小的 sheet 用 detents，提供 grabber；支持下滑关闭；有未保存更改时用动作表确认。不要同时显示 Cancel、Done、Back。
- macOS：sheet 浮动在父窗口上，父窗口变暗，但用户仍应能切换其他应用窗口；需要反复输入和观察结果时改用 panel。

**Popover 的细节**

- 只放少量相关任务；点外部或选择项目通常关闭。
- 仅一个 popover；不要在其上再叠视图（警报除外）。
- 非模态、自动关闭时保存工作；用户明确点 Cancel 时才丢弃。
- iOS/iPadOS 的紧凑环境改用 sheet/全屏模态。

---

## 6. 导航、搜索与设置

### 标签栏（Tab bar）

来源：[Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)、[Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)

- 用于**顶层区域之间的导航**，不用于当前视图内的动作；当前视图的动作放工具栏。
- 保持标签栏可见（模态覆盖除外）；不要因为某区域暂时无内容就隐藏或禁用标签；说明为什么空。
- 标签数量尽量少，避免溢出成 More；如果必须溢出，考虑用可转换为侧边栏的样式。
- 每个标签有清晰标签（优先单词）；SF Symbols 图标优先；用徽标提示关键新信息，但不要滥用。
- iOS 底部浮动 Liquid Glass 标签栏；滚动时可最小化；可带搜索标签。iPadOS 顶部标签栏，可选切换到侧边栏；让用户定制常用标签时默认不超过五个。
- 复杂信息结构优先侧边栏或可自适应侧边栏的标签栏。

### 工具栏（Toolbar）

来源：[Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)

- 用于当前视图的常用动作、导航和搜索；与标签栏职责不同。
- 分组：前缘放返回/侧边栏/标题/文档菜单；中部放常用控件（iPadOS/macOS 可定制）；后缘放搜索、More 和主操作。
- 最多约三组；组内按功能和频率排序；系统会自动把溢出项放入 More，不要自己再加一个 More 菜单。
- 主操作只指定一个，使用 `.prominent` 风格并放后缘；用标准 Back/Close 图标；不要用应用名作窗口标题；标题简短（约 15 字符内）。
- 避免自定义工具栏底色/着色覆盖系统材质；让内容决定外观，必要时用 scroll edge effect。
- 使用标准符号、无边框；标准组件可以自动适配。

### 侧边栏（Sidebar）

来源：[Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)

- 用于应用区域或顶层集合（文件夹、播放列表）的导航；需要较大空间。
- 让内容延伸到侧边栏下方（借助 Liquid Glass/背景延伸效果），保持空间感。
- 支持隐藏/显示（iPadOS 边缘轻扫，macOS 菜单/按钮），但不要默认隐藏。
- 层级尽量不超过两级；用 disclosure 控件管理层级；更深的结构用 split view。
- 图标颜色通常跟随应用/系统强调色；仅在有明确含义时使用固定色。
- iPadOS 优先考虑标签栏；需要更多区域时使用可转换为侧边栏的标签栏样式。macOS 不要把关键信息/动作放在侧边栏底部。

### 搜索

来源：[Searching](https://developer.apple.com/design/human-interface-guidelines/searching)、[Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields)

- 如果搜索重要，给它显著、持续的位置。全应用搜索尽量集中在一个明确入口；分区再提供局部搜索/筛选。
- 明确当前范围：用占位文字、范围栏（scope bar）或标题。
- 提供最近搜索与预测建议，并允许清空历史；显示历史前考虑隐私（旁人可见）。
- 输入即搜索（search-as-you-type）通常更响应；结果按相关性优先，可分类与筛选。
- iOS 三个位置：
  - 标签栏中的搜索标签：标准样式适合展示建议/探索；按钮外观适合立即聚焦搜索、退出后回到原标签。
  - 工具栏搜索：底部优先（易达）；顶部适合需要避开底部主内容时。
  - 内容内联搜索：适合只过滤当前视图；位置贴近被搜索内容。
- iPadOS/macOS 将搜索放在顶部工具栏；范围栏/token 帮助缩小范围，默认从更宽的 scope 开始。
- Spotlight：让内容可被系统搜索，提供有用的元数据；自定义文档类型提供 Quick Look 预览。

### 设置

来源：[Settings](https://developer.apple.com/design/human-interface-guidelines/settings)

- 提供适合多数人的默认设置；减少设置项；不要用设置提问可以自动获取的信息（例如是否深色模式、是否连接手柄）。
- 任务内的选项在任务现场提供（筛选、排序、视图切换），不要都放设置。
- 一般、不常改的选项放应用内设置；只把极少改动的选项放系统 Settings；必要时提供直达按钮。
- 不要重复系统全局设置（辅助功能、滚动行为、认证方式等）。
- macOS：在 App 菜单提供 Settings（Command–,），不要把设置按钮塞进窗口工具栏；设置窗口用非自定义工具栏切分 pane，恢复上次 pane，标题反映当前 pane。
- watchOS：不在系统 Settings 中添加应用自定义设置；把少量关键选项放在主视图底部或 More 菜单。

---

## 7. 通知与权限

来源：[Managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications)、[Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)

- 发送前必须获得通知权限；用户可在系统设置中关闭。
- 尊重 Focus 与 Scheduled Delivery；通知的实际内容在到达时已可用，但提醒可被延后/分组。
- 为每个非通信通知指定中断级别：

| 级别 | 适合 | 行为 |
|---|---|---|
| Passive | 用户可随时查看的信息 | 不覆盖计划投递、不突破 Focus、不跳过静音 |
| Active（默认） | 用户可能希望即时知道的信息 | 同上 |
| Time Sensitive | 正在发生或一小时内将发生、需要即时关注的事件 | 覆盖计划投递、突破 Focus，但不覆盖扬声器/静音开关 |
| Critical | 健康与安全等紧急信息 | 覆盖以上全部；需要 entitlement，极其罕见 |

- 不要夸大紧急程度；Time Sensitive 仅用于当下/一小时内的事件（HIG 具体说明），滥用会让人关闭通知。
- 营销/推广通知需要用户明确同意；绝不能用 Time Sensitive；提供应用内通知设置让用户改变选择。
- Critical 通知只由符合资格的应用/机构用于紧急健康与安全场景，并需权限；不要作为产品增长手段。
- 触发通知前，先问：这是用户此刻真的需要知道的吗？用户是否愿意被打断？能否在应用内以更轻的方式呈现？

---

## 8. 输入与表单

### 输入数据

来源：[Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)、[Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)

- 尽可能从系统获取已有信息，减少用户输入；能从设置/权限取得就不要让用户重填。
- 清楚说明需要什么；用标签 + 占位提示/示例，避免把占位符当唯一标签。
- 能选择就不要打字：用 picker、menu、选项、扫描、拖放/粘贴。
- 及时验证，靠近字段反馈；数字输入用 number formatter，按 locale 格式化。
- 必填数据未完成时不可进入下一步；说明为什么。
- 密码不预填；敏感字段使用 secure text field；正确键盘类型；支持 Clear 按钮。
- 多字段时等宽对齐、合理间距、自然 Tab 顺序；macOS 可以给被截断的字段提供 expansion tooltip。
- 尽量减少 tvOS 与 watchOS 上的长文本输入；优先按钮/选项。

### 账号

来源：[Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts)

- 只有核心功能确实需要时要求账号；能先体验就先体验；把登录延迟到必要时刻。
- 在登录视图解释账号能带来的好处与注册方式。
- 优先 Sign in with Apple 或 passkeys；密码必须配合 2FA；不要发明认证协议。
- 按钮上明确认证方式（如“Sign In with Face ID”），且只提及当前可用的方式；不要在应用内另设生物识别开关。
- 支持应用内删除账号，而不是只停用；说明时间线、通知完成、处理订阅与退款说明；网页删除与 App 内体验一致。

---

## 9. 可逆性：撤销、重做、拖放

### 撤销与重做

来源：[Undo and redo](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo)

- 帮助人预测撤销/重做的对象：菜单项写“Undo Typing”“Redo Bold”；iOS 的撤销提示说明具体发生了什么。
- 让结果可见：撤销的内容在屏幕外时，滚动到/高亮它，避免用户以为没生效而重复操作。
- 支持多次撤销；允许批量撤销一组相关更改；可选“恢复到上次保存/打开”。
- 优先系统方式（Edit 菜单、Command–Z/Shift-Command–Z、三指轻扫或摇动）；只有必要时加工具栏按钮。
- 不要重新定义标准撤销手势。

### 拖放

来源：[Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)

- 尽可能支持拖放（标准文本/列表可自动获得支持）；同时提供菜单或其他替代方式，尤其对行动不便用户。
- 同容器通常移动，不同容器通常复制，跨应用总是复制；如果你要改变默认，确保不会造成意外数据丢失。
- 支持多项目拖动；考虑 spring loading；拖动图应在大约拖动 3 pt 后出现，半透明显示。
- 明确显示可用/不可用目标；拖入无效目标或失败时给出视觉反馈；滚动到目标时自动滚动。
- 放置需要时间时显示进度/占位；放置后保持选中状态。
- 允许撤销拖放；对不可撤销的放置提前确认。
- tvOS/watchOS 不支持拖放。

---

## 10. 数据与内容展示

### 图表

来源：[Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data)

- 只有需要“说明/分析数据关系”时才用图表；只是展示数据时，列表/表格可能更合适。
- 保持简洁，让细节按需展开；优先使用常见图表类型（柱状、折线等）；新图表类型要教会用户读法。
- 加描述性标题、摘要和注释，帮助直接读懂结论；表格/文本与图表互补。
- 为图表提供可访问的标签、数值描述与交互元素；不要只给视觉图。
- 同类图表保持一致；同一数据集的多个视图保持颜色、标记、布局连续，避免被误认为不同数据。
- 图表尺寸与任务匹配：小图用于概览，大图用于探索。

### 列表与表格

来源：[Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)

- 列表适合文字扫读与层级导航；内容差异很大或图片很多时考虑 collections/网格。
- 行文字简短；长内容在详情中展开；窄列表保留可识别性，必要时用中间省略。
- 表格支持排序、调整列宽、交替行底色（多列大表）；层级数据用 outline view。
- 提供清晰的选中反馈：导航型列表持续高亮当前行；选项型列表短暂高亮并以勾选标记选中。
- iOS/iPadOS 让用户进入编辑模式再选择/重排；disclosure indicator 用于进入下级；info button 只用于展示更多信息，不用于导航。
- 若列表末尾有 disclosure indicator，不要在同一侧再加 index，以免点击冲突。

---

## 11. 核心组件速查

### 按钮

来源：[Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)

- 一个视图通常只有**一到两个** prominent 按钮；主操作明确；多个按钮用**样式层级**区分，而不是用不同尺寸。
- 按钮标题以动词开头，简洁描述结果；图标用熟悉的 SF Symbols；必要时文字比图标更清楚。
- 角色：normal、primary、cancel、destructive。不要给破坏性按钮 primary 角色；默认行为用 primary；取消应用 cancel。
- 必须有按压态；自定义按钮不能无反馈。
- 点击区域要足够：通用至少 44×44 pt（visionOS 60×60 pt）。
- 操作未立即完成时可在按钮内显示 activity indicator，并更新标签（如“Checking out…”）。
- 按钮作用于当前视图，用工具栏/底部栏；导航用标签栏或侧边栏。

### 开关、复选框与单选

来源：[Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)

- Toggle 用于一对相反状态（开/关）影响内容或视图；不要用它做多选/单选列表。
- 状态差异要明显且不只靠颜色；iOS 的 switch 只放在列表行里，行内容提供上下文；列表外使用带选中外观的按钮。
- 一般不需要额外解释开关的标签；周围标题/行文本应说明控制对象。
- macOS：
  - switch 适合强调较重要的开关；checkbox 适合层级设置；radio 用于多于两个互斥选项（通常 2–5 个）。
  - 维持已有控件类型；层级组用 checkbox 的缩进表达；混合状态显示 dash。
- 不要用颜色作为唯一开关状态指示。

### 选择器

来源：[Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers)

- Picker 适合中等长度列表；短列表用 pull-down button；超大集合用列表/表格。
- 值应有可预测、合理的顺序；在上下文中显示（附近或 popover），不要为它切换整个视图。
- 日期选择器可按空间与任务选 compact/inline/wheels/automatic；按 locale 顺序显示。
- watchOS picker 通过 Digital Crown 滚动，适合短列表。

### 分段控件与标签视图

来源：[Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)、[Tab views](https://developer.apple.com/design/human-interface-guidelines/tab-views)

- 分段控件用于**紧密相关**的选项或操作，展示选中状态；不要用它切换完全独立的 app 区域（用标签栏）。
- 同一控件内类型一致：要么选择状态，要么执行动作，不要混用；文字或图标选一种为主，不要混搭；宽度尽量一致。
- 数量：宽界面约 5–7 段，iPhone 约 5 段以内；太多会难解析。
- iOS/iPadOS 可用于切换相关子视图；macOS 主窗口视图切换优先 tab views（不支持 iOS/iPadOS/tvOS/visionOS）；tvOS 避免其他可聚焦元素贴近分段控件。

### 菜单

来源：[Menus](https://developer.apple.com/design/human-interface-guidelines/menus)

- 菜单用于命令/选项，标签用动词/动词短语；需要更多输入再完成的项加省略号（…）。
- 图标只在清晰有用时使用；同一组菜单项要么都有图标，要么都没有；按使用频率/逻辑分组、用分隔线。
- 不可用项应显示为不可用；整个菜单不可用则保留菜单入口。
- 子菜单谨慎使用，最多一层；超过约五个项目考虑换菜单。
- 切换项用可变化标签（Show/Hide Map）或勾选；若含义不清加动词（Turn HDR On）。
- 尽量让菜单短；动态/用户生成内容可以长并可滚动。
- iOS/iPadOS：用户主动打开的菜单用于选择；动作后的选择用 action sheet。

### 文本输入

来源：[Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)

- 用于短信息；长文本用 text view。
- 标签 + 占位提示；字段宽度与预期内容量匹配；多字段纵向排列、间距一致。
- 验证时机：如邮箱在离开字段时验证；用户名/密码在离开前验证。
- 数字字段用 formatter，不假设展示格式；根据内容显示正确键盘；支持 Clear 按钮。
- macOS：文本输入 + 选项列表可用 combo box；被截断字段可用 expansion tooltip。
- tvOS/watchOS 减少文本输入；优先按钮/列表选择。

### 进度指示与刷新

- 已在前文“加载”节说明；另注意 iOS 的 refresh control 支持下拉手动刷新，但应用仍应自动定期更新，不能把所有刷新责任推给用户。

---

## 12. 输入方式与焦点

### 手势

来源：[Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)

- 每个平台都支持 tap、swipe、drag 等基本手势；让同一手势保持人们预期的含义，不把熟悉手势用于产品专属动作，也不为常见动作发明新手势。
- 输入要即时响应；手势中持续反馈；不可用时明确表达（如锁定对象、禁用按钮）。
- 自定义手势仅用于现有手势未覆盖的高频专门任务（游戏、绘图等），且必须：可发现、易执行、与其它手势区分、不是完成重要动作的唯一方式。
- 避免与系统手势冲突；系统边缘手势、visionOS 手势等要检查。
- 提供多种输入方式；手势应有屏幕按钮或菜单替代。
- iOS/iPadOS：三指轻扫撤销/重做、三指捏合复制/粘贴、摇动撤销等是标准手势，不要重定义。
- macOS：触控是次要输入；支持触控时保持界面尺寸稳定，增大命中区域而不是放大控件；不要让触控成为唯一方式。
- visionOS：优先间接手势（看 + 捏合），尊重系统手势；直接手势只用于近距离短时交互；手可以放在腿上/身侧操作。
- watchOS：记住边缘轻扫等系统手势，不要冲突。

### 键盘

来源：[Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards)

- 支持 Full Keyboard Access；不要覆盖系统标准快捷键；为高频且独有的动作创建自定义快捷键。
- 游戏可提供可重新映射的按键绑定。
- iPadOS：文本字段、文本视图、侧边栏支持键盘导航；按钮/开关/分段控件等通常交给 Full Keyboard Access，不要自行增加键盘焦点导航。
- 物理键盘与触控并存时，保持控件布局与尺寸稳定；触摸命中区域可以增大，但不要让视觉控件全部变大。

### 焦点与选择

来源：[Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection)

- 依赖系统焦点效果；只必要的自定义。焦点表示“接下来会在哪里操作”，必须可靠、可预测。
- 不要在没有用户输入时改变焦点；若焦点项消失，按平台规则处理（键盘/遥控器定向移动时可移到邻近项；否则隐藏焦点）。
- tvOS：几乎每个屏幕元素都要可聚焦，并设计 unfocused → focused → selected → activated/checked → unavailable 等多状态；聚焦时可能放大，资源要能承受。
- iPadOS：Tab 在焦点组（侧边栏、网格、列表等）间移动，方向键在组内移动；按阅读顺序排列自定义视图。
- visionOS：目光悬停效果（hover effect）不是键盘/手柄的焦点效果；直接触摸与间接手势要区分。

### 指针与 Apple Pencil

来源：[Pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices)、[Apple Pencil and Scribble](https://developer.apple.com/design/human-interface-guidelines/apple-pencil-and-scribble)

- macOS 以键盘和指针为主；iPadOS 支持指针/触控板、键盘与 Apple Pencil，并常在输入方式间切换。
- 支持悬停、指针形状、点击/拖放等平台预期行为；提供键盘与指针完成核心任务的路径；触控作为次要输入时不要破坏布局与精度。
- Apple Pencil 适合精确绘制/标注；Scribble 适合手写输入；提供悬停、双击、挤压等功能的可见反馈，但不要假设所有设备/用户都使用 Pencil。
- 在设计中说明触摸之外的可替代路径；轨道/指针精度高的平台也不意味着可以放弃清晰的命中区域。

---

## 13. 协作与分享

来源：[Collaboration and sharing](https://developer.apple.com/design/human-interface-guidelines/collaboration-and-sharing)

- 把 Share 按钮放在方便位置（工具栏）；优先使用系统分享面板，只有必要时定制以反映支持的共享方式。
- 用简短、清楚的短语描述权限（如“Only invited people can edit”）；提供少量、分组合理的共享选项。
- 一旦协作开始，显著显示 Collaboration 按钮（通常与 Share 相邻），让人知道内容共享给谁。
- 协作 popover 只放最必要的协作者、自定义动作和“管理共享文件”；不要过载。
- 协作事件通知可包含通用链接，点开回到相关视图；尊重平台能力，例如 visionOS 的共享。

---

## 14. 帮助与提示

来源：[Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help)

- 帮助应与你当前正在做的任务直接相关，并且容易关闭/忽略。
- 简单任务用简短内联说明；复杂多步任务用教程。
- 用词与图像要符合当前设备/输入方式（不要对触控设备说“click”）；内容要包容、易读。
- 不要解释标准组件是什么；只解释它在你产品中做什么。
- Tip：
  - 用于简单、能快速完成的功能；超过约三步的功能不适合做成 tip；
  - 1–2 句话、直接、以行动为中心、不夹带推广；
  - 在相关 UI 附近出现；设定资格条件与显示频率（HIG 举例约每 24 小时一次）；
  - 只在用户可能受益时出现；用户已用过该功能就别再提示。

---

## 15. 交互评审的十个问题

1. 用户主动发起时，选择是否合乎情境（action sheet vs menu）？系统发起时，是否只用了最低必要打断？
2. 一屏最想做的一件事是否明显？是否只有一个主要按钮层级？
3. 每个操作是否有明确反馈？关键结果是否会被看到，而不仅靠 toast/颜色？
4. 失误能否被撤销？不可逆操作是否有确认？AI/自动化的动作是否留给人最终控制权？
5. 空、加载、错误、离线、权限、长内容、大字号的状态是否都设计过？
6. 是否避免在同一层叠两个模态？关闭方式是否明显？有未保存内容时如何处理？
7. 导航是否稳定、标签是否清楚、当前所在位置是否可理解？
8. 是否支持键盘、指针、触控、语音/辅助技术等至少两种完成核心任务的方式？
9. 文案是否具体、诚实、以动作为中心，且没有责怪用户？
10. 是否尽可能使用了标准组件，并把自定义限制在确实有收益的地方？
