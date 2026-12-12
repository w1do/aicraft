import type { ImageSize } from '../../shared/seo/meta/meta';
import { apiCache } from './cache';

export const OG_IMAGE_HEAD_BYTES = 4096;
export const OG_IMAGE_TAG = 'og:image';
export const OG_IMAGE_TIMEOUT_MS = 1500;

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

async function readHead(url: string, fetcher: Fetcher, timeoutMs: number): Promise<Buffer | null> {
  const response = await fetcher(url, {
    headers: { Range: `bytes=0-${OG_IMAGE_HEAD_BYTES - 1}` },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) return null;

  const reader = response.body?.getReader();
  if (!reader) {
    const body = Buffer.from(await response.arrayBuffer());
    return body.subarray(0, OG_IMAGE_HEAD_BYTES);
  }

  const chunks: Uint8Array[] = [];
  let length = 0;
  while (length < OG_IMAGE_HEAD_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    length += value.length;
  }
  await reader.cancel();
  return Buffer.concat(chunks, length).subarray(0, OG_IMAGE_HEAD_BYTES);
}

function pngSize(bytes: Buffer): ImageSize | null {
  if (bytes.length < 24) return null;
  if (bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a') return null;
  if (bytes.toString('latin1', 12, 16) !== 'IHDR') return null;
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  return width > 0 && height > 0 ? { width, height, type: 'image/png' } : null;
}

function jpegSize(bytes: Buffer): ImageSize | null {
  if (bytes.length < 4) return null;
  if (bytes.readUInt8(0) !== 0xff || bytes.readUInt8(1) !== 0xd8) return null;

  let offset = 2;
  while (offset + 9 <= bytes.length) {
    if (bytes.readUInt8(offset) !== 0xff) return null;
    const marker = bytes.readUInt8(offset + 1);
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      offset += 2;
      continue;
    }
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isFrame) {
      const height = bytes.readUInt16BE(offset + 5);
      const width = bytes.readUInt16BE(offset + 7);
      return width > 0 && height > 0 ? { width, height, type: 'image/jpeg' } : null;
    }
    const length = bytes.readUInt16BE(offset + 2);
    if (length < 2) return null;
    offset += 2 + length;
  }
  return null;
}

function webpSize(bytes: Buffer): ImageSize | null {
  if (bytes.length < 30) return null;
  if (bytes.toString('latin1', 0, 4) !== 'RIFF' || bytes.toString('latin1', 8, 12) !== 'WEBP') return null;

  const chunk = bytes.toString('latin1', 12, 16);
  if (chunk === 'VP8 ') {
    if (bytes.readUInt8(23) !== 0x9d || bytes.readUInt8(24) !== 0x01 || bytes.readUInt8(25) !== 0x2a) return null;
    const width = bytes.readUInt16LE(26) & 0x3fff;
    const height = bytes.readUInt16LE(28) & 0x3fff;
    return width > 0 && height > 0 ? { width, height, type: 'image/webp' } : null;
  }
  if (chunk === 'VP8L') {
    if (bytes.readUInt8(20) !== 0x2f) return null;
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1, type: 'image/webp' };
  }
  if (chunk === 'VP8X') {
    return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1, type: 'image/webp' };
  }
  return null;
}

function imageSize(bytes: Buffer): ImageSize | null {
  try {
    return pngSize(bytes) ?? jpegSize(bytes) ?? webpSize(bytes);
  } catch {
    return null;
  }
}

export async function readOgImageSize(
  url: string,
  fetcher: Fetcher = fetch,
  timeoutMs: number = OG_IMAGE_TIMEOUT_MS,
): Promise<ImageSize | null> {
  const head = await readHead(url, fetcher, timeoutMs);
  return head ? imageSize(head) : null;
}

export async function ogImageSize(
  url: string | null | undefined,
  fetcher: Fetcher = fetch,
  timeoutMs: number = OG_IMAGE_TIMEOUT_MS,
): Promise<ImageSize | null> {
  const target = url?.trim();
  if (!target || !/^https?:\/\//i.test(target)) return null;
  return apiCache.get(`OG ${target}`, [OG_IMAGE_TAG], async () => {
    try {
      return await readOgImageSize(target, fetcher, timeoutMs);
    } catch {
      return null;
    }
  });
}
