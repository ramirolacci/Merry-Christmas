import { useEffect, useRef } from 'react';
import type { BrushType } from '../../store/useBoothStore';
import { renderStroke } from '../../utils/brushEngine';

interface BrushPreviewProps {
  brush: BrushType;
  color: string;
}

export function BrushPreview({ brush, color }: BrushPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (brush === 'eraser') {
      // Draw a subtle dashed white wave with eraser hint
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(16, h * 0.55);
      ctx.bezierCurveTo(w * 0.35, h * 0.15, w * 0.65, h * 0.9, w - 16, h * 0.45);
      ctx.stroke();
      ctx.setLineDash([]);

      // Pink eraser block icon
      ctx.save();
      ctx.translate(w * 0.52, h * 0.5);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.roundRect(-14, -9, 28, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-14, -9, 10, 18);
      ctx.restore();
      return;
    }

    // Generate wavy preview stroke
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      pts.push({
        x: 0.12 + t * 0.76,
        y: 0.5 + Math.sin(t * Math.PI * 2) * 0.2,
      });
    }

    renderStroke(
      ctx,
      {
        id: 'preview',
        brush,
        color,
        size: 55,
        points: pts,
      },
      w,
      h,
    );
  }, [brush, color]);

  return <canvas ref={canvasRef} width={150} height={54} className="h-9 w-full object-contain" />;
}
