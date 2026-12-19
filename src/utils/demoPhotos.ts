import { getBackdropById } from '../data/backdrops';

/**
 * Generates 4 charming illustrated festive demo portrait dataURLs so users
 * (and QA/desktop visitors without a webcam) can immediately experience the
 * entire Snap -> Decorate -> 3D Snow Globe -> Print in 3D workflow.
 */
export function generateDemoPhotos(backdropIds: string[]): string[] {
  const poses = [
    { smile: 'peace', hat: true, blush: true, scarf: '#dc2626', shirt: '#1e293b' },
    { smile: 'heart', hat: false, blush: true, scarf: '#16a34a', shirt: '#312e81' },
    { smile: 'wink', hat: true, blush: true, scarf: '#eab308', shirt: '#0f172a' },
    { smile: 'big', hat: false, blush: true, scarf: '#e11d48', shirt: '#14532d' },
  ] as const;

  return poses.map((pose, idx) => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Draw the chosen Christmas backdrop
    const bd = getBackdropById(backdropIds[idx] ?? 'winter-village');
    bd.draw(ctx, canvas.width, canvas.height, idx * 1.4);

    // Draw cute stylized portrait character centered in frame
    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.56;

    ctx.save();
    // Shoulders / sweater
    ctx.fillStyle = pose.shirt;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 165, 130, 110, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Cozy holiday scarf
    ctx.fillStyle = pose.scarf;
    ctx.beginPath();
    ctx.roundRect(cx - 72, cy + 56, 144, 34, 16);
    ctx.fill();
    ctx.fillRect(cx + 22, cy + 78, 32, 74);

    // Neck
    ctx.fillStyle = '#f8cfa9';
    ctx.fillRect(cx - 22, cy + 28, 44, 36);

    // Back hair
    ctx.fillStyle = '#291c18';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 18, 86, 98, 0, 0, Math.PI * 2);
    ctx.fill();

    // Face
    ctx.fillStyle = '#fde2c4';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 22, 66, 76, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hair bangs
    ctx.fillStyle = '#291c18';
    ctx.beginPath();
    ctx.arc(cx, cy - 42, 68, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();

    // Rosy cheeks
    if (pose.blush) {
      ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
      ctx.beginPath();
      ctx.ellipse(cx - 36, cy - 6, 14, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 36, cy - 6, 14, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes
    ctx.fillStyle = '#1f2937';
    if (pose.smile === 'wink') {
      ctx.beginPath();
      ctx.arc(cx - 24, cy - 26, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx + 24, cy - 24, 9, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx - 24, cy - 26, 7, 0, Math.PI * 2);
      ctx.arc(cx + 24, cy - 26, 7, 0, Math.PI * 2);
      ctx.fill();
      // Eye sparkle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 26, cy - 28, 2.5, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 28, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smile
    ctx.strokeStyle = '#9f1239';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (pose.smile === 'big') {
      ctx.fillStyle = '#be123c';
      ctx.arc(cx, cy + 4, 20, 0, Math.PI);
      ctx.fill();
    } else {
      ctx.arc(cx, cy + 2, 18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    // Optional Santa Hat
    if (pose.hat) {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(cx - 66, cy - 72);
      ctx.quadraticCurveTo(cx - 10, cy - 165, cx + 82, cy - 96);
      ctx.lineTo(cx + 58, cy - 68);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(cx - 72, cy - 84, 144, 24, 12);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 84, cy - 92, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little hand pose accent
    if (pose.smile === 'heart') {
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 124);
      ctx.bezierCurveTo(cx - 28, cy + 98, cx - 26, cy + 72, cx, cy + 88);
      ctx.bezierCurveTo(cx + 26, cy + 72, cx + 28, cy + 98, cx, cy + 124);
      ctx.fill();
    }

    ctx.restore();
    return canvas.toDataURL('image/jpeg', 0.92);
  });
}
