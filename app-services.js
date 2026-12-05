// ========================================================================
// SERVIÇOS ONLINE/OFFLINE: COTAÇÕES B3, PROVENTOS, BCB/TESOURO, PIN E EXPORTAÇÃO
// Compatível com file://, GitHub Pages, PWA e APK offline
// ========================================================================
function isMobileOrWebView() {
  try {
    const ua = navigator.userAgent || '';
    return /Android|iPhone|iPad|iPod|Mobile|; wv\)|WebView/i.test(ua);
  } catch (e) {
    return false;
  }
}

async function copyTextReliably(text) {
  const value = String(text || '');
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch (e) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return Boolean(ok);
  } catch (e) {
    return false;
  }
}

async function exportOrShareFile({ content, filename, mimeType, title, text, preferNativeShare = false }) {
  const tryNativeShare = async () => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      return { ok: false, cancelled: false };
    }
    const cleanMime = String(mimeType || 'application/octet-stream').split(';')[0].trim();
    const isJson = /\.json$/i.test(filename) || cleanMime === 'application/json';
    // Chrome Android bloqueia extensão .json no Web Share API, mas aceita .txt (text/plain) em Drive/WhatsApp/E-mail
    const candidates = isJson
      ? [
          { name: filename.replace(/\.json$/i, '.txt'), type: 'text/plain' },
          { name: filename, type: 'text/plain' },
          { name: filename, type: cleanMime }
        ]
      : [
          { name: filename, type: cleanMime },
          { name: filename.endsWith('.txt') ? filename : `${filename}.txt`, type: 'text/plain' }
        ];

    for (const cand of candidates) {
      let file = null;
      try {
        file = new File([content], cand.name, { type: cand.type });
      } catch (e) {
        file = null;
      }
      if (!file) continue;

      if (typeof navigator.canShare === 'function') {
        let can = false;
        try {
          can = navigator.canShare({ files: [file] });
        } catch (e) {
          can = false;
        }
        if (!can) continue;
      }

      try {
        await navigator.share({
          files: [file],
          title: title || cand.name,
          text: text || ''
        });
        return { ok: true, cancelled: false, sharedName: cand.name };
      } catch (err) {
        if (err && (err.name === 'AbortError' || err.name === 'CancelError')) {
          return { ok: false, cancelled: true };
        }
      }
    }

    // Fallback: compartilhar como texto puro caso o aparelho permita share mas não arquivos
    if (typeof content === 'string' && content.length <= 200000) {
      try {
        await navigator.share({
          title: title || filename,
          text: content
        });
        return { ok: true, cancelled: false, sharedAsText: true };
      } catch (err) {
        if (err && (err.name === 'AbortError' || err.name === 'CancelError')) {
          return { ok: false, cancelled: true };
        }
      }
    }
    return { ok: false, cancelled: false };
  };

  const tryAnchorDownload = () => {
    try {
      const blob = new Blob([content], { type: mimeType || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try { document.body.removeChild(a); } catch (e) {}
      }, 200);
      setTimeout(() => {
        try { URL.revokeObjectURL(url); } catch (e) {}
      }, 30000);
      return true;
    } catch (e) {
      return false;
    }
  };

  if (preferNativeShare) {
    const shared = await tryNativeShare();
    if (shared.ok) return { method: 'share', sharedAsText: Boolean(shared.sharedAsText) };
    if (shared.cancelled) return { method: 'cancelled' };
    if (tryAnchorDownload()) return { method: 'download' };
  } else {
    if (tryAnchorDownload()) return { method: 'download' };
    const shared = await tryNativeShare();
    if (shared.ok) return { method: 'share', sharedAsText: Boolean(shared.sharedAsText) };
    if (shared.cancelled) return { method: 'cancelled' };
  }

  if (await copyTextReliably(content)) {
    return { method: 'clipboard' };
  }

  return { method: 'failed' };
}

function formatDayMonth(day, monthIndex) {
  if (!day) return null;
  return `${String(day).padStart(2, '0')}/${String(monthIndex + 1).padStart(2, '0')}`;
}

function parseInstallmentMeta(description) {
  if (!description || typeof description !== 'string') return null;
  const parenMatch = description.match(/\((\d{1,2})\s*\/\s*(\d{1,2})\)/);
  const looseMatch = !parenMatch ? description.match(/(?:^|\s)(\d{1,2})\/(\d{1,2})(?:\s|$)/) : null;
  const m = parenMatch || looseMatch;
  if (!m) return null;
  const current = Number(m[1]);
  const total = Number(m[2]);
  if (!Number.isFinite(current) || !Number.isFinite(total)) return null;
  if (current < 1 || total < 2 || total > 48 || current > total) return null;
  return {
    current,
    total,
    remainingCount: Math.max(0, total - current),
    label: `${current}/${total}`
  };
}

const B3_SANDBOX_TICKERS = new Set(['PETR4', 'VALE3', 'ITUB4', 'MGLU3']);
const B3_QUOTE_CACHE = new Map();
const B3_QUOTE_CACHE_STORAGE_KEY = 'financas_b3_quote_cache_v1';
const B3_CACHE_TTL_MS = 5 * 60 * 1000; // 5 min (fresco sem nova requisição)
const B3_CACHE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias (fallback offline no APK)
const B3_CACHE_MAX_ENTRIES = 120;
const B3_PROXY_COOLDOWN = new Map();
let preferredCorsProxyIdx = 0;

function formatB3CacheTimestamp(ts) {
  if (!ts || !Number.isFinite(Number(ts))) return '';
  const d = new Date(Number(ts));
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const timeStr = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return timeStr;
  const dayStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  return `${dayStr} ${timeStr}`;
}

function loadB3QuoteCacheFromStorage() {
  try {
    const raw = localStorage.getItem(B3_QUOTE_CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return;
    const now = Date.now();
    Object.entries(parsed).forEach(([ticker, entry]) => {
      const clean = String(ticker || '').trim().toUpperCase().replace(/\.SA$/, '');
      if (!clean || !entry || typeof entry !== 'object') return;
      const ts = Number(entry.ts) || 0;
      if (!ts || now - ts > B3_CACHE_MAX_AGE_MS) return;
      if (!entry.data || typeof entry.data !== 'object') return;
      B3_QUOTE_CACHE.set(clean, {
        ts,
        hasFull: Boolean(entry.hasFull),
        data: { ...entry.data, ticker: clean }
      });
    });
  } catch (e) {}
}

function saveB3QuoteCacheToStorage() {
  try {
    const now = Date.now();
    const entries = Array.from(B3_QUOTE_CACHE.entries())
      .filter(([, v]) => v && v.ts && now - v.ts <= B3_CACHE_MAX_AGE_MS && v.data)
      .sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0))
      .slice(0, B3_CACHE_MAX_ENTRIES);
    const obj = {};
    entries.forEach(([k, v]) => {
      obj[k] = {
        ts: v.ts,
        hasFull: Boolean(v.hasFull),
        data: v.data
      };
    });
    localStorage.setItem(B3_QUOTE_CACHE_STORAGE_KEY, JSON.stringify(obj));
  } catch (e) {}
}

function setB3QuoteCacheEntry(rawTicker, entry) {
  const clean = String(rawTicker || '').trim().toUpperCase().replace(/\.SA$/, '');
  if (!clean || !entry || !entry.data) return;
  const prev = B3_QUOTE_CACHE.get(clean);
  const mergedData = prev && prev.data
    ? {
        ...prev.data,
        ...entry.data,
        ticker: clean,
        price: entry.data.price > 0 ? entry.data.price : (prev.data.price || 0),
        dividendYield: entry.data.dividendYield !== null && entry.data.dividendYield !== undefined ? entry.data.dividendYield : (prev.data.dividendYield ?? null),
        roe: entry.data.roe !== null && entry.data.roe !== undefined ? entry.data.roe : (prev.data.roe ?? null),
        marketCap: entry.data.marketCap !== null && entry.data.marketCap !== undefined ? entry.data.marketCap : (prev.data.marketCap ?? null),
        cagr: entry.data.cagr !== null && entry.data.cagr !== undefined ? entry.data.cagr : (prev.data.cagr ?? null),
        netDebt: entry.data.netDebt !== null && entry.data.netDebt !== undefined ? entry.data.netDebt : (prev.data.netDebt ?? null),
        pvp: entry.data.pvp !== null && entry.data.pvp !== undefined ? entry.data.pvp : (prev.data.pvp ?? null),
        netDebtToEbitda: entry.data.netDebtToEbitda !== null && entry.data.netDebtToEbitda !== undefined ? entry.data.netDebtToEbitda : (prev.data.netDebtToEbitda ?? null),
        name: entry.data.name && entry.data.name !== clean ? entry.data.name : (prev.data.name || entry.data.name || clean)
      }
    : { ...entry.data, ticker: clean };
  const hasFull = Boolean(entry.hasFull || (prev && prev.hasFull));
  B3_QUOTE_CACHE.set(clean, {
    ts: Number(entry.ts) || Date.now(),
    hasFull,
    data: mergedData
  });
  saveB3QuoteCacheToStorage();
}

function deleteB3QuoteCacheEntry(rawTicker) {
  const clean = String(rawTicker || '').trim().toUpperCase().replace(/\.SA$/, '');
  if (!clean) return;
  B3_QUOTE_CACHE.delete(clean);
  saveB3QuoteCacheToStorage();
}

function clearB3QuoteCache() {
  B3_QUOTE_CACHE.clear();
  try { localStorage.removeItem(B3_QUOTE_CACHE_STORAGE_KEY); } catch (e) {}
}

function getB3QuoteCacheStats() {
  let latestTs = 0;
  const tickers = [];
  B3_QUOTE_CACHE.forEach((v, k) => {
    if (v && v.data && v.data.price > 0) {
      tickers.push(k);
      if (v.ts > latestTs) latestTs = v.ts;
    }
  });
  let latestDateTime = '';
  if (latestTs) {
    const d = new Date(latestTs);
    if (!Number.isNaN(d.getTime())) {
      latestDateTime = `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    }
  }
  return {
    count: tickers.length,
    tickers,
    latestTs,
    latestLabel: latestTs ? formatB3CacheTimestamp(latestTs) : '',
    latestDateTime
  };
}

// Hidrata imediatamente o cache persistente ao abrir o app (instantâneo mesmo offline)
loadB3QuoteCacheFromStorage();

function getSavedBrapiToken() {
  try {
    return (localStorage.getItem('financas_brapi_token') || '').trim();
  } catch (e) {
    return '';
  }
}

function saveBrapiToken(token) {
  try {
    const clean = String(token || '').trim();
    if (clean) localStorage.setItem('financas_brapi_token', clean);
    else localStorage.removeItem('financas_brapi_token');
  } catch (e) {}
}

async function fetchWithTimeout(url, timeoutMs = 4500, externalSignal = null) {
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

function waitWithTimeout(promise, maxMs) {
  return new Promise((resolve) => {
    let done = false;
    const timer = setTimeout(() => {
      if (!done) {
        done = true;
        resolve(null);
      }
    }, maxMs);
    Promise.resolve(promise)
      .then((val) => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          resolve(val);
        }
      })
      .catch(() => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          resolve(null);
        }
      });
  });
}

function parsePtBrNumber(raw) {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw)
    .replace(/\u00A0/g, ' ')
    .replace(/R\$/gi, '')
    .replace(/%/g, '')
    .trim();
  if (!cleaned || cleaned === '-' || cleaned === '--') return null;
  const normalized = cleaned.replace(/\./g, '').replace(',', '.');
  const num = parseFloat(normalized);
  return Number.isFinite(num) ? num : null;
}

function normalizePercentValue(val, treatSmallAsDecimal = false) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  if (treatSmallAsDecimal && Math.abs(val) <= 2) {
    return Number((val * 100).toFixed(2));
  }
  return Number(val.toFixed(2));
}

function extractPriceFromBrapiItem(item) {
  if (!item || typeof item !== 'object') return null;
  const dataObj = item.data && typeof item.data === 'object' ? item.data : item;
  const fin = dataObj.financialData || item.financialData || {};
  const sum = dataObj.summaryDetail || item.summaryDetail || {};
  const stats = dataObj.defaultKeyStatistics || item.defaultKeyStatistics || {};

  const price =
    typeof dataObj.regularMarketPrice === 'number' && dataObj.regularMarketPrice > 0
      ? dataObj.regularMarketPrice
      : typeof item.regularMarketPrice === 'number' && item.regularMarketPrice > 0
      ? item.regularMarketPrice
      : null;

  if (!price) return null;

  let dividendYield = null;
  if (typeof dataObj.dividendYield === 'number' && Number.isFinite(dataObj.dividendYield)) {
    dividendYield = normalizePercentValue(dataObj.dividendYield, false);
  } else if (typeof item.dividendYield === 'number' && Number.isFinite(item.dividendYield)) {
    dividendYield = normalizePercentValue(item.dividendYield, false);
  } else if (typeof sum.dividendYield === 'number' && Number.isFinite(sum.dividendYield)) {
    dividendYield = normalizePercentValue(sum.dividendYield, true);
  } else if (typeof sum.trailingAnnualDividendYield === 'number' && Number.isFinite(sum.trailingAnnualDividendYield)) {
    dividendYield = normalizePercentValue(sum.trailingAnnualDividendYield, true);
  }

  let roe = null;
  if (typeof dataObj.returnOnEquity === 'number' && Number.isFinite(dataObj.returnOnEquity)) {
    roe = normalizePercentValue(dataObj.returnOnEquity, true);
  } else if (typeof item.returnOnEquity === 'number' && Number.isFinite(item.returnOnEquity)) {
    roe = normalizePercentValue(item.returnOnEquity, true);
  } else if (typeof fin.returnOnEquity === 'number' && Number.isFinite(fin.returnOnEquity)) {
    roe = normalizePercentValue(fin.returnOnEquity, true);
  }

  let marketCap = null;
  if (typeof dataObj.marketCap === 'number' && dataObj.marketCap > 0) {
    marketCap = Number(dataObj.marketCap);
  } else if (typeof item.marketCap === 'number' && item.marketCap > 0) {
    marketCap = Number(item.marketCap);
  } else if (typeof sum.marketCap === 'number' && sum.marketCap > 0) {
    marketCap = Number(sum.marketCap);
  }

  let cagr = null;
  if (typeof fin.revenueGrowth === 'number' && Number.isFinite(fin.revenueGrowth)) {
    cagr = normalizePercentValue(fin.revenueGrowth, true);
  }

  let netDebt = null;
  let netDebtToEbitda = null;
  if (typeof fin.totalDebt === 'number' && typeof fin.totalCash === 'number') {
    netDebt = fin.totalDebt - fin.totalCash;
    if (typeof fin.ebitda === 'number' && fin.ebitda > 0) {
      netDebtToEbitda = Number((netDebt / fin.ebitda).toFixed(2));
    }
  } else if (typeof stats.enterpriseValue === 'number' && marketCap && stats.enterpriseValue <= marketCap) {
    netDebt = stats.enterpriseValue - marketCap;
  }

  return {
    price: Number(price),
    dividendYield,
    roe,
    marketCap,
    cagr,
    netDebt,
    netDebtToEbitda,
    name: dataObj.shortName || dataObj.longName || item.symbol || ''
  };
}

async function fetchFromBrapi(clean, includeFundamental = true) {
  const token = getSavedBrapiToken();
  // Sem token, a Brapi gratuita só libera os 4 tickers de sandbox; evita 401 desnecessário nos demais
  if (!token && !B3_SANDBOX_TICKERS.has(clean)) {
    return null;
  }

  const tokenQs = token ? `token=${encodeURIComponent(token)}` : '';
  const endpoints = [];
  if (includeFundamental) {
    endpoints.push(
      `https://brapi.dev/api/quote/${encodeURIComponent(clean)}?${tokenQs ? `${tokenQs}&` : ''}fundamental=true`
    );
  }
  endpoints.push(
    `https://brapi.dev/api/quote/${encodeURIComponent(clean)}${tokenQs ? `?${tokenQs}` : ''}`
  );

  for (const endpoint of endpoints) {
    try {
      const res = await fetchWithTimeout(endpoint, 3200);
      if (res.status === 401) {
        return null;
      }
      if (res.status === 403 || res.status === 400) {
        // Plano gratuito pode restringir fundamental=true, tenta endpoint básico
        continue;
      }
      if (!res.ok) continue;
      const json = await res.json();
      const first = Array.isArray(json?.results) ? json.results[0] : null;
      const parsed = extractPriceFromBrapiItem(first);
      if (parsed) {
        return { source: 'brapi', ...parsed };
      }
    } catch (e) {
      // Segue para próxima tentativa
    }
  }
  return null;
}

function getProxyConfigs(targetUrl) {
  const encoded = encodeURIComponent(targetUrl);
  return [
    { id: 'allorigins-raw', url: `https://api.allorigins.win/raw?url=${encoded}`, wrapped: false },
    { id: 'cors-lol', url: `https://api.cors.lol/?url=${encoded}`, wrapped: false },
    { id: 'corsproxy-io', url: `https://corsproxy.io/?url=${encoded}`, wrapped: false },
    { id: 'codetabs', url: `https://api.codetabs.com/v1/proxy?quest=${encoded}`, wrapped: false },
    { id: 'allorigins-get', url: `https://api.allorigins.win/get?url=${encoded}`, wrapped: true },
    { id: 'corsproxy-dev', url: `https://api.corsproxy.dev/proxy?url=${encoded}`, wrapped: false }
  ];
}

// Fallback JSONP via <script>: contorna bloqueios de CORS mesmo em arquivos locais file:// (Origin: null)
function fetchViaAllOriginsJsonp(targetUrl, responseType = 'json', timeoutMs = 7000) {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || !document.head) {
      resolve(null);
      return;
    }
    const cbName = `__b3Jsonp_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    let settled = false;
    let script = null;

    const cleanup = () => {
      clearTimeout(timer);
      try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
      if (script && script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };

    const finish = (val) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(val);
    };

    const timer = setTimeout(() => finish(null), timeoutMs);

    window[cbName] = (payload) => {
      try {
        const contents = payload && typeof payload.contents === 'string' ? payload.contents : '';
        if (!contents.trim()) {
          finish(null);
          return;
        }
        if (responseType === 'json') {
          finish(JSON.parse(contents));
        } else {
          finish(contents);
        }
      } catch (e) {
        finish(null);
      }
    };

    script = document.createElement('script');
    script.async = true;
    script.src = `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}&callback=${cbName}`;
    script.onerror = () => finish(null);
    document.head.appendChild(script);
  });
}

async function trySingleProxy(cfg, responseType, timeoutMs, signal) {
  try {
    const res = await fetchWithTimeout(cfg.url, timeoutMs, signal);
    if (res.status === 403 || res.status === 429) {
      // Coloca proxy bloqueado/rate-limited em cooldown por 90s
      B3_PROXY_COOLDOWN.set(cfg.id, Date.now() + 90000);
      return null;
    }
    if (res.status >= 500) {
      // Proxy instável/offline: cooldown curto de 45s
      B3_PROXY_COOLDOWN.set(cfg.id, Date.now() + 45000);
      return null;
    }
    if (!res.ok) return null;
    if (cfg.wrapped) {
      const wrapper = await res.json();
      if (typeof wrapper?.contents !== 'string' || !wrapper.contents.trim()) return null;
      return responseType === 'json' ? JSON.parse(wrapper.contents) : wrapper.contents;
    }
    if (responseType === 'json') {
      return await res.json();
    }
    const txt = await res.text();
    return txt && txt.trim() ? txt : null;
  } catch (e) {
    return null;
  }
}

async function fetchViaCorsProxy(targetUrl, responseType = 'json', timeoutMs = 7000) {
  const allConfigs = getProxyConfigs(targetUrl);
  const now = Date.now();

  // Ordena colocando o último proxy saudável em primeiro e proxies em cooldown por último
  const indexed = allConfigs.map((cfg, idx) => ({
    cfg,
    idx,
    inCooldown: (B3_PROXY_COOLDOWN.get(cfg.id) || 0) > now
  }));

  indexed.sort((a, b) => {
    if (a.inCooldown !== b.inCooldown) return a.inCooldown ? 1 : -1;
    if (a.idx === preferredCorsProxyIdx) return -1;
    if (b.idx === preferredCorsProxyIdx) return 1;
    return a.idx - b.idx;
  });

  const primary = indexed[0];
  const backups = indexed.slice(1).filter((item) => !item.inCooldown);
  const fallbackPool = backups.length > 0 ? backups : indexed.slice(1, 4);

  const raceController = new AbortController();
  let settled = false;

  return new Promise((resolve) => {
    const finish = (val, winnerIdx) => {
      if (settled) return;
      settled = true;
      if (typeof winnerIdx === 'number') {
        preferredCorsProxyIdx = winnerIdx;
      }
      clearTimeout(hardTimer);
      clearTimeout(staggerTimer);
      raceController.abort();
      resolve(val);
    };

    // Inicia proxy principal + JSONP (imune a CORS em file://) em paralelo suave
    let pending = 2;
    let backupsStarted = false;

    const startBackups = () => {
      if (settled || backupsStarted) return;
      backupsStarted = true;
      if (fallbackPool.length === 0) {
        if (pending === 0) finish(null);
        return;
      }
      pending += fallbackPool.length;
      fallbackPool.forEach((item) => {
        trySingleProxy(item.cfg, responseType, Math.max(3000, timeoutMs - 800), raceController.signal).then((val) => {
          if (val) {
            finish(val, item.idx);
            return;
          }
          pending -= 1;
          if (pending === 0) finish(null);
        });
      });
    };

    const hardTimer = setTimeout(() => finish(null), timeoutMs);
    // Dá 1.2s de vantagem ao proxy preferido antes de disparar reservas
    const staggerTimer = setTimeout(startBackups, 1200);

    trySingleProxy(primary.cfg, responseType, timeoutMs, raceController.signal).then((val) => {
      if (val) {
        finish(val, primary.idx);
        return;
      }
      pending -= 1;
      if (!backupsStarted) {
        clearTimeout(staggerTimer);
        startBackups();
      } else if (pending === 0) {
        finish(null);
      }
    });

    fetchViaAllOriginsJsonp(targetUrl, responseType, timeoutMs).then((val) => {
      if (val) {
        finish(val, null);
        return;
      }
      pending -= 1;
      if (pending === 0) finish(null);
    });
  });
}

async function fetchFromYahooChart(clean, includeDividends = true) {
  const yahooSymbol = `${clean}.SA`;
  const queryParams = includeDividends ? 'interval=1d&range=1y&events=div' : 'interval=1d&range=5d';
  const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];

  for (const host of hosts) {
    const targetUrl = `https://${host}/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?${queryParams}`;
    try {
      const json = await fetchViaCorsProxy(targetUrl, 'json', 6800);
      const result = json?.chart?.result?.[0];
      const meta = result?.meta;
      const price =
        typeof meta?.regularMarketPrice === 'number' && meta.regularMarketPrice > 0
          ? meta.regularMarketPrice
          : typeof meta?.chartPreviousClose === 'number' && meta.chartPreviousClose > 0
          ? meta.chartPreviousClose
          : null;

      if (!price) continue;

      let dividendYield = null;
      const divEvents = result?.events?.dividends;
      if (divEvents && typeof divEvents === 'object') {
        const oneYearAgoSec = Math.floor(Date.now() / 1000) - 366 * 86400;
        const sum12m = Object.values(divEvents).reduce((acc, ev) => {
          if (typeof ev?.amount === 'number' && ev.amount > 0 && (!ev.date || ev.date >= oneYearAgoSec)) {
            return acc + ev.amount;
          }
          return acc;
        }, 0);
        if (sum12m > 0) {
          dividendYield = Number(((sum12m / price) * 100).toFixed(2));
        }
      }

      return {
        source: 'yahoo',
        price: Number(price),
        dividendYield,
        roe: null,
        marketCap: null,
        cagr: null,
        netDebt: null,
        netDebtToEbitda: null,
        name: meta.shortName || meta.longName || clean
      };
    } catch (e) {
      // Tenta query2
    }
  }
  return null;
}

async function fetchFromFundamentus(clean) {
  const targetUrl = `https://www.fundamentus.com.br/detalhes.php?papel=${encodeURIComponent(clean)}`;
  try {
    const html = await fetchViaCorsProxy(targetUrl, 'text', 7000);
    if (!html || !html.includes('label')) return null;

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const labelCells = doc.querySelectorAll('td.label');
    if (!labelCells || labelCells.length === 0) return null;

    let price = null;
    let marketCap = null;
    let roe = null;
    let dividendYield = null;
    let cagr = null;
    let netDebt = null;
    let pvp = null;
    let name = '';

    labelCells.forEach((td) => {
      const rawLabel = (td.textContent || '')
        .replace(/\?/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
      const dataCell = td.nextElementSibling;
      if (!dataCell) return;
      const rawVal = (dataCell.textContent || '').replace(/\s+/g, ' ').trim();

      if (/^cota/.test(rawLabel) && price === null) {
        const v = parsePtBrNumber(rawVal);
        if (v && v > 0) price = v;
      } else if ((rawLabel === 'empresa' || rawLabel === 'fii') && !name) {
        name = rawVal;
      } else if ((rawLabel.includes('valor de mercado') || rawLabel.includes('patrim')) && marketCap === null) {
        const v = parsePtBrNumber(rawVal);
        if (v && v > 0) marketCap = v;
      } else if (rawLabel === 'roe' && roe === null) {
        roe = parsePtBrNumber(rawVal);
      } else if (/^p\/vp$/.test(rawLabel) && pvp === null) {
        const v = parsePtBrNumber(rawVal);
        if (v && v > 0) pvp = v;
      } else if (/div\.\s*yield/.test(rawLabel) && dividendYield === null) {
        dividendYield = parsePtBrNumber(rawVal);
      } else if (/cres\.\s*rec/.test(rawLabel) && cagr === null) {
        cagr = parsePtBrNumber(rawVal);
      } else if (/^d.*v\.\s*l.*quida/.test(rawLabel) && netDebt === null) {
        netDebt = parsePtBrNumber(rawVal);
      }
    });

    if (price === null && roe === null && marketCap === null && dividendYield === null && pvp === null) {
      return null;
    }

    return {
      source: 'fundamentus',
      price,
      dividendYield,
      roe,
      marketCap,
      cagr,
      netDebt,
      pvp,
      netDebtToEbitda: null,
      name: name || clean
    };
  } catch (e) {
    return null;
  }
}

async function fetchB3QuoteData(rawTicker, options = {}) {
  const clean = String(rawTicker || '').trim().toUpperCase().replace(/\.SA$/, '');
  if (!clean) return null;

  const mode = options.mode === 'price' ? 'price' : 'full';
  const forceRefresh = Boolean(options.forceRefresh);
  const allowStaleFallback = options.allowStaleFallback !== false;
  const startedAt = Date.now();
  const cached = B3_QUOTE_CACHE.get(clean);

  // Verifica cache fresco (evita repetir requisições desnecessárias)
  if (!forceRefresh && cached && Date.now() - cached.ts < B3_CACHE_TTL_MS) {
    if (mode === 'price' || cached.hasFull) {
      return {
        ...cached.data,
        fromCache: true,
        staleCache: false,
        cachedAt: cached.ts,
        elapsedMs: Date.now() - startedAt
      };
    }
  }

  const buildStaleFallback = () => {
    if (!allowStaleFallback || !cached || !cached.data) return null;
    if (Date.now() - cached.ts > B3_CACHE_MAX_AGE_MS) return null;
    if (!(cached.data.price > 0) && !cached.hasFull) return null;
    return {
      ...cached.data,
      fromCache: true,
      staleCache: true,
      cachedAt: cached.ts,
      elapsedMs: Date.now() - startedAt
    };
  };

  // MODO RÁPIDO ('price'): usado em "Atualizar B3" — foca só em cotação + DY sem sobrecarregar proxies
  if (mode === 'price') {
    const brapi = await fetchFromBrapi(clean, false);
    let yahoo = null;
    if (!brapi || brapi.price <= 0) {
      yahoo = await fetchFromYahooChart(clean, true);
    }

    const price = brapi?.price ?? yahoo?.price ?? null;
    if (!price || price <= 0) return buildStaleFallback();

    const nowTs = Date.now();
    const result = {
      ticker: clean,
      source: brapi ? 'brapi' : 'yahoo',
      price: Number(price),
      dividendYield: brapi?.dividendYield ?? yahoo?.dividendYield ?? null,
      roe: brapi?.roe ?? null,
      marketCap: brapi?.marketCap ?? null,
      cagr: brapi?.cagr ?? null,
      netDebt: brapi?.netDebt ?? null,
      netDebtToEbitda: brapi?.netDebtToEbitda ?? null,
      name: brapi?.name || yahoo?.name || clean,
      cachedAt: nowTs,
      elapsedMs: nowTs - startedAt
    };
    setB3QuoteCacheEntry(clean, { ts: nowTs, hasFull: false, data: result });
    return result;
  }

  // MODO COMPLETO ('full'): usado em "Puxar B3" / "Buscar B3" com deadline inteligente (nunca trava esperando fonte lenta)
  const brapiPromise = fetchFromBrapi(clean, true);
  const yahooPromise = fetchFromYahooChart(clean, true);
  const fundPromise = fetchFromFundamentus(clean);

  // Espera primeiro a fonte mais rápida de preço (Brapi ou Yahoo)
  let brapi = null;
  let yahoo = null;
  const firstPriceRes = await new Promise((resolve) => {
    let done = false;
    let rem = 2;
    const finish = (val) => {
      if (!done) {
        done = true;
        resolve(val);
      }
    };
    brapiPromise.then((val) => {
      brapi = val;
      if (val && val.price > 0) finish(val);
      else {
        rem -= 1;
        if (rem === 0) finish(null);
      }
    }).catch(() => {
      rem -= 1;
      if (rem === 0) finish(null);
    });
    yahooPromise.then((val) => {
      yahoo = val;
      if (val && val.price > 0) finish(val);
      else {
        rem -= 1;
        if (rem === 0) finish(null);
      }
    }).catch(() => {
      rem -= 1;
      if (rem === 0) finish(null);
    });
  });

  // Com preço já obtido, aguarda até +2.5s pelos indicadores do Fundamentus (sem travar a UI)
  const fundWaitMs = firstPriceRes ? 2500 : 5200;
  const [fund, brapiFinal, yahooFinal] = await Promise.all([
    waitWithTimeout(fundPromise, fundWaitMs),
    brapi ? Promise.resolve(brapi) : waitWithTimeout(brapiPromise, 900),
    yahoo ? Promise.resolve(yahoo) : waitWithTimeout(yahooPromise, firstPriceRes ? 600 : 1800)
  ]);

  const b = brapiFinal || brapi;
  const y = yahooFinal || yahoo;
  const f = fund;

  const price = b?.price ?? y?.price ?? f?.price ?? null;
  const dividendYield = f?.dividendYield ?? b?.dividendYield ?? y?.dividendYield ?? null;
  const roe = f?.roe ?? b?.roe ?? null;
  const marketCap = f?.marketCap ?? b?.marketCap ?? null;
  const cagr = f?.cagr ?? b?.cagr ?? null;
  const netDebt = f?.netDebt ?? b?.netDebt ?? null;
  const pvp = f?.pvp ?? null;
  const netDebtToEbitda = b?.netDebtToEbitda ?? null;

  const hasAnyData =
    (typeof price === 'number' && price > 0) ||
    roe !== null ||
    dividendYield !== null ||
    marketCap !== null ||
    cagr !== null ||
    pvp !== null;

  if (!hasAnyData) return buildStaleFallback();

  const nowTs = Date.now();
  const sources = [b?.source, y?.source, f?.source].filter(Boolean);
  const result = {
    ticker: clean,
    source: sources.join('+'),
    price: typeof price === 'number' && price > 0 ? Number(price) : 0,
    dividendYield,
    roe,
    marketCap,
    cagr,
    netDebt,
    pvp,
    netDebtToEbitda,
    name: b?.name || y?.name || f?.name || clean,
    cachedAt: nowTs,
    elapsedMs: nowTs - startedAt
  };

  setB3QuoteCacheEntry(clean, {
    ts: nowTs,
    hasFull: Boolean(f || (b && (b.roe !== null || b.marketCap !== null))),
    data: result
  });
  return result;
}

// ========================================================================
// SINCRONIZAÇÃO AUTOMÁTICA DE PROVENTOS PROVISIONADOS (DATA COM / PAGAMENTO)
// Fontes: Brapi (?dividends=true) -> Fundamentus (proventos.php / fii_proventos.php) -> StatusInvest
// ========================================================================
function parseDividendDateToIso(raw) {
  if (!raw) return '';
  const str = String(raw).trim();
  if (!str || str === '-' || str === '--' || str.toLowerCase() === 'n/a') return '';
  const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (brMatch) {
    return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  }
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }
  return '';
}

function normalizeDividendLabel(rawType, assetClass = '') {
  const t = String(rawType || '').toLowerCase();
  if (t.includes('jcp') || t.includes('jrs') || t.includes('juros')) return 'JCP';
  if (isRealEstateAssetClass(assetClass) || t.includes('rend')) return 'Rendimentos FII';
  return 'Dividendos';
}

function filterAndDedupeUpcomingDividends(rawItems) {
  const now = new Date();
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const recentPayCutoffMs = todayMs - 3 * 86400000; // inclui até 3 dias atrás caso ainda não tenha dado baixa
  const recentComCutoffMs = todayMs - 15 * 86400000; // se Data Pagamento ainda "a definir", inclui se Data Com for recente/futura

  const byKey = new Map();
  (rawItems || []).forEach((item) => {
    const perShare = Number(item?.perShare) || 0;
    if (perShare <= 0) return;
    const dataCom = parseDividendDateToIso(item.dataCom);
    const payDate = parseDividendDateToIso(item.payDate);
    const type = item.type || 'Dividendos';

    let isUpcoming = false;
    if (payDate) {
      const [yy, mm, dd] = payDate.split('-').map(Number);
      const payMs = new Date(yy, mm - 1, dd).getTime();
      if (payMs >= recentPayCutoffMs) isUpcoming = true;
    } else if (dataCom) {
      const [yy, mm, dd] = dataCom.split('-').map(Number);
      const comMs = new Date(yy, mm - 1, dd).getTime();
      if (comMs >= recentComCutoffMs) isUpcoming = true;
    }

    if (!isUpcoming) return;
    const autoKey = `${type}|${dataCom}|${payDate}|${perShare.toFixed(4)}`;
    if (!byKey.has(autoKey)) {
      byKey.set(autoKey, {
        autoKey,
        type,
        perShare: Number(perShare.toFixed(6)),
        dataCom,
        payDate,
        source: item.source || 'B3'
      });
    }
  });

  return Array.from(byKey.values()).sort((a, b) =>
    (a.payDate || a.dataCom || '9999-99-99').localeCompare(b.payDate || b.dataCom || '9999-99-99')
  );
}

async function fetchDividendsFromBrapi(clean, assetClass = '') {
  const token = getSavedBrapiToken();
  if (!token && !B3_SANDBOX_TICKERS.has(clean)) return null;
  const qs = token ? `token=${encodeURIComponent(token)}&dividends=true` : 'dividends=true';
  const url = `https://brapi.dev/api/quote/${encodeURIComponent(clean)}?${qs}`;
  try {
    const res = await fetchWithTimeout(url, 4000);
    if (!res.ok) return null;
    const json = await res.json();
    const first = Array.isArray(json?.results) ? json.results[0] : null;
    const cash = first?.dividendsData?.cashDividends;
    if (!Array.isArray(cash)) return null;
    const parsed = cash.map((c) => ({
      type: normalizeDividendLabel(c.label || c.relatedTo, assetClass),
      perShare: Number(c.rate) || 0,
      dataCom: c.lastDatePrior || c.approvedOn || '',
      payDate: c.paymentDate || '',
      source: 'Brapi'
    }));
    return { ok: true, source: 'Brapi', items: filterAndDedupeUpcomingDividends(parsed) };
  } catch (e) {
    return null;
  }
}

function parseFundamentusDividendsHtml(html, assetClass = '') {
  if (!html || !html.includes('<table')) return null;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const tables = Array.from(doc.querySelectorAll('table'));
  if (tables.length === 0) return null;

  let targetTable = tables.find((tbl) => {
    const txt = (tbl.textContent || '').toLowerCase();
    return txt.includes('pagamento') && (txt.includes('valor') || txt.includes('data'));
  });
  if (!targetTable) targetTable = tables[0];

  const headers = Array.from(targetTable.querySelectorAll('thead th, tr:first-child th')).map((th) =>
    (th.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase()
  );
  if (headers.length === 0) return null;

  const idxCom = headers.findIndex((h) => h.includes('data com') || h === 'data');
  const idxPay = headers.findIndex((h) => h.includes('pagamento'));
  const idxVal = headers.findIndex((h) => h.includes('valor'));
  const idxType = headers.findIndex((h) => h.includes('tipo'));
  const idxPerQty = headers.findIndex((h) => h.includes('por quantas'));

  if (idxVal === -1 || (idxCom === -1 && idxPay === -1)) return null;

  const rows = Array.from(targetTable.querySelectorAll('tbody tr'));
  const parsed = [];
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const cells = Array.from(rows[i].querySelectorAll('td')).map((td) =>
      (td.textContent || '').replace(/\s+/g, ' ').trim()
    );
    if (cells.length <= idxVal) continue;
    const rawVal = parsePtBrNumber(cells[idxVal]);
    if (!rawVal || rawVal <= 0) continue;
    const divisor = idxPerQty !== -1 ? (parsePtBrNumber(cells[idxPerQty]) || 1) : 1;
    const perShare = divisor > 1 ? rawVal / divisor : rawVal;
    parsed.push({
      type: normalizeDividendLabel(idxType !== -1 ? cells[idxType] : '', assetClass),
      perShare,
      dataCom: idxCom !== -1 ? cells[idxCom] : '',
      payDate: idxPay !== -1 ? cells[idxPay] : '',
      source: 'Fundamentus'
    });
  }

  return { ok: true, source: 'Fundamentus', items: filterAndDedupeUpcomingDividends(parsed) };
}

async function fetchDividendsFromFundamentus(clean, assetClass = '') {
  const isFiiHint = isRealEstateAssetClass(assetClass) || (/11$/.test(clean) && normalizeAllocationClass(assetClass) !== 'Ações Nacionais');
  const urls = isFiiHint
    ? [
        `https://www.fundamentus.com.br/fii_proventos.php?papel=${encodeURIComponent(clean)}&tipo=2`,
        `https://www.fundamentus.com.br/proventos.php?papel=${encodeURIComponent(clean)}&tipo=2`
      ]
    : [
        `https://www.fundamentus.com.br/proventos.php?papel=${encodeURIComponent(clean)}&tipo=2`,
        `https://www.fundamentus.com.br/fii_proventos.php?papel=${encodeURIComponent(clean)}&tipo=2`
      ];

  for (const targetUrl of urls) {
    try {
      const html = await fetchViaCorsProxy(targetUrl, 'text', 7500);
      const res = parseFundamentusDividendsHtml(html, assetClass);
      if (res && res.ok) return res;
    } catch (e) {}
  }
  return null;
}

async function fetchDividendsFromStatusInvest(clean, assetClass = '') {
  const isFiiHint = isRealEstateAssetClass(assetClass) || (/11$/.test(clean) && normalizeAllocationClass(assetClass) !== 'Ações Nacionais');
  const segments = isFiiHint ? ['fii', 'acao'] : ['acao', 'fii'];
  for (const seg of segments) {
    const targetUrl = `https://statusinvest.com.br/${seg}/companytickerprovents?ticker=${encodeURIComponent(clean)}&chartProventsType=2`;
    try {
      const json = await fetchViaCorsProxy(targetUrl, 'json', 6500);
      const models = Array.isArray(json?.assetEarningsModels) ? json.assetEarningsModels : null;
      if (!models) continue;
      const parsed = models.map((m) => ({
        type: normalizeDividendLabel(m.et || m.etd, assetClass),
        perShare: Number(m.v) || 0,
        dataCom: m.ed || '',
        payDate: m.pd || '',
        source: 'StatusInvest'
      }));
      return { ok: true, source: 'StatusInvest', items: filterAndDedupeUpcomingDividends(parsed) };
    } catch (e) {}
  }
  return null;
}

async function fetchB3UpcomingDividends(rawTicker, assetClass = '') {
  const clean = String(rawTicker || '').trim().toUpperCase().replace(/\.SA$/, '');
  if (!clean) return { ok: false, source: '', items: [] };

  // 1) Tenta Brapi se houver token (rápido e sem CORS proxy)
  const brapiRes = await fetchDividendsFromBrapi(clean, assetClass);
  if (brapiRes && brapiRes.ok) {
    // Se a Brapi veio sem proventos futuros, tenta complementar com Fundamentus (às vezes anuncia antes)
    if (brapiRes.items.length > 0) return brapiRes;
  }

  // 2) Tenta Fundamentus (proventos.php / fii_proventos.php)
  const fundRes = await fetchDividendsFromFundamentus(clean, assetClass);
  if (fundRes && fundRes.ok) return fundRes;

  // 3) Fallback StatusInvest
  const siRes = await fetchDividendsFromStatusInvest(clean, assetClass);
  if (siRes && siRes.ok) return siRes;

  if (brapiRes && brapiRes.ok) return brapiRes;
  return { ok: false, source: '', items: [] };
}

// ========================================================================
// SINCRONIZAÇÃO ONLINE DAS TAXAS OFICIAIS (SELIC, CDI, IPCA E TESOURO DIRETO)
// Fontes: Banco Central do Brasil (API SGS) + BrasilAPI + Tesouro Direto JSON
// ========================================================================
async function fetchBcbSgsLatest(seriesCode) {
  const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${seriesCode}/dados/ultimos/1?formato=json`;
  try {
    const res = await fetchWithTimeout(url, 4500);
    if (res.ok) {
      const arr = await res.json();
      const last = Array.isArray(arr) ? arr[arr.length - 1] : null;
      const val = parseFloat(String(last?.valor || '').replace(',', '.'));
      if (Number.isFinite(val) && val >= 0) return { valor: val, data: last?.data || '' };
    }
  } catch (e) {}
  try {
    const arr = await fetchViaCorsProxy(url, 'json', 6000);
    const last = Array.isArray(arr) ? arr[arr.length - 1] : null;
    const val = parseFloat(String(last?.valor || '').replace(',', '.'));
    if (Number.isFinite(val) && val >= 0) return { valor: val, data: last?.data || '' };
  } catch (e) {}
  return null;
}

async function fetchBrasilApiTaxas() {
  const url = 'https://brasilapi.com.br/api/taxas/v1';
  let list = null;
  try {
    const res = await fetchWithTimeout(url, 4000);
    if (res.ok) list = await res.json();
  } catch (e) {}
  if (!Array.isArray(list)) {
    try {
      list = await fetchViaCorsProxy(url, 'json', 5500);
    } catch (e) {}
  }
  if (!Array.isArray(list)) return null;
  const out = {};
  list.forEach((item) => {
    const name = String(item?.nome || '').toLowerCase();
    const val = Number(item?.valor);
    if (!Number.isFinite(val) || val < 0) return;
    if (name === 'selic') out.selicAnnual = val;
    else if (name === 'cdi') out.cdiAnnual = val;
    else if (name === 'ipca') out.ipcaAnnual = val;
  });
  return Object.keys(out).length > 0 ? out : null;
}

async function fetchTesouroDiretoLiveBonds() {
  const url = 'https://www.tesourodireto.com.br/json/br/com/b3/tesourodireto/service/api/treasurybondsinfo.json';
  let json = null;
  try {
    const res = await fetchWithTimeout(url, 4500);
    if (res.ok) json = await res.json();
  } catch (e) {}
  if (!json) {
    try {
      json = await fetchViaCorsProxy(url, 'json', 7000);
    } catch (e) {}
  }
  const list = json?.response?.TrsrBdTradgList;
  if (!Array.isArray(list) || list.length === 0) return [];

  const picks = [];
  const seenGroups = new Set();
  list.forEach((entry) => {
    const bd = entry?.TrsrBd;
    if (!bd || !bd.nm) return;
    const name = String(bd.nm).trim();
    const invRate = Number(bd.anulInvstmtRate);
    const redRate = Number(bd.anulRedRate);
    const rate = invRate > 0 ? invRate : redRate;
    if (!Number.isFinite(rate) || rate <= 0) return;

    let group = '';
    let indexer = 'PRE';
    const lower = name.toLowerCase();
    if (lower.includes('selic')) {
      group = 'Tesouro Selic';
      indexer = 'SELIC';
    } else if (lower.includes('ipca') && !lower.includes('juros') && !lower.includes('renda+') && !lower.includes('educa+')) {
      group = 'Tesouro IPCA+';
      indexer = 'IPCA';
    } else if (lower.includes('prefixado') && !lower.includes('juros')) {
      group = 'Tesouro Prefixado';
      indexer = 'PRE';
    } else {
      return;
    }

    const matIso = typeof bd.mtrtyDt === 'string' ? bd.mtrtyDt.slice(0, 10) : '';
    const key = `${group}:${name}`;
    if (seenGroups.has(key)) return;
    seenGroups.add(key);

    picks.push({
      name,
      group,
      indexer,
      rate: Number(rate.toFixed(2)),
      maturityDate: matIso,
      unitPrice: Number(bd.untrInvstmtVal) || Number(bd.untrRedVal) || 0
    });
  });

  // Mantém até 2 títulos representativos por categoria (ordenados por vencimento mais próximo)
  const byGroup = new Map();
  picks
    .sort((a, b) => (a.maturityDate || '9999').localeCompare(b.maturityDate || '9999'))
    .forEach((p) => {
      const arr = byGroup.get(p.group) || [];
      if (arr.length < 2) {
        arr.push(p);
        byGroup.set(p.group, arr);
      }
    });

  return [
    ...(byGroup.get('Tesouro Selic') || []),
    ...(byGroup.get('Tesouro IPCA+') || []),
    ...(byGroup.get('Tesouro Prefixado') || [])
  ];
}

async function fetchLiveFixedIncomeAndTesouroRates() {
  const [bcbSelic, bcbCdi, bcbIpca, brasilApi, tesouroQuotes] = await Promise.all([
    fetchBcbSgsLatest(432),    // Meta Selic definida pelo Copom (% a.a.)
    fetchBcbSgsLatest(4389),   // Taxa CDI anualizada base 252 (% a.a.)
    fetchBcbSgsLatest(13522),  // IPCA acumulado 12 meses (% a.a.)
    fetchBrasilApiTaxas(),
    fetchTesouroDiretoLiveBonds()
  ]);

  const selicAnnual = bcbSelic?.valor ?? brasilApi?.selicAnnual ?? null;
  const cdiAnnual = bcbCdi?.valor ?? brasilApi?.cdiAnnual ?? (selicAnnual !== null ? Number(Math.max(0, selicAnnual - 0.10).toFixed(2)) : null);
  const ipcaAnnual = bcbIpca?.valor ?? brasilApi?.ipcaAnnual ?? null;

  const hasRates = selicAnnual !== null || cdiAnnual !== null || ipcaAnnual !== null;
  const hasTesouro = Array.isArray(tesouroQuotes) && tesouroQuotes.length > 0;
  if (!hasRates && !hasTesouro) {
    return { ok: false };
  }

  const sources = [];
  if (bcbSelic || bcbCdi || bcbIpca) sources.push('Banco Central');
  else if (brasilApi) sources.push('BrasilAPI');
  if (hasTesouro) sources.push('Tesouro Direto');

  const now = new Date();
  return {
    ok: true,
    selicAnnual: selicAnnual !== null ? Number(selicAnnual.toFixed(2)) : null,
    cdiAnnual: cdiAnnual !== null ? Number(cdiAnnual.toFixed(2)) : null,
    ipcaAnnual: ipcaAnnual !== null ? Number(ipcaAnnual.toFixed(2)) : null,
    tesouroQuotes: hasTesouro ? tesouroQuotes : [],
    source: sources.join(' + '),
    lastSync: formatB3CacheTimestamp(now.getTime()),
    lastSyncDate: now.toISOString().slice(0, 10)
  };
}

// Base estrutural factual das principais empresas e FIIs da B3
// Complementa os indicadores de mercado da API com fatos estruturais (fundação >30a, setor >100a, estatal/privada, porte)
const B3_COMPANY_PROFILES = {
  BBAS3: { name: 'Banco do Brasil', sector: 'Bancos', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: false, dividendos: true, tecnologia: true } },
  ITUB4: { name: 'Itaú Unibanco', sector: 'Bancos', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true, tecnologia: true, governanca: true } },
  ITUB3: { name: 'Itaú Unibanco ON', sector: 'Bancos', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true, tecnologia: true, governanca: true } },
  ITSA4: { name: 'Itaúsa', sector: 'Holding Financeira', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, dividendos: true, governanca: true } },
  BBDC4: { name: 'Bradesco', sector: 'Bancos', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, dividendos: true, tecnologia: true } },
  BBDC3: { name: 'Bradesco ON', sector: 'Bancos', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, dividendos: true, tecnologia: true } },
  SANB11: { name: 'Santander Brasil', sector: 'Bancos', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, dividendos: true, tecnologia: true } },
  BPAC11: { name: 'BTG Pactual', sector: 'Banco de Investimentos', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, tecnologia: true } },
  BBSE3: { name: 'BB Seguridade', sector: 'Seguros', assetClass: 'Ações', base: { tempoMercado: false, perenidade: true, tamanho: true, independencia: false, dividendos: true } },
  CXSE3: { name: 'Caixa Seguridade', sector: 'Seguros', assetClass: 'Ações', base: { tempoMercado: false, perenidade: true, tamanho: true, independencia: false, dividendos: true } },
  PSSA3: { name: 'Porto Seguro', sector: 'Seguros', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true, tecnologia: true, governanca: true } },
  B3SA3: { name: 'B3 (Brasil Bolsa Balcão)', sector: 'Serviços Financeiros', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true, tecnologia: true, governanca: true } },
  WEGE3: { name: 'WEG', sector: 'Bens Industriais / Motores', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true, tecnologia: true, governanca: true } },
  VALE3: { name: 'Vale', sector: 'Mineração', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true, tecnologia: true } },
  PETR4: { name: 'Petrobras PN', sector: 'Petróleo & Gás', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: false, vantagens: true, dividendos: true, tecnologia: true, governanca: false } },
  PETR3: { name: 'Petrobras ON', sector: 'Petróleo & Gás', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: false, vantagens: true, dividendos: true, tecnologia: true, governanca: false } },
  PRIO3: { name: 'PRIO (PetroRio)', sector: 'Petróleo & Gás', assetClass: 'Ações', base: { tempoMercado: false, perenidade: true, tamanho: true, independencia: true, tecnologia: true } },
  ELET3: { name: 'Eletrobras', sector: 'Energia Elétrica', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, tecnologia: true } },
  EGIE3: { name: 'Engie Brasil', sector: 'Energia Elétrica', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, dividendos: true, tecnologia: true, governanca: true } },
  TAEE11: { name: 'Taesa', sector: 'Transmissão de Energia', assetClass: 'Ações', base: { tempoMercado: false, perenidade: true, tamanho: false, independencia: false, dividendos: true } },
  ISAE4: { name: 'ISA Energia (ex-TRPL4)', sector: 'Transmissão de Energia', assetClass: 'Ações', base: { tempoMercado: false, perenidade: true, tamanho: true, independencia: true, dividendos: true } },
  TRPL4: { name: 'ISA CTEEP / ISA Energia', sector: 'Transmissão de Energia', assetClass: 'Ações', base: { tempoMercado: false, perenidade: true, tamanho: true, independencia: true, dividendos: true } },
  CPLE6: { name: 'Copel', sector: 'Energia Elétrica', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, dividendos: true } },
  CMIG4: { name: 'Cemig', sector: 'Energia Elétrica', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: false, dividendos: true } },
  EQTL3: { name: 'Equatorial Energia', sector: 'Energia Elétrica', assetClass: 'Ações', base: { tempoMercado: false, perenidade: true, tamanho: true, independencia: true, governanca: true } },
  CPFE3: { name: 'CPFL Energia', sector: 'Energia Elétrica', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, dividendos: true } },
  ALUP11: { name: 'Alupar', sector: 'Transmissão de Energia', assetClass: 'Ações', base: { tempoMercado: false, perenidade: true, tamanho: false, independencia: true, dividendos: true } },
  SBSP3: { name: 'Sabesp', sector: 'Saneamento', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true } },
  SAPR11: { name: 'Sanepar', sector: 'Saneamento', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: false, independencia: false, dividendos: true } },
  SAPR4: { name: 'Sanepar PN', sector: 'Saneamento', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: false, independencia: false, dividendos: true } },
  ABEV3: { name: 'Ambev', sector: 'Bebidas', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true, governanca: true } },
  KLBN11: { name: 'Klabin', sector: 'Papel e Celulose', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true, tecnologia: true, governanca: true } },
  KLBN4: { name: 'Klabin PN', sector: 'Papel e Celulose', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true, tecnologia: true, governanca: true } },
  SUZB3: { name: 'Suzano', sector: 'Papel e Celulose', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, tecnologia: true, governanca: true } },
  VIVT3: { name: 'Vivo (Telefônica Brasil)', sector: 'Telecomunicações', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true, tecnologia: true } },
  TIMS3: { name: 'TIM Brasil', sector: 'Telecomunicações', assetClass: 'Ações', base: { tempoMercado: false, perenidade: true, tamanho: true, independencia: true, dividendos: true, tecnologia: true } },
  RADL3: { name: 'Raia Drogasil (RD Saúde)', sector: 'Varejo Farmacêutico', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, tecnologia: true, governanca: true } },
  RENT3: { name: 'Localiza', sector: 'Locação de Veículos', assetClass: 'Ações', base: { tempoMercado: true, perenidade: false, tamanho: true, independencia: true, vantagens: true, tecnologia: true, governanca: true } },
  EMBR3: { name: 'Embraer', sector: 'Aviação & Defesa', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, tecnologia: true, governanca: true } },
  GGBR4: { name: 'Gerdau', sector: 'Siderurgia', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, dividendos: true, governanca: true } },
  TOTS3: { name: 'TOTVS', sector: 'Software & Tecnologia', assetClass: 'Ações', base: { tempoMercado: true, perenidade: false, tamanho: true, independencia: true, vantagens: true, tecnologia: true, governanca: true } },
  LREN3: { name: 'Lojas Renner', sector: 'Varejo Vestuário', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: false, independencia: true, tecnologia: true, governanca: true } },
  MGLU3: { name: 'Magazine Luiza', sector: 'Varejo', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: false, independencia: true, tecnologia: true } },
  BLAU3: { name: 'Blau Farmacêutica', sector: 'Farmacêutico', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: false, independencia: true, tecnologia: true, governanca: true } },
  FLRY3: { name: 'Fleury', sector: 'Saúde / Diagnósticos', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: false, independencia: true, dividendos: true, tecnologia: true, governanca: true } },
  HYPE3: { name: 'Hypera Pharma', sector: 'Farmacêutico', assetClass: 'Ações', base: { tempoMercado: false, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true, tecnologia: true } },
  MULT3: { name: 'Multiplan', sector: 'Shoppings', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, dividendos: true, governanca: true } },
  CSAN3: { name: 'Cosan', sector: 'Energia & Logística', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true } },
  VBBR3: { name: 'Vibra Energia', sector: 'Distribuição de Combustíveis', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, vantagens: true, dividendos: true } },
  UGPA3: { name: 'Ultrapar', sector: 'Energia & Logística', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: true, independencia: true, dividendos: true } },
  SLCE3: { name: 'SLC Agrícola', sector: 'Agronegócio', assetClass: 'Ações', base: { tempoMercado: true, perenidade: true, tamanho: false, independencia: true, dividendos: true, tecnologia: true, governanca: true } },
  MXRF11: { name: 'Maxi Renda FII', sector: 'FII de Papel (CRI)', assetClass: 'FIIs', base: { fiiVacancia: true, fiiDiversificacao: true, fiiDividendos: true, fiiLiquidez: true, fiiPatrimonio: true, fiiGestao: true, fiiAlavancagem: true } },
  HGLG11: { name: 'Pátria Logística FII', sector: 'FII Logístico', assetClass: 'FIIs', base: { fiiVacancia: true, fiiDiversificacao: true, fiiEmissoes: true, fiiDividendos: true, fiiLiquidez: true, fiiPatrimonio: true, fiiLocalizacao: true, fiiGestao: true } },
  XPML11: { name: 'XP Malls FII', sector: 'FII de Shoppings', assetClass: 'FIIs', base: { fiiVacancia: true, fiiDiversificacao: true, fiiDividendos: true, fiiLiquidez: true, fiiPatrimonio: true, fiiLocalizacao: true, fiiGestao: true } },
  KNRI11: { name: 'Kinea Renda Imobiliária', sector: 'FII Híbrido', assetClass: 'FIIs', base: { fiiVacancia: true, fiiDiversificacao: true, fiiEmissoes: true, fiiPerformance: true, fiiDividendos: true, fiiLiquidez: true, fiiPatrimonio: true, fiiLocalizacao: true, fiiGestao: true, fiiAlavancagem: true } },
  BTLG11: { name: 'BTG Pactual Logística', sector: 'FII Logístico', assetClass: 'FIIs', base: { fiiVacancia: true, fiiDiversificacao: true, fiiPerformance: true, fiiDividendos: true, fiiLiquidez: true, fiiPatrimonio: true, fiiLocalizacao: true, fiiGestao: true } },
  VISC11: { name: 'Vinci Shopping Centers', sector: 'FII de Shoppings', assetClass: 'FIIs', base: { fiiVacancia: true, fiiDiversificacao: true, fiiDividendos: true, fiiLiquidez: true, fiiPatrimonio: true, fiiLocalizacao: true, fiiGestao: true } },
  XPLG11: { name: 'XP Log FII', sector: 'FII Logístico', assetClass: 'FIIs', base: { fiiVacancia: true, fiiDiversificacao: true, fiiDividendos: true, fiiLiquidez: true, fiiPatrimonio: true, fiiLocalizacao: true, fiiGestao: true } },
  KNCR11: { name: 'Kinea Rendimentos Imob.', sector: 'FII de Papel (CDI)', assetClass: 'FIIs', base: { fiiVacancia: true, fiiDiversificacao: true, fiiPerformance: true, fiiDividendos: true, fiiLiquidez: true, fiiPatrimonio: true, fiiLocalizacao: true, fiiGestao: true, fiiAlavancagem: true } },
  BRCO11: { name: 'Bresco Logística FII', sector: 'FII Logístico', assetClass: 'FIIs', base: { fiiVacancia: true, fiiDiversificacao: true, fiiEmissoes: true, fiiPerformance: true, fiiDividendos: true, fiiLiquidez: true, fiiPatrimonio: true, fiiLocalizacao: true, fiiGestao: true, fiiAlavancagem: true } }
};

const CRITERIA_LABELS_MAP = {
  roe: 'ROE',
  cagr: 'CAGR',
  dividendos: 'Dividendos',
  tecnologia: 'Tecnologia',
  tempoMercado: 'Tempo',
  vantagens: 'Liderança',
  perenidade: 'Perenidade',
  tamanho: 'Tamanho',
  governanca: 'Governança',
  independencia: 'Independência',
  endividamento: 'Endividamento',
  fiiVacancia: 'Vacância',
  fiiDiversificacao: 'Diversificação',
  fiiPvp: 'P/VP',
  fiiEmissoes: 'Emissões',
  fiiPerformance: 'Sem Tx. Perf.',
  fiiDividendos: 'Rendimentos',
  fiiLiquidez: 'Liquidez',
  fiiPatrimonio: 'Patrimônio',
  fiiLocalizacao: 'Ativos',
  fiiGestao: 'Gestão',
  fiiAlavancagem: 'Alavancagem'
};

function buildAutoCriteriaFromQuote(quote, rawTicker = '', assetClassOverride = null) {
  const updates = {};
  const filledSet = new Set();
  const clean = String(rawTicker || quote?.ticker || '').trim().toUpperCase().replace(/\.SA$/, '');
  const profile = B3_COMPANY_PROFILES[clean] || null;
  const effectiveClass = assetClassOverride || profile?.assetClass || 'Ações';
  const isFii = effectiveClass === 'FIIs';

  // 1) Aplica fatos estruturais conhecidos do ativo na B3 (se catalogado)
  if (profile && profile.base) {
    const validIds = new Set(getCriteriaForAssetClass(effectiveClass).map((c) => c.id));
    Object.entries(profile.base).forEach(([k, v]) => {
      if (typeof v === 'boolean' && validIds.has(k)) {
        updates[k] = v;
        filledSet.add(CRITERIA_LABELS_MAP[k] || k);
      }
    });
  }

  // 2) Dados ao vivo da API sempre têm prioridade sobre qualquer padrão
  if (quote) {
    if (isFii) {
      if (quote.pvp !== null && Number.isFinite(quote.pvp) && quote.pvp > 0) {
        updates.fiiPvp = quote.pvp <= 1.05;
        filledSet.add('P/VP');
      }
      if (quote.dividendYield !== null && Number.isFinite(quote.dividendYield)) {
        updates.fiiDividendos = quote.dividendYield > 0;
        filledSet.add('Rendimentos');
      }
      if (quote.marketCap !== null && Number.isFinite(quote.marketCap) && quote.marketCap > 0) {
        updates.fiiPatrimonio = quote.marketCap >= 500000000;
        filledSet.add('Patrimônio');
      }
    } else {
      if (quote.roe !== null && Number.isFinite(quote.roe)) {
        updates.roe = quote.roe > 5;
        filledSet.add('ROE');
      }
      if (quote.cagr !== null && Number.isFinite(quote.cagr)) {
        updates.cagr = quote.cagr > 5;
        filledSet.add('CAGR');
      }
      if (quote.dividendYield !== null && Number.isFinite(quote.dividendYield)) {
        updates.dividendos = quote.dividendYield > 0;
        filledSet.add('Dividendos');
      }
      if (quote.marketCap !== null && Number.isFinite(quote.marketCap) && quote.marketCap > 0) {
        updates.tamanho = quote.marketCap >= 15000000000;
        filledSet.add('Tamanho');
      }
      if (quote.netDebtToEbitda !== null && Number.isFinite(quote.netDebtToEbitda)) {
        updates.endividamento = quote.netDebtToEbitda < 2;
        filledSet.add('Endividamento');
      } else if (quote.netDebt !== null && Number.isFinite(quote.netDebt) && quote.netDebt <= 0) {
        updates.endividamento = true;
        filledSet.add('Endividamento');
      }
    }
  }

  return { updates, filledLabels: Array.from(filledSet), profile };
}

// ========================================================================
// BLOQUEIO POR PIN DE 4 DÍGITOS (100% OFFLINE / LOCALSTORAGE)
// ========================================================================
const DEFAULT_PIN_CONFIG = {
  enabled: false,
  pinHash: '',
  requireOnOpen: true,
  autoLockOnHide: true,
  hint: ''
};

function hashPinCode(rawPin) {
  const str = `financas-pin-salt-v1:${String(rawPin || '').trim()}:2026`;
  let h1 = 0x811c9dc5;
  let h2 = 5381;
  for (let r = 0; r < 12; r++) {
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i) ^ (r * 31);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 = ((h2 << 5) + h2) ^ c;
    }
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}-${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function loadPinConfig() {
  try {
    const saved = localStorage.getItem('financas_pin_config');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        return {
          ...DEFAULT_PIN_CONFIG,
          ...parsed,
          requireOnOpen: parsed.requireOnOpen !== false,
          enabled: Boolean(parsed.enabled && parsed.pinHash)
        };
      }
    }
  } catch (e) {}
  return { ...DEFAULT_PIN_CONFIG };
}

function savePinConfig(cfg) {
  try {
    localStorage.setItem('financas_pin_config', JSON.stringify(cfg));
  } catch (e) {}
}

// ========================================================================
