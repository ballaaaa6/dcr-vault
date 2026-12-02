import {useEffect, useRef} from 'react';
import {createAlphenexEffects} from './alphenex-effects';

export function RainbowBurst({origin}: {origin?: {x:number; y:number}}) {
  const rays = useRef<HTMLCanvasElement>(null), effects = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const rayCanvas = rays.current, effectsCanvas = effects.current;
    const rayContext = rayCanvas?.getContext('2d'), effectsContext = effectsCanvas?.getContext('2d');
    if (!rayCanvas || !effectsCanvas || !rayContext || !effectsContext || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0, last = 0, elapsed = 0;
    const width = rayCanvas.clientWidth, height = rayCanvas.clientHeight;
    const unit = Math.min(width / 1920, height / 1080);
    const ox = (width - 1920 * unit) / 2, oy = (height - 1080 * unit) / 2;
    const burst = createAlphenexEffects(origin ? (origin.x - ox) / unit : 963, origin ? (origin.y - oy) / unit : 343);
    const render = (now:number) => {
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; elapsed += dt;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      for (const [canvas, context] of [[rayCanvas, rayContext], [effectsCanvas, effectsContext]] as const) {
        const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        context.setTransform(1,0,0,1,0,0); context.clearRect(0,0,w,h);
        context.setTransform(ratio * unit,0,0,ratio * unit,ratio * ox,ratio * oy);
      }
      burst.update(dt,rayContext,effectsContext);
      if (elapsed < 9) frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [origin?.x, origin?.y]);
  return <><canvas ref={rays} className="pack-rainbow-burst" aria-hidden="true" /><canvas ref={effects} className="pack-confetti" aria-hidden="true" /></>;
}
