/**
 * Second-look capture for suspicious or failed screenshots.
 *   NODE_PATH=$(npm root -g) node shoot_extra.cjs extra.json raw2 state2.json [--conc 6]
 * extra.json: [{ "id": "0001", "url": "https://lusion.co/", "wait": 9000 }]
 * Waits longer (networkidle + wait ms), tolerates text-less pages (canvas sites), takes the shot anyway.
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const [tasksPath, outDir, statePath] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const concIdx = process.argv.indexOf("--conc");
const CONC = concIdx > -1 ? Number(process.argv[concIdx + 1]) : 6;
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const BLOCKED_HOSTS = ["doubleclick.net", "googlesyndication.com", "googletagmanager.com", "google-analytics.com", "facebook.net", "hotjar.com", "taboola.com", "outbrain.com", "criteo.com"];
const HIDE_CSS = `#onetrust-consent-sdk,#CybotCookiebotDialog,#didomi-popup,.cookie-banner,.cookie-banner,.cookie-consent,.cookieConsent,#cookie-banner,#cookie-bar,.cmplz-cookiebanner,.iubenda-cs-container,#hs-eu-cookie-confirmation,[id^="sp_message"]{display:none!important}`;
const CHALLENGE = /just a moment|attention required|access blocked|access denied|checking your browser|verify you are human|请稍候|正在检查|security check|momentarily|人机验证|验证您是人类/i;
const ERROR_PAGE = /无法访问此网站|this site can.?t be reached|err_connection|err_name_not_resolved|err_timed_out|dns_probe/i;
const EXTRA_JS = `(() => {
  const BANNER = /cookie|consent|gdpr|隐私|接受|同意|订阅|newsletter|subscribe|通知/i;
  for (const el of Array.from(document.querySelectorAll('body *'))) {
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 200 || r.height < 30 || r.height > innerHeight * 0.5) continue;
    const t = (el.innerText || '').trim();
    if (t && t.length < 600 && BANNER.test(t) && !el.querySelector('main, article, nav')) {
      if (r.bottom > innerHeight - 6 || r.top < 6) el.style.setProperty('display', 'none', 'important');
    }
  }
  document.documentElement.style.setProperty('overflow', '', 'important');
})()`;

fs.mkdirSync(outDir, { recursive: true });
const tasks = JSON.parse(fs.readFileSync(tasksPath, "utf8"));
let state = {};
try { state = JSON.parse(fs.readFileSync(statePath, "utf8")); } catch { state = {}; }
const queue = tasks.filter((t) => !state[t.id]);
console.log(`extra captures: ${queue.length} (of ${tasks.length}) concurrency ${CONC}`);
let idx = 0, done = 0;
const save = () => fs.writeFileSync(statePath, JSON.stringify(state, null, 1));

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true, ignoreDefaultArgs: ["--enable-automation"], args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable,HttpsFirstModeV2"] });
  const run = async (task) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, userAgent: UA, ignoreHTTPSErrors: true, locale: "zh-CN", extraHTTPHeaders: { "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8" } });
    const page = await ctx.newPage();
    const res = { id: task.id, url: task.url, status: "error", title: "", head: "", finalUrl: "", error: "", file: "" };
    try {
      ctx.on("page", (p) => { if (p !== page) p.close().catch(() => {}); });
      await page.route("**/*", (route) => {
        const req = route.request();
        try {
          if (req.resourceType() === "media") return route.abort();
          const host = new URL(req.url()).host;
          if (BLOCKED_HOSTS.some((b) => host.endsWith(b))) return route.abort();
        } catch {}
        return route.continue();
      });
      try { await page.goto(task.url, { waitUntil: "domcontentloaded", timeout: 40000 }); } catch (e) { res.error = String(e.message || e).split("\n")[0].slice(0, 120); }
      await page.waitForLoadState("load", { timeout: 10000 }).catch(() => {});
      await page.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
      await page.waitForTimeout(task.wait || 6000);
      const peek = () => page.evaluate(() => ({ title: (document.title || "").trim(), head: ((document.body && document.body.innerText) || "").replace(/\s+/g, " ").trim().slice(0, 600) })).catch(() => ({ title: "", head: "" }));
      let seen = await peek();
      for (let i = 0; i < 2 && CHALLENGE.test(seen.title + " " + seen.head); i++) {
        await page.waitForTimeout(6000);
        seen = await peek();
      }
      if (ERROR_PAGE.test(seen.head)) throw new Error("browser error page: " + seen.head.slice(0, 50));
      await page.keyboard.press("Escape").catch(() => {});
      await page.addStyleTag({ content: HIDE_CSS }).catch(() => {});
      await page.evaluate(EXTRA_JS).catch(() => {});
      await page.waitForTimeout(1200);
      if (CHALLENGE.test(seen.title + " " + seen.head)) { res.status = "blocked"; res.title = seen.title; res.head = seen.head; throw new Error("challenge: " + seen.title); }
      const file = task.id + ".jpg";
      await page.screenshot({ path: path.join(outDir, file), type: "jpeg", quality: 90 });
      res.file = file; res.status = "ok"; res.title = seen.title; res.head = seen.head;
      res.finalUrl = page.url();
    } catch (e) {
      res.error = res.error || String(e.message || e).split("\n")[0].slice(0, 140);
    } finally {
      await ctx.close().catch(() => {});
    }
    return res;
  };
  const worker = async () => {
    while (idx < queue.length) {
      const task = queue[idx++];
      let res;
      try { res = await run(task); } catch (e) { res = { id: task.id, url: task.url, status: "error", error: String(e).slice(0, 140) }; }
      state[task.id] = res;
      done++;
      process.stdout.write(`[${done}/${queue.length}] ${res.status} ${task.id} ${task.url} ${res.error || ""}\n`);
      if (done % 8 === 0) save();
    }
  };
  await Promise.all(Array.from({ length: CONC }, worker));
  save();
  await browser.close();
  const sum = {};
  for (const v of Object.values(state)) sum[v.status] = (sum[v.status] || 0) + 1;
  console.log("summary:", JSON.stringify(sum));
})();
