import {useEffect, useRef} from 'react';
import {drawConfetti, spawnConfetti, updateConfetti, type Particle} from './confetti';

const colors = ['#ff6b9a', '#ff9d52', '#ffd95a', '#86e39a', '#62d4f4', '#7389ff', '#b386ff', '#ff82d6'];

export function RainbowBurst({origin}: {origin?: {x:number; y:number}}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const effects = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    const overlay = effects.current, effectContext = overlay?.getContext('2d');
    if (!element || !context || !overlay || !effectContext || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    let started = 0;
    let previous = 0;
    let wave = 0;
    const particles: Particle[] = [];
    const render = (time: number) => {
      if (!started) started = time;
      const width = element.clientWidth;
      const height = element.clientHeight;
      const scale = Math.min(devicePixelRatio || 1, 2);
      if (element.width !== Math.round(width * scale) || element.height !== Math.round(height * scale)) {
        element.width = Math.round(width * scale);
        element.height = Math.round(height * scale);
      }
      if (overlay.width !== element.width || overlay.height !== element.height) { overlay.width = element.width; overlay.height = element.height; }
      effectContext.setTransform(scale, 0, 0, scale, 0, 0);
      effectContext.clearRect(0, 0, width, height);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);
      const elapsed = (time - started) / 1000;
      const burstTime = elapsed / 1.5;
      const stageUnit = Math.min(width / 1920, height / 1080);
      const originX = origin?.x ?? width / 2, originY = origin?.y ?? height / 2 - 197 * stageUnit;
      const stageX = (originX - (width - 1920 * stageUnit) / 2) / stageUnit;
      const stageY = (originY - (height - 1080 * stageUnit) / 2) / stageUnit;
      if (!wave) { spawnConfetti(particles, 240, stageX, stageY, 120); wave = 1; }
      if (wave === 1 && burstTime >= .14) { spawnConfetti(particles, 90, stageX, stageY - 60, 150, 1.6); wave = 2; }
      if (wave === 2 && burstTime >= .34) { spawnConfetti(particles, 70, stageX, stageY - 140, 260); wave = 3; }
      const dt = previous ? Math.min((time-previous)/1000,.05) : 0;
      previous = time;
      updateConfetti(particles, dt);
      const grow = 1 - Math.pow(1 - Math.min(1, burstTime / 0.26), 3);
      const retractProgress = Math.max(0, Math.min(1, (burstTime - 0.78) / 0.62));
      const retract = retractProgress < 0.5 ? 4 * retractProgress ** 3 : 1 - (-2 * retractProgress + 2) ** 3 / 2;
      const opacity = Math.max(0, Math.min(1, (1.5 - burstTime) / 0.2));
      context.save();
      context.globalAlpha = opacity;
      if (burstTime <= 1.5) {
      // The path and wave motion follow Alphenex's Holo Card Pack scene.
      const rayPath = (u: number) => {
        const angle = (-64 + 128 * u) * Math.PI / 180;
        const points: [number, number][] = [];
        const unit = Math.min(width / 1920, height / 1080);
        let x = originX + (u - 0.5) * 230 * unit;
        let y = originY + 10 * unit;
        const maxDistance = 1150 * unit * grow;
        const minDistance = 1150 * unit * retract;
        const step = Math.max(2, 3 * unit);
        for (let distance = 0; distance <= maxDistance; distance += step) {
          const progress = Math.min(1, distance / (380 * unit));
          const eased = progress * progress * (3 - 2 * progress);
          const direction = angle * (1 - 0.62 * eased);
          const dx = Math.sin(direction);
          const dy = -Math.cos(direction);
          const wave = 8 * unit * (0.55 + 0.45 * Math.min(1, burstTime / 0.3) ** 2 * (3 - 2 * Math.min(1, burstTime / 0.3))) * Math.min(1, distance / (90 * unit)) * Math.sin(distance / (46 * unit) * Math.PI * 2 - elapsed * 11);
          if (distance >= minDistance) points.push([x - dy * wave, y + dx * wave]);
          x += dx * step;
          y += dy * step;
        }
        return points;
      };
      const rays = Array.from({length: 31}, (_, index) => rayPath(index / 30));
      for (let index = 0; index < 30; index++) {
        const left = rays[index], right = rays[index + 1];
        const count = Math.min(left.length, right.length);
        if (count < 2) continue;
        context.beginPath();
        context.moveTo(left[0][0], left[0][1]);
        for (let point = 1; point < count; point++) context.lineTo(left[point][0], left[point][1]);
        for (let point = count - 1; point >= 0; point--) context.lineTo(right[point][0], right[point][1]);
        context.closePath();
        context.fillStyle = colors[index % colors.length];
        context.fill();
        context.strokeStyle = 'rgba(255,255,255,.6)';
        context.lineWidth = Math.max(0.7, 1.8 * Math.min(width / 1920, height / 1080));
        context.beginPath();
        left.forEach(([x, y], point) => point ? context.lineTo(x, y) : context.moveTo(x, y));
        context.stroke();
      }
      const unit = Math.min(width / 1920, height / 1080);
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'destination-out';
      let mask = context.createRadialGradient(originX, originY, Math.max(0, (1150 * retract - 30) * unit), originX, originY, (1150 * retract + 150) * unit);
      mask.addColorStop(0, 'rgba(0,0,0,1)'); mask.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = mask; context.fillRect(0, 0, width, height);
      mask = context.createRadialGradient(originX, originY, 560 * unit, originX, originY, 980 * unit);
      mask.addColorStop(0, 'rgba(0,0,0,0)'); mask.addColorStop(1, 'rgba(0,0,0,1)');
      context.fillStyle = mask; context.fillRect(0, 0, width, height);
      context.globalCompositeOperation = 'source-over';
      const haze = .9 * (1 - Math.max(0, Math.min(1, (burstTime - .5) / .6)));
      const glow = context.createRadialGradient(originX, originY + 20 * unit, 0, originX, originY + 20 * unit, 270 * unit);
      glow.addColorStop(0, `rgba(255,255,255,${haze})`); glow.addColorStop(.55, `rgba(255,255,255,${haze * .4})`); glow.addColorStop(1, 'rgba(255,255,255,0)');
      context.fillStyle = glow; context.fillRect(0, 0, width, height);
      }
      context.restore();
      const unit = Math.min(width / 1920, height / 1080);
      effectContext.save();
      effectContext.translate((width - 1920 * unit) / 2, (height - 1080 * unit) / 2);
      effectContext.scale(unit, unit);
      drawConfetti(effectContext, particles);
      effectContext.restore();
      context.globalAlpha = 1;
      if (elapsed < 9) frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [origin?.x, origin?.y]);

  return <><canvas ref={canvas} className="pack-rainbow-burst" aria-hidden="true" /><canvas ref={effects} className="pack-confetti" aria-hidden="true" /></>;
}
