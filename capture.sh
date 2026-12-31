#!/usr/bin/env bash
set -uo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
mkdir -p "$CAPTURE_DIR"

/usr/bin/time -p node - "$CAPTURE_URL" "$CAPTURE_DIR" <<'NODE'
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const url = process.argv[2];
const output = process.argv[3];
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
let browser;

try {
  const require = createRequire(join(runtime, 'package.json'));
  const { chromium } = require('playwright');
  const configPath = join(runtime, 'linux.json');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  if (process.platform === 'linux') {
    process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim();
  }

  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 });

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);

    const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch(error => {
      if (/net::|Navigation|Timeout|ERR_|ECONN/i.test(error.message)) {
        throw Object.assign(error, { exitCode: 75 });
      }
      throw error;
    });

    if (!response?.ok()) {
      const code = response?.status() || 0;
      throw Object.assign(new Error(`HTTP ${code} loading ${url}`), {
        exitCode: [408, 429, 500, 502, 503, 504].includes(code) ? 75 : 1
      });
    }

    await page.locator('body').waitFor({ state: 'visible', timeout: 30000 });
    await page.waitForTimeout(2500);

    const rendered = await page.evaluate(() => ({
      title: document.title,
      bodyText: document.body?.innerText?.trim().length || 0,
      canvas: document.querySelectorAll('canvas').length
    }));
    if (!rendered.title || !rendered.bodyText) {
      throw new Error(`Rendering defect: screenshot page has no title/content (canvas=${rendered.canvas})`);
    }

    await page.screenshot({ path: join(output, `final-${name}.png`), fullPage: true, timeout: 30000 });
    await context.close();
  }
} catch (error) {
  console.error(error.message || error);
  process.exitCode = error.exitCode || (error.name === 'TimeoutError' ? 75 : 1);
} finally {
  if (browser) {
    await browser.close().catch(error => {
      console.error(`Browser close failed: ${error.message}`);
      process.exitCode ||= 75;
    });
  }
}
NODE

status=$?
exit "$status"
