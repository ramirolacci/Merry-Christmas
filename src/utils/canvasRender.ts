import { FRAME_STYLES } from '../data/frames';
import { getStickerById } from '../data/stickers';
import type { DrawStroke, PlacedSticker } from '../store/useBoothStore';
import { renderStroke } from './brushEngine';

export const STRIP_WIDTH = 600;
export const STRIP_HEIGHT = 1800;

export interface StripRenderConfig {
  photos: (string | null)[];
  frameId: string;
  caption: string;
  strokes: DrawStroke[];
  stickers: PlacedSticker[];
  showWatermark?: boolean;
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadImageCached(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      imageCache.delete(src);
      reject(err);
    };
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) * 0.5;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) * 0.5;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Renders the full decorated photobooth strip (4 photos + border + drawings + stickers + caption)
 * onto the given canvas. Used identically by:
 * 1) Decorate preview
 * 2) PNG HD export
 * 3) 3D Snow Globe texture
 */
export async function renderPhotoStripToCanvas(
  canvas: HTMLCanvasElement,
  config: StripRenderConfig,
): Promise<void> {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const scale = w / STRIP_WIDTH;
  const frame = FRAME_STYLES.find((f) => f.id === config.frameId) ?? FRAME_STYLES[0];

  ctx.clearRect(0, 0, w, h);

  // 1. Frame background
  ctx.save();
  if (frame.type === 'candy') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // Candy cane diagonal stripes across the entire strip (borders + dividers between photos)
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 22 * scale;
    const step = 48 * scale;
    for (let x = -h; x < w + h; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = frame.background;
    ctx.fillRect(0, 0, w, h);

    // Subtle festive inner pinstripe
    ctx.strokeStyle = `${frame.accent}55`;
    ctx.lineWidth = 4 * scale;
    ctx.strokeRect(12 * scale, 12 * scale, w - 24 * scale, h - 24 * scale);
  }
  ctx.restore();

  // 2. Four vertical photo slots
  const padX = 44 * scale;
  const padTop = 44 * scale;
  const gapY = 26 * scale;
  const footerH = 166 * scale;
  const slotW = w - padX * 2;
  const slotH = (h - padTop - footerH - gapY * 3) / 4;

  const loadedPhotos = await Promise.all(
    config.photos.map((src) => (src ? loadImageCached(src).catch(() => null) : Promise.resolve(null))),
  );

  for (let i = 0; i < 4; i++) {
    const sx = padX;
    const sy = padTop + i * (slotH + gapY);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(sx, sy, slotW, slotH, 10 * scale);
    ctx.clip();

    const img = loadedPhotos[i];
    if (img) {
      drawCoverImage(ctx, img, sx, sy, slotW, slotH);
    } else {
      // Empty slot festive placeholder
      const grad = ctx.createLinearGradient(sx, sy, sx, sy + slotH);
      grad.addColorStop(0, '#164e34');
      grad.addColorStop(1, '#0b2b1d');
      ctx.fillStyle = grad;
      ctx.fillRect(sx, sy, slotW, slotH);

      ctx.fillStyle = 'rgba(254, 252, 232, 0.35)';
      ctx.font = `600 ${28 * scale}px "Fredoka", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Photo ${i + 1}`, sx + slotW * 0.5, sy + slotH * 0.5);
    }
    ctx.restore();

    // Crisp thin border around each photo so it pops cleanly over candy stripes
    ctx.strokeStyle = frame.type === 'candy' ? '#ffffff' : 'rgba(0, 0, 0, 0.16)';
    ctx.lineWidth = (frame.type === 'candy' ? 5 : 2) * scale;
    ctx.beginPath();
    ctx.roundRect(sx, sy, slotW, slotH, 8 * scale);
    ctx.stroke();
  }

  // 3. Caption text at bottom (with crisp white plate on candy frame for high legibility)
  ctx.save();
  if (frame.type === 'candy') {
    const plateY = h - footerH + 14 * scale;
    const plateH = footerH - 36 * scale;
    ctx.fillStyle = 'rgba(255, 253, 247, 0.96)';
    ctx.beginPath();
    ctx.roundRect(padX, plateY, slotW, plateH, 8 * scale);
    ctx.fill();
  }
  ctx.fillStyle = frame.textColor;
  ctx.font = `400 ${46 * scale}px "Berkshire Swash", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const captionY = h - footerH * 0.54;
  ctx.fillText(config.caption || 'Happy Holidays 2026', w * 0.5, captionY, w - padX * 2);

  if (config.showWatermark) {
    ctx.fillStyle = `${frame.textColor}99`;
    ctx.font = `600 ${16 * scale}px "DM Sans", sans-serif`;
    ctx.fillText('✦ Merry Globe ✦', w * 0.5, h - 34 * scale);
  }
  ctx.restore();

  // 4. Drawing strokes (rendered on an isolated offscreen canvas so Eraser never erases photos!)
  if (config.strokes.length > 0) {
    const drawLayer = document.createElement('canvas');
    drawLayer.width = w;
    drawLayer.height = h;
    const dCtx = drawLayer.getContext('2d');
    if (dCtx) {
      for (const stroke of config.strokes) {
        renderStroke(dCtx, stroke, w, h);
      }
      ctx.drawImage(drawLayer, 0, 0);
    }
  }

  // 5. Placed stickers & cut-outs
  if (config.stickers.length > 0) {
    const loadedStickers = await Promise.all(
      config.stickers.map(async (st) => {
        const asset = getStickerById(st.assetId);
        if (!asset) return null;
        try {
          const img = await loadImageCached(asset.svg);
          return { st, img };
        } catch {
          return null;
        }
      }),
    );

    const baseStickerSize = 148 * scale;
    for (const item of loadedStickers) {
      if (!item) continue;
      const { st, img } = item;
      const drawW = baseStickerSize * st.scale;
      const aspect = img.height / (img.width || 1);
      const drawH = drawW * aspect;

      ctx.save();
      ctx.translate(st.x * w, st.y * h);
      ctx.rotate((st.rotation * Math.PI) / 180);
      ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
      ctx.shadowBlur = 10 * scale;
      ctx.shadowOffsetY = 4 * scale;
      ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.restore();
    }
  }
}

export async function exportStripAsPng(config: StripRenderConfig): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = STRIP_WIDTH * 2; // 1200 x 3600 crisp HD PNG
  canvas.height = STRIP_HEIGHT * 2;
  await renderPhotoStripToCanvas(canvas, config);
  return canvas.toDataURL('image/png');
}

export function triggerDownload(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
