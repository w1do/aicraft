import { describe, expect, it, vi } from 'vitest';
import { ogImageSize, readOgImageSize } from '../src/lib/server/og-image';

function png(width: number, height: number): Buffer {
  const bytes = Buffer.alloc(33);
  Buffer.from('89504e470d0a1a0a', 'hex').copy(bytes, 0);
  bytes.writeUInt32BE(13, 8);
  bytes.write('IHDR', 12, 'latin1');
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  bytes.writeUInt8(8, 24);
  bytes.writeUInt8(2, 25);
  return bytes;
}

function jpeg(width: number, height: number): Buffer {
  const app0 = Buffer.alloc(18);
  app0.writeUInt16BE(0xffe0, 0);
  app0.writeUInt16BE(16, 2);
  app0.write('JFIF\0', 4, 'latin1');
  app0.writeUInt8(1, 9);
  app0.writeUInt8(1, 10);
  app0.writeUInt8(0, 11);
  app0.writeUInt16BE(1, 12);
  app0.writeUInt16BE(1, 14);

  const sof = Buffer.alloc(19);
  sof.writeUInt16BE(0xffc0, 0);
  sof.writeUInt16BE(17, 2);
  sof.writeUInt8(8, 4);
  sof.writeUInt16BE(height, 5);
  sof.writeUInt16BE(width, 7);
  sof.writeUInt8(3, 9);

  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof, Buffer.from([0xff, 0xd9])]);
}

function webpLossy(width: number, height: number): Buffer {
  const bytes = Buffer.alloc(30);
  bytes.write('RIFF', 0, 'latin1');
  bytes.writeUInt32LE(22, 4);
  bytes.write('WEBP', 8, 'latin1');
  bytes.write('VP8 ', 12, 'latin1');
  bytes.writeUInt32LE(10, 16);
  bytes.writeUInt8(0x10, 20);
  bytes.writeUInt8(0x00, 21);
  bytes.writeUInt8(0x00, 22);
  bytes.writeUInt8(0x9d, 23);
  bytes.writeUInt8(0x01, 24);
  bytes.writeUInt8(0x2a, 25);
  bytes.writeUInt16LE(width, 26);
  bytes.writeUInt16LE(height, 28);
  return bytes;
}

function responder(body: Buffer | null, init: ResponseInit = { status: 206 }): typeof fetch {
  return vi.fn(async () => new Response(body ? new Uint8Array(body) : null, init)) as unknown as typeof fetch;
}

describe('readOgImageSize', () => {
  it('читает размеры JPEG из SOF и запрашивает начало файла', async () => {
    const fetcher = responder(jpeg(1200, 630));

    expect(await readOgImageSize('https://media.test/og.jpg', fetcher)).toEqual({
      width: 1200,
      height: 630,
      type: 'image/jpeg',
    });
    expect(fetcher).toHaveBeenCalledWith('https://media.test/og.jpg', expect.objectContaining({ headers: { Range: 'bytes=0-4095' } }));
  });

  it('читает размеры PNG из IHDR', async () => {
    expect(await readOgImageSize('https://media.test/og.png', responder(png(1200, 630)))).toEqual({
      width: 1200,
      height: 630,
      type: 'image/png',
    });
  });

  it('читает размеры WebP с потерями', async () => {
    expect(await readOgImageSize('https://media.test/og.webp', responder(webpLossy(1200, 630)))).toEqual({
      width: 1200,
      height: 630,
      type: 'image/webp',
    });
  });

  it('на чужой формат и битые байты отвечает null', async () => {
    expect(await readOgImageSize('https://media.test/og.gif', responder(Buffer.from('GIF89a')))).toBeNull();
    expect(await readOgImageSize('https://media.test/og-empty', responder(null, { status: 200 }))).toBeNull();
    expect(await readOgImageSize('https://media.test/og-404', responder(Buffer.from('nope'), { status: 404 }))).toBeNull();
  });
});

describe('ogImageSize', () => {
  it('кэширует размеры по адресу картинки', async () => {
    const fetcher = responder(jpeg(4000, 3114));
    const url = 'https://media.test/cached.jpg';

    expect(await ogImageSize(url, fetcher)).toEqual({ width: 4000, height: 3114, type: 'image/jpeg' });
    expect(await ogImageSize(url, fetcher)).toEqual({ width: 4000, height: 3114, type: 'image/jpeg' });
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it('на сбое сети отдаёт null и не ходит в сеть повторно', async () => {
    const fetcher = vi.fn(async () => {
      throw new Error('ECONNRESET');
    }) as unknown as typeof fetch;
    const url = 'https://media.test/offline.jpg';

    expect(await ogImageSize(url, fetcher)).toBeNull();

    const retry = responder(jpeg(1200, 630));
    expect(await ogImageSize(url, retry)).toBeNull();
    expect(retry).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it('на зависшем хосте укладывается в таймаут и кэширует промах', async () => {
    const fetcher = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    ) as unknown as typeof fetch;
    const url = 'https://media.test/hang.jpg';
    const started = Date.now();

    expect(await ogImageSize(url, fetcher, 20)).toBeNull();
    expect(Date.now() - started).toBeLessThan(500);

    const retry = responder(jpeg(1200, 630));
    expect(await ogImageSize(url, retry, 20)).toBeNull();
    expect(retry).not.toHaveBeenCalled();
  });

  it('не ходит в сеть без адреса и для неабсолютного адреса', async () => {
    const fetcher = responder(jpeg(1200, 630));

    expect(await ogImageSize(null, fetcher)).toBeNull();
    expect(await ogImageSize('/media/og.jpg', fetcher)).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });
});
