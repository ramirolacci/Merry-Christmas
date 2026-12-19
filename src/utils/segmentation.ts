import type { ImageSegmenter } from '@mediapipe/tasks-vision';

export type SegmenterStatus = 'idle' | 'loading' | 'ready' | 'error';

let segmenterPromise: Promise<ImageSegmenter> | null = null;
let cachedSegmenter: ImageSegmenter | null = null;

const WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.17/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';

/**
 * Lazily loads MediaPipe Selfie Segmenter in the browser (100% client-side).
 * If CDN or WebGL is unavailable, callers gracefully fall back to normal camera video.
 */
export async function getSelfieSegmenter(): Promise<ImageSegmenter> {
  if (cachedSegmenter) return cachedSegmenter;
  if (segmenterPromise) return segmenterPromise;

  segmenterPromise = (async () => {
    const vision = await import('@mediapipe/tasks-vision');
    const filesetResolver = await vision.FilesetResolver.forVisionTasks(WASM_CDN);

    try {
      const seg = await vision.ImageSegmenter.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
      cachedSegmenter = seg;
      return seg;
    } catch {
      // Fallback to CPU delegate if GPU WebGL delegate is unavailable
      const seg = await vision.ImageSegmenter.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
      cachedSegmenter = seg;
      return seg;
    }
  })();

  try {
    return await segmenterPromise;
  } catch (err) {
    segmenterPromise = null;
    throw err;
  }
}

/**
 * Applies a soft confidence mask to isolate the foreground person from the video frame
 * onto a temporary canvas, then composites over the already-drawn Christmas backdrop.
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

  // 1. Build smooth alpha mask image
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
    // Smoothstep threshold for clean hair/shoulder edges without harsh aliasing
    const c = confidenceData[i];
    const smooth = c <= 0.28 ? 0 : c >= 0.65 ? 1 : (c - 0.28) / (0.65 - 0.28);
    const alpha = Math.round(smooth * 255);
    const p = i * 4;
    pixels[p] = 255;
    pixels[p + 1] = 255;
    pixels[p + 2] = 255;
    pixels[p + 3] = alpha;
  }
  mCtx.putImageData(imgData, 0, 0);

  // 2. Draw video onto personCanvas, then mask with destination-in
  if (personCanvas.width !== w || personCanvas.height !== h) {
    personCanvas.width = w;
    personCanvas.height = h;
  }
  const pCtx = personCanvas.getContext('2d');
  if (!pCtx) return;

  pCtx.save();
  pCtx.clearRect(0, 0, w, h);
  if (mirror) {
    pCtx.translate(w, 0);
    pCtx.scale(-1, 1);
  }
  // Draw video covering w x h while preserving aspect ratio
  const vw = video.videoWidth || w;
  const vh = video.videoHeight || h;
  const vRatio = vw / vh;
  const cRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = vw;
  let sh = vh;
  if (vRatio > cRatio) {
    sw = vh * cRatio;
    sx = (vw - sw) * 0.5;
  } else {
    sh = vw / cRatio;
    sy = (vh - sh) * 0.5;
  }

  pCtx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);

  // Apply mask using matching crop region
  pCtx.globalCompositeOperation = 'destination-in';
  const msx = (sx / vw) * maskWidth;
  const msy = (sy / vh) * maskHeight;
  const msw = (sw / vw) * maskWidth;
  const msh = (sh / vh) * maskHeight;
  pCtx.filter = 'blur(1.5px)';
  pCtx.drawImage(maskCanvas, msx, msy, msw, msh, 0, 0, w, h);
  pCtx.restore();

  // 3. Composite segmented person over Christmas backdrop
  targetCtx.drawImage(personCanvas, 0, 0, w, h);
}
