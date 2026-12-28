# Apple Design Thinking Skill · 苹果式产品设计

一个给 AI 用的 DeepSeek Harness skill：让 AI 像资深 Apple 产品设计师一样思考界面与交互，并用 Apple HIG（Human Interface Guidelines）作为可追溯的判断依据。

> 该 skill 学习的是 Apple 的**设计思维与决策方式**，不是复制 Apple 的界面外观或品牌资产。Apple 官方资产（图标、截图、Liquid Glass 素材等）不包含在本 skill 中。

## 它在哪里

- 本 skill 位于项目的 `.dsh/skills/apple-design/` 目录。
- 主入口：[SKILL.md](SKILL.md)
- 参考资料：[references/](references/)

DSH 会自动扫描 `<项目根>/.dsh/skills/<名称>/SKILL.md`；该 skill 的目录名与 `name` 均为 `apple-design`。当前项目根为 `/home/asmn/Projects/ui-design`（无 `.git`，按当前工作目录识别）。

## 怎么用

在 DSH 中直接描述你的任务，例如：

- “像资深 Apple 设计师一样评审这个登录页，指出 P0/P1/P2 问题。”
- “为 iOS 的冥想应用设计首次使用流程和空状态，给出状态矩阵与关键文案。”
- “把这个设置页改成更符合 macOS HIG 的结构，保留现有功能。”
- “我们的生成式 AI 功能该不该自动执行这个操作？如何设计确认、撤销与错误处理？”
- “解释 Apple HIG 对 iPhone Duo 侧边工具栏的要求，并给一个适配方案。”

也可以显式调用：

```text
/apple-design 帮我评审这个设计稿
```

AI 会先根据任务判断需要使用哪些参考资料，再给出推荐、依据、取舍和验收标准；它会把“HIG 明确规范”与“设计判断”区分开。

## 内容结构

| 文件 | 作用 |
|---|---|
| `SKILL.md` | 主文件：设计哲学、八条原则、工作方式、硬性护栏、输出契约 |
| `references/design-principles.md` | 2026 版八条设计原则及在决策/评审中的用法 |
| `references/foundations.md` | 布局、字体、颜色、材质、动效、无障碍、隐私、文案、图标、RTL、空间设计 |
| `references/interaction-patterns.md` | 打断层级；Alert/Sheet/Popover/Menu 选择；反馈、加载、引导、导航、搜索、设置、通知、输入、撤销、拖放、图表、核心组件 |
| `references/platforms.md` | iOS、iPadOS、macOS、tvOS、visionOS、watchOS、iPhone Duo 与游戏的平台惯例 |
| `references/ai-experience.md` | 生成式 AI/机器学习：透明、控制、隐私、置信度、纠错、非 AI 兜底 |
| `references/review-playbook.md` | 设计工作流、评审量表、状态矩阵、交付模板、测试计划、常见失败与修复 |
| `references/sources.md` | 68 个官方 HIG 页面的链接、检索日期与版本敏感说明 |

## 基础信息

- **基于版本**：Apple HIG 官方英文页面，2026-12-28 检索（Asia/Shanghai）。
- **当前设计语言**：Liquid Glass、2026-06-08 重新发布的八条设计原则、2026-09-09 新增的 iPhone Duo 指南、2026-10-28 更新的 macOS 触控指引。
- **组织方式**：主文件保持精简；具体规范与数字在需要时从 `references/` 读取，避免每次对话都载入全部内容。
- **诚实边界**：HIG 是持续更新的文档；涉及具体系统版本、API、最新平台变化时，应核验官方页面。本 skill 是原创中文归纳，不是 Apple 官方翻译或官方评分体系。

## 让所有项目都能用（已配置）

当前 skill 除了能在本项目中自动发现，也已链接到用户级目录：

```text
~/.dsh/skills/apple-design -> /home/asmn/Projects/ui-design/.dsh/skills/apple-design
```

这样之后在任何 DSH 项目中都能自动发现 `apple-design`，且只需维护这一份内容。DSH 的文件系统 skill provider 会监听用户级 skill 根目录，通常无需重启。

查看链接：

```bash
ls -l ~/.dsh/skills/apple-design
```

如只想保留项目级版本，可移除这个**符号链接**（不会删除 skill 目录的内容）：

```bash
rm ~/.dsh/skills/apple-design
```

如果希望复制一份独立版本（项目移动后仍可用）：

```bash
mkdir -p ~/.dsh/skills
rm ~/.dsh/skills/apple-design
cp -R /home/asmn/Projects/ui-design/.dsh/skills/apple-design ~/.dsh/skills/apple-design
```

复制方式需要自行同步后续更新。

## 更新建议

1. 当 HIG 更新时，先浏览 <https://developer.apple.com/design/whats-new/> 与 `references/sources.md` 中列出的易变页面。
2. 重点检查：设计原则、Liquid Glass/材质、各平台设计指南（含 iPhone Duo）、 Generative AI、Accessibility、Privacy。
3. 更新 `references/sources.md` 的检索日期与变更记录；如某项规范变化，修改对应 reference，不要只改主文件。
4. 若新增或调整了大量评审方法，同步更新 `references/review-playbook.md`，并标注“设计判断”。

## 已做校验

- DSH `skill` 工具成功发现并加载 `apple-design`（加载时返回完整主文件与正确的资源基目录）。
- frontmatter 名称符合 kebab-case，description 长度在目录上限内。
- 主文件及 `references/` 内的相对文件链接均可解析到现有文件。
- 68 个 HIG 页面已抓取并核对；具体规则均指向 Apple 官方 URL。
