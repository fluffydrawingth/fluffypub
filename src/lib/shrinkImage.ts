// Shrinks a picture in the browser before it is uploaded, so visitors don't
// download multi-megabyte originals. Returns the original file whenever
// shrinking isn't safe or wouldn't make it smaller.

const MAX_EDGE = 2000;
const SMALL_ENOUGH_BYTES = 300 * 1024;

// Payment slips and payout proofs are evidence, so they are stored as sent.
// Theme images are stored as sent because the crop editor saves its zoom
// relative to the original's pixel size (it uploads its own small crop).
const KEEP_ORIGINAL_FOLDERS = ['slips', 'payouts', 'theme'];

// Animated PNG / WebP would lose every frame but the first on a canvas.
async function isAnimated(file: File): Promise<boolean> {
  if (file.type === 'image/jpeg') return false;
  const head = new TextDecoder('latin1').decode(await file.slice(0, 256 * 1024).arrayBuffer());
  return file.type === 'image/png' ? head.includes('acTL') : head.includes('ANIM');
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality));

function hasTransparency(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  const { data } = ctx.getImageData(0, 0, w, h);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
  return false;
}

export async function shrinkImage(file: File, folder: string): Promise<File> {
  if (KEEP_ORIGINAL_FOLDERS.includes(folder)) return file;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return file;

  const url = URL.createObjectURL(file);
  try {
    if (await isAnimated(file)) return file;
    const img = await loadImage(url);
    const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    if (scale === 1 && file.size <= SMALL_ENOUGH_BYTES) return file;

    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);

    let blob = await toBlob(canvas, 'image/webp', 0.9);
    // Safari can't write WebP and hands back a PNG instead.
    if (blob?.type !== 'image/webp') {
      blob = hasTransparency(ctx, w, h)
        ? await toBlob(canvas, 'image/png')
        : await toBlob(canvas, 'image/jpeg', 0.9);
    }
    if (!blob || blob.size >= file.size) return file;

    const base = file.name.replace(/\.[^.]+$/, '') || 'image';
    const ext = blob.type === 'image/jpeg' ? 'jpg' : blob.type.split('/')[1];
    return new File([blob], `${base}.${ext}`, { type: blob.type });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}
