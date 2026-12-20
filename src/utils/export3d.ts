import * as THREE from 'three';
import type { Language } from '../i18n/translations';

export interface RecordedVideoResult {
  blob: Blob;
  extension: 'mp4' | 'webm';
  mimeType: string;
}

export interface StoryRenderOptions {
  caption: string;
  lang: Language;
  showTitle?: boolean;
  showSubtitle?: boolean;
  showBorder?: boolean;
  showWatermark?: boolean;
  durationMs?: number;
}

/**
 * Selects the best Instagram-compatible MIME type supported by the browser's MediaRecorder.
 * Prioritizes MP4 (H.264) for iOS/Android Instagram Stories, with WebM fallback.
 */
export function selectBestVideoMimeType(
  isTypeSupported?: (mime: string) => boolean,
): { mimeType: string; extension: 'mp4' | 'webm' } {
  const checker =
    isTypeSupported ??
    ((m: string) =>
      typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m));

  const mp4Candidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4;codecs=h264',
    'video/mp4',
  ];
  for (const mime of mp4Candidates) {
    if (checker(mime)) return { mimeType: mime, extension: 'mp4' };
  }

  const webmCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const mime of webmCandidates) {
    if (checker(mime)) return { mimeType: mime, extension: 'webm' };
  }

  return { mimeType: 'video/webm', extension: 'webm' };
}

/**
 * Draws a 9:16 festive Instagram Stories / TikTok frame onto a 2D canvas.
 * Fully respects the selected UI language (ES/EN) and optional header/footer toggles.
 */
function drawStoryFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  glCanvas: HTMLCanvasElement,
  opts: StoryRenderOptions,
  timeSec = 0,
) {
  const {
    lang,
    showTitle = true,
    showSubtitle = true,
    showBorder = true,
    showWatermark = true,
  } = opts;
  const s = w / 1080;

  // Rich radial emerald night background
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 80 * s, w * 0.5, h * 0.5, h * 0.65);
  bg.addColorStop(0, '#1e6343');
  bg.addColorStop(0.55, '#123e29');
  bg.addColorStop(1, '#071c12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Gently drifting twinkling background snowflakes
  for (let i = 0; i < 55; i++) {
    const sx = ((((i * 197 + 43) % 100) / 100) * w + Math.sin(timeSec + i) * 10 * s + w) % w;
    const sy = ((((i * 271 + 89) % 100) / 100) * h + timeSec * (28 + (i % 4) * 12) * s) % h;
    const r = (2 + (i % 5) * 1.4) * s;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(236, 196, 77, 0.48)' : 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Optional gold border frame
  if (showBorder) {
    ctx.strokeStyle = 'rgba(236, 196, 77, 0.38)';
    ctx.lineWidth = Math.max(2, 4 * s);
    ctx.beginPath();
    ctx.roundRect(42 * s, 42 * s, w - 84 * s, h - 84 * s, 44 * s);
    ctx.stroke();
  }

  // Optional top title ("Merry Globe") and subtitle
  ctx.textAlign = 'center';
  if (showTitle) {
    ctx.fillStyle = '#f7f3e3';
    ctx.font = `400 ${84 * s}px "Berkshire Swash", Georgia, serif`;
    ctx.fillText('Merry Globe', w * 0.5, 195 * s);
  }
  if (showSubtitle) {
    ctx.fillStyle = '#ecc44d';
    ctx.font = `600 ${28 * s}px "Fredoka", sans-serif`;
    const subtitle =
      lang === 'es' ? '✦  MI ESFERA NAVIDEÑA 3D  ✦' : '✦  MY 3D HOLIDAY SNOW GLOBE  ✦';
    ctx.fillText(subtitle, w * 0.5, showTitle ? 256 * s : 210 * s);
  }

  // Draw the WebGL 3D Snow Globe centered (expands cleanly when header texts are off)
  const hasTopText = showTitle || showSubtitle;
  const aspect = glCanvas.width / (glCanvas.height || 1);
  const maxW = w * (hasTopText ? 0.94 : 0.98);
  const maxH = h * (hasTopText ? 0.64 : 0.72);
  let drawW = maxW;
  let drawH = drawW / aspect;
  if (drawH > maxH) {
    drawH = maxH;
    drawW = drawH * aspect;
  }
  const drawX = (w - drawW) * 0.5;
  const verticalOffset = hasTopText && !showWatermark ? 48 * s : !hasTopText && showWatermark ? -32 * s : 12 * s;
  const drawY = (h - drawH) * 0.5 + verticalOffset;
  ctx.drawImage(glCanvas, drawX, drawY, drawW, drawH);

  // Optional localized bottom Merry Globe CTA (no redundant Happy Holidays 2026 — already on 3D base!)
  if (showWatermark) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(247, 243, 227, 0.78)';
    ctx.font = `600 ${28 * s}px "DM Sans", sans-serif`;
    const footerCta =
      lang === 'es'
        ? 'Crea la tuya en Merry Globe ❄️'
        : 'Create yours at Merry Globe ❄️';
    ctx.fillText(footerCta, w * 0.5, h - 138 * s);
  }
}

/**
 * Generates a 1080x1920 (9:16) Instagram Stories / TikTok festive PNG card.
 */
export function generateStoryCardPng(
  glCanvas: HTMLCanvasElement,
  opts: StoryRenderOptions,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return glCanvas.toDataURL('image/png');

  drawStoryFrame(ctx, canvas.width, canvas.height, glCanvas, opts, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Records a vertical 9:16 (720x1280) 360° festive video ready for Instagram Stories & TikTok.
 * Uses MP4 (H.264) when supported by the browser (iOS Safari / modern Chrome), falling back to WebM.
 */
export function recordStoryVideo(
  glCanvas: HTMLCanvasElement,
  opts: StoryRenderOptions,
): Promise<RecordedVideoResult> {
  const durationMs = opts.durationMs ?? 10000;

  return new Promise((resolve, reject) => {
    if (typeof MediaRecorder === 'undefined') {
      reject(new Error('MediaRecorder is not supported in this browser.'));
      return;
    }

    const recCanvas = document.createElement('canvas');
    recCanvas.width = 720;
    recCanvas.height = 1280;
    const ctx = recCanvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Could not initialize 2D context for video recording.'));
      return;
    }

    const { mimeType, extension } = selectBestVideoMimeType();
    let rafId = 0;
    let recording = true;
    const startTime = performance.now();

    const drawLoop = (now: number) => {
      if (!recording) return;
      const elapsedSec = (now - startTime) / 1000;
      drawStoryFrame(ctx, recCanvas.width, recCanvas.height, glCanvas, opts, elapsedSec);
      rafId = requestAnimationFrame(drawLoop);
    };
    rafId = requestAnimationFrame(drawLoop);

    const stream = recCanvas.captureStream(30);
    const recorder = new MediaRecorder(
      stream,
      MediaRecorder.isTypeSupported(mimeType)
        ? { mimeType, videoBitsPerSecond: 4_500_000 }
        : { videoBitsPerSecond: 4_500_000 },
    );
    const chunks: BlobPart[] = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onerror = () => {
      recording = false;
      cancelAnimationFrame(rafId);
      stream.getTracks().forEach((t) => t.stop());
      reject(new Error('Video recording failed.'));
    };
    recorder.onstop = () => {
      recording = false;
      cancelAnimationFrame(rafId);
      stream.getTracks().forEach((t) => t.stop());
      const finalMime = recorder.mimeType || mimeType;
      const finalExt: 'mp4' | 'webm' = finalMime.includes('mp4') ? 'mp4' : extension;
      resolve({
        blob: new Blob(chunks, { type: finalMime }),
        extension: finalExt,
        mimeType: finalMime,
      });
    };

    recorder.start(250);
    setTimeout(() => {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    }, durationMs);
  });
}

/**
 * Opens the native mobile share sheet (Instagram Stories, TikTok, WhatsApp, Save to Photos)
 * when supported, or triggers a clean direct download on desktop.
 */
export async function shareOrDownloadFile(
  blob: Blob,
  filename: string,
  title: string,
  text: string,
): Promise<'shared' | 'downloaded'> {
  if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
    try {
      const file = new File([blob], filename, { type: blob.type });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ title, text, files: [file] });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  triggerBlobDownload(blob, filename);
  return 'downloaded';
}

/**
 * Exports the full colored & textured 3D Snow Globe as a binary .GLB file.
 */
export async function exportGlobeToGlb(sourceGroup: THREE.Object3D): Promise<Blob> {
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
  const exporter = new GLTFExporter();

  const clone = sourceGroup.clone(true);
  clone.rotation.set(0, 0, 0);
  clone.position.set(0, 0, 0);

  const toRemove: THREE.Object3D[] = [];
  clone.traverse((child) => {
    if (!child.visible || child.name === 'SnowParticles' || child instanceof THREE.Points) {
      toRemove.push(child);
    }
  });
  toRemove.forEach((obj) => obj.parent?.remove(obj));

  return new Promise<Blob>((resolve, reject) => {
    exporter.parse(
      clone,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(new Blob([result], { type: 'model/gltf-binary' }));
        } else {
          const json = JSON.stringify(result);
          resolve(new Blob([json], { type: 'model/gltf+json' }));
        }
      },
      (err) => reject(err),
      { binary: true },
    );
  });
}

/**
 * Exports a solid, slicer-ready .STL mesh scaled to ~100 mm base diameter.
 */
export async function exportGlobeToStl(sourceGroup: THREE.Object3D): Promise<Blob> {
  const { STLExporter } = await import('three/examples/jsm/exporters/STLExporter.js');
  const exporter = new STLExporter();

  const printableGroup = new THREE.Group();
  const clone = sourceGroup.clone(true);
  clone.rotation.set(0, 0, 0);
  clone.position.set(0, 0, 0);
  clone.scale.setScalar(17.5);
  clone.updateMatrixWorld(true);

  const excludeNames = new Set(['GlassDome', 'BaseEngraving', 'SnowParticles']);
  const toRemove: THREE.Object3D[] = [];
  clone.traverse((child) => {
    if (!child.visible || excludeNames.has(child.name) || child instanceof THREE.Points) {
      toRemove.push(child);
    }
  });
  toRemove.forEach((obj) => obj.parent?.remove(obj));

  printableGroup.add(clone);
  printableGroup.updateMatrixWorld(true);

  const result = exporter.parse(printableGroup, { binary: true });
  const buffer = result instanceof DataView ? result.buffer : result;
  return new Blob([buffer as ArrayBuffer], { type: 'model/stl' });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
