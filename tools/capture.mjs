import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const ROOT = path.resolve(import.meta.dirname, "..");
const SHOTS = path.join(ROOT, "docs", "screenshots");
const EVID = path.join(ROOT, "evidence");
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(EVID, { recursive: true });

const BASE = process.env.AUDIT_BASE || "http://localhost:4177/admin/audit";
const events = [];
function rec(name, ok, detail) {
  events.push({ name, ok: !!ok, detail: detail === undefined ? null : detail });
  console.log((ok ? "PASS " : "FAIL ") + name + (detail === undefined ? "" : " " + JSON.stringify(detail)));
}

function resolveChrome() {
  if (process.env.PLAYWRIGHT_CHROMIUM_PATH && fs.existsSync(process.env.PLAYWRIGHT_CHROMIUM_PATH)) return process.env.PLAYWRIGHT_CHROMIUM_PATH;
  const base = path.join(os.homedir(), "AppData", "Local", "ms-playwright");
  for (const dir of fs.readdirSync(base).filter((d) => d.startsWith("chromium"))) {
    for (const sub of ["chrome-win64", "chrome-win"]) {
      const exe = path.join(base, dir, sub, "chrome.exe");
      if (fs.existsSync(exe)) return exe;
    }
  }
  throw new Error("chromium not found under ms-playwright");
}

const browser = await chromium.launch({ executablePath: resolveChrome() });
async function newPage(query = "") {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await page.goto(BASE + query, { waitUntil: "domcontentloaded" });
  return page;
}
async function shot(page, name) {
  await page.screenshot({ path: path.join(SHOTS, name + ".png"), fullPage: false });
  const st = fs.statSync(path.join(SHOTS, name + ".png"));
  rec("shot:" + name, st.size > 20000, { bytes: st.size });
}
async function headers(page) {
  return page.$$eval("[data-testid=audit-table] thead th", (ths) => ths.map((t) => t.innerText.trim()).filter(Boolean));
}

try {
  // ---------- 1. default list ----------
  const p = await newPage();
  await p.waitForSelector("[data-testid=audit-table]", { timeout: 20000 });
  await p.waitForTimeout(700);
  const hs = await headers(p);
  rec("list.headers", hs.length === 6, hs);
  const listCalls = await p.evaluate(() => window.__auditStats().listCalls);
  rec("list.calls", listCalls >= 1, { listCalls });
  const rowCount = await p.$$eval("[data-testid=audit-table] tbody tr", (r) => r.length);
  rec("list.rows", rowCount === 10, { rowCount });
  await shot(p, "au-list");

  // ---------- 2. filter ----------
  const actorBox = p.locator("[data-testid=filter-actor]");
  await actorBox.locator("input").first().click();
  await actorBox.locator("input").first().fill("林一");
  await p.waitForSelector(".t-select-option", { timeout: 8000 });
  await p.locator(".t-select-option", { hasText: "林一舟" }).first().click();
  await p.waitForTimeout(300);
  await p.click("[data-testid=filter-actions] .t-select");
  await p.waitForTimeout(300);
  await p.locator(".t-select-option", { hasText: "授予角色" }).first().click();
  await p.keyboard.press("Escape");
  await p.fill("[data-testid=filter-target] input", "user:u-1042");
  await p.click("[data-testid=filter-sensitivity-high]");
  await p.click("[data-testid=filter-apply]");
  await p.waitForTimeout(1200);
  const q = await p.evaluate(() => window.__auditStats().lastQuery);
  const url = new URL(p.url());
  rec("filter.lastQuery.actor", q && q.actorId === "u-01", q && q.actorId);
  rec("filter.lastQuery.actions", q && q.actionTypes.length === 1 && q.actionTypes[0] === "iam.role.grant", q && q.actionTypes);
  rec("filter.lastQuery.target", q && q.target === "user:u-1042", q && q.target);
  rec("filter.lastQuery.sensitivity", q && q.sensitivity === "high", q && q.sensitivity);
  rec("filter.url", url.searchParams.get("actor") === "u-01" && url.searchParams.get("sensitivity") === "high", url.search);
  const filteredRows = await p.$$eval("[data-testid=audit-table] tbody tr", (r) => r.map((x) => x.innerText.replace(/\s+/g, " ")));
  rec("filter.rows", filteredRows.length >= 1 && filteredRows.every((t) => t.indexOf("林一舟") >= 0 && t.indexOf("授予角色") >= 0 && t.indexOf("高") >= 0), { count: filteredRows.length, first: filteredRows[0] });
  await shot(p, "au-filter");

  // ---------- 3. expand diff ----------
  await p.click("[data-testid=audit-table] tbody tr:first-child td:first-child");
  await p.waitForSelector("[data-testid=diff-panel]", { timeout: 10000 });
  await p.waitForTimeout(800);
  const diffText = await p.evaluate(() => document.querySelector("[data-testid=diff-panel]").innerText.slice(0, 300));
  const detail1 = await p.evaluate(() => window.__auditStats().detailCalls);
  rec("expand.detailCalls", detail1 === 1, { detailCalls: detail1 });
  rec("expand.diffText", /变更/.test(diffText), diffText.replace(/\s+/g, " ").slice(0, 120));
  await shot(p, "au-expand");
  await p.click(".t-table tbody tr:first-child td:first-child");
  await p.waitForTimeout(400);
  await p.click(".t-table tbody tr:first-child td:first-child");
  await p.waitForSelector("[data-testid=diff-panel]", { timeout: 10000 });
  await p.waitForTimeout(500);
  const detail2 = await p.evaluate(() => window.__auditStats().detailCalls);
  rec("expand.cache", detail2 === 1, { detailCallsAfterReexpand: detail2 });

  // ---------- 4. export drawer ----------
  await p.click("[data-testid=export-open]");
  await p.waitForSelector("[data-testid=export-drawer]", { timeout: 8000 });
  const disabledEmpty = await p.getAttribute("[data-testid=export-submit]", "disabled");
  rec("export.disabledWhenEmpty", disabledEmpty !== null, { disabled: disabledEmpty });
  await p.fill("[data-testid=export-reason]", "季度合规抽查，需要核对高敏操作的完整明细。");
  await p.waitForTimeout(300);
  const disabledFilled = await p.getAttribute("[data-testid=export-submit]", "disabled");
  rec("export.enabledWhenFilled", disabledFilled === null, { disabled: disabledFilled });
  await shot(p, "au-export");
  const before = await p.evaluate(() => window.__auditStats().exportPosts);
  await p.click("[data-testid=export-submit]");
  await p.waitForTimeout(1500);
  const after = await p.evaluate(() => window.__auditStats().exportPosts);
  const drawerClosed = await p.evaluate(() => { const el = document.querySelector("[data-testid=export-drawer]"); if (!el) return true; const cs = getComputedStyle(el); return cs.visibility === "hidden" || cs.display === "none" || el.getBoundingClientRect().width === 0; });
  rec("export.submitted", after === before + 1 && drawerClosed, { before, after, drawerClosed });
  const approvalRow = await p.evaluate(() => {
    const tr = document.querySelector("[data-testid=approval-section] .t-table tbody tr");
    return tr ? tr.innerText.replace(/\n/g, " | ") : "";
  });
  rec("export.approvalRow", /待审批/.test(approvalRow), approvalRow.slice(0, 120));

  // ---------- 5. duplicate -> 409 ----------
  await p.click("[data-testid=export-open]");
  await p.waitForSelector("[data-testid=export-drawer]", { timeout: 8000 });
  await p.fill("[data-testid=export-reason]", "再次申请同一范围的导出记录，用于验证重复拦截。");
  await p.click("[data-testid=export-submit]");
  await p.waitForSelector("[data-testid=export-error]", { timeout: 8000 });
  const errText = await p.evaluate(() => document.querySelector("[data-testid=export-error]").innerText);
  rec("export.duplicate409", /已有一条待审批/.test(errText), errText);
  await p.keyboard.press("Escape");
  await p.waitForTimeout(400);
  await p.close();

  // ---------- 6. integrity anomaly ----------
  const pi = await newPage("?integrity=anomaly");
  await pi.waitForSelector("[data-testid=integrity-status]", { timeout: 20000 });
  await pi.waitForTimeout(600);
  const integ = await pi.evaluate(() => document.querySelector("[data-testid=integrity-status]").innerText.trim());
  rec("integrity.anomaly", integ === "异常", integ);
  await shot(pi, "au-integrity");
  await pi.close();

  // ---------- 7. empty ----------
  const pe = await newPage("?state=empty");
  await pe.waitForSelector("[data-testid=table-empty]", { timeout: 20000 });
  await pe.waitForTimeout(500);
  const emptyText = await pe.evaluate(() => document.querySelector("[data-testid=table-empty]").innerText.replace(/\s+/g, " ").slice(0, 120));
  rec("state.empty", /没有符合条件的审计记录/.test(emptyText), emptyText);
  await shot(pe, "au-empty");
  await pe.close();

  // ---------- 8. loading ----------
  const pl = await newPage("?state=loading");
  await pl.waitForSelector("[data-testid=table-skeleton]", { timeout: 20000 });
  await pl.waitForTimeout(600);
  const skel = await pl.evaluate(() => document.querySelector("[data-testid=table-skeleton]").innerText.replace(/\s+/g, " ").slice(0, 80));
  rec("state.loading", /正在加载审计记录/.test(skel), skel);
  await shot(pl, "au-loading");
  await pl.close();

  // ---------- 9. error + retry ----------
  const px = await newPage("?state=error");
  await px.waitForSelector("[data-testid=table-error]", { timeout: 20000 });
  await px.waitForTimeout(500);
  const errState = await px.evaluate(() => document.querySelector("[data-testid=table-error]").innerText.replace(/\s+/g, " ").slice(0, 160));
  rec("state.error", /加载失败/.test(errState), errState);
  await shot(px, "au-error");
  await px.click("[data-testid=retry-button]");
  await px.waitForSelector("[data-testid=audit-table]", { timeout: 20000 });
  await px.waitForTimeout(600);
  const retryRows = await px.$$eval("[data-testid=audit-table] tbody tr", (r) => r.length);
  rec("state.errorRetry", retryRows > 0, { retryRows });
  await px.close();

  // ---------- 10. forbidden ----------
  const pf = await newPage("?role=viewer");
  await pf.waitForSelector("[data-testid=forbidden-page]", { timeout: 20000 });
  await pf.waitForTimeout(500);
  const code = await pf.evaluate(() => document.querySelector("[data-testid=forbidden-code]").innerText.trim());
  const listCallsViewer = await pf.evaluate(() => window.__auditStats().listCalls);
  rec("forbidden.code", code === "403", code);
  rec("forbidden.noListRequest", listCallsViewer === 0, { listCalls: listCallsViewer });
  await shot(pf, "au-forbidden");
  await pf.close();
} catch (e) {
  rec("fatal", false, String(e && e.message || e));
} finally {
  await browser.close();
}

const summary = {
  generatedAt: new Date().toISOString(),
  base: BASE,
  total: events.length,
  passed: events.filter((e) => e.ok).length,
  failed: events.filter((e) => !e.ok).length,
  events,
};
fs.writeFileSync(path.join(EVID, "ac-events.json"), JSON.stringify(summary, null, 2));
const lines = events.map((e) => (e.ok ? "PASS" : "FAIL") + "\t" + e.name + "\t" + JSON.stringify(e.detail));
lines.push("SUMMARY\t" + summary.passed + "/" + summary.total + " passed\t" + summary.generatedAt);
fs.writeFileSync(path.join(EVID, "ac-states.log"), lines.join("\n") + "\n");
console.log("SUMMARY " + summary.passed + "/" + summary.total);
process.exit(summary.failed === 0 ? 0 : 1);