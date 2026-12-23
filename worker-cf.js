// Cloudflare Workers entry point for English Lab (independent hosting).
// Storage priority: Workers KV (EDITIONS_KV, free tier, no credit card needed)
// -> R2 Bucket (BUCKET, optional) -> in-memory fallback for first deploy/local preview.

const ARCHIVE_KEY = 'reading/days-1.json';

// Built-in initial articles from initial.json so RSS refresh never duplicates them.
const SEED_ITEMS = [
  { title: 'A bridge across a canyon', url: 'https://english.news.cn/20250928/3d049dce3c5b4937838e73970e7a3bf8/c.html' },
  { title: 'A city of books', url: 'https://www.unesco.org/en/articles/unesco-names-rabat-world-book-capital-2026' },
  { title: 'Home from the Moon', url: 'https://www.nasa.gov/news-release/nasa-welcomes-record-setting-artemis-ii-moonfarers-back-to-earth/' },
  { title: 'A wider view of space', url: 'https://www.nasa.gov/news-release/nasa-releases-first-images-from-nancy-grace-roman-space-telescope/' },
  { title: 'Try something new for 30 days', url: 'https://www.ted.com/talks/matt_cutts_try_something_new_for_30_days?view=transcript' },
  { title: 'Build a tower, build a team', url: 'https://www.ted.com/talks/tom_wujec_build_a_tower_build_a_team?view=transcript' },
  { title: 'How to speak so that people want to listen', url: 'https://www.ted.com/talks/julian_treasure_how_to_speak_so_that_people_want_to_listen?view=transcript' },
  { title: 'Everyday leadership', url: 'https://www.ted.com/talks/drew_dudley_everyday_leadership?view=transcript' },
];

const json = (v, s = 200) =>
  new Response(JSON.stringify(v), {
    status: s,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });

const dayCN = () => new Date(Date.now() + 28800000).toISOString().slice(0, 10);

const feeds = {
  news: [
    'https://www.nasa.gov/feed/',
    'https://feeds.bbci.co.uk/news/world/rss.xml',
    'https://www.esa.int/rssfeed/Our_Activities/Space_Science',
  ],
  ted: [
    'https://feeds.acast.com/public/shows/67587e77c705e441797aff96',
    'https://feeds.feedburner.com/TEDTalks_audio',
  ],
};

const guideNote =
  'Independent Cloudflare Workers edition. Daily editions refresh automatically via Cron Trigger (08:00 CST) or GET /api/editions.';

let memArchive = [];

function storageKind(env) {
  if (env?.EDITIONS_KV) return 'kv';
  if (env?.BUCKET) return 'r2';
  return 'memory';
}

async function readArchive(env) {
  try {
    if (env?.EDITIONS_KV) {
      const data = await env.EDITIONS_KV.get(ARCHIVE_KEY, 'json');
      return Array.isArray(data) ? data : [];
    }
    if (env?.BUCKET) {
      const obj = await env.BUCKET.get(ARCHIVE_KEY);
      if (!obj) return [];
      const data = await obj.json();
      return Array.isArray(data) ? { data, etag: obj.etag } : { data: [], etag: obj.etag };
    }
  } catch (err) {
    console.error('Archive read error:', err?.message || err);
  }
  return memArchive;
}

async function loadArchiveState(env) {
  const raw = await readArchive(env);
  if (env?.BUCKET && !env?.EDITIONS_KV && raw && !Array.isArray(raw)) {
    return { archive: raw.data, etag: raw.etag };
  }
  return { archive: Array.isArray(raw) ? raw : [], etag: undefined };
}

async function saveArchive(env, archive, prevEtag) {
  const trimmed = archive
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
  const body = JSON.stringify(trimmed);

  if (env?.EDITIONS_KV) {
    await env.EDITIONS_KV.put(ARCHIVE_KEY, body);
    return trimmed;
  }
  if (env?.BUCKET) {
    const written = await env.BUCKET.put(ARCHIVE_KEY, body, {
      onlyIf: prevEtag ? { etagMatches: prevEtag } : { etagDoesNotMatch: '*' },
    });
    if (written) return trimmed;
    const latest = await env.BUCKET.get(ARCHIVE_KEY);
    return latest ? await latest.json() : trimmed;
  }
  memArchive = trimmed;
  return trimmed;
}

const clean = (s) =>
  s
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&(?:apos|#39|#039|rsquo|#8217);/g, "'")
    .replace(/&(?:quot|#34);/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<[^>]*>|&\w+;|&#\d+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

async function fetchFeed(url) {
  const c = new AbortController();
  const timeout = setTimeout(() => c.abort(), 7000);
  try {
    const r = await fetch(url, {
      signal: c.signal,
      headers: { Accept: 'application/rss+xml,application/xml,text/xml,*/*' },
    });
    if (!r.ok) throw new Error('Feed ' + r.status);
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let s = '';
    try {
      while (s.length < 380000) {
        const a = await reader.read();
        if (a.done) break;
        s += dec.decode(a.value, { stream: true });
        if ((s.match(/<\/item>/gi) || []).length >= 65) break;
      }
    } finally {
      reader.cancel().catch(() => {});
    }
    return [...s.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map((m) => {
      const field = (name) =>
        clean(m[1].match(new RegExp('<' + name + '[^>]*>([\\s\\S]*?)</' + name + '>', 'i'))?.[1] || '');
      return {
        title: field('title'),
        url: field('link').replace(/^http:/, 'https:'),
        desc: field('description'),
        pub: field('pubDate'),
      };
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function translateToZh(text) {
  const cleanText = (text || '').trim();
  if (!cleanText || cleanText.length > 480) return '';
  const c = new AbortController();
  const timeout = setTimeout(() => c.abort(), 5000);
  try {
    const u =
      'https://api.mymemory.translated.net/get?q=' +
      encodeURIComponent(cleanText) +
      '&langpair=en%7Czh-CN';
    const r = await fetch(u, { signal: c.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) return '';
    const data = await r.json();
    const out = String(data?.responseData?.translatedText || '')
      .replace(/\s*\r?\n\s*/g, '')
      .trim();
    if (!out || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID/i.test(out)) return '';
    if (!/[\u4e00-\u9fff]/.test(out)) return '';
    return out;
  } catch {
    return '';
  } finally {
    clearTimeout(timeout);
  }
}

async function enrichTranslation(item) {
  if (!item || !Array.isArray(item.lines)) return { item, changed: false };
  let changed = false;
  // Translate lines sequentially to stay gentle on MyMemory rate limits.
  for (let i = 0; i < item.lines.length; i++) {
    const [en, zh] = item.lines[i];
    if (zh && zh.trim()) continue;
    const translated = await translateToZh(en);
    if (translated) {
      item.lines[i][1] = translated;
      changed = true;
    }
  }
  const headlineZh = item.lines[0]?.[1] || '';
  if (headlineZh && (!item.cn || item.cn === '今日新闻' || item.cn === '今日演讲')) {
    item.cn = headlineZh;
    changed = true;
  }
  return { item, changed };
}

async function pickEdition(kind, archive, date, seedUrls) {
  const ted = kind === 'ted';
  const urls = feeds[kind].slice();
  if (!ted && Number(date.slice(-2)) % 2 === 1) urls.reverse();
  const used = archive.flatMap((d) => d.items || []).concat(seedUrls || []);

  for (const src of urls) {
    try {
      const rows = await fetchFeed(src);
      for (const row of rows) {
        const { url, title, desc, pub } = row;
        if (
          !url.startsWith('https://') ||
          !title ||
          title.length > 200 ||
          desc.length < 40 ||
          /APOD:|Sunday Pick|trailer|Curiosity Blog|podcast episode/i.test(title)
        ) {
          continue;
        }
        const u = new URL(url);
        if (u.username || u.password || u.port) continue;
        const okHost = ted
          ? /(^|\.)ted\.com$/.test(u.hostname) && (/\/talks\//.test(u.pathname) || u.hostname === 'go.ted.com')
          : /(^|\.)(nasa\.gov|bbc\.co\.uk|bbc\.com|esa\.int)$/.test(u.hostname);
        if (!okHost) continue;

        const headline = title.split('|')[0].trim();
        const urlKey = url.split('?')[0];
        if (
          used.some(
            (i) =>
              (i.url || '').split('?')[0] === urlKey ||
              (i.title || '').toLowerCase() === headline.toLowerCase()
          )
        ) {
          continue;
        }

        const lines =
          desc
            .split(/(?:Hosted on Acast|See acast|For more|Learn more|The post |Support our|Sign up for|https?:\/\/)/i)[0]
            .replace(/(?:\[?…\]?|\.\.\.)\s*$/, '')
            .match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g)
            ?.map((t) => t.trim())
            .filter((t) => t.length >= 18 && t.length < 420 && /[.!?]["']?$/.test(t))
            .slice(0, 4) || [];
        if (!lines.length) continue;

        const site = ted
          ? 'TED Talks Daily'
          : u.hostname.includes('nasa')
            ? 'NASA'
            : u.hostname.includes('bbc')
              ? 'BBC'
              : 'ESA';
        const who = ted ? (title.split('|')[1] || '').replace(/\(re-release\)/i, '').trim() : '';
        const stamp = Number.isFinite(Date.parse(pub)) ? new Date(pub).toISOString().slice(0, 10) : '';
        const by = [who, site, stamp].filter(Boolean).join(' · ');

        const item = {
          kind,
          level: lines.join(' ').split(' ').length / lines.length > 18 ? 'B1' : 'A2',
          title: headline,
          by,
          cn: ted ? '今日演讲' : '今日新闻',
          url,
          feed: true,
          lines: [headline, ...lines].map((t) => [t, '']),
        };
        await enrichTranslation(item);
        return item;
      }
    } catch (err) {
      console.error(`Feed error (${src}):`, err?.message || err);
    }
  }
  return null;
}

export async function updateEditions(env, seedItems = SEED_ITEMS) {
  const date = dayCN();
  const { archive, etag } = await loadArchiveState(env);
  const current = archive.find((x) => x.date === date);

  // Backfill any missing Chinese translations on today's cached items.
  if (current?.items?.length >= 2) {
    let anyChanged = false;
    for (const it of current.items) {
      const needsZh =
        !it.cn ||
        it.cn === '今日新闻' ||
        it.cn === '今日演讲' ||
        (Array.isArray(it.lines) && it.lines.some((r) => !r[1]));
      if (needsZh) {
        const res = await enrichTranslation(it);
        if (res.changed) anyChanged = true;
      }
    }
    if (anyChanged) return saveArchive(env, archive, etag);
    return archive;
  }

  const kinds = env?.NEWS_ONLY ? ['news'] : ['news','ted'];
  const fresh = await Promise.all(
    kinds.map(
      (k) => current?.items?.find((a) => a.kind === k) || pickEdition(k, archive, date, seedItems)
    )
  );
  const items = [...(current?.items||[])];
  for(const item of fresh)if(item&&!items.some(saved=>saved.kind===item.kind))items.push(item);
  if (items.length > (current?.items?.length || 0)) {
    const next = [...archive.filter((a) => a.date !== date), { date, items }];
    return saveArchive(env, next, etag);
  }
  return archive;
}

const app = {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (!['GET', 'HEAD'].includes(req.method)) {
      return new Response('Read only', { status: 405 });
    }
    try {
      if (path === '/api/health') {
        return json({ ok: true, today: dayCN(), storage: storageKind(env) });
      }
      if (path === '/api/editions') {
        return json(await updateEditions(env));
      }
      if (path === '/api/guide') {
        return json({ today: dayCN(), storage: storageKind(env), instructions: guideNote });
      }
      if (path === '/api/archive') {
        const { archive } = await loadArchiveState(env);
        return json(archive);
      }
      if (path === '/license' && env.ASSETS) {
        const res = await env.ASSETS.fetch(new Request(new URL('/license.txt', url.origin), req));
        return new Response(res.body, {
          status: res.status,
          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
        });
      }
      if (env.ASSETS) {
        return env.ASSETS.fetch(req);
      }
      return new Response('Not found', { status: 404 });
    } catch (err) {
      console.error('Reader data error:', err?.message || err);
      return json({ error: 'Reading feed temporarily unavailable' }, 503);
    }
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(updateEditions(env));
  },
};

export default app;
