import type { ImageSegmenter } from '@mediapipe/tasks-vision';
import { getBackdropById } from '../data/backdrops';
import type { PhotoCrop } from '../store/useBoothStore';

export type SegmenterStatus = 'idle' | 'loading' | 'ready' | 'error';

let videoSegmenterPromise: Promise<ImageSegmenter> | null = null;
let cachedVideoSegmenter: ImageSegmenter | null = null;

let imageSegmenterPromise: Promise<ImageSegmenter> | null = null;
let cachedImageSegmenter: ImageSegmenter | null = null;

// Must match installed @mediapipe/tasks-vision version (0.10.35) to prevent WASM mismatch errors
const WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';

async function createSegmenter(runningMode: 'VIDEO' | 'IMAGE'): Promise<ImageSegmenter> {
  const vision = await import('@mediapipe/tasks-vision');
  const filesetResolver = await vision.FilesetResolver.forVisionTasks(WASM_CDN);

  try {
    return await vision.ImageSegmenter.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: MODEL_URL,
        delegate: 'GPU',
      },
      runningMode,
      outputCategoryMask: false,
      outputConfidenceMasks: true,
    });
  } catch {
    return await vision.ImageSegmenter.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: MODEL_URL,
        delegate: 'CPU',
      },
      runningMode,
      outputCategoryMask: false,
      outputConfidenceMasks: true,
    });
  }
}

export async function getSelfieSegmenter(): Promise<ImageSegmenter> {
  if (cachedVideoSegmenter) return cachedVideoSegmenter;
  if (videoSegmenterPromise) return videoSegmenterPromise;

  videoSegmenterPromise = createSegmenter('VIDEO').then((seg) => {
    cachedVideoSegmenter = seg;
    return seg;
  });

  try {
    return await videoSegmenterPromise;
  } catch (err) {
    videoSegmenterPromise = null;
    throw err;
  }
}

export async function getPhotoSegmenter(): Promise<ImageSegmenter> {
  if (cachedImageSegmenter) return cachedImageSegmenter;
  if (imageSegmenterPromise) return imageSegmenterPromise;

  imageSegmenterPromise = createSegmenter('IMAGE').then((seg) => {
    cachedImageSegmenter = seg;
    return seg;
  });

  try {
    return await imageSegmenterPromise;
  } catch (err) {
    imageSegmenterPromise = null;
    throw err;
  }
}

function buildAlphaMaskCanvas(
  maskCanvas: HTMLCanvasElement,
  confidenceData: Float32Array,
  maskWidth: number,
  maskHeight: number,
) {
  if (maskCanvas.width !== maskWidth || maskCanvas.height !== maskHeight) {
    maskCanvas.width = maskWidth;
    maskCanvas.height = maskHeight;
  }
  const mCtx = maskCanvas.getContext('2d');
  if (!mCtx) return;

  const imgData = mCtx.createImageData(maskWidth, maskHeight);
  const pixels = imgData.data;
  const len = confidenceData.length;

  for (let i = 0; i < len; i++) {
    const c = confidenceData[i];
    const smooth = c <= 0.25 ? 0 : c >= 0.62 ? 1 : (c - 0.25) / (0.62 - 0.25);
    const alpha = Math.round(smooth * 255);
    const p = i * 4;
    pixels[p] = 255;
    pixels[p + 1] = 255;
    pixels[p + 2] = 255;
    pixels[p + 3] = alpha;
  }
  mCtx.putImageData(imgData, 0, 0);
}

/**
 * Computes source crop rectangle for drawing an image/video of size (srcW, srcH)
 * into a box of size (dstW, dstH) using Instagram-style focal point (crop.x, crop.y) & zoom.
 */
export function computeCropRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  crop: PhotoCrop,
) {
  const srcRatio = srcW / (srcH || 1);
  const dstRatio = dstW / (dstH || 1);

  let baseW = srcW;
  let baseH = srcH;
  if (srcRatio > dstRatio) {
    baseW = srcH * dstRatio;
  } else {
    baseH = srcW / dstRatio;
  }

  const sw = baseW / Math.max(1, crop.zoom);
  const sh = baseH / Math.max(1, crop.zoom);
  const maxSx = Math.max(0, srcW - sw);
  const maxSy = Math.max(0, srcH - sh);

  return {
    sx: maxSx * Math.max(0, Math.min(1, crop.x)),
    sy: maxSy * Math.max(0, Math.min(1, crop.y)),
    sw,
    sh,
  };
}

/**
 * Composites a segmented live webcam frame over the already-drawn Christmas backdrop.
 */
export function compositeSegmentedPerson(
  targetCtx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  personCanvas: HTMLCanvasElement,
  maskCanvas: HTMLCanvasElement,
  confidenceData: Float32Array,
  maskWidth: number,
  maskHeight: number,
  mirror: boolean,
) {
  const w = targetCtx.canvas.width;
  const h = targetCtx.canvas.height;

  buildAlphaMaskCanvas(maskCanvas, confidenceData, maskWidth, maskHeight);

  if (personCanvas.width !== w || personCanvas.height !== h) {
    personCanvas.width = w;
    personCanvas.height = h;
  }
  const pCtx = personCanvas.getContext('2d');
  if (!pCtx) return;

  const vw = video.videoWidth || w;
  const vh = video.videoHeight || h;
  const { sx, sy, sw, sh } = computeCropRect(vw, vh, w, h, { x: 0.5, y: 0.5, zoom: 1 });

  pCtx.save();
  pCtx.clearRect(0, 0, w, h);
  if (mirror) {
    pCtx.translate(w, 0);
    pCtx.scale(-1, 1);
  }
  pCtx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);

  pCtx.globalCompositeOperation = 'destination-in';
  const msx = (sx / vw) * maskWidth;
  const msy = (sy / vh) * maskHeight;
  const msw = (sw / vw) * maskWidth;
  const msh = (sh / vh) * maskHeight;
  pCtx.filter = 'blur(1.5px)';
  pCtx.drawImage(maskCanvas, msx, msy, msw, msh, 0, 0, w, h);
  pCtx.restore();

  targetCtx.drawImage(personCanvas, 0, 0, w, h);
}

/**
 * Renders a static uploaded/captured photo into a crisp 640x480 slot image,
 * applying the user's Instagram-style crop/zoom AND optional AI Christmas backdrop replacement!
 */
export async function renderFramedPhoto(
  rawDataUrl: string,
  crop: PhotoCrop,
  backdropId: string,
  applyAiBackdrop: boolean,
): Promise<string> {
  const w = 640;
  const h = 480;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = rawDataUrl;
  });

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) return rawDataUrl;

  const { sx, sy, sw, sh } = computeCropRect(img.width, img.height, w, h, crop);

  if (applyAiBackdrop && backdropId !== 'none') {
    try {
      const seg = await getPhotoSegmenter();
      const result = seg.segment(img);
      const mask = result.confidenceMasks?.[0];
      if (mask) {
        const data = mask.getAsFloat32Array();
        const maskCanvas = document.createElement('canvas');
        buildAlphaMaskCanvas(maskCanvas, data, mask.width, mask.height);

        const personCanvas = document.createElement('canvas');
        personCanvas.width = w;
        personCanvas.height = h;
        const pCtx = personCanvas.getContext('2d');
        if (pCtx) {
          pCtx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
          pCtx.globalCompositeOperation = 'destination-in';
          const msx = (sx / img.width) * mask.width;
          const msy = (sy / img.height) * mask.height;
          const msw = (sw / img.width) * mask.width;
          const msh = (sh / img.height) * mask.height;
          pCtx.filter = 'blur(1.5px)';
          pCtx.drawImage(maskCanvas, msx, msy, msw, msh, 0, 0, w, h);

          // Draw Christmas backdrop first, then segmented person on top
          const bd = getBackdropById(backdropId);
          bd.draw(ctx, w, h, 0.5);
          ctx.drawImage(personCanvas, 0, 0, w, h);
          result.close();
          return outCanvas.toDataURL('image/jpeg', 0.92);
        }
      }
      result.close();
    } catch {
      // Graceful fallback to framed original photo if segmentation fails
    }
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  return outCanvas.toDataURL('image/jpeg', 0.92);
}
