import {useEffect, useRef} from 'react';
import {createFoilRibbon, updateFoilRibbon} from './foil-ribbon';

export function FoilRibbon({image, x, y, width, anchor}: {
  image: string; x: number; y: number; width: number; anchor: {x: number; y: number} | null;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(anchor);
  latest.current = anchor;
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;
    const picture = new Image();
    picture.src = image;
    const ribbon = createFoilRibbon(x, y, width);
    let previous = performance.now();
    let frame = 0;
    const render = (now: number) => {
      const dt = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      const w = element.clientWidth, h = element.clientHeight;
      if (element.width !== Math.round(w * ratio) || element.height !== Math.round(h * ratio)) {
        element.width = Math.round(w * ratio);
        element.height = Math.round(h * ratio);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, w, h);
      updateFoilRibbon(ribbon, dt, latest.current);
      if (picture.complete && picture.naturalWidth) {
        const slice = picture.naturalWidth / (ribbon.points.length - 1);
        for (let index = 1; index < ribbon.points.length; index++) {
          const start = ribbon.points[index - 1], end = ribbon.points[index];
          const distance = Math.hypot(end.x - start.x, end.y - start.y);
          context.save();
          context.translate(start.x, start.y);
          context.rotate(Math.atan2(end.y - start.y, end.x - start.x));
          context.drawImage(picture, picture.naturalWidth - index * slice, 0, slice + 1, picture.naturalHeight * 0.13, 0, -width * 0.035, distance + 1, width * 0.07);
          context.restore();
        }
      }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [image, x, y, width]);
  return <canvas ref={canvas} className="pack-foil-ribbon" aria-hidden="true" />;
}
