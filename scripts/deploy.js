#!/usr/bin/env node
'use strict';

/**
 * 部署脚本：生成带子目录索引的静态站点到 dist/。
 *
 * 用法：
 *   npm run deploy
 *   node scripts/deploy.js
 *
 * 输出结构：
 *   dist/
 *     index.html                    可点击的子目录列表页（自动生成）
 *     favicon.png                   站点图标（来自 assets/app-icon.png）
 *     oms-client-redesign/          客户端界面设计稿站：index.html（总览）、login.html、exam.html 等
 *                                   7 个页面 + 样式、脚本、assets/ 与字体文件
 *     oms-dashboard/                监考考试概览：index.html + styles.css + app.js + assets/...
 *     oms-exam-redesign/            单场考试工作台：Vite 构建产物（index.html + assets/...）
 *
 * 工作方式：
 *   1. 对声明了 buildScript 的设计，先用 `npm run <buildScript>` 构建（构建产物留在设计目录内）；
 *   2. 清空 dist/（避免残留上一次部署的旧文件）；
 *   3. 把每个设计复制到 dist/<slug>/：
 *      - 静态设计：入口文件与 sourceDir（可选，项目根下的设计目录）一起决定源文件；
 *      - 从 HTML 的 src / href 与 CSS 的 url() / @import 中解析相对路径，
 *        把引用到的资源（图片、字体等）按原目录结构一并复制；
 *      - 构建型设计：声明 outputDir 时，把 sourceDir/outputDir（如 dist/）整目录复制；
 *      - 字体许可证随字体一起分发；
 *      - 引用了不存在的本地资源时直接报错，避免部署出坏链页面；
 *   4. 扫描 dist/ 下包含 index.html 的子目录，生成根目录列表页。
 *
 * 新增设计时在 DESIGNS 中追加一项；页面新增的图片 / 字体只要被 HTML 或 CSS
 * 引用就会自动收集，无需修改本脚本。
 */

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

/** 站点根目录列表页的标题与说明。 */
const SITE = {
  title: 'OMS 界面设计原型',
  eyebrow: 'OMS · 设计原型',
  heading: '设计原型目录',
  lede: '以下子目录包含可预览的设计原型，点击进入。',
};

/** 站点根目录图标，复制为 dist/favicon.png 供列表页使用。 */
const SITE_ICON = 'assets/app-icon.png';

/** 需要部署的设计原型。slug 即 dist/ 下的子目录名。 */
const DESIGNS = [
  {
    slug: 'oms-client-redesign',
    title: 'OMS 考试客户端 · 界面设计',
    /** 设计稿站位于独立目录：总览页与全部页面入口，样式、脚本与图片由引用关系自动收集。 */
    sourceDir: 'oms-client-redesign',
    entryFiles: [
      'index.html',
      'login.html',
      'exam.html',
      'photo-capture.html',
      'end-confirm.html',
      'message-dialogs.html',
      'webview-popup.html',
    ],
    /** 页面与样式未直接引用、但需要随设计稿一起分发的文件：说明、字体原文件与许可证。 */
    extraFiles: [
      'README.md',
      'assets/fonts/inter-latin-variable.woff2',
      'assets/fonts/Inter-LICENSE.txt',
    ],
  },
  {
    slug: 'oms-dashboard',
    title: 'OMS 监考 · 考试概览',
    /** 入口与资源位于独立设计目录，部署时保持目录内相对路径。 */
    sourceDir: 'oms-dashboard',
    entryFiles: ['index.html', 'styles.css', 'app.js'],
    extraFiles: ['assets/fonts/Inter-LICENSE.txt'],
  },
  {
    slug: 'oms-exam-redesign',
    title: 'OMS 监考 · 单场考试工作台交互重构',
    /** 独立 Vite 原型：先构建，再把构建产物整目录发布。 */
    sourceDir: 'oms-exam-redesign',
    buildScript: 'build',
    outputDir: 'dist',
  },
];

/** 外链、协议相对地址、data: 等内联资源与页内锚点都不需要复制。 */
const EXTERNAL_REF = /^(?:[a-zA-Z][a-zA-Z\d+.-]*:|\/\/|#)/;

function fail(message) {
  console.error(`\n部署失败：${message}\n`);
  process.exit(1);
}

function toKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function stripQueryAndHash(ref) {
  return ref.trim().split(/[?#]/, 1)[0];
}

function isLocalFile(relativePath) {
  const absolute = path.join(ROOT, relativePath);
  return fs.existsSync(absolute) && fs.statSync(absolute).isFile();
}

/** 构建声明了 buildScript 的设计，失败时立即退出。 */
function buildDesign(design) {
  if (!design.buildScript) return;
  if (!design.sourceDir) fail(`${design.slug} 声明了 buildScript，但没有 sourceDir`);

  console.log(`构建 ${design.slug}：npm run ${design.buildScript} --workspace ${design.sourceDir}`);
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const result = spawnSync(npm, ['run', design.buildScript, '--workspace', design.sourceDir], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  if (result.error) fail(`${design.slug} 构建无法启动：${result.error.message}`);
  if (result.status !== 0) {
    fail(`${design.slug} 构建失败：npm run ${design.buildScript} 退出码 ${result.status}`);
  }
}

/** 列出某个 HTML / CSS 文件引用的本地路径（已去掉 query / hash）。 */
function referencedFiles(relativePath) {
  const refs = new Set();
  const ext = path.extname(relativePath).toLowerCase();
  if (ext !== '.html' && ext !== '.htm' && ext !== '.css') return refs;

  const source = fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
  const collect = (pattern) => {
    for (const match of source.matchAll(pattern)) {
      const raw = match.slice(1).find((group) => group !== undefined);
      const ref = stripQueryAndHash(raw);
      if (!ref || EXTERNAL_REF.test(ref)) continue;
      refs.add(ref);
    }
  };

  if (ext === '.css') {
    collect(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^'")\s]+))\s*\)/gi);
    collect(/@import\s+(?:"([^"]*)"|'([^']*)')/gi);
  } else {
    collect(/\b(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi);
  }
  return refs;
}

/** 把引用解析为相对项目根目录的路径。 */
function resolveReference(fromFile, ref, warnings) {
  if (ref.startsWith('/')) {
    warnings.add(
      `${fromFile} 使用了以 / 开头的绝对路径 "${ref}"，在 GitHub Pages 等子路径部署下会失效，建议改为相对路径。`,
    );
    return ref.slice(1);
  }

  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), ref));
  if (resolved === '..' || resolved.startsWith('../') || path.posix.isAbsolute(resolved)) {
    fail(`${fromFile} 引用了项目目录之外的文件 "${ref}"`);
  }
  return resolved;
}

/** 递归列出项目根下某个目录中的全部文件（POSIX 风格相对路径，按名称排序）。 */
function listFilesRecursive(relativeDir) {
  const files = [];
  const walk = (absoluteDir, relativePrefix) => {
    const entries = fs
      .readdirSync(absoluteDir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name, 'en'));
    for (const entry of entries) {
      const relativePath = relativePrefix ? `${relativePrefix}/${entry.name}` : entry.name;
      const absolutePath = path.join(absoluteDir, entry.name);
      if (entry.isDirectory()) walk(absolutePath, relativePath);
      else if (entry.isFile()) files.push(relativePath);
    }
  };
  walk(path.join(ROOT, relativeDir), '');
  return files;
}

/** 把构建型设计的输出目录整目录复制到 dist/<slug>/，返回 dist 内的相对路径列表。 */
function copyBuiltDesign(design) {
  if (!design.sourceDir) fail(`${design.slug} 使用 outputDir 时必须声明 sourceDir`);

  const outputRelative = `${design.sourceDir}/${design.outputDir}`;
  const outputRoot = path.join(ROOT, outputRelative);
  if (!fs.existsSync(outputRoot) || !fs.statSync(outputRoot).isDirectory()) {
    fail(`缺少构建产物目录：${outputRelative}（请确认构建已成功执行）`);
  }

  const files = listFilesRecursive(outputRelative);
  if (!files.includes('index.html')) {
    fail(`构建产物缺少入口文件：${outputRelative}/index.html`);
  }

  const copied = [];
  for (const file of files) {
    const target = path.join(DIST, design.slug, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(outputRoot, file), target);
    copied.push(`${design.slug}/${file}`);
  }
  return copied;
}

/** 复制某个设计到 dist/<slug>/，返回 dist 内的相对路径列表。 */
function copyDesign(design, warnings) {
  if (design.outputDir) return copyBuiltDesign(design);

  const sourceDir = design.sourceDir ? design.sourceDir.replace(/\/+$/, '') : '';
  const sourcePath = (file) => (sourceDir ? `${sourceDir}/${file}` : file);
  const targetPath = (file) => {
    if (!sourceDir) return file;
    if (!file.startsWith(`${sourceDir}/`)) {
      fail(`${design.slug} 引用了设计目录 ${sourceDir}/ 之外的文件：${file}`);
    }
    return file.slice(sourceDir.length + 1);
  };
  const visited = new Set();
  const copied = [];
  const queue = [
    ...design.entryFiles.map((file) => ({ file: sourcePath(file), from: null })),
    ...design.extraFiles.map((file) => ({ file: sourcePath(file), from: null })),
  ];

  while (queue.length > 0) {
    const { file, from } = queue.shift();
    if (visited.has(file)) continue;
    visited.add(file);

    if (!isLocalFile(file)) {
      fail(from ? `${from} 引用的资源不存在：${file}` : `缺少源文件：${file}`);
    }

    const target = path.join(DIST, design.slug, targetPath(file));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file), target);
    copied.push(`${design.slug}/${targetPath(file)}`);

    for (const ref of referencedFiles(file)) {
      const resolved = resolveReference(file, ref, warnings);
      if (!visited.has(resolved)) queue.push({ file: resolved, from: file });
    }
  }
  return copied;
}

/** 列出 dist/ 顶层包含 index.html 的子目录（即可以点击进入的设计目录）。 */
function listDesignDirectories() {
  const titles = new Map(DESIGNS.map((design) => [design.slug, design.title]));
  return fs
    .readdirSync(DIST, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .filter((entry) => fs.existsSync(path.join(DIST, entry.name, 'index.html')))
    .map((entry) => ({ slug: entry.name, title: titles.get(entry.name) || entry.name }))
    .sort((a, b) => a.slug.localeCompare(b.slug, 'en'));
}

function renderDirectoryIndex(entries) {
  const folderIcon =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>';

  const body =
    entries.length === 0
      ? '<p class="empty">暂时没有可预览的子目录。</p>'
      : `<ul class="directory-list">
${entries
  .map(
    (entry) => `      <li>
        <a class="directory-link" href="${escapeHtml(entry.slug)}/">
          <span class="directory-icon">${folderIcon}</span>
          <span class="directory-text">
            <span class="directory-name">${escapeHtml(entry.slug)}/</span>
            <span class="directory-title">${escapeHtml(entry.title)}</span>
          </span>
          <span class="directory-arrow" aria-hidden="true">→</span>
        </a>
      </li>`,
  )
  .join('\n')}
    </ul>`;

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" href="favicon.png" type="image/png">
  <title>${escapeHtml(SITE.title)}</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f2f8f6;
      --bg-glow: rgba(24, 160, 152, 0.16);
      --card: rgba(255, 255, 255, 0.86);
      --card-hover: #ffffff;
      --border: rgba(60, 60, 67, 0.1);
      --border-hover: rgba(24, 160, 152, 0.45);
      --text: #1d1d1f;
      --text-2: #5f5f64;
      --accent: #0b6f66;
      --accent-soft: rgba(24, 160, 152, 0.12);
      --shadow: 0 1px 2px rgba(16, 24, 40, 0.04), 0 18px 36px -28px rgba(16, 24, 40, 0.28);
      --focus: rgba(24, 160, 152, 0.35);
    }
    @media (prefers-color-scheme: dark) {
      :root {
        color-scheme: dark;
        --bg: #0f1514;
        --bg-glow: rgba(24, 160, 152, 0.22);
        --card: rgba(28, 34, 33, 0.82);
        --card-hover: #222a28;
        --border: rgba(255, 255, 255, 0.1);
        --border-hover: rgba(70, 200, 188, 0.55);
        --text: #f5f5f7;
        --text-2: #a1a1a6;
        --accent: #5fd3c7;
        --accent-soft: rgba(24, 160, 152, 0.2);
        --shadow: 0 1px 2px rgba(0, 0, 0, 0.3), 0 18px 36px -24px rgba(0, 0, 0, 0.65);
        --focus: rgba(95, 211, 199, 0.4);
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: "Inter", -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue",
        "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif;
      color: var(--text);
      background:
        radial-gradient(1200px 600px at 15% -10%, var(--bg-glow), transparent 60%),
        var(--bg);
      -webkit-font-smoothing: antialiased;
    }
    .page {
      width: min(100% - 40px, 720px);
      margin: 0 auto;
      padding: clamp(48px, 9vh, 104px) 0 64px;
    }
    .eyebrow {
      margin: 0 0 10px;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.12em;
      color: var(--accent);
    }
    h1 {
      margin: 0;
      font-size: clamp(28px, 4.4vw, 38px);
      line-height: 1.2;
      letter-spacing: -0.02em;
    }
    .lede {
      margin: 12px 0 0;
      font-size: 15px;
      line-height: 1.6;
      color: var(--text-2);
    }
    .directory-list {
      list-style: none;
      display: grid;
      gap: 12px;
      margin: 32px 0 0;
      padding: 0;
    }
    .directory-link {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 18px 20px;
      border: 1px solid var(--border);
      border-radius: 14px;
      background: var(--card);
      box-shadow: var(--shadow);
      color: inherit;
      text-decoration: none;
      transition: border-color 0.18s ease, background-color 0.18s ease, transform 0.18s ease;
    }
    .directory-link:hover {
      border-color: var(--border-hover);
      background: var(--card-hover);
      transform: translateY(-1px);
    }
    .directory-link:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
    .directory-icon {
      flex: none;
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: var(--accent-soft);
      color: var(--accent);
    }
    .directory-text {
      display: grid;
      gap: 3px;
      min-width: 0;
    }
    .directory-name {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 15px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .directory-title {
      font-size: 13px;
      color: var(--text-2);
    }
    .directory-arrow {
      margin-left: auto;
      color: var(--accent);
      font-size: 18px;
      transition: transform 0.18s ease;
    }
    .directory-link:hover .directory-arrow { transform: translateX(3px); }
    .empty {
      margin: 32px 0 0;
      color: var(--text-2);
    }
    footer {
      margin-top: 40px;
      font-size: 12px;
      color: var(--text-2);
    }
    @media (prefers-reduced-motion: reduce) {
      .directory-link, .directory-arrow { transition: none; }
      .directory-link:hover, .directory-link:hover .directory-arrow { transform: none; }
    }
  </style>
</head>
<body>
  <main class="page">
    <header>
      <p class="eyebrow">${escapeHtml(SITE.eyebrow)}</p>
      <h1>${escapeHtml(SITE.heading)}</h1>
      <p class="lede">${escapeHtml(SITE.lede)}</p>
    </header>
    ${body}
    <footer>由部署脚本自动生成 · 共 ${entries.length} 个子目录</footer>
  </main>
</body>
</html>
`;
}

function deploy() {
  if (DIST !== path.join(ROOT, 'dist')) {
    fail(`不安全的输出目录：${DIST}`);
  }
  for (const design of DESIGNS) {
    if (!/^[a-z0-9][a-z0-9_-]*$/i.test(design.slug)) {
      fail(`子目录名不合法：${design.slug}`);
    }
    if (design.sourceDir && !/^[a-z0-9][a-z0-9_-]*$/i.test(design.sourceDir)) {
      fail(`设计目录名不合法：${design.sourceDir}`);
    }
    if (design.outputDir && !/^[a-z0-9][a-z0-9_-]*$/i.test(design.outputDir)) {
      fail(`构建输出目录名不合法：${design.outputDir}`);
    }
    if (design.buildScript && !design.sourceDir) {
      fail(`${design.slug} 声明了 buildScript，但没有 sourceDir`);
    }
    if (design.outputDir && !design.sourceDir) {
      fail(`${design.slug} 使用 outputDir 时必须声明 sourceDir`);
    }
  }

  for (const design of DESIGNS) buildDesign(design);

  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  const warnings = new Set();
  const copied = DESIGNS.flatMap((design) => copyDesign(design, warnings));

  if (!isLocalFile(SITE_ICON)) fail(`缺少站点图标：${SITE_ICON}`);
  fs.copyFileSync(path.join(ROOT, SITE_ICON), path.join(DIST, 'favicon.png'));

  const entries = listDesignDirectories();
  fs.writeFileSync(path.join(DIST, 'index.html'), renderDirectoryIndex(entries));

  const rows = ['index.html', 'favicon.png', ...copied]
    .sort()
    .map((file) => ({ file, size: fs.statSync(path.join(DIST, file)).size }));
  const nameWidth = Math.max(...rows.map((row) => row.file.length));
  const total = rows.reduce((sum, row) => sum + row.size, 0);

  console.log(`已生成 dist/（${rows.length} 个文件，共 ${toKB(total)}）：`);
  for (const row of rows) {
    console.log(`  ${row.file.padEnd(nameWidth)}  ${toKB(row.size)}`);
  }
  console.log(
    `子目录列表页：dist/index.html → ${
      entries.length > 0 ? entries.map((entry) => `${entry.slug}/`).join('、') : '（无）'
    }`,
  );
  for (const warning of warnings) console.warn(`提示：${warning}`);
}

try {
  deploy();
} catch (error) {
  fail(error.message);
}
