import { NextResponse } from "next/server";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { assertPublicUrl } from "../../../lib/url-safety";

// Playwright needs the Node.js runtime to start a browser process.
export const runtime = "nodejs";
export const maxDuration = 120;

function wcagCriteria(tags) {
  // axe tags such as wcag143 represent WCAG success criterion 1.4.3.
  return [...new Set(tags.map((tag) => {
    const match = /^wcag(\d)(\d)(\d+)$/.exec(tag);
    return match ? `${match[1]}.${match[2]}.${Number(match[3])}` : null;
  }).filter(Boolean))];
}

function flattenRules(rules) {
  return rules.flatMap((rule) => rule.nodes.map((node) => ({
    ruleId: rule.id,
    title: rule.help,
    description: rule.description,
    wcag: wcagCriteria(rule.tags),
    severity: ({ critical: "Critical", serious: "Serious", moderate: "Moderate", minor: "Minor" })[node.impact || rule.impact] || "Moderate",
    selector: node.target?.join(", ") || "Not available",
    html: node.html || "",
    evidence: node.failureSummary || "Review the affected element and the rule guidance.",
    helpUrl: rule.helpUrl,
  })));
}

async function openBrowser() {
  // Prefer Playwright's Chromium. A locally installed Chrome or Edge also works.
  for (const options of [{}, { channel: "chrome" }, { channel: "msedge" }]) {
    try { return await chromium.launch({ headless: true, ...options }); } catch { /* Try the next browser. */ }
  }
  throw new Error("No compatible browser found. Run: npx playwright install chromium");
}

export async function POST(request) {
  let browser;
  try {
    let body;
    try { body = await request.json(); } catch { throw new Error("The scan request must contain a URL."); }
    const url = await assertPublicUrl(body?.url);
    browser = await openBrowser();
    // axe-core needs an explicit browser context to inspect page frames.
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
    const page = await context.newPage();

    // Browser pages may redirect or load other URLs, so validate every request.
    // Caching avoids repeating DNS lookups for every image or stylesheet.
    const checkedOrigins = new Map();
    await page.route("**/*", async (route) => {
      try {
        const requested = new URL(route.request().url());
        if (!["http:", "https:"].includes(requested.protocol)) return await route.abort();
        if (!checkedOrigins.has(requested.origin)) checkedOrigins.set(requested.origin, assertPublicUrl(requested.origin));
        await checkedOrigins.get(requested.origin);
        await route.continue();
      } catch {
        await route.abort();
      }
    });

    const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    if (response && !response.ok()) throw new Error(`The website returned HTTP ${response.status()}.`);
    // Some sites maintain long-running connections; scanning can continue after this wait.
    await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
    const results = await new AxeBuilder({ page }).analyze();
    const findings = flattenRules(results.violations);
    const incomplete = flattenRules(results.incomplete);
    const count = (severity) => findings.filter((item) => item.severity === severity).length;
    return NextResponse.json({
      ok: true,
      url: page.url(),
      scannedAt: new Date().toISOString(),
      summary: {
        total: findings.length,
        critical: count("Critical"), serious: count("Serious"),
        moderate: count("Moderate"), minor: count("Minor"),
        needsReview: incomplete.length,
      },
      findings,
      incomplete,
    });
  } catch (error) {
    const message = error.message?.includes("net::ERR_")
      ? "The page could not be reached. Check the URL and try again."
      : error.message?.includes("Timeout")
        ? "The page took too long to load. Try another URL."
        : error.message || "The scan could not be completed.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  } finally {
    if (browser) await browser.close();
  }
}
