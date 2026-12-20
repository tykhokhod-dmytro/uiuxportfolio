import sharp from 'sharp';
import type { ImageMetadata } from 'astro';

// A 16px-wide copy of an image as a data URI, built once per file at build time. Cards paint it
// blurred under the real cover, so a card shows its own colours while the cover is still loading.
const cache = new Map<string, Promise<string>>();

export function placeholder(image: ImageMetadata): Promise<string> {
    // Astro keeps the source path on imported images as a non-enumerable fsPath.
    const raw = (image as ImageMetadata & { fsPath?: string }).fsPath;
    if (!raw) return Promise.resolve('');
    const path = raw.replace(/\?.*$/, '').replace(/^\/@fs/, '');
    if (!cache.has(path)) {
        cache.set(
            path,
            sharp(path)
                .resize(16)
                .webp({ quality: 50 })
                .toBuffer()
                .then((buffer) => `data:image/webp;base64,${buffer.toString('base64')}`)
                .catch(() => ''),
        );
    }
    return cache.get(path)!;
}
