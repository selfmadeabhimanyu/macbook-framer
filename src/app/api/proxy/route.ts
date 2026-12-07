import { NextRequest, NextResponse } from 'next/server';
import { getBrowser } from '@/lib/browser';

const SAFARI_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';

function buildBridgeScript(originUrl: string): string {
  const safeOrigin = JSON.stringify(originUrl);
  return `
<script data-macbook-framer="bridge">
(function() {
  var currentUrl = ${safeOrigin};
  function notify(type, payload) {
    try {
      window.parent.postMessage(Object.assign({ type: type }, payload), '*');
    } catch (e) {}
  }

  // Prevent SPA routers (Next.js/React) from rewriting localhost/api/proxy to /some-route
  // which causes client-side exceptions on the host app.
  var origPushState = window.history.pushState.bind(window.history);
  var origReplaceState = window.history.replaceState.bind(window.history);

  function wrapHistory(origFn, isPush) {
    return function(state, title, url) {
      if (typeof url === 'string' && url.length > 0) {
        try {
          if (url.indexOf('/api/proxy?url=') !== -1) {
            return origFn(state, title, window.location.origin + url.slice(url.indexOf('/api/proxy?url=')));
          }
          var resolved = new URL(url, currentUrl).toString();
          currentUrl = resolved;
          if (isPush) notify('macbook-framer:navigate', { url: resolved });
          return origFn(state, title, window.location.origin + '/api/proxy?url=' + encodeURIComponent(resolved));
        } catch (e) {
          return;
        }
      }
      try {
        return origFn(state, title, url);
      } catch (e) {}
    };
  }

  try {
    window.history.pushState = wrapHistory(origPushState, true);
    window.history.replaceState = wrapHistory(origReplaceState, false);
  } catch (e) {}

  // Sync scroll position to parent studio
  var scrollTimer = null;
  window.addEventListener('scroll', function() {
    if (scrollTimer) return;
    scrollTimer = setTimeout(function() {
      scrollTimer = null;
      notify('macbook-framer:scroll', { scrollY: Math.round(window.scrollY || 0) });
    }, 120);
  }, { passive: true });

  // Intercept link clicks cleanly & record UI button/modal clicks for 2K/4K export replay
  document.addEventListener('click', function(e) {
    var target = e.target;
    var anchor = target;
    while (anchor && anchor.tagName !== 'A') {
      anchor = anchor.parentElement;
    }
    if (anchor) {
      var href = anchor.getAttribute('href');
      if (href && !href.startsWith('#') && !href.startsWith('javascript:') && !href.startsWith('mailto:') && !href.startsWith('tel:')) {
        try {
          var resolved = new URL(href, currentUrl).toString();
          if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
            e.preventDefault();
            e.stopImmediatePropagation();
            notify('macbook-framer:navigate', { url: resolved });
            window.location.href = '/api/proxy?url=' + encodeURIComponent(resolved);
            return;
          }
        } catch (err) {}
      }
    }

    // Record interactive element clicks (buttons, tabs, modal close, cursor:pointer)
    var clickable = target;
    while (
      clickable &&
      clickable !== document.body &&
      clickable.tagName !== 'BUTTON' &&
      clickable.tagName !== 'SUMMARY' &&
      clickable.getAttribute('role') !== 'button' &&
      clickable.getAttribute('role') !== 'tab' &&
      clickable.getAttribute('role') !== 'menuitem'
    ) {
      clickable = clickable.parentElement;
    }
    if (!clickable || clickable === document.body) {
      var cursorEl = target;
      while (cursorEl && cursorEl !== document.body) {
        try {
          if (window.getComputedStyle(cursorEl).cursor === 'pointer') {
            clickable = cursorEl;
            break;
          }
        } catch (err) {}
        cursorEl = cursorEl.parentElement;
      }
    }
    if (clickable && clickable !== document.body) {
      var text = (clickable.innerText || clickable.textContent || '').trim().slice(0, 60);
      var ariaLabel = clickable.getAttribute('aria-label') || '';
      var id = clickable.id || '';
      if (text || ariaLabel || id) {
        notify('macbook-framer:interaction', {
          interaction: { text: text, ariaLabel: ariaLabel, id: id }
        });
      }
    }
  }, true);

  // Report page title when ready
  window.addEventListener('DOMContentLoaded', function() {
    notify('macbook-framer:loaded', { url: currentUrl, title: document.title || '' });
  });
})();
</script>`;
}

function renderFallbackHtml(targetUrl: string, reason: string): string {
  const escapedUrl = targetUrl.replace(/[<>&"]/g, '');
  const escapedReason = reason.replace(/[<>&"]/g, '');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Unable to proxy page</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: #fafafa;
      color: #18181b;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif;
      padding: 24px;
    }
    .card {
      max-width: 440px;
      background: #fff;
      border: 1px solid #e4e4e7;
      border-radius: 14px;
      padding: 24px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.04);
    }
    h1 { font-size: 16px; font-weight: 600; margin: 0 0 8px; }
    p { font-size: 13px; line-height: 1.5; color: #52525b; margin: 0 0 12px; }
    code {
      display: block;
      font-size: 12px;
      background: #f4f4f5;
      padding: 8px 10px;
      border-radius: 8px;
      color: #27272a;
      word-break: break-all;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>Preview could not load via proxy</h1>
    <p>${escapedReason}</p>
    <p>You can still export this URL in <strong>2K</strong> or <strong>4K</strong> using the Download button, switch to <strong>Direct</strong> mode, or drop a screenshot onto the frame.</p>
    <code>${escapedUrl}</code>
  </div>
</body>
</html>`;
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get('url');
  if (!rawUrl) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return NextResponse.json({ error: 'Only http and https URLs are supported' }, { status: 400 });
  }

  let html = '';
  let finalUrl = parsed.toString();

  try {
    const upstream = await fetch(parsed.toString(), {
      headers: {
        'User-Agent': SAFARI_UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
      cache: 'no-store',
    });

    finalUrl = upstream.url || parsed.toString();
    const contentType = upstream.headers.get('content-type') || 'text/html; charset=utf-8';

    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
      const body = await upstream.arrayBuffer();
      return new NextResponse(body, {
        status: upstream.status,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'no-store',
        },
      });
    }

    html = await upstream.text();
  } catch {
    // Fallback to Playwright Chromium when Node fetch hits TLS/bot-protection issues
    try {
      const browser = await getBrowser();
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        userAgent: SAFARI_UA,
      });
      const page = await context.newPage();
      await page.goto(parsed.toString(), { waitUntil: 'domcontentloaded', timeout: 15000 });
      await page.waitForTimeout(800);
      finalUrl = page.url() || parsed.toString();
      html = await page.content();
      await context.close();
    } catch (pwErr) {
      const message = pwErr instanceof Error ? pwErr.message : 'Network error';
      return new NextResponse(renderFallbackHtml(parsed.toString(), message), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
  }

  // Strip meta tags that try to block framing
  html = html.replace(
    /<meta[^>]+http-equiv=["']?(Content-Security-Policy|X-Frame-Options)["']?[^>]*>/gi,
    ''
  );

  const baseTag = `<base href="${finalUrl.replace(/"/g, '&quot;')}">`;
  const bridge = buildBridgeScript(finalUrl);

  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (match) => `${match}\n${baseTag}\n${bridge}`);
  } else {
    html = `${baseTag}\n${bridge}\n${html}`;
  }

  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
