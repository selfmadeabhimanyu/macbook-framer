import { NextRequest, NextResponse } from 'next/server';
import { getBrowser } from '@/lib/browser';

const SAFARI_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function extractMeta(html: string): { title: string; description: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const ogTitleMatch = html.match(
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i
  );
  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);

  const rawTitle = ogTitleMatch?.[1] || titleMatch?.[1] || '';
  const rawDesc = descMatch?.[1] || '';

  return {
    title: decodeEntities(rawTitle).slice(0, 90),
    description: decodeEntities(rawDesc).slice(0, 160),
  };
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get('url');
  if (!rawUrl) {
    return NextResponse.json({ error: 'Missing url' }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return NextResponse.json({ error: 'Invalid protocol' }, { status: 400 });
  }

  try {
    const res = await fetch(parsed.toString(), {
      headers: { 'User-Agent': SAFARI_UA },
      redirect: 'follow',
      cache: 'no-store',
    });
    const html = await res.text();
    return NextResponse.json(extractMeta(html));
  } catch {
    try {
      const browser = await getBrowser();
      const context = await browser.newContext({ userAgent: SAFARI_UA });
      const page = await context.newPage();
      await page.goto(parsed.toString(), { waitUntil: 'domcontentloaded', timeout: 12000 });
      const title = await page.title();
      const description = await page
        .$eval('meta[name="description"], meta[property="og:description"]', (el) =>
          el.getAttribute('content') || ''
        )
        .catch(() => '');
      await context.close();
      return NextResponse.json({
        title: title.slice(0, 90),
        description: description.slice(0, 160),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to extract metadata';
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }
}
