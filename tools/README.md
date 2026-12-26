# tools — 截图流水线

2026-12-26 抓取 1000 个网站首页截图时用到的脚本，留在这里方便复现或补拍。需要本机 Chrome、Playwright（`npm i -g playwright` 后用 `NODE_PATH=$(npm root -g)` 运行）和 Pillow。

| 脚本 | 作用 |
| --- | --- |
| `shoot.cjs` | 第一轮抓取：`node tools/shoot.cjs sites.json raw state.json --conc 8`。`sites.json` 形如 `[{"id":"0001","网址":"https://lusion.co/"}, …]`；每站截 1280×800 首屏 JPEG 到 `raw/<id>.jpg`，结果增量写入 `state.json`（`ok` / `error` / `blocked`、标题、描述、首屏文字、最终地址），可反复运行，只补没成功的站。会点掉 cookie / 订阅弹层，等入场动画后再截。 |
| `shoot_extra.cjs` | 第二轮补拍：`node tools/shoot_extra.cjs extra.json raw2 state2.json --conc 6`。对失败或可疑的站加大等待（`networkidle` 后再等 6–11 秒），放宽「页面必须有文字」的限制，适配 canvas / WebGL 站；遇到人机验证页会标 `blocked`。 |
| `analyze.py` | 图像体检：`python3 -I analyze.py` 读取 `raw/`，把「几乎纯色 / 内容极少」的截图（多是预加载画面或空页）写进 `suspicious.json`，并在 `sheets/` 生成联络表拼图便于人工复查。 |
| `select_extra.py` | 依据 `state.json`（错误页、人机验证、404、维护页、只有「Loading」）、`suspicious.json` 与首次补拍记录，生成第二轮任务 `extra.json`。 |
| `merge_extra.py` | 把 `raw2/` 的结果合并回 `raw/`：主截图是错误页的用补拍替换；主截图是预加载画面的，只有新图内容明显更多才替换；补拍也失败的坏图直接删掉，网站改显示占位卡。 |

截图转 WebP（`public/thumbs/<id>.webp` 800×500、`public/thumbs/s/<id>.webp` 400×250）、没有 Demo 的 GitHub 仓库的 OG 卡片（`public/og/<id>.webp` 800×400）以及 `data/sites.json` 的生成在仓库外的构建工作区完成，产物已随仓库提交，无需在本地重跑。

补拍单个网站时，手工往 `extra.json` 里加一条 `{"id":"0001","url":"https://lusion.co/","wait":9000}`，删掉 `state2.json` 里对应的键，然后重跑 `shoot_extra.cjs`、`merge_extra.py` 即可。
