import {useEffect, useRef} from 'react';

const colors = ['#ffc7d4', '#ffd5b4', '#fff0b0', '#c5efd5', '#b9e8f5', '#c9c8f7', '#efcbf2'];

export function RainbowBurst() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    let started = 0;
    const render = (time: number) => {
      if (!started) started = time;
      const width = element.clientWidth;
      const height = element.clientHeight;
      const scale = Math.min(devicePixelRatio || 1, 2);
      if (element.width !== Math.round(width * scale) || element.height !== Math.round(height * scale)) {
        element.width = Math.round(width * scale);
        element.height = Math.round(height * scale);
      }
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);
      const elapsed = (time - started) / 1000;
      const reach = Math.min(1, elapsed / 0.65);
      const opacity = Math.max(0, Math.min(1, (2.1 - elapsed) / 0.65));
      const originX = width / 2;
      const originY = height * 0.67;
      context.globalAlpha = opacity * 0.68;
      for (let index = 0; index < 28; index++) {
        const angle = -Math.PI * 0.92 + index * Math.PI * 0.03;
        const distance = Math.max(width, height) * 0.8 * reach;
        const endX = originX + Math.cos(angle) * distance;
        const endY = originY + Math.sin(angle) * distance;
        const bend = Math.sin(elapsed * 3 + index * 0.16) * distance * 0.07;
        const ribbonWidth = distance * 0.035;
        const controlX = originX + (endX - originX) * 0.12 + bend;
        const controlY = originY - distance * 0.42;
        const outerX = originX + (endX - originX) * 0.65 - bend;
        const outerY = originY + (endY - originY) * 0.55 - distance * 0.1;
        context.beginPath();
        context.moveTo(originX, originY);
        context.bezierCurveTo(controlX, controlY, outerX, outerY, endX, endY);
        context.lineTo(endX + Math.sin(angle) * ribbonWidth, endY - Math.cos(angle) * ribbonWidth);
        context.bezierCurveTo(outerX + ribbonWidth, outerY, controlX + ribbonWidth * 0.5, controlY, originX, originY);
        context.fillStyle = colors[Math.floor(index / 4)];
        context.fill();
      }
      for (let index = 0; index < 70; index++) {
        const seed = Math.sin(index * 91.17) * 43758.5453;
        const random = seed - Math.floor(seed);
        const angle = -Math.PI * (0.12 + random * 0.76);
        const speed = (0.3 + (index % 9) / 14) * Math.min(width, height);
        const x = originX + Math.cos(angle) * speed * elapsed;
        const y = originY + Math.sin(angle) * speed * elapsed + elapsed * elapsed * height * 0.2;
        context.save();
        context.translate(x, y);
        context.rotate(elapsed * (index % 2 ? 3 : -3) + index);
        context.fillStyle = colors[index % colors.length];
        context.fillRect(-3, -5, 6, 10);
        context.restore();
      }
      context.globalAlpha = 1;
      if (elapsed < 2.1) frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvas} className="pack-rainbow-burst" aria-hidden="true" />;
}
