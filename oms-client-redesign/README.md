# OMS 考试客户端 · 界面设计（oms-client-redesign）

把 OMS 考试客户端最近涉及到的界面，统一收进这一份**自包含、可离线打开**的静态 HTML 设计稿站：

- **入口**：[`index.html`](index.html)（设计稿总览 / 导航）
- **页面**：登录、考试、头像拍摄、结束考试确认、通用消息弹窗、WebView 弹窗
- **最终形态**：白底直填的模态弹窗、无黑边的客户端二维码浮层、非管理员提醒条
- **视觉语言**：沿用 ui-design 既有设计稿——Inter 字体、青绿强调色 `#18A098`、浅色背景、圆角卡片

> 本文件夹只包含设计稿与查看设计所需的轻量交互，不连接真实考试服务、不采集摄像头、不发送网络请求。
> 文件夹可整体复制到 `ui-design/oms-client-redesign/`，页面之间只用相对路径，复制后无需改动。

---

## 1. 如何本地打开

任选其一：

1. **直接双击** `index.html`（`file://` 方式即可）。
   所有字体、图标、二维码、脚本都在文件夹内；Inter 字体以 base64 内嵌在 `styles.css`，不会触发跨域错误，也无外部请求。
2. **本地静态服务器**（更接近部署环境）：

   ```bash
   cd oms-client-redesign
   python3 -m http.server 8000
   # 浏览器打开 http://localhost:8000/
   ```

无需安装依赖、无需 npm 构建，不加载任何 CDN 或外网资源。
`index.html` 中的页面预览使用**同一份页面文件**通过 iframe 缩放生成（不是截图）；模态页面的背景同样是内嵌的登录 / 考试页面（`?embed=1`）。因此打开预览需要允许 JavaScript，但直接查看单个页面本身不依赖任何外部文件。

> 页面顶部固定的「OMS 考试客户端 / 界面设计」导航栏、右上角非管理员开关、页面状态按钮都**不属于客户端真实界面**，只用于设计稿站内导航和状态切换；iframe 预览中会自动隐藏。

---

## 2. 目录结构

```
oms-client-redesign/
├── index.html            设计稿总览 / 导航页（最终形态 + 全部页面 + 状态直达）
├── login.html            登录界面（复用并扩展现有登录原型）
├── exam.html             考试界面（复用并更新现有考试原型）
├── photo-capture.html    头像拍摄弹窗
├── end-confirm.html      结束考试确认弹窗（CloseConfirmDialog）
├── message-dialogs.html  通用消息弹窗（MessageDialog）
├── webview-popup.html    WebView 弹窗
├── styles.css            登录 / 基础样式（复制自 ui-design，Inter 已内嵌）
├── exam.css              考试界面样式（复制自 ui-design，配合 client.css 覆盖）
├── app.js                登录原型交互（复制自 ui-design）
├── exam.js               考试原型交互（复制自 ui-design，并改造结束确认流程）
├── client.css            本设计稿站新增：文档导航、最终弹窗、横幅、头像卡片、拍摄 / 确认 / 消息 / WebView / 总览页样式
├── client.js             本设计稿站新增：状态切换、非管理员开关、拖拽、右键菜单、预览缩放等
├── assets/
│   ├── app-icon.png
│   ├── qr-login-a.svg        客户端二维码占位（来自 ui-design）
│   ├── qr-miniprogram.png    微信小程序码占位（来自 ui-design）
│   ├── camera-preview.svg    摄像头实时画面示意（新增）
│   ├── photo-sample.svg      已拍摄头像示意（新增）
│   └── fonts/
│       ├── inter-latin-variable.woff2   Inter 可变字体原文件（内嵌进 styles.css；保留原文件便于后续替换）
│       └── Inter-LICENSE.txt
└── README.md
```

页面内的图标使用内联 SVG（几何形状与 `resources/icons` 的线性图标一致）；因为没有引用外部图标文件，所以没有复制 PNG 图标。
Inter 字体遵循 SIL Open Font License，许可文本位于 `assets/fonts/Inter-LICENSE.txt`。

---

## 3. 页面与状态清单

总览页底部「状态直达」给出了可直接点击的状态链接（共 41 个入口）。以下为主要参数：

### 3.1 `index.html` · 设计稿总览

- 标题：**OMS 考试客户端 · 界面设计**
- 顶部预览：考试界面（带非管理员提醒条）
- 「三处最终形态」：白底直填弹窗、无黑边二维码浮层、非管理员提醒条（附 CSS 小样与直达链接）
- 「全部页面与状态」：6 张页面卡片，卡片内为真实页面 iframe 缩略预览
- 「状态直达」：登录 / 考试 / 头像拍摄 / 结束确认 / 消息弹窗 / WebView 弹窗 的分组 URL 入口
- 页脚：README、登录、考试入口

### 3.2 `login.html` · 登录界面

复用 ui-design 登录原型，并加入非管理员提醒状态。默认 `login.html` 会先播放约 2.6 秒的「检查本地文件完整性」加载再进入登录；直达某个登录状态时建议加 `boot=ready`。

| 状态 | URL 参数 |
|---|---|
| 启动加载（冻结在 64%） | `login.html?boot=loading` |
| 扫码登录（默认） | `login.html?boot=ready` |
| 考号密码登录 | `login.html?boot=ready&tab=password` |
| 一键登录（已绑定 / 多座位可滚动） | `login.html?boot=ready&tab=oneclick` |
| 一键登录（未绑定空态） | `login.html?boot=ready&tab=oneclick&seats=none` |
| 申请登录 · 手机申请 | `login.html?boot=ready&tab=exam&apply=mobile` |
| 申请登录 · 客户端申请 | `login.html?boot=ready&tab=exam&apply=client` |
| 非管理员提醒 | `login.html?boot=ready&admin=0`（或打开页头开关） |
| 深色外观 | `login.html?boot=ready&theme=dark` |

其余原有交互（方式切换、申请登录两步向导、表单校验、底部「微信小程序二维码」浮层）均保留。页头右侧的「非管理员提醒」开关等价于 `?admin=0`。

### 3.3 `exam.html` · 考试界面

保留 ui-design 的自定义标题栏（应用名、考试中、考试名、账号、座位、窗口按钮），其下为浏览器工具栏、内嵌 PTA 考试页、左上角考生头像卡片与底栏。

| 状态 | URL 参数 |
|---|---|
| 考试中（默认） | `exam.html` |
| 非管理员提醒 | `exam.html?admin=0`（或打开页头开关） |
| 客户端二维码浮层 | `exam.html?qr=1`（正常时悬停 / 点击底栏最右 QR 按钮） |
| 考生信息 tooltip | `exam.html?tip=1`（正常时悬停 / 聚焦头像卡片） |
| 有头像（示例照片） | `exam.html?photo=ready` |
| 网页右键菜单 | `exam.html?menu=1`（也可在 PTA 页面上右键） |
| 头像右键菜单（重新加载） | `exam.html?menu=avatar`（也可在头像卡片上右键） |
| 结束考试确认（待输入） | `exam.html?end=1`（通常点击工具栏「结束考试」） |
| 考试已结束 | `exam.html?state=ended` |
| 深色外观 | `exam.html?theme=dark` |

覆盖内容：

- **浏览器式工具栏**：后退 / 前进（禁用）/ 刷新、只读地址栏（锁图标 + `https://pta-oms.pintia.cn/exam`）、缩放 `− 100% +`、红色描边的「结束考试」；
- **考生头像卡片**：212 × 264，座位号角标、姓名、考号行、无照片占位；悬停 / 聚焦显示考生信息 tooltip；按住可拖动；右键可重新加载照片；
- **底栏**：状态点 + 「已连接到服务器」、最近日志（刷新时「正在刷新页面…」→「浏览器已恢复」，缩放时显示缩放值）、输入法选择（输入法：系统默认 / 系统输入法）、使用帮助、语言（中文 / English）、最右二维码图标按钮；
- **客户端二维码浮层**：白色圆角卡片，QR 172、标题「客户端二维码」、说明「请监考员使用 OMS 监考小程序扫码」、关闭按钮；无黑色边框 / 黑色阴影块；
- **结束考试确认**：沿用最终 `CloseConfirmDialog`（输入指定文字后才可确认交卷；取消 / × / Esc / 点击遮罩返回考试）；确认后进入「考试已结束」状态。详细状态见 `end-confirm.html`；
- **WebView 右键菜单**：复制 / 后退 / 前进 / 重新加载 / 粘贴 / 粘贴为纯文本 (Ctrl+Shift+V)。

> 头像卡片在本设计稿中默认显示「无照片」，`?photo=ready` 可切换到有照片示例。真实 `MediaWidget` 在照片区域下方还可显示摄像头视频 / 直播区域（高 132），本设计稿只绘制头像区域。

### 3.4 `photo-capture.html` · 头像拍摄弹窗

申请登录流程中打开的头像采集弹窗。默认 `?state=ready`。点击「拍摄」会真实演示「正在保存… → 已拍摄」流程；点击「重新拍摄」回到待拍摄；「取消」「使用这张照片」为设计演示提示。

| 状态 | 对应实现阶段 | URL 参数 |
|---|---|---|
| 启动中 | `CameraState::Starting` | `photo-capture.html?state=starting` |
| 待拍摄（默认） | `Stage::Idle` + 摄像头就绪 | `photo-capture.html?state=ready` |
| 保存中 | `Stage::Capturing` | `photo-capture.html?state=capturing` |
| 已拍摄 | `Stage::Captured` | `photo-capture.html?state=captured` |
| 拍摄失败 | `Stage::Failed` | `photo-capture.html?state=failed` |
| 无摄像头 | `CameraState::NoDevice` | `photo-capture.html?state=no-camera` |
| 摄像头异常 | `CameraState::Error`（连接 / 权限） | `photo-capture.html?state=error` |
| 无画面 | `CameraState::NoFrame`（被其他程序占用等） | `photo-capture.html?state=no-frame` |

弹窗结构：30px 圆形 user 徽章 + 标题（22 / 650）+ 说明（12）；左侧深色摄像头卡片（圆角 16），右侧白色「拍摄预览」卡片（236 宽，200 × 150 预览槽 + 状态行：尚未拍摄 / 正在保存… / 已拍摄，请确认使用 / 拍摄失败，请重试）；底部取消、拍摄、重新拍摄、使用这张照片。

### 3.5 `end-confirm.html` · 结束考试确认弹窗

最终形态：**白色内容区直接填满窗口（原生标题栏），没有灰底、白卡、阴影双层容器**；窗口宽 600，内容左右内边距 24。

| 状态 | 说明 | URL 参数 |
|---|---|---|
| 默认 · 待输入 | 输入框聚焦（2px teal 描边），确认交卷禁用 | `end-confirm.html?state=default` |
| 输入不匹配 | 输入框红边 + 错误文案「输入内容不一致，请重新核对」，按钮仍禁用 | `end-confirm.html?state=mismatch` |
| 匹配可确认 | 完全匹配后确认交卷启用（红底白字） | `end-confirm.html?state=match` |
| 已复制 | 复制按钮显示 check 图标 +「已复制」 | `end-confirm.html?state=copied` |
| 交卷后提示 | MessageDialog（Warning）「考试结束 / 考试已结束，请按监考员指引离开考场。」 | `end-confirm.html?state=after` |

页面内可直接在输入框中键入（匹配文字为 `online-test-0001`），状态条与按钮会实时变化；点击「复制」会尝试复制并显示 1.6 秒的「已复制」反馈；匹配后点击「确认交卷」或按 Enter 会切换到「交卷后提示」。

元素与色值：

- 标题徽章 44px 圆形（`rgba(196,12,31,.10)` 底 + 红色 alert 图标）；
- 标题 20 / 650，说明 13 / 450，正文 14 / 450；
- 待输入文字卡片 `#F7F8FA`、12px 圆角、等宽 15 / 650；复制按钮高 34、最小宽 96；
- 输入框高 38、圆角 10，聚焦 2px `#18A098`；错误文字 12px `#D70015`；
- 取消为左侧 plain 文本按钮（高 40）；确认交卷高 42、圆角 11、最小宽 132；
- 危险按钮 `#C40C1F`，hover `#A90A1A`，按下 `#8F0816`；禁用 `#F4DDE0` / 边框 `#EAC4C9` / 文字 `#B47B82`。

### 3.6 `message-dialogs.html` · 通用消息弹窗

通过三组状态条组合查看：

| 参数 | 取值 | 说明 |
|---|---|---|
| `kind` | `info` / `warning` / `danger` / `success` | 徽章语义与颜色 |
| `variant` | `single` / `confirm` | 单按钮，或取消 + 确认 |
| `text` | `short` / `long` | 短消息，或「考试须知」长文本（280px 内滚动） |

示例：`message-dialogs.html?kind=warning&variant=single&text=short`。

- **四种语义**：Info 青绿（`#0B6F66` / `rgba(24,160,152,.12)`）；Warning 琥珀（`#B25000` / `rgba(255,149,0,.12)`）；Danger 红（`#C40C1F` / `rgba(196,12,31,.10)`）；Success 绿（`#1E8E3E` / `rgba(52,199,89,.12)`）。
- **窗口**：520 宽、白底直接填满；44px 徽章 + 20 / 650 标题；正文 14 / 450、行高 1.62、`#5F5F64`；动作行按钮高 42（`primaryButton` / `dangerButton`，取消为 plain 按钮）。
- **长文本**：最大高度 280px 的滚动区域，标题、徽章、按钮固定；正文保留换行。
  **本页演示用的考试须知比最终截图多出 5 条**（第 10–14 条），以便肉眼看到滚动条；真实内容由服务器下发。
- **危险确认**：Danger + 确认 + 取消时，确认按钮切换为红色危险样式，**默认焦点在「取消」**（页面中「取消」的 teal 焦点环即该状态），按 Enter 不会触发危险操作，Esc 取消。页面下方的提示文字会随状态变化说明焦点规则。
- **长文本模式下**自动固定为 Info + 单按钮；切换到其他类型 / 按钮布局时会自动回到短消息。
- 短消息示例文案：在线测试、监考提醒、无法启动、更新完成、检测到新版本、重新连接？、退出客户端？等，均来自 `gui/oms-client-qt_zh_CN.ts` 的既有字符串风格。

### 3.7 `webview-popup.html` · WebView 弹窗

从考试页通过 `target=_blank` 打开的辅助窗口。

| 状态 | URL 参数 |
|---|---|
| 加载完成（默认） | `webview-popup.html` |
| 加载中（工具栏下方 2px 进度线 + 刷新按钮旋转） | `webview-popup.html?state=loading` |
| 右键菜单 | `webview-popup.html?state=menu` |

- 标题：`OMS 考试客户端 - 辅助页面`（实现中为 `OMS 考试客户端 - 页面标题`）；
- 工具栏 44px：后退 / 前进（禁用）/ 刷新 + 只读地址栏（锁图标 + URL），**没有**缩放与结束考试；
- 加载进度线 2px teal，无状态栏；
- 右键菜单与考试窗口内的 WebView 菜单一致：复制、后退、前进、重新加载、粘贴、粘贴为纯文本 (Ctrl+Shift+V)；点击刷新按钮会先进入加载中，1.2 秒后自动完成；
- 网页内容为 PTA 风格静态示例「辅助页面 / 通过考试页 target=_blank 打开的 WebView 弹窗」。

---

## 4. 三处最终形态（本次重点）

### 4.1 模态弹窗：白色内容直接填满窗口（无灰底容器）

**MessageDialog** 与 **CloseConfirmDialog** 的最终实现均为：原生标题栏 + 白色内容区，内容直接填满窗口；去掉旧版的灰色窗口背景与「圆角白卡 + 阴影 + 灰色外框」双层容器。

- 内容左右内边距约 24px；
- 窗口宽度：MessageDialog 520、CloseConfirmDialog 600；
- 设计稿以**模拟原生标题栏**（应用图标 + 标题 + 关闭按钮）表达窗口感，标题栏白色，与内容之间用极浅分隔线；
- 在 `end-confirm.html`、`message-dialogs.html`、`exam.html` 的结束确认中均已体现；
- `exam.html` 的确认弹窗是一个 `<dialog>`，同样白底直填、无灰底容器；
- 背景只使用一层半透明遮罩（无模糊），与 Qt 实际弹窗的遮挡方式一致。

### 4.2 二维码浮层：干净白色圆角卡片（无黑边）

- 白色圆角卡片（264 宽、圆角 16），内部 QR 图片 172 × 172，外框 200 × 200，标题 13 / 620，说明 11.5 / 450，右上角关闭按钮；
- 最终实现使用**不透明原生窗口 + 圆角遮罩**，不再保留透明 20px 阴影留白，因此设计稿不画任何黑色外框 / 黑色矩形 / 透明阴影留白；
- 阴影只保留轻微卡片阴影（`client.css` 中的 `.client-qr-popover`），在 `exam.html?qr=1` 和总览页的二维码小样中可见；
- 登录页底部的「微信小程序二维码」浮层同样为干净白色卡片。

### 4.3 非管理员提醒条

非管理员启动客户端时，在**登录窗口与考试窗口顶部（内容区最上方）**显示一条全宽琥珀色提醒条：

| 属性 | 值 |
|---|---|
| 高度 | 约 38px（长文案时可随行高增长） |
| 背景 | `#FFF4E5` |
| 底边 | 1px `rgba(255,149,0,.31)` |
| 左侧图标 | alert 线性图标，`#B25000`，16px |
| 文字 | `#7A4300`、约 13px / 600 |
| 文案 | `当前未以管理员身份运行，监考与网络限制功能可能无法生效，请以管理员身份重新启动客户端。` |
| 显示方式 | 登录 / 考试页页头「非管理员提醒」开关，或 URL `?admin=0`；管理员状态下隐藏 |

> 设计稿中，提醒条位于保留的自定义标题栏下方、登录窗口 / 浏览器工具栏上方；真实客户端中它位于窗口内容区顶部。页头开关与 `?admin=0` 只用于设计稿预览，**不属于真实界面**。

---

## 5. 与 Qt 实现 / 源码的对应关系

| 设计稿 | 主要 Qt 实现 | 样式 | 说明 |
|---|---|---|---|
| `login.html` | `gui/loginwindow.cpp`、`gui/loginform.cpp`、`gui/requestloginform.cpp` | `resources/login.qss` | 复用 ui-design 登录原型；含启动加载、四种登录方式、申请登录两步向导、底部小程序码浮层；新增非管理员提醒条状态 |
| `exam.html` 窗口外壳 | `gui/webbrowserwindow.cpp`、`gui/statusbar.cpp` | `resources/login.qss`、`resources/exam.qss` | 保留 ui-design 的自定义标题栏；工具栏 44px、底栏 40px |
| 头像卡片 | `gui/mediawidget.cpp` | `resources/popup.qss`（菜单） | 宽 212；照片区 264、座位号角标 30、姓名 15 / 650、考号行 11 / 500、无照片占位；tooltip 字段为姓名 / 性别 / 考号 / 座位；可拖动；右键「重新加载」 |
| 客户端二维码浮层 | `gui/clientqrpopover.cpp` | `resources/login.qss`（`#miniQrPopover` 等） | QR 172、卡片 264、关闭按钮 28；最终形态为不透明窗口 + 圆角遮罩 |
| 结束考试确认 | `gui/closeconfirmdialog.cpp` | `resources/dialogs.qss` + `resources/login.qss` | 窗口标题「结束考试确认」；确认文字来自服务器 `closeConfirmText`（实现中取考生用户名，示例 `online-test-0001`）；只有精确匹配才启用「确认交卷」；支持复制与已复制反馈 |
| 通用消息弹窗 | `gui/messagedialog.cpp` | `resources/dialogs.qss` + `resources/login.qss` | 四种 `Kind`；单按钮 / 取消 + 确认；`setScrollable(true)` 时长文本上限 280；Danger + 取消时默认按钮为「取消」 |
| 头像拍摄弹窗 | `gui/photocapturedialog.cpp` | `resources/photocapture.qss` + `resources/login.qss` | 摄像头状态 `Starting / NoDevice / Error / NoFrame / Ready` 与拍摄阶段 `Idle / Capturing / Captured / Failed` 均在状态条中覆盖 |
| WebView 弹窗 | `gui/webviewpopupwindow.cpp` | `resources/popup.qss` + `resources/exam.qss` | 工具栏同考试窗口但无缩放 / 结束考试；2px 加载进度线；右键菜单项与 `popup.qss` 一致 |
| 非管理员提醒条 | 客户端实现（登录 / 考试窗口内容区顶部） | — | 设计稿以 `?admin=0` 与页头开关复现；具体实现由 app 侧同步 |

可复用的示例数据与实现一致：姓名「测试账号」、考号 `online-test-0001`、座位 3、考试名「监考系统普通用户流程测试题目集」、时间 `2026-12-28 09:00 – 11:00`、考试地址 `https://pta-oms.pintia.cn/exam`。界面文案优先采用 `gui/oms-client-qt_zh_CN.ts` 的既有译文（如「无照片」「拍摄头像」「结束考试确认」「已复制」「输入内容不一致，请重新核对」）。

---

## 6. 与 ui-design 既有原型的差异

这次是在 ui-design 现有设计稿基础上改造的，而不是另起一套视觉：

- 原 `index.html`（登录原型）在本文件夹内改名为 **`login.html`**；新的 `index.html` 是设计稿总览页；
- 登录、考试原型继续使用原有的 `styles.css` / `app.js` / `exam.css` / `exam.js` 设计语言、字体、色板与动效；
- 字体不再从外部文件加载：Inter woff2 以 base64 内嵌进 `styles.css`（解决 `file://` 下浏览器对字体文件 CORS 报错的问题），`<link rel="preload">` 已移除；原字体文件保留在 `assets/fonts/`；
- 默认外观固定为浅色（不再跟随系统深色），以保证设计稿站视觉统一；登录 / 考试原型仍可通过 `?theme=dark` 查看深色外观，其余页面仅浅色；
- 考试原型中的账号统一为 `online-test-0001`；头像卡片由原来的摄像头预览改为最终实现的考生照片卡片；底栏新增日志、输入法选择与 English 语言选项；
- 结束考试确认由原来的简单「结束考试？」确认改为最终的**输入指定文字**确认；`exam.js` 相应增加了输入匹配、错误提示、复制反馈与「确认交卷」状态；
- 模态弹窗的背景遮罩去掉了模糊（与 Qt 的遮挡效果一致，也避免嵌套缩放 iframe 时 Chromium 的合成异常）；
- 「使用帮助」在设计中不再打开外部网站，点击只显示演示提示；设计稿内没有任何外链资源；
- 新增 `client.css` / `client.js`，并给所有页面加了设计稿站导航栏与非管理员开关（iframe 嵌入时自动隐藏）。

---

## 7. 已知范围与限制

- **纯设计稿**：不包含真实考试业务、真实登录 / 考试提交、真实摄像头采集或真实二维码。二维码为占位素材（不可扫码登录）；头像和摄像头画面为 SVG 示意。
- **演示交互**：不改变状态或不属于状态切换的按钮（使用帮助、取消、确定、关闭等）点击后只显示「设计稿演示…」提示；不会真的关闭窗口或提交考试。
- **语言切换**：底栏语言下拉只展示「中文 / English」两个选项，不切换页面文案；输入法下拉只展示「系统默认 / 系统输入法」（按设计稿要求），不切换真实输入法。
- **消息自动关闭**：MessageDialog 的 `autoCloseSeconds` 与「考试结束」的 30 秒自动关闭没有做成倒计时，属于状态展示范围。
- **考生信息**：tooltip 只列姓名、性别、考号、座位；真实实现还会按服务器字段显示身份证号等。
- **头像卡片**：只绘制头像区域（无下方摄像头视频 / 直播区域）；实际 `MediaWidget` 可能更高。Tooltip 为设计稿自定义样式（真实客户端使用 `QToolTip` 风格的提示框）。
- **登录默认状态**：沿用原型默认的「扫码登录」，并保留启动加载动画；真实客户端若默认进入「申请登录」，可用 `?tab=exam` 直达。
- **深色外观**：仅 `login.html`、`exam.html` 支持 `?theme=dark`；新增的弹窗与文档页面为浅色（模态弹窗按 Qt 最终实现本身也是浅色）。
- **iframe 背景**：模态页面的背景是实时嵌入的登录 / 考试页面，而非截图；这要求 JavaScript 可用。iframe 页面使用 `inert` 与 `pointer-events: none`，不会抢占焦点或响应点击。
- **浏览器**：在 Chrome 144 无头模式下完成自动化检查；使用到 CSS `:has`、`aspect-ratio`、`inert`、`ResizeObserver` 等现代特性。不面向 IE；旧浏览器可能只是缺少焦点态等渐进增强效果。
- **考试须知滚动示例**：前面提到，演示文本额外增加了 5 条，真实文本以服务器下发为准。
- **未包含**：`ui-design` 根目录的登录 / 考试旧原型、`oms-dashboard` 监考端设计、PTA 真实页面内容、启动器 / 更新器等与本次界面无关的部分。本文件夹也不包含自动化测试脚本与截图（测试脚本保存在开发工作区，不随文件夹交付）。

---

## 8. 自检记录

在 Chrome 144 无头模式下用 Puppeteer 对页面做了自动检查（脚本不随文件夹交付）：

- 23 个页面 / 状态入口 × 1440 / 1280 / 1024 三种宽度：**无横向溢出**、无缺失 SVG 图标、图片全部加载、无控制台错误、无失败请求；
- 所有相对链接目标文件存在；页面中无任何 external `http(s)` 链接或请求；
- 登录：方式切换写回 URL、启动加载态、非管理员开关 / 横幅文案与 38px 高度 / 颜色均通过断言；
- 考试：头像卡片尺寸 212 × 264、默认「无照片」、考号行、tooltip 悬停、二维码浮层为白底且无黑色边框、`?qr=1` / `?tip=1` / `?menu=1` / `?menu=avatar` / `?photo=ready` / `?admin=0` 深链、头像卡片拖拽、结束确认输入匹配 / 不匹配 / 复制 / 最终结束态；
- 头像拍摄：拍摄 → 保存中 → 已拍摄的状态机、重新拍摄、无摄像头 / 异常 / 无画面 / 启动中 / 拍摄失败；
- 结束确认页：默认 / 不匹配 / 匹配 / 已复制 / 交卷后，输入框自动聚焦、错误文案、按钮禁用 / 启用、状态条联动；
- 消息弹窗：四种语义 + 单按钮 / 确认取消 + 长文本滚动（`scrollHeight > clientHeight`）、Danger 确认红色按钮与「取消」默认焦点标记、长文本模式自动回退；
- WebView 弹窗：加载进度线、刷新自动完成、右键菜单、状态条；
- 总览页：6 张页面卡片 + 3 张最终形态卡片 + 7 个预览 iframe + 41 个状态链接；所有预览 iframe 自动进入嵌入模式且无横向溢出；
- 总览页 41 个「状态直达」链接逐一打开检查：无控制台错误、无外部请求、不残留嵌入模式；`exam.html?menu=avatar`、`exam.html?state=ended`、`photo-capture.html?state=no-frame`、登录的申请登录 / 未绑定 / 密码标签、消息弹窗的成功 + 取消布局与长文本滚动等深链断言均通过；
- 使用 axe-core 对总览、登录、考试、头像拍摄、结束确认、消息弹窗、WebView 弹窗做 WCAG 2 A/AA 自动检查：**无违规项**；
- **`file://` 直接打开**：总览、登录、考试、头像拍摄、结束确认、消息弹窗、WebView 均无控制台错误、无外部请求；iframe 预览正常加载；Inter 字体从内嵌数据加载成功。

---

*本文件夹为设计稿交付物，可整体复制到 `ui-design/oms-client-redesign/`。如后续界面继续变化，建议同步更新本目录对应页面与 README 的状态清单。*
