import { useRef, useEffect } from 'react';
import type { ArrivalMark } from '../types';

const ROTATION_PERIOD_MS = 60 * 60 * 1000;

function getPaperAngle(): number {
  const now = new Date();
  const elapsed =
    (now.getMinutes() * 60 + now.getSeconds()) * 1000 + now.getMilliseconds();
  return (elapsed / ROTATION_PERIOD_MS) * Math.PI * 2;
}

// Draw a lathe-turned brass bezel: alternating highlight/shadow bands
function drawBezel(ctx: CanvasRenderingContext2D, cx: number, cy: number, innerR: number) {
  // Solid fill — muted antique brass
  ctx.beginPath();
  ctx.arc(cx, cy, innerR + 20, 0, Math.PI * 2);
  ctx.fillStyle = '#b89040';
  ctx.fill();

  // Subtle drop shadow
  ctx.beginPath();
  ctx.arc(cx, cy, innerR + 21, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(60,40,0,0.18)';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Fewer, more restrained lathe bands
  const bands = [
    { r: innerR + 18, color: 'rgba(0,0,0,0.18)',   w: 2 },
    { r: innerR + 15, color: 'rgba(255,230,140,0.5)', w: 1.5 },
    { r: innerR + 10, color: 'rgba(0,0,0,0.12)',   w: 2 },
    { r: innerR + 6,  color: 'rgba(255,220,120,0.4)', w: 1 },
    { r: innerR + 2,  color: 'rgba(0,0,0,0.15)',   w: 1.5 },
    { r: innerR,      color: 'rgba(255,210,100,0.35)', w: 1 },
  ];
  for (const band of bands) {
    ctx.beginPath();
    ctx.arc(cx, cy, band.r, 0, Math.PI * 2);
    ctx.strokeStyle = band.color;
    ctx.lineWidth = band.w;
    ctx.stroke();
  }
}

// Placeholder centre ring (pending TfL roundel approval)
function drawCentreRing(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#a07828';
  ctx.lineWidth = r * 0.18;
  ctx.stroke();
}

interface Props {
  marks: ArrivalMark[];
}

export function ChartCanvas({ marks }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const sizeRef = useRef({ w: 0, h: 0 });
  const marksRef = useRef<ArrivalMark[]>(marks);

  // Keep ref in sync so the animation loop reads the latest marks without
  // needing to restart the rAF loop on every render.
  useEffect(() => {
    marksRef.current = marks;
  }, [marks]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      if (sizeRef.current.w !== rect.width || sizeRef.current.h !== rect.height) {
        sizeRef.current = { w: rect.width, h: rect.height };
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const w = rect.width;
      const h = rect.height;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(cx, cy) * 0.82;
      const markRingR = radius * 0.64;
      const dotR = Math.max(2.2, radius * 0.0198);

      const paperAngle = getPaperAngle();

      ctx.clearRect(0, 0, w, h);

      // ── Bezel ─────────────────────────────────────────────────────────────
      drawBezel(ctx, cx, cy, radius);

      // ── Paper disc ────────────────────────────────────────────────────────
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#f5edda';
      ctx.fill();

      // Subtle paper texture: very faint radial gradient
      const grad = ctx.createRadialGradient(cx - radius * 0.2, cy - radius * 0.2, 0, cx, cy, radius);
      grad.addColorStop(0, 'rgba(255,255,240,0.35)');
      grad.addColorStop(1, 'rgba(160,130,80,0.12)');
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#a89060';
      ctx.lineWidth = 0.75;
      ctx.stroke();

      // ── Rotating paper contents ───────────────────────────────────────────
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-paperAngle - Math.PI / 2);

      // Concentric printed rings — increase density near mark ring
      const ringRadii = [0.28, 0.38, 0.48, 0.56, 0.64, 0.72, 0.80, 0.88, 0.95];
      for (const r of ringRadii) {
        ctx.beginPath();
        ctx.arc(0, 0, radius * r, 0, Math.PI * 2);
        const isMark = Math.abs(r - 0.64) < 0.01;
        ctx.strokeStyle = isMark ? '#a89060' : '#d8cdb0';
        ctx.lineWidth = isMark ? 0.8 : 0.35;
        ctx.stroke();
      }

      // Three-tier tick system
      const fontSize = Math.max(7, radius * 0.062);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < 60; i++) {
        const angle = (i / 60) * Math.PI * 2;
        const isHour = i % 15 === 0;   // 4 major divisions
        const isFive = i % 5 === 0;    // 12 medium divisions

        const innerR = isHour
          ? radius * 0.83
          : isFive
            ? radius * 0.88
            : radius * 0.935;

        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * innerR, Math.sin(angle) * innerR);
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        ctx.strokeStyle = isHour ? '#6a5e48' : isFive ? '#8a7e68' : '#c0b090';
        ctx.lineWidth = isHour ? 1.5 : isFive ? 1.0 : 0.4;
        ctx.stroke();

        // Labels at 5-min intervals
        if (isFive) {
          const labelR = isHour ? radius * 0.73 : radius * 0.78;
          ctx.save();
          ctx.translate(Math.cos(angle) * labelR, Math.sin(angle) * labelR);
          ctx.rotate(paperAngle + Math.PI / 2);
          ctx.font = `${isHour ? '400' : '300'} ${isHour ? fontSize * 1.1 : fontSize}px 'Josefin Sans', sans-serif`;
          ctx.fillStyle = isHour ? '#4a4030' : '#7a6e58';
          ctx.fillText(String(i).padStart(2, '0'), 0, 0);
          ctx.restore();
        }
      }

      // ── Arrival marks ─────────────────────────────────────────────────────
      for (const mark of marksRef.current) {
        const angle = mark.angle;
        const mx = Math.cos(angle) * markRingR;
        const my = Math.sin(angle) * markRingR;

        ctx.save();
        ctx.translate(mx, my);

        ctx.beginPath();
        ctx.arc(0, 0, dotR, 0, Math.PI * 2);
        ctx.fillStyle = '#1a1408';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(-dotR * 0.28, -dotR * 0.28, dotR * 0.38, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fill();

        ctx.restore();
      }

      // ── Centre rose ───────────────────────────────────────────────────────
      const roseR = radius * 0.16;
      // White mask disc so rose sits cleanly on paper
      ctx.beginPath();
      ctx.arc(0, 0, roseR + 2, 0, Math.PI * 2);
      ctx.fillStyle = '#f5edda';
      ctx.fill();
      drawCentreRing(ctx, roseR);

      ctx.restore(); // end rotating paper

      // ── Fixed stylus ──────────────────────────────────────────────────────
      const stylusX = cx;
      const stylusTipY = cy - markRingR - dotR - 1;
      const armTopY = cy - radius - 14;
      const armBaseY = cy - radius * 0.32;

      // Arm shadow
      ctx.beginPath();
      ctx.moveTo(stylusX + 1, armTopY + 1);
      ctx.lineTo(stylusX + 1, armBaseY + 1);
      ctx.strokeStyle = 'rgba(100,70,10,0.2)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Arm body — tapers from base to tip
      const armGrad = ctx.createLinearGradient(stylusX - 2, 0, stylusX + 2, 0);
      armGrad.addColorStop(0, '#a07020');
      armGrad.addColorStop(0.4, '#e8d070');
      armGrad.addColorStop(1, '#a07020');
      ctx.beginPath();
      ctx.moveTo(stylusX, armTopY);
      ctx.lineTo(stylusX, armBaseY);
      ctx.strokeStyle = armGrad;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Pivot disc at base of arm
      ctx.beginPath();
      ctx.arc(stylusX, armBaseY, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#c89840';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(stylusX, armBaseY, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#f0e090';
      ctx.fill();

      // Tip pointer
      ctx.beginPath();
      ctx.moveTo(stylusX - 3, stylusTipY + 7);
      ctx.lineTo(stylusX, stylusTipY);
      ctx.lineTo(stylusX + 3, stylusTipY + 7);
      ctx.closePath();
      ctx.fillStyle = '#b88030';
      ctx.fill();
      ctx.strokeStyle = '#f0d060';
      ctx.lineWidth = 0.5;
      ctx.stroke();

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
}
