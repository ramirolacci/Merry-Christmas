import type { DrawStroke } from '../store/useBoothStore';

function distance(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

/**
 * Samples evenly spaced points along a polyline so patterned brushes
 * (candy stripe, polka dots, glitter, string lights) look smooth and uniform.
 */
function samplePolyline(
  pts: { x: number; y: number }[],
  step: number,
): { x: number; y: number; angle: number }[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return [{ x: pts[0].x, y: pts[0].y, angle: 0 }];

  const out: { x: number; y: number; angle: number }[] = [];
  let acc = 0;

  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const segLen = distance(p0.x, p0.y, p1.x, p1.y);
    if (segLen < 0.001) continue;
    const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x);

    if (out.length === 0) {
      out.push({ x: p0.x, y: p0.y, angle });
    }

    let d = step - acc;
    while (d <= segLen) {
      const t = d / segLen;
      out.push({
        x: p0.x + (p1.x - p0.x) * t,
        y: p0.y + (p1.y - p0.y) * t,
        angle,
      });
      d += step;
    }
    acc = segLen - (d - step);
  }
  return out;
}

function traceSmoothPath(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[]) {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 1) {
    ctx.lineTo(pts[0].x + 0.1, pts[0].y + 0.1);
    return;
  }
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) * 0.5;
    const midY = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

/**
 * Renders a single stroke onto a dedicated drawing layer canvas.
 * Dimensions w x h correspond to the strip canvas size.
 */
export function renderStroke(
  ctx: CanvasRenderingContext2D,
  stroke: DrawStroke,
  w: number,
  h: number,
) {
  if (stroke.points.length === 0) return;
  const scaleFactor = w / 600;
  const size = Math.max(2, stroke.size * scaleFactor);
  const pts = stroke.points.map((p) => ({ x: p.x * w, y: p.y * h }));

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (stroke.brush) {
    case 'eraser': {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = size * 1.45;
      traceSmoothPath(ctx, pts);
      ctx.stroke();
      break;
    }

    case 'glossy': {
      // Soft drop shadow
      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
      ctx.shadowBlur = size * 0.45;
      ctx.shadowOffsetY = size * 0.12;
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = size;
      traceSmoothPath(ctx, pts);
      ctx.stroke();

      // Inner specular highlight for 3D glossy icing look
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = size * 0.28;
      ctx.save();
      ctx.translate(-size * 0.12, -size * 0.14);
      traceSmoothPath(ctx, pts);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'candy': {
      // White glossy base
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = size * 0.3;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = size;
      traceSmoothPath(ctx, pts);
      ctx.stroke();

      // Diagonal candy-cane colored stripes
      ctx.shadowColor = 'transparent';
      const samples = samplePolyline(pts, Math.max(4, size * 0.72));
      ctx.fillStyle = stroke.color;
      samples.forEach((s, i) => {
        if (i % 2 !== 0) return;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle + Math.PI * 0.22);
        ctx.beginPath();
        ctx.roundRect(-size * 0.22, -size * 0.48, size * 0.44, size * 0.96, size * 0.15);
        ctx.fill();
        ctx.restore();
      });

      // Gloss rim
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = size * 0.18;
      ctx.save();
      ctx.translate(-size * 0.1, -size * 0.12);
      traceSmoothPath(ctx, pts);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'polka': {
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = size * 1.05;
      traceSmoothPath(ctx, pts);
      ctx.stroke();

      const samples = samplePolyline(pts, Math.max(5, size * 0.95));
      ctx.fillStyle = '#ffffff';
      samples.forEach((s, i) => {
        const offset = (i % 2 === 0 ? 1 : -1) * size * 0.18;
        const nx = s.x - Math.sin(s.angle) * offset;
        const ny = s.y + Math.cos(s.angle) * offset;
        ctx.beginPath();
        ctx.arc(nx, ny, size * 0.22, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'glitter': {
      // Soft translucent metallic ribbon
      ctx.strokeStyle = stroke.color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = size * 0.9;
      traceSmoothPath(ctx, pts);
      ctx.stroke();
      ctx.globalAlpha = 1;

      const samples = samplePolyline(pts, Math.max(3, size * 0.38));
      const sparkleColors = ['#ffffff', '#fef08a', '#facc15', stroke.color, '#fde68a'];
      samples.forEach((s, i) => {
        for (let k = 0; k < 3; k++) {
          const hash = Math.sin((i + 1) * 12.9898 + (k + 1) * 78.233) * 43758.5453;
          const frac1 = hash - Math.floor(hash);
          const hash2 = Math.sin((i + 1) * 93.9898 + (k + 1) * 17.233) * 19283.1234;
          const frac2 = hash2 - Math.floor(hash2);
          const angle = frac1 * Math.PI * 2;
          const dist = frac2 * size * 0.72;
          const gx = s.x + Math.cos(angle) * dist;
          const gy = s.y + Math.sin(angle) * dist;
          const r = size * (0.1 + (frac1 * 0.14));

          ctx.fillStyle = sparkleColors[(i + k) % sparkleColors.length];
          if ((i + k) % 4 === 0) {
            // 4-point star sparkle
            ctx.beginPath();
            ctx.moveTo(gx, gy - r * 1.9);
            ctx.lineTo(gx + r * 0.55, gy - r * 0.55);
            ctx.lineTo(gx + r * 1.9, gy);
            ctx.lineTo(gx + r * 0.55, gy + r * 0.55);
            ctx.lineTo(gx, gy + r * 1.9);
            ctx.lineTo(gx - r * 0.55, gy + r * 0.55);
            ctx.lineTo(gx - r * 1.9, gy);
            ctx.lineTo(gx - r * 0.55, gy - r * 0.55);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(gx, gy, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });
      break;
    }

    case 'lights': {
      // Dark pine cord wire
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = Math.max(2.5, size * 0.24);
      traceSmoothPath(ctx, pts);
      ctx.stroke();

      // Glowing holiday bulbs along the wire
      const bulbColors = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f472b6'];
      const samples = samplePolyline(pts, Math.max(14, size * 1.55));
      samples.forEach((s, i) => {
        const side = i % 2 === 0 ? 1 : -1;
        const bx = s.x - Math.sin(s.angle) * side * size * 0.52;
        const by = s.y + Math.cos(s.angle) * side * size * 0.52;
        const col = bulbColors[i % bulbColors.length];

        // Outer halo glow
        const halo = ctx.createRadialGradient(bx, by, size * 0.08, bx, by, size * 0.85);
        halo.addColorStop(0, col);
        halo.addColorStop(0.45, `${col}88`);
        halo.addColorStop(1, `${col}00`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(bx, by, size * 0.85, 0, Math.PI * 2);
        ctx.fill();

        // Bulb glass
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by, size * 0.34, 0, Math.PI * 2);
        ctx.fill();

        // White filament sparkle
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx - size * 0.09, by - size * 0.09, size * 0.11, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
  }

  ctx.restore();
}
