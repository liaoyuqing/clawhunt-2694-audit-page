import { test, expect, type Page } from "@playwright/test";

const ROWS = "[data-testid=audit-table] tbody tr";

async function open(page: Page, query = "") {
  await page.goto("/admin/audit" + query);
  await page.waitForSelector("[data-testid=audit-table]", { timeout: 20_000 });
}

test.describe("审计日志查看页", () => {
  test("列表默认 6 列 10 行，且首屏只发一次列表请求", async ({ page }) => {
    await open(page);
    const heads = await page.$$eval("[data-testid=audit-table] thead th", (ths) => ths.map((t) => t.innerText.trim()).filter(Boolean));
    expect(heads).toEqual(["时间", "操作人", "操作", "对象", "摘要", "敏感级"]);
    await expect(page.locator(ROWS)).toHaveCount(10);
    const stats = await page.evaluate(() => (window as any).__auditStats());
    expect(stats.listCalls).toBe(1);
  });

  test("按操作人/操作类型/对象/敏感级筛选后只剩 1 条，并同步到 URL", async ({ page }) => {
    await open(page);
    const actor = page.locator("[data-testid=filter-actor] input").first();
    await actor.click();
    await actor.fill("林一");
    await page.locator(".t-select-option", { hasText: "林一舟" }).first().click();
    await page.click("[data-testid=filter-actions] .t-select");
    await page.locator(".t-select-option", { hasText: "授予角色" }).first().click();
    await page.keyboard.press("Escape");
    await page.fill("[data-testid=filter-target] input", "user:u-1042");
    await page.click("[data-testid=filter-sensitivity-high]");
    await page.click("[data-testid=filter-apply]");
    await expect(page.locator(ROWS)).toHaveCount(1);
    const row = await page.locator(ROWS).first().innerText();
    expect(row).toContain("林一舟");
    expect(row).toContain("授予角色");
    const url = new URL(page.url());
    expect(url.searchParams.get("actor")).toBe("u-01");
    expect(url.searchParams.get("actions")).toBe("iam.role.grant");
    expect(url.searchParams.get("sensitivity")).toBe("high");
  });

  test("展开行显示变更前后快照，收起再展开命中缓存不重复请求", async ({ page }) => {
    await open(page);
    await page.click(ROWS + ":first-child td:first-child");
    await expect(page.locator("[data-testid=diff-panel]")).toBeVisible();
    await expect(page.locator("[data-testid=diff-panel]")).toContainText("变更摘要");
    await page.click(ROWS + ":first-child td:first-child");
    await page.click(ROWS + ":first-child td:first-child");
    await expect(page.locator("[data-testid=diff-panel]")).toBeVisible();
    const stats = await page.evaluate(() => (window as any).__auditStats());
    expect(stats.detailCalls).toBe(1);
  });

  test("导出申请：理由不足 8 字禁用提交，提交成功后审批列表新增待审批行，重复范围返回 409", async ({ page }) => {
    await open(page);
    await page.click("[data-testid=export-open]");
    const submit = page.locator("[data-testid=export-submit]");
    await expect(submit).toHaveClass(/t-is-disabled/);
    await page.fill("[data-testid=export-reason]", "季度合规抽查，需要核对高敏操作的完整明细。");
    await expect(submit).not.toHaveClass(/t-is-disabled/);
    await submit.click();
    await expect(page.locator("[data-testid=approval-section]")).toContainText("待审批");
    await page.click("[data-testid=export-open]");
    await page.fill("[data-testid=export-reason]", "再次申请同一范围的导出记录，用于验证重复拦截。");
    await page.click("[data-testid=export-submit]");
    await expect(page.locator("[data-testid=export-error]")).toContainText("已有一条待审批");
  });

  test("空态、加载态、错误态三种状态可复现，错误态重试后恢复列表", async ({ page }) => {
    await page.goto("/admin/audit?state=empty");
    await expect(page.locator("[data-testid=table-empty]")).toContainText("没有符合条件的审计记录");
    await page.goto("/admin/audit?state=loading");
    await expect(page.locator("[data-testid=table-skeleton]")).toContainText("正在加载审计记录");
    await page.goto("/admin/audit?state=error");
    await expect(page.locator("[data-testid=table-error]")).toContainText("审计记录加载失败");
    await page.click("[data-testid=retry-button]");
    await expect(page.locator(ROWS).first()).toBeVisible();
  });

  test("无审计权限时显示 403 页，且不发起任何列表请求", async ({ page }) => {
    await page.goto("/admin/audit?role=viewer");
    await expect(page.locator("[data-testid=forbidden-page]")).toBeVisible();
    await expect(page.locator("[data-testid=forbidden-code]")).toHaveText("403");
    await expect(page.locator("[data-testid=audit-table]")).toHaveCount(0);
    const stats = await page.evaluate(() => (window as any).__auditStats());
    expect(stats.listCalls).toBe(0);
  });
});