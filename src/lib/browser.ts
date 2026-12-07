import type { Browser } from 'playwright-core';

let browserPromise: Promise<Browser> | null = null;

async function launchChromium(): Promise<Browser> {
  const isServerless = Boolean(
    process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
  );

  if (isServerless) {
    const [{ chromium }, sparticuz] = await Promise.all([
      import('playwright-core'),
      import('@sparticuz/chromium'),
    ]);
    const executablePath = await sparticuz.default.executablePath();
    return chromium.launch({
      args: sparticuz.default.args,
      executablePath,
      headless: true,
    });
  }

  const { chromium } = await import('playwright');
  return chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
}

export async function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
    browserPromise = launchChromium();
  }
  const browser = await browserPromise;
  if (!browser.isConnected()) {
    browserPromise = launchChromium();
    return browserPromise;
  }
  return browser;
}
