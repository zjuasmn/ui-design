#!/usr/bin/env node
'use strict';

/**
 * 部署脚本：把登录原型 index.html 及其运行所需资源复制到 dist/。
 *
 * 用法：
 *   npm run deploy
 *   node scripts/deploy.js
 *
 * 工作方式：
 *   1. 清空 dist/（避免残留上一次部署的旧文件）；
 *   2. 复制 index.html、styles.css、app.js；
 *   3. 从 HTML 的 src / href 与 CSS 的 url() / @import 中解析相对路径，
 *      把引用到的资源（图片、字体等）按原目录结构一并复制；
 *   4. 字体许可证随字体一起分发；
 *   5. 引用了不存在的本地资源时直接报错，避免部署出坏链页面。
 *
 * 新增入口文件请修改 ENTRY_FILES；页面新增的图片 / 字体只要被 HTML 或 CSS
 * 引用就会自动收集，无需修改本脚本。
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

/** 页面本身，以及它直接引用的样式与脚本。 */
const ENTRY_FILES = ['index.html', 'styles.css', 'app.js'];

/** 页面不直接引用、但需要随资源一起分发的文件（字体许可证）。 */
const EXTRA_FILES = ['assets/fonts/Inter-LICENSE.txt'];

/** 外链、协议相对地址、data: 等内联资源与页内锚点都不需要复制。 */
const EXTERNAL_REF = /^(?:[a-zA-Z][a-zA-Z\d+.-]*:|\/\/|#)/;

function fail(message) {
  console.error(`\n部署失败：${message}\n`);
  process.exit(1);
}

function toKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function stripQueryAndHash(ref) {
  return ref.trim().split(/[?#]/, 1)[0];
}

function isLocalFile(relativePath) {
  const absolute = path.join(ROOT, relativePath);
  return fs.existsSync(absolute) && fs.statSync(absolute).isFile();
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

function deploy() {
  if (DIST !== path.join(ROOT, 'dist')) {
    fail(`不安全的输出目录：${DIST}`);
  }

  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  const queue = [
    ...ENTRY_FILES.map((file) => ({ file, from: null })),
    ...EXTRA_FILES.map((file) => ({ file, from: null })),
  ];
  const visited = new Set();
  const warnings = new Set();
  const copied = [];

  while (queue.length > 0) {
    const { file, from } = queue.shift();
    if (visited.has(file)) continue;
    visited.add(file);

    if (!isLocalFile(file)) {
      fail(from ? `${from} 引用的资源不存在：${file}` : `缺少源文件：${file}`);
    }

    const target = path.join(DIST, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file), target);
    copied.push(file);

    for (const ref of referencedFiles(file)) {
      const resolved = resolveReference(file, ref, warnings);
      if (!visited.has(resolved)) queue.push({ file: resolved, from: file });
    }
  }

  const rows = copied.sort().map((file) => ({
    file,
    size: fs.statSync(path.join(DIST, file)).size,
  }));
  const nameWidth = Math.max(...rows.map((row) => row.file.length));
  const total = rows.reduce((sum, row) => sum + row.size, 0);

  console.log(`已生成 dist/（${rows.length} 个文件，共 ${toKB(total)}）：`);
  for (const row of rows) {
    console.log(`  ${row.file.padEnd(nameWidth)}  ${toKB(row.size)}`);
  }
  for (const warning of warnings) console.warn(`提示：${warning}`);
}

try {
  deploy();
} catch (error) {
  fail(error.message);
}
