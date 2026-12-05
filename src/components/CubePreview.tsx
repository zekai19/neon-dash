import { useEffect, useRef } from 'react';
import { drawCubeIcon } from '../engine/renderer';
import type { PlayerCustomization } from '../types/game';

interface CubePreviewProps {
  custom: PlayerCustomization;
  size?: number;
  animate?: boolean;
}

export function CubePreview({ custom, size = 84, animate = false }: CubePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pad = 24;
    const total = size + pad * 2;
    canvas.width = total * dpr;
    canvas.height = total * dpr;
    canvas.style.width = `${total}px`;
    canvas.style.height = `${total}px`;

    let raf = 0;
    let angle = 0;

    const render = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, total, total);
      ctx.save();
      ctx.translate(total / 2, total / 2);
      if (animate) {
        angle += 0.015;
        ctx.rotate(Math.sin(angle) * 0.22);
      }
      ctx.shadowColor = custom.primaryColor;
      ctx.shadowBlur = 18;
      drawCubeIcon(ctx, size, custom);
      ctx.restore();

      if (animate) {
        raf = requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [custom, size, animate]);

  return <canvas ref={canvasRef} className="block" />;
}
