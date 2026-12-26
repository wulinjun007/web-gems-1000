# WEB GEMS · 全球精品网站 1000 · 可视化画廊

把 1000 个视觉与动效体验出色的网站，做成一个可以翻、可以搜、可以随手点开的截图画廊。

**线上地址**：<https://wulinjun007.github.io/web-gems-1000/>

设计语言沿用 [linjun-blog](https://github.com/wulinjun007/linjun-blog)：深空黑蓝底、粒子地平线 Hero、发丝线边框、编号元信息、胶囊按钮、可切换的浅色 / 深色主题，以及中英文界面。数据是 1000 条网站记录，每条配一张首页实拍截图、一句中文亮点和所属类别。

## 页面结构

| 区块 | 内容 |
| --- | --- |
| Hero | 粒子地平线 + 会轮换的关键词（动效 / 3D / 交互 / 创意 / 灵感），两个胶囊入口 |
| `#gallery` 画廊 | 1000 张截图卡片。六个类别分段筛选、关键词搜索（⌘K 或 `/`）、按编号 / 星数 / 随机漫游排序、滚动自动加载、点卡片打开预览弹层（← → 切换、Esc 关闭） |
| `#thinking` 收录方法 | 四步：收集候选 → 实测可访问 → 分类定名 → 截图上架，配四个可交互的等距线稿 |
| `#works` 编辑精选 | 三张叠放的大卡片（滚动时像画廊一样叠起来）：Lusion、The Deep Sea、Transformer Explainer |
| `#categories` 六个抽屉 | 六类入口卡片，点击直达画廊对应筛选 |
| 数据概览 | 1000 收录 / 实拍截图数 / 6 个类别 / 220 个 GitHub 开源项目，滚动数字 |
| `#index` 灵感索引站 | 62 个持续更新好作品的画廊、奖项与媒体（不占 1000 个名额） |
| `#about` 关于与反馈 | GitHub Issue / 下载 CSV / 仓库入口 |
| 页脚 | 三组链接、主题与语言切换、巨型描边字标 `WEB GEMS` |

右下角的骰子按钮会从 1000 个网站里随机打开一个预览。

## 数据

| 文件 | 内容 |
| --- | --- |
| `data/sites.json` | 1000 条记录：`n` 编号、`name`、`desc`、`url`、`cat`（A–F）、`shot`（`thumb` / `og` / 空）、`host`，GitHub 条目另有 `repo`、`stars`、`demo` |
| `data/index-sites.json` | 62 个灵感索引站：`name`、`url`、`desc` |
| `public/web-gems-1000.csv` | 同一份名单的表格版（序号、类别、名称、链接、简介、星数、在线 Demo、验证状态），与根目录清单「全球精品网站Top1000」一致 |
| `public/thumbs/0001.webp` … | 网站首页实拍截图 800×500，`public/thumbs/s/` 是同图 400×250 小档 |
| `public/og/0797.webp` … | 没有在线 Demo 的 GitHub 仓库使用仓库的社交卡片图（800×400） |
| `shot: "card"` 的条目 | 被 Cloudflare 人机验证挡住的 neal.fun 实验页（约 40 条）改用其官网的分享卡片图（带标题的官方插画），同样存在 `public/thumbs/` |

类别代码：

| 代码 | 名称 | 条数 |
| --- | --- | --- |
| A | 创意工作室 · 设计师 / 开发者作品集 · 品牌体验 | 340 |
| B | WebGL / WebGPU 实验 · 创意开发者 | 50 |
| C | 有趣的功能型网站 · 网页玩具 · 在线工具 | 190 |
| D | 生成艺术 · 音频可视化 · 数据可视化 | 70 |
| E | AI 精品网页体验 | 130 |
| F | GitHub 开源网页体验（含星数与在线 Demo） | 220 |

## 名单是怎么来的

1. **收集候选**：从 Httpster、One Page Love、Best Website Gallery、Hacker News（Show HN 高票）、Hugging Face Spaces、GitHub 搜索，以及按类别整理的人工精选里汇总约 4,000 个候选。
2. **实测可访问**：每条链接都发一次 HTTP 请求；403 / 429 多为反爬，复检域名首页；404、连接失败、已改行或被停放的域名剔除。
3. **分类定名**：按六类归档，为每条写一句中文亮点（GitHub 条目使用仓库星数与官方主页作为在线 Demo）。
4. **截图上架**：用本机 Chrome（Playwright，`channel: chrome`）逐站打开首页，等待加载与入场动画，点掉 cookie / 订阅弹层，截 1280×800 首屏；裁成 800×500 与 400×250 的 WebP。某些反爬页面（Cloudflare 验证）或连不上的站点没有截图，卡片以占位图显示域名首字母。

名单不追求「官网 = 好」，而是以视觉与动效体验为准：拿过 Awwwards / FWA 等奖项的工作室官网、被画廊收录的创意站点、有巧妙点子和漂亮实现的网页玩具、以及能在线体验的开源作品。

## 本地预览

需要 Node.js 22.18 以上（推荐 24）。在项目根目录执行：

```sh
npm ci
npm run dev
```

打开 [localhost:3000](http://localhost:3000)。构建静态成品并在本地按 GitHub Pages 的子路径方式预览：

```sh
npm run build
npm run preview
# => http://localhost:3000/web-gems-1000/
```

`npm run preview` 读取 `.env.local` 里的 `NEXT_PUBLIC_BASE_PATH`，在 `/web-gems-1000/` 下提供 `out/`。

## 修改内容

| 要改的内容 | 从这里开始 |
| --- | --- |
| 站点名称、GitHub 链接、数据日期 | [`lib/site-config.ts`](lib/site-config.ts) 顶部的 `SITE_CONFIG` |
| 首页文案、六个类别的名称与说明、方法四步、页脚分组、精选三张 | [`lib/site-config.ts`](lib/site-config.ts) |
| 网站数据 | [`data/sites.json`](data/sites.json)（或替换 CSV 后重新生成） |
| 灵感索引站 | [`data/index-sites.json`](data/index-sites.json) |
| 截图 | `public/thumbs/`、`public/thumbs/s/`、`public/og/`，文件名对应 `n` 的四位补零编号 |

## 构建与发布

本项目构建为纯静态网站，`npm run build` 把完整站点输出到 `out/`（含 `.nojekyll`），可部署到 GitHub Pages、Cloudflare Pages、Netlify 或任意静态托管。

**线上地址**：<https://wulinjun007.github.io/web-gems-1000/>。`main` 分支保存源码，静态成品发布在 `gh-pages` 分支，GitHub Pages 从该分支提供站点。发布：

```sh
scripts/publish-gh-pages.sh
```

脚本先执行类型检查与生产构建，再把 `out/` 提交到 `gh-pages` 并推送，一两分钟后线上更新。如果想要「推送即自动部署」，把 [`docs/github-pages-workflow.yml`](docs/github-pages-workflow.yml) 移到 `.github/workflows/pages.yml`（需要具备 `workflow` 权限的 GitHub 令牌）并把仓库 Pages 来源改为 GitHub Actions。

`NEXT_PUBLIC_SITE_URL` 与 `NEXT_PUBLIC_BASE_PATH` 写在 `.env.local`（已在 `.gitignore` 中），`.env.example` 有模板：

```dotenv
NEXT_PUBLIC_SITE_URL=https://wulinjun007.github.io
NEXT_PUBLIC_BASE_PATH=/web-gems-1000
```

## 目录

```
app/                 layout、page、globals.css、icon.svg、robots.ts、sitemap.ts
components/
  SiteShell.tsx      外壳：Header + ScrollIndicator + children + FloatingActions + Footer
  SitePreferences.tsx 主题（系统 / 浅色 / 深色）与语言（CN / EN）上下文
  v2/
    V2HomeView.tsx   首页组装 + Hero + 旋转关键词
    V2HeroCanvas.tsx + HeroFieldScene.tsx + HeroField.css   粒子地平线画布
    V2Gallery.tsx + gallery.css   画廊：筛选 / 搜索 / 排序 / 懒加载 / 预览弹层
    V2PracticeThinking.tsx     收录方法四步
    V2PracticeWorks.tsx        叠放精选卡片
    V2HomeSections.tsx         类别卡片 / 统计 / 索引站 / 关于
    V2Header.tsx / V2Footer.tsx / V2FloatingActions.tsx / V2ScrollIndicator.tsx
    V2Primitives.tsx           滚动显现、分段控件、滚动数字、品牌标记
    v2.css / V2Practice.css / HeroField.css   设计令牌与样式（沿用 linjun-blog）
data/                站点数据与索引站数据
public/              截图、OG 卡片、CSV、.nojekyll
scripts/             serve.mjs（零依赖预览）、publish-gh-pages.sh
tools/               截图流水线：首轮抓取、补拍、体检、合并（见 tools/README.md）
docs/                可选的 GitHub Actions 工作流模板
```

## 说明与限制

- 1000 条链接在 2026-12-26 逐条做过可访问性检测；其中约 90 条对脚本返回 403 / 429（反爬），浏览器可正常打开。
- 截图是自动抓取的首屏（2026-12-26）。抓完做过一次图像体检，对预加载画面、浏览器错误页、人机验证页自动加长等待重拍；补拍仍失败的站不配图（显示为带字母的占位卡）。neal.fun 的子页面被人机验证挡住，改用官方分享卡片图。
- 所有外链直指作品本身，不经过任何跳转。
- 首页分类与导航的「筛选」事件（`gems:filter`）与右下角随机按钮的 `gems:random` 事件通过 `window` 自定义事件通信，方便在页脚或类别卡片里复用。

## 许可

[MIT](LICENSE) · 设计语言与部分组件来自 [linjun-blog](https://github.com/wulinjun007/linjun-blog)（基于 [wekobear/personal-blog-template](https://github.com/wekobear/personal-blog-template)）。依赖保留各自许可。
