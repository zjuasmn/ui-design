# 自动化检查

检查代码位于 `tests/`，不依赖真实服务器；它会启动一个本地静态服务器，用 Chrome 打开原型并执行检查。

```bash
npm install
npm test              # 交互 / 响应式 / 主题与动效 / 无障碍检查
npm run screenshots   # 重新生成 screenshots/ 下的 13 张截图
```

- `tests/verify.js`：55 项自动化检查，覆盖启动加载（`?boot=loading` / `?boot=ready` / 默认自动流程）、结构、外链、一键登录滚动、客户端申请两步流程、响应式、主题色、二维码波纹与 `prefers-reduced-motion`，并用 axe-core 在 18 个界面状态下检查无障碍（期望 0 违规）。
- `tests/screenshots.js`：重新生成 `screenshots/` 下的 13 张截图（含 `00-loading.png`）；会把二维码波纹与加载占位高光暂停在代表性帧，保证静态截图一致。
- `tests/browser.js`：查找本机 Chrome / Chromium。默认依次检查 `CHROME_PATH`、`PUPPETEER_EXECUTABLE_PATH`、系统常见安装路径与 Puppeteer 缓存；找不到时会给出提示。

如果需要手动指定浏览器：

```bash
CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm test
```

运行结果同时写入 `tests/verify-results.json`（本地生成，已在 `.gitignore` 中忽略）。测试在 Node.js 24 下通过：Chrome for Testing 131 与 Google Chrome 159；更新版本的 Chrome 一般也兼容。
