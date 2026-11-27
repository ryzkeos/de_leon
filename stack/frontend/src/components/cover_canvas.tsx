import { useEffect, useRef } from 'react';
import { paint_wall } from '../lib/wall_texture';

export function CoverCanvas() {
  const canvas_ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvas_ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const motion_query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const texture = document.createElement('canvas');
    let width = 0;
    let height = 0;
    let frame_id = 0;

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      context.drawImage(texture, 0, 0, width, height);
      const period = 4200;
      const trail = 14;
      for (let step = trail; step >= 0; step -= 1) {
        const progress = (((time - step * 26) % period) + period) % period / period;
        const x = width * (0.06 + 0.88 * progress);
        const bounce = Math.abs(Math.sin(progress * Math.PI * 3));
        const y = height * 0.82 - height * 0.5 * bounce * (1 - progress * 0.35);
        const radius = Math.max(4, Math.min(width, height) * 0.018) * (1 - step / (trail * 1.6));
        context.globalAlpha = step === 0 ? 1 : 0.32 * (1 - step / trail);
        context.fillStyle = '#c8ff2e';
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 0.18;
      context.fillStyle = '#000';
      context.fillRect(0, height * 0.84, width, 2);
      context.globalAlpha = 1;
    };

    const loop = (time: number) => {
      draw(time);
      frame_id = window.requestAnimationFrame(loop);
    };

    const start = () => {
      window.cancelAnimationFrame(frame_id);
      if (!motion_query.matches) frame_id = window.requestAnimationFrame(loop);
      else draw(0);
    };

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      texture.width = Math.floor(width * ratio);
      texture.height = Math.floor(height * ratio);
      const texture_context = texture.getContext('2d');
      if (texture_context) {
        texture_context.setTransform(ratio, 0, 0, ratio, 0, 0);
        paint_wall(texture_context, width, height);
      }
      start();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    motion_query.addEventListener('change', start);
    return () => {
      window.cancelAnimationFrame(frame_id);
      observer.disconnect();
      motion_query.removeEventListener('change', start);
    };
  }, []);

  return <canvas ref={canvas_ref} className="cover_canvas" aria-hidden="true" />;
}
