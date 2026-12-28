# 来源与版本说明

## 抓取信息

- **来源**：Apple Human Interface Guidelines（HIG）官方站点，英文版。
- **站点**：<https://developer.apple.com/design/human-interface-guidelines/>
- **检索日期**：2026-12-28（Asia/Shanghai）。
- **方法**：从官方 HIG 页面对应的文档数据端点（`https://developer.apple.com/tutorials/data/design/human-interface-guidelines/<slug>.json`）获取页面正文与变更记录，再由本 skill 用中文重新组织、归纳与转化为评审方法。本 skill 不是 Apple 官方中文版，也不代表 Apple 的立场。
- **范围**：共核对 68 个英文 HIG 页面，覆盖设计原则、平台指南、基础规范、交互模式、核心组件、输入方式与生成式 AI/机器学习。清单见下。
- **未涵盖**：HIG 中全部商业/技术集成页（如 Apple Pay、CarPlay、HealthKit 等）、全部组件页与全部输入设备页；本 skill 聚焦产品界面与交互设计的高频决策。需要特定技术/组件时请查官方索引。

## 如何引用

回答中推荐使用这样的格式：

> Apple HIG — [Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles)（2026-12-28 查阅）

或者本地参考：

> 详见 `references/foundations.md` 的“可访问性与包容”一节；官方来源：[Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)。

**必须区分**

- **HIG 明确指引**：官方页面有直接对应的建议/规则/表格。引用时给链接，必要时注明“按 2026-12-28 抓取版本”。
- **设计判断**：本 skill 从原则推导出的优先级、工作流、检查项、评分量表、模板与例子。不要把它们写成“Apple 要求”。
- **不确定/版本敏感**：如果涉及具体 OS 版本、API 名称、硬件名称、确切尺寸、法规等，且无法访问最新官方页面，应说明“以官方最新文档为准”，不要编造。

## 版本敏感事项（据官方页面变更记录）

以下变更记录是抓取时页面所载，可能继续更新：

- **Design principles**：2026-06-08 “Reintroduced design principles”。当前八条原则见 `design-principles.md`。
- **Designing for iPhone Duo**：2026-09-09 新增页面，介绍双屏/折叠形态的布局、保留区域、Split/Arrangement View 与垂直侧边控件。
- **Designing for macOS**：2026-10-28 “Added guidance for touch input”。触控被视为次要、短时且有意的交互，不应改变为键盘/指针优化的控件尺寸与密度。
- **Branding**：2026-09-09 “Refined guidance for using brand color”。品牌色应少而准，内容层色彩可被 Liquid Glass 控件动态拾取。
- **Generative AI**：2026-06-08 更新“让用户细化结果、生成中提供反馈、如何选择模型”的指引；页面自 2025-06-09 新增。
- **Design principles 回归**、**iPhone Duo** 与 **Liquid Glass** 代表 2025–2026 年 HIG 的主要演进方向。若用户使用更早的系统版本或设计旧项目，应确认适用版本，不要把新特性强加给旧平台。

## 重要说明：HIG 是活文档

- Apple 会在 WWDC 及全年更新 HIG；具体尺寸、组件行为与平台名称可能变化。
- 本 skill 日期为 2026-12-28 的摘要。涉及“最新规范”或平台发布信息时，优先重新查阅官方页面，尤其是 `designing-for-iphone-duo`、`materials`、`design-principles`、`generative-ai`、`macos` 等更新较活跃的页面。
- 我们尽量用官方原文的结构和术语，但所有中文表达除专有名词外均为改写/概括；如与官方英文原文有出入，以官方为准。
- 不要复制或再分发 HIG 的图片、图标、界面截图或品牌资产；本 skill 只提供文字摘要、链接与原创示例。

## 完整核对清单

### 设计原则与平台

- [Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles)
- [Designing for iOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ios)
- [Designing for iPadOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ipados)
- [Designing for macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos)
- [Designing for tvOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-tvos)
- [Designing for visionOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-visionos)
- [Designing for watchOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-watchos)
- [Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)
- [Designing for iPhone Duo](https://developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo)

### 基础（Foundations）

- [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- [Inclusion](https://developer.apple.com/design/human-interface-guidelines/inclusion)
- [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- [Typography](https://developer.apple.com/design/human-interface-guidelines/typography)
- [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- [Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- [Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)
- [Writing](https://developer.apple.com/design/human-interface-guidelines/writing)
- [Branding](https://developer.apple.com/design/human-interface-guidelines/branding)
- [App icons](https://developer.apple.com/design/human-interface-guidelines/app-icons)
- [Icons](https://developer.apple.com/design/human-interface-guidelines/icons)
- [SF Symbols](https://developer.apple.com/design/human-interface-guidelines/sf-symbols)
- [Images](https://developer.apple.com/design/human-interface-guidelines/images)
- [Right to left](https://developer.apple.com/design/human-interface-guidelines/right-to-left)
- [Spatial layout](https://developer.apple.com/design/human-interface-guidelines/spatial-layout)
- [Immersive experiences](https://developer.apple.com/design/human-interface-guidelines/immersive-experiences)

### 模式（Patterns）

- [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)
- [Loading](https://developer.apple.com/design/human-interface-guidelines/loading)
- [Launching](https://developer.apple.com/design/human-interface-guidelines/launching)
- [Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding)
- [Modality](https://developer.apple.com/design/human-interface-guidelines/modality)
- [Offering help](https://developer.apple.com/design/human-interface-guidelines/offering-help)
- [Searching](https://developer.apple.com/design/human-interface-guidelines/searching)
- [Settings](https://developer.apple.com/design/human-interface-guidelines/settings)
- [Managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications)
- [Entering data](https://developer.apple.com/design/human-interface-guidelines/entering-data)
- [Undo and redo](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo)
- [Drag and drop](https://developer.apple.com/design/human-interface-guidelines/drag-and-drop)
- [Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data)
- [Collaboration and sharing](https://developer.apple.com/design/human-interface-guidelines/collaboration-and-sharing)
- [Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts)
- [Live-viewing apps](https://developer.apple.com/design/human-interface-guidelines/live-viewing-apps)

### 组件（Components）

- [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)
- [Action sheets](https://developer.apple.com/design/human-interface-guidelines/action-sheets)
- [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers)
- [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- [Menus](https://developer.apple.com/design/human-interface-guidelines/menus)
- [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- [Tab views](https://developer.apple.com/design/human-interface-guidelines/tab-views)
- [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)
- [Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields)
- [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields)
- [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
- [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)
- [Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers)
- [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)
- [Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators)

### 输入（Inputs）

- [Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures)
- [Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards)
- [Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection)
- [Pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices)
- [Apple Pencil and Scribble](https://developer.apple.com/design/human-interface-guidelines/apple-pencil-and-scribble)

### 智能体验（Technologies）

- [Generative AI](https://developer.apple.com/design/human-interface-guidelines/generative-ai)
- [Machine learning](https://developer.apple.com/design/human-interface-guidelines/machine-learning)
- [Siri](https://developer.apple.com/design/human-interface-guidelines/siri)

### 其他相关页面（未单独完整核对或仅引用结构）

- HIG 首页：<https://developer.apple.com/design/human-interface-guidelines/>
- Apple Design 更新：<https://developer.apple.com/design/whats-new/>
- HIG 的 Foundations / Patterns / Components / Inputs / Technologies 分类索引：可从 HIG 首页导航进入。

## 参考文件对应

| 本 skill 文件 | 主要依据 |
|---|---|
| `design-principles.md` | Design principles（及其链接的基础/模式页） |
| `foundations.md` | Accessibility、Inclusion、Layout、Typography、Color、Dark Mode、Materials、Motion、Privacy、Writing、Branding、App icons、Icons、SF Symbols、Images、Right to left、Spatial layout、Immersive experiences |
| `interaction-patterns.md` | Patterns、Components、Inputs 相关页面 |
| `platforms.md` | Designing for iOS/iPadOS/macOS/tvOS/visionOS/watchOS/iPhone Duo/games |
| `ai-experience.md` | Generative AI、Machine learning、Siri、Privacy、Accessibility、Loading、Feedback、Inclusion |
| `review-playbook.md` | 上述内容的综合；流程、量表、模板属于本 skill 的设计判断 |
