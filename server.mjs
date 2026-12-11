import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { handler as ssrHandler } from './dist/server/entry.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.join(root, 'dist', 'client');
const port = Number(process.env.PORT || 4321);
const host = process.env.HOST || '0.0.0.0';

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.pdf': 'application/pdf',
};

// Хешированные файлы сборки и шрифты живут вечно, остальные — час в браузере и сутки на CDN.
// Шрифты не хешируются, но меняются только вместе с именем файла (и preload в BaseLayout).
function cacheControl(pathname) {
  if (
    pathname.startsWith('/_astro/') ||
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/fonts/')
  ) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800';
}

function resolveFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return undefined;
  }
  const normalized = path.posix.normalize(decoded);
  if (normalized.includes('\0')) return undefined;
  const filePath = path.join(clientRoot, normalized);
  if (filePath !== clientRoot && !filePath.startsWith(clientRoot + path.sep)) return undefined;
  if (!path.extname(filePath)) return undefined;
  try {
    const stats = fs.statSync(filePath);
    return stats.isFile() ? { filePath, stats } : undefined;
  } catch {
    return undefined;
  }
}

function notModified(req, etag, mtimeMs) {
  const ifNoneMatch = req.headers['if-none-match'];
  if (ifNoneMatch && ifNoneMatch.split(',').map((value) => value.trim()).includes(etag)) return true;
  const ifModifiedSince = req.headers['if-modified-since'];
  if (ifModifiedSince) {
    const since = Date.parse(ifModifiedSince);
    if (!Number.isNaN(since) && Math.floor(mtimeMs / 1000) * 1000 <= since) return true;
  }
  return false;
}

function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header || '');
  if (!match) return undefined;
  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) return undefined;
  const start = rawStart ? Number(rawStart) : size - Number(rawEnd);
  const end = rawStart ? (rawEnd ? Number(rawEnd) : size - 1) : size - 1;
  if (Number.isNaN(start) || Number.isNaN(end) || start > end || start < 0 || end >= size) return undefined;
  return { start, end };
}

// Сжимаем только текст: woff2, png, jpeg, webp, avif и видео от gzip только растут.
const COMPRESSIBLE_TYPES = [
  /^text\//,
  /^application\/(?:[\w.+-]*\+)?(?:json|xml)$/,
  /^application\/(?:javascript|ecmascript|x-javascript)$/,
  /^image\/svg\+xml$/,
];
const BROTLI_OPTIONS = {
  params: {
    [zlib.constants.BROTLI_PARAM_QUALITY]: 4,
    [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT,
  },
};
const GZIP_OPTIONS = { level: 6 };

function isCompressible(type) {
  const mime = String(type || '').split(';')[0].trim().toLowerCase();
  return COMPRESSIBLE_TYPES.some((pattern) => pattern.test(mime));
}

/** Кодировка из Accept-Encoding: br предпочтительнее gzip, q=0 отключает кодировку. */
function negotiateEncoding(header) {
  if (!header) return undefined;
  const qualities = new Map();
  for (const part of String(header).split(',')) {
    const [rawName, ...params] = part.trim().toLowerCase().split(';');
    const name = rawName.trim();
    if (!name) continue;
    let quality = 1;
    for (const param of params) {
      const [key, value] = param.split('=');
      if (key?.trim() === 'q') quality = Number(value);
    }
    if (!(quality > 0)) continue;
    qualities.set(name, Math.max(qualities.get(name) ?? 0, quality));
  }
  const brotli = qualities.get('br');
  const gzip = qualities.get('gzip') ?? qualities.get('x-gzip');
  if (brotli && (!gzip || brotli >= gzip)) return 'br';
  return gzip ? 'gzip' : undefined;
}

function headerKey(headers, name) {
  return Object.keys(headers).find((key) => key.toLowerCase() === name);
}

function mergeVary(value, addition) {
  const items = String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
  const known = items.map((item) => item.toLowerCase());
  return known.includes(addition.toLowerCase()) ? items.join(', ') : [...items, addition].join(', ');
}

/**
 * Сжимает ответ SSR на лету: подменяет writeHead/write/end у res, тело идёт через zlib-поток,
 * поэтому страница не буферизуется целиком. Ответы без тела и нетекстовые типы не трогаем.
 */
function enableCompression(req, res) {
  if (req.method === 'HEAD') return;
  const encoding = negotiateEncoding(req.headers['accept-encoding']);
  if (!encoding) return;

  const write = res.write.bind(res);
  const end = res.end.bind(res);
  const writeHead = res.writeHead;
  let compressor;

  res.writeHead = function (status, ...args) {
    const statusMessage = typeof args[0] === 'string' ? args.shift() : undefined;
    const headers = args[0] && typeof args[0] === 'object' ? args[0] : {};
    const typeKey = headerKey(headers, 'content-type');
    const type = typeKey ? headers[typeKey] : res.getHeader('content-type');

    if (status >= 200 && status < 300 && status !== 204 && status !== 205 && isCompressible(type)) {
      const encodingKey = headerKey(headers, 'content-encoding') || 'Content-Encoding';
      const lengthKey = headerKey(headers, 'content-length');
      const varyKey = headerKey(headers, 'vary') || 'Vary';
      if (lengthKey) delete headers[lengthKey];
      headers[encodingKey] = encoding;
      headers[varyKey] = mergeVary(headers[varyKey], 'Accept-Encoding');
      res.removeHeader('content-length');
      res.setHeader('content-encoding', encoding);
      res.setHeader('vary', headers[varyKey]);

      compressor = encoding === 'br' ? zlib.createBrotliCompress(BROTLI_OPTIONS) : zlib.createGzip(GZIP_OPTIONS);
      compressor.on('data', (chunk) => write(chunk));
      compressor.on('end', () => end());
      compressor.on('error', (error) => {
        console.error('[server] compression error:', error);
        res.destroy();
      });
      res.on('close', () => {
        if (compressor && !compressor.destroyed) compressor.destroy();
      });
      res.write = function (chunk, chunkEncoding, callback) {
        if (chunk === undefined || chunk === null) return true;
        const done = typeof chunkEncoding === 'function' ? chunkEncoding : callback;
        return compressor.write(chunk, typeof chunkEncoding === 'string' ? chunkEncoding : undefined, done);
      };
      res.end = function (chunk, chunkEncoding, callback) {
        const done = typeof chunkEncoding === 'function' ? chunkEncoding : callback;
        if (chunk !== undefined && chunk !== null) {
          compressor.write(chunk, typeof chunkEncoding === 'string' ? chunkEncoding : undefined);
        }
        if (typeof done === 'function') compressor.once('end', done);
        compressor.end();
        return res;
      };
    }

    return statusMessage === undefined
      ? writeHead.call(res, status, headers)
      : writeHead.call(res, status, statusMessage, headers);
  };
}

/** Отдаёт статику с долгим кешем, ETag и Range. Возвращает true, если запрос обработан. */
function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const file = resolveFile(pathname);
  if (!file) return false;

  const { filePath, stats } = file;
  const etag = `W/"${stats.size.toString(16)}-${Math.floor(stats.mtimeMs).toString(16)}"`;
  const headers = {
    'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': cacheControl(pathname),
    ETag: etag,
    'Last-Modified': stats.mtime.toUTCString(),
    'Accept-Ranges': 'bytes',
  };

  if (notModified(req, etag, stats.mtimeMs)) {
    res.writeHead(304, headers);
    res.end();
    return true;
  }

  const range = parseRange(req.headers.range, stats.size);
  if (range) {
    const length = range.end - range.start + 1;
    res.writeHead(206, {
      ...headers,
      'Content-Range': `bytes ${range.start}-${range.end}/${stats.size}`,
      'Content-Length': length,
    });
    if (req.method === 'HEAD') {
      res.end();
      return true;
    }
    fs.createReadStream(filePath, { start: range.start, end: range.end }).pipe(res);
    return true;
  }

  res.writeHead(200, { ...headers, 'Content-Length': stats.size });
  if (req.method === 'HEAD') {
    res.end();
    return true;
  }
  fs.createReadStream(filePath).pipe(res);
  return true;
}

const server = http.createServer((req, res) => {
  const url = req.url || '/';
  const pathname = url.split('?')[0].split('#')[0];
  if (serveStatic(req, res, pathname)) return;
  try {
    enableCompression(req, res);
    ssrHandler(req, res, () => {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    });
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Internal server error');
    }
  }
});

server.listen(port, host, () => {
  console.log(`[server] listening on http://${host}:${port}`);
});
