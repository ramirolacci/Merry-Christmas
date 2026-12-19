import * as THREE from 'three';

/**
 * Generates a 1080x1920 (9:16) Instagram Stories / TikTok festive card
 * featuring the user's rendered 3D snow globe.
 */
export function generateStoryCardPng(
  glCanvas: HTMLCanvasElement,
  caption: string,
  showWatermark: boolean,
): string {
  const w = 1080;
  const h = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return glCanvas.toDataURL('image/png');

  // Rich radial emerald night background
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 80, w * 0.5, h * 0.5, h * 0.65);
  bg.addColorStop(0, '#1e6343');
  bg.addColorStop(0.55, '#123e29');
  bg.addColorStop(1, '#071c12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Twinkling background snowflakes
  for (let i = 0; i < 65; i++) {
    const sx = ((i * 197 + 43) % 100) / 100 * w;
    const sy = ((i * 271 + 89) % 100) / 100 * h;
    const r = 2 + (i % 5) * 1.4;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(250, 204, 21, 0.45)' : 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle gold inner border frame
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(42, 42, w - 84, h - 84, 44);
  ctx.stroke();

  // Top Header
  ctx.fillStyle = '#fefce8';
  ctx.font = '400 84px "Berkshire Swash", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Merry Globe', w * 0.5, 195);

  ctx.fillStyle = '#facc15';
  ctx.font = '600 28px "Fredoka", sans-serif';
  ctx.fillText('✦  MY 3D HOLIDAY SNOW GLOBE  ✦', w * 0.5, 256);

  // Draw the WebGL 3D Snow Globe centered with aspect preserved
  const aspect = glCanvas.width / (glCanvas.height || 1);
  const targetW = 980;
  const targetH = Math.min(1120, targetW / aspect);
  const drawW = targetH * aspect;
  const drawX = (w - drawW) * 0.5;
  const drawY = (h - targetH) * 0.5 - 10;
  ctx.drawImage(glCanvas, drawX, drawY, drawW, targetH);

  // Caption footer
  ctx.fillStyle = '#facc15';
  ctx.font = '400 66px "Berkshire Swash", Georgia, serif';
  ctx.fillText(caption.trim() || 'Happy Holidays 2026', w * 0.5, h - 255, w - 160);

  if (showWatermark) {
    ctx.fillStyle = 'rgba(254, 252, 232, 0.72)';
    ctx.font = '600 28px "DM Sans", sans-serif';
    ctx.fillText('Create yours at Merry Globe ❄️', w * 0.5, h - 140);
  }

  return canvas.toDataURL('image/png');
}

/**
 * Records a smooth WebM video directly from the 3D WebGL canvas composited over
 * a festive emerald backdrop.
 */
export function recordGlobeVideo(
  glCanvas: HTMLCanvasElement,
  durationMs = 5000,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (typeof MediaRecorder === 'undefined') {
      reject(new Error('MediaRecorder is not supported in this browser.'));
      return;
    }

    // Composite WebGL transparent canvas onto an emerald recording canvas
    const recCanvas = document.createElement('canvas');
    recCanvas.width = Math.min(1080, glCanvas.width || 720);
    recCanvas.height = Math.min(1080, glCanvas.height || 720);
    const ctx = recCanvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Could not initialize 2D context for video recording.'));
      return;
    }

    let rafId = 0;
    let recording = true;

    const drawLoop = () => {
      if (!recording) return;
      const grad = ctx.createRadialGradient(
        recCanvas.width * 0.5,
        recCanvas.height * 0.45,
        30,
        recCanvas.width * 0.5,
        recCanvas.height * 0.5,
        recCanvas.width * 0.72,
      );
      grad.addColorStop(0, '#1d5d3f');
      grad.addColorStop(1, '#0b2b1d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, recCanvas.width, recCanvas.height);
      ctx.drawImage(glCanvas, 0, 0, recCanvas.width, recCanvas.height);
      rafId = requestAnimationFrame(drawLoop);
    };
    drawLoop();

    const stream = recCanvas.captureStream(30);
    const preferredTypes = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = preferredTypes.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: BlobPart[] = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onerror = () => {
      recording = false;
      cancelAnimationFrame(rafId);
      reject(new Error('Video recording failed.'));
    };
    recorder.onstop = () => {
      recording = false;
      cancelAnimationFrame(rafId);
      stream.getTracks().forEach((t) => t.stop());
      resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
    };

    recorder.start();
    setTimeout(() => {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    }, durationMs);
  });
}

/**
 * Exports the full colored & textured 3D Snow Globe as a binary .GLB file.
 * Excludes particle points so standard 3D viewers and AR apps open it cleanly.
 */
export async function exportGlobeToGlb(sourceGroup: THREE.Object3D): Promise<Blob> {
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
  const exporter = new GLTFExporter();

  const clone = sourceGroup.clone(true);
  clone.rotation.set(0, 0, 0);
  clone.position.set(0, 0, 0);

  // Remove snow Points objects that some GLTF viewers dislike
  const toRemove: THREE.Object3D[] = [];
  clone.traverse((child) => {
    if (child.name === 'SnowParticles' || child instanceof THREE.Points) {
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
 * Exports a solid, slicer-ready .STL mesh scaled to ~100 mm base diameter
 * (excludes glass dome, thin engraving cylinder, and floating snow particles).
 */
export async function exportGlobeToStl(sourceGroup: THREE.Object3D): Promise<Blob> {
  const { STLExporter } = await import('three/examples/jsm/exporters/STLExporter.js');
  const exporter = new STLExporter();

  const printableGroup = new THREE.Group();
  const clone = sourceGroup.clone(true);
  clone.rotation.set(0, 0, 0);
  clone.position.set(0, 0, 0);
  // Base diameter in Three units is ~5.72 -> scale by 17.5 => ~100 mm real-world print diameter
  clone.scale.setScalar(17.5);
  clone.updateMatrixWorld(true);

  const excludeNames = new Set(['GlassDome', 'BaseEngraving', 'SnowParticles']);
  const toRemove: THREE.Object3D[] = [];
  clone.traverse((child) => {
    if (excludeNames.has(child.name) || child instanceof THREE.Points) {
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
