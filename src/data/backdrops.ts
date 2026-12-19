export interface BackdropOption {
  id: string;
  nameEs: string;
  nameEn: string;
  previewGradient: string;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, time?: number) => void;
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSnowflakes(ctx: CanvasRenderingContext2D, w: number, h: number, count: number, time = 0) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  for (let i = 0; i < count; i++) {
    const seed = i * 9301 + 49297;
    const x = ((seed % 997) / 997) * w + Math.sin(time * 0.8 + i) * 6;
    const y = (((((seed * 7) % 991) / 991) * h + time * (16 + (i % 4) * 8)) % h);
    const r = 1.5 + (i % 4) * 1.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPineTree(ctx: CanvasRenderingContext2D, x: number, baseY: number, scale: number, tint = '#166534') {
  ctx.save();
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(x - 5 * scale, baseY - 12 * scale, 10 * scale, 14 * scale);

  const layers = [
    { y: -12, w: 34, h: 32 },
    { y: -32, w: 28, h: 28 },
    { y: -50, w: 20, h: 24 },
  ];
  layers.forEach((l) => {
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(x, baseY + (l.y - l.h) * scale);
    ctx.lineTo(x - l.w * scale, baseY + l.y * scale);
    ctx.lineTo(x + l.w * scale, baseY + l.y * scale);
    ctx.closePath();
    ctx.fill();

    // Snow cap
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(x, baseY + (l.y - l.h) * scale);
    ctx.lineTo(x - l.w * 0.36 * scale, baseY + (l.y - l.h * 0.62) * scale);
    ctx.lineTo(x + l.w * 0.36 * scale, baseY + (l.y - l.h * 0.62) * scale);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
}

export const BACKDROPS: BackdropOption[] = [
  {
    id: 'winter-village',
    nameEs: 'Aldea Nevada',
    nameEn: 'Winter Village',
    previewGradient: 'linear-gradient(180deg, #0f172a 0%, #1d4ed8 65%, #f8fafc 100%)',
    draw: (ctx, w, h, time = 0) => {
      // Night sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#0f1d45');
      sky.addColorStop(0.62, '#2563eb');
      sky.addColorStop(1, '#93c5fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Glowing full moon
      const moonX = w * 0.78;
      const moonY = h * 0.22;
      const glow = ctx.createRadialGradient(moonX, moonY, w * 0.02, moonX, moonY, w * 0.19);
      glow.addColorStop(0, 'rgba(254, 249, 195, 0.98)');
      glow.addColorStop(0.35, 'rgba(254, 240, 138, 0.45)');
      glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, w * 0.19, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(moonX, moonY, w * 0.055, 0, Math.PI * 2);
      ctx.fill();

      // Snowy hills
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.72);
      ctx.quadraticCurveTo(w * 0.3, h * 0.6, w * 0.65, h * 0.72);
      ctx.quadraticCurveTo(w * 0.85, h * 0.78, w, h * 0.68);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.8);
      ctx.quadraticCurveTo(w * 0.5, h * 0.7, w, h * 0.82);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Little cozy houses on left
      const drawHouse = (hx: number, hy: number, s: number) => {
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(hx, hy, 44 * s, 32 * s);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(hx - 6 * s, hy);
        ctx.lineTo(hx + 22 * s, hy - 22 * s);
        ctx.lineTo(hx + 50 * s, hy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(hx + 8 * s, hy + 10 * s, 10 * s, 10 * s);
        ctx.fillRect(hx + 26 * s, hy + 10 * s, 10 * s, 10 * s);
      };
      drawHouse(w * 0.05, h * 0.67, w / 520);
      drawHouse(w * 0.16, h * 0.7, w / 620);

      // Pine trees on right
      const s = w / 460;
      drawPineTree(ctx, w * 0.82, h * 0.82, s * 1.15, '#15803d');
      drawPineTree(ctx, w * 0.92, h * 0.86, s * 1.35, '#166534');
      drawPineTree(ctx, w * 0.73, h * 0.84, s * 0.85, '#14532d');

      drawSnowflakes(ctx, w, h, 42, time);
    },
  },
  {
    id: 'cozy-red',
    nameEs: 'Salón Rojo',
    nameEn: 'Cozy Crimson',
    previewGradient: 'linear-gradient(135deg, #7f1d1d 0%, #b91c1c 55%, #dc2626 100%)',
    draw: (ctx, w, h, time = 0) => {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.4, w * 0.05, w * 0.5, h * 0.5, w * 0.75);
      bg.addColorStop(0, '#dc2626');
      bg.addColorStop(0.65, '#991b1b');
      bg.addColorStop(1, '#5c0f0f');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Hanging garlands + twinkling string lights at top
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = Math.max(4, w * 0.015);
      ctx.beginPath();
      ctx.moveTo(0, h * 0.08);
      ctx.quadraticCurveTo(w * 0.25, h * 0.2, w * 0.5, h * 0.09);
      ctx.quadraticCurveTo(w * 0.75, h * 0.2, w, h * 0.08);
      ctx.stroke();

      const bulbColors = ['#facc15', '#fef08a', '#38bdf8', '#f472b6', '#4ade80'];
      for (let i = 1; i < 12; i++) {
        const t = i / 12;
        const bx = t * w;
        const by = h * 0.1 + Math.sin(t * Math.PI * 2) * h * 0.045 + 8;
        const pulse = 0.75 + 0.25 * Math.sin(time * 3 + i);
        ctx.fillStyle = bulbColors[i % bulbColors.length];
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(bx, by, w * 0.014, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Decorated tree on the left
      const s = w / 320;
      drawPineTree(ctx, w * 0.14, h * 0.94, s * 1.65, '#15803d');
      drawStar(ctx, w * 0.14, h * 0.94 - 124 * s, w * 0.032, '#facc15');

      // Ornaments on left tree
      const ornaments = [
        [0.11, 0.74, '#facc15'],
        [0.17, 0.78, '#38bdf8'],
        [0.13, 0.64, '#f43f5e'],
        [0.16, 0.86, '#fef08a'],
      ] as const;
      ornaments.forEach(([ox, oy, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(w * ox, h * oy, w * 0.014, 0, Math.PI * 2);
        ctx.fill();
      });

      // Soft warm bokeh
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
        ctx.beginPath();
        ctx.arc(((i * 197) % 100) / 100 * w, ((i * 131) % 85) / 100 * h, w * (0.015 + (i % 3) * 0.01), 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  {
    id: 'northern-lights',
    nameEs: 'Aurora Boreal',
    nameEn: 'Northern Lights',
    previewGradient: 'linear-gradient(180deg, #042f2e 0%, #0d9488 45%, #1e3a8a 100%)',
    draw: (ctx, w, h, time = 0) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#020617');
      sky.addColorStop(0.5, '#0f172a');
      sky.addColorStop(1, '#1e293b');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Aurora ribbons
      const drawRibbon = (offset: number, color1: string, color2: string) => {
        const grad = ctx.createLinearGradient(0, h * 0.1, w, h * 0.55);
        grad.addColorStop(0, color1);
        grad.addColorStop(0.5, color2);
        grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, h * (0.35 + offset));
        for (let x = 0; x <= w; x += w / 16) {
          const y = h * (0.28 + offset) + Math.sin(x * 0.012 + time + offset * 6) * h * 0.08;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h * (0.55 + offset));
        ctx.lineTo(0, h * (0.58 + offset));
        ctx.closePath();
        ctx.fill();
      };

      drawRibbon(-0.08, 'rgba(45, 212, 191, 0.5)', 'rgba(52, 211, 153, 0.32)');
      drawRibbon(0.06, 'rgba(56, 189, 248, 0.42)', 'rgba(168, 85, 247, 0.25)');

      // Mountain silhouette
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.84);
      ctx.lineTo(w * 0.22, h * 0.64);
      ctx.lineTo(w * 0.48, h * 0.8);
      ctx.lineTo(w * 0.76, h * 0.62);
      ctx.lineTo(w, h * 0.82);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Snowy foreground
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, h * 0.84, w, h * 0.16);
      drawSnowflakes(ctx, w, h, 35, time);
    },
  },
  {
    id: 'pine-bokeh',
    nameEs: 'Bosque Dorado',
    nameEn: 'Golden Pines',
    previewGradient: 'linear-gradient(180deg, #064e3b 0%, #047857 60%, #065f46 100%)',
    draw: (ctx, w, h, time = 0) => {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.35, w * 0.04, w * 0.5, h * 0.5, w * 0.8);
      bg.addColorStop(0, '#0f766e');
      bg.addColorStop(0.5, '#065f46');
      bg.addColorStop(1, '#022c22');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Golden bokeh circles
      for (let i = 0; i < 24; i++) {
        const bx = ((i * 173 + 37) % 100) / 100 * w;
        const by = ((i * 119 + 19) % 100) / 100 * h;
        const br = w * (0.015 + (i % 4) * 0.012);
        const alpha = 0.15 + 0.18 * Math.abs(Math.sin(time + i));
        ctx.fillStyle = i % 3 === 0 ? `rgba(250, 204, 21, ${alpha})` : `rgba(254, 249, 195, ${alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }

      // Trees framing both sides
      const s = w / 360;
      drawPineTree(ctx, w * 0.09, h * 0.95, s * 1.4, '#14532d');
      drawPineTree(ctx, w * 0.91, h * 0.95, s * 1.4, '#14532d');
      drawStar(ctx, w * 0.09, h * 0.95 - 106 * s, w * 0.025, '#facc15');
      drawStar(ctx, w * 0.91, h * 0.95 - 106 * s, w * 0.025, '#facc15');
      drawSnowflakes(ctx, w, h, 28, time);
    },
  },
  {
    id: 'candy-studio',
    nameEs: 'Estudio Caramelo',
    nameEn: 'Candy Studio',
    previewGradient: 'repeating-linear-gradient(-45deg, #fee2e2, #fee2e2 10px, #ef4444 10px, #ef4444 20px)',
    draw: (ctx, w, h, time = 0) => {
      ctx.fillStyle = '#fff1f2';
      ctx.fillRect(0, 0, w, h);

      // Diagonal pastel peppermint stripes
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.lineWidth = w * 0.065;
      for (let x = -h; x < w + h; x += w * 0.18) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h, h);
        ctx.stroke();
      }
      ctx.restore();

      // Subtle golden stars
      for (let i = 0; i < 10; i++) {
        drawStar(
          ctx,
          ((i * 157 + 41) % 90 + 5) / 100 * w,
          ((i * 97 + 23) % 85 + 5) / 100 * h,
          w * 0.022,
          i % 2 === 0 ? 'rgba(234, 179, 8, 0.55)' : 'rgba(22, 163, 74, 0.35)',
        );
      }
      drawSnowflakes(ctx, w, h, 20, time);
    },
  },
  {
    id: 'none',
    nameEs: 'Sin fondo (Original)',
    nameEn: 'Original Camera',
    previewGradient: 'linear-gradient(135deg, #334155 0%, #475569 100%)',
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w, h);
    },
  },
];

export function getBackdropById(id: string): BackdropOption {
  return BACKDROPS.find((b) => b.id === id) ?? BACKDROPS[0];
}
