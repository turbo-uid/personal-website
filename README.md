# personal-website（纯静态个人站）

一个**纯静态**的个人站点示例：暗黑氛围、文字为核心、支持中英文、PC/移动端自适应，适合后续继续扩展与长期维护。

## 功能特性

- **纯静态**：仅使用 `HTML/CSS/JavaScript`（可直接丢到任意静态托管）
- **4 个全屏页面**：竖向滚动 + 右侧圆点指示器（点击可跳转）
- **中英文切换**：左上角语言按钮；文案存放在 `data/*.json`
- **SEO 基础**：`title/description/OG/JSON-LD` + `robots.txt` + `sitemap.xml`
- **移动端适配**：处理了手机浏览器地址栏伸缩导致的 `vh` 问题（使用 `visualViewport` 写入 `--vh`）
- **标签背景云**：每页背景可重复铺满的淡标签（不遮挡主内容）

## 目录结构

```
.
├─ index.html                # 入口页（页面结构、SEO meta、资源版本号）
├─ assets/
│  ├─ css/style.css           # 全站样式（暗黑主题/动效/响应式）
│  └─ js/app.js               # 翻页/圆点/滚动判定/i18n/标签云/移动端 vh 修复
├─ data/
│  ├─ content.zh-CN.json      # 中文文案
│  └─ content.en.json         # 英文文案
├─ images/                    # 图片资源（头像/二维码/图标等）
├─ robots.txt
└─ sitemap.xml
```

## 本地预览

在项目根目录启动一个静态服务器即可：

```bash
python -m http.server 5173
```

浏览器打开：`http://127.0.0.1:5173/`

## 常用修改点

- **修改文案（中英文）**：
  - `data/content.zh-CN.json`
  - `data/content.en.json`
- **修改页面结构/图片**：`index.html`
- **修改样式**：`assets/css/style.css`
- **修改交互逻辑**：`assets/js/app.js`
- **修改每页背景标签**：`index.html` 内每个 `.page-cloud` 的 `data-tags`

## 关于“改了不生效/像是缓存”

项目在 `index.html` 里给 `style.css/app.js` 添加了 `?v=...` 版本号，`app.js` 也会用 `BUILD` 给 `data/*.json` 加版本参数。

当你改了样式/脚本/文案但浏览器仍显示旧效果时：
- 先试 `Ctrl + F5` 强制刷新
- 或把 `index.html` 里的 `?v=...` / `app.js` 里的 `BUILD` 改大一位
