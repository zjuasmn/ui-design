# 自动化检查

检查代码位于 `tests/`，不依赖真实服务器；它会启动一个本地静态服务器，用 Chrome 打开原型并执行检查。检查覆盖登录界面（`index.html`）、登录后的考试界面（`exam.html`）与监考端考试概览（`oms-dashboard/index.html`）。

```bash
npm install
npm test              # 运行 verify.js（登录 55 项）+ verify-exam.js（考试 32 项）+ verify-dashboard.js（监考概览 46 项）
npm run test:login    # 只运行登录界面的 55 项检查
npm run test:exam     # 只运行考试界面的 32 项检查
npm run test:dashboard # 只运行监考端考试概览的 46 项检查
npm run screenshots   # 重新生成登录 / 考试 19 张截图 + 监考概览 10 张截图
npm run screenshots:dashboard # 只重新生成 oms-dashboard/screenshots/ 下的 10 张截图
```

- `tests/verify.js`：登录界面的 55 项自动化检查，覆盖启动加载（`?boot=loading` / `?boot=ready` / 默认自动流程）、结构、外链、一键登录滚动、客户端申请两步流程、响应式、主题色、二维码波纹与 `prefers-reduced-motion`，并用 axe-core 在 18 个界面状态下检查无障碍（期望 0 违规）。
- `tests/verify-exam.js`：考试界面的 32 项检查，覆盖结构、单行浏览器工具栏与标题栏考试信息、只读地址、PTA 内嵌页面、常驻且不可收起的摄像头浮窗、右下角客户端二维码悬停与键盘展开、缩放档位与快捷键、刷新演示、结束考试确认框与结束态、深色外观、响应式、1024×768 布局，并用 axe-core 在 7 个考试界面状态下检查无障碍（期望 0 违规）。
- `tests/verify-dashboard.js`：监考端考试概览的 46 项检查，覆盖五个准备步骤的顺序与 tab 键盘操作、Hero 规模数据、四项监考能力、10 个进程的详情弹窗、考生 / 监考双入口、二维码弹窗内容切换、复制成功与失败反馈、深浅色与系统主题、URL 状态、滚动导航、8 档视口布局、减少动态偏好，并用 axe-core 在 6 个界面状态下检查无障碍（期望 0 违规）。它还会验证所有本地图片、图标引用与外链安全属性。
- `tests/screenshots.js`：重新生成 `screenshots/` 下的 19 张截图：登录 13 张（含 `00-loading.png`）+ 考试 6 张（`13-exam-browser.png`、`14-exam-dark.png`、`15-exam-client-qr.png`、`16-exam-end-confirm.png`、`17-exam-ended.png`、`18-exam-1024.png`）。脚本会把登录页二维码波纹与加载占位高光暂停在代表性帧，保证静态截图一致。
- `tests/screenshots-dashboard.js`：在 `oms-dashboard/screenshots/` 下生成 10 张截图（浅色首屏与完整长页、深色、准备步骤、进程详情、入口二维码、1024、768、移动端浅色与深色）。脚本会暂停实时状态点脉冲、临时收起截图用的滚动条槽，保证输出尺寸与视口一致。
- `tests/browser.js`：查找本机 Chrome / Chromium。默认依次检查 `CHROME_PATH`、`PUPPETEER_EXECUTABLE_PATH`、系统常见安装路径与 Puppeteer 缓存；找不到时会给出提示。

如果需要手动指定浏览器：

```bash
CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm test
```

运行结果分别写入 `tests/verify-results.json`、`tests/verify-exam-results.json` 与 `tests/verify-dashboard-results.json`（本地生成，均在 `.gitignore` 中忽略）。测试在 Node.js 24 下曾通过（Chrome for Testing 131 与 Google Chrome 159）；考试界面与监考概览检查在 Node.js 26.12.1 + Google Chrome 144.0.7559.59（Linux headless）下通过，更新版本的 Chrome 一般也兼容。

> 无头环境提示：这些检查脚本在 Chrome 启动参数中加入 `--disable-gpu`。在部分无 GPU 的 headless 环境中，不加此参数会导致合成帧不驱动 `requestAnimationFrame`，使 Puppeteer 的 rAF 轮询等待超时；页面功能本身不受影响。
