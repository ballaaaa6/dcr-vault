import {useEffect, useRef} from 'react';
import type {PackBounds} from './pack-scene';

type Props = {image: string; bounds: PackBounds; progress: number};
type Point = {x: number; y: number; angle: number};
type Wisp = {x:number; y:number; vx:number; vy:number; life:number; max:number; hue:number; width:number; phase:number; points:{x:number;y:number}[]};
const random = (min:number,max:number) => min + Math.random() * (max - min);
function drawWisps(context: CanvasRenderingContext2D, wisps: Wisp[], dt: number, progress: number) {
  if (progress > .02 && Math.random() < dt * 18) {
    const x = random(0, progress * 356), y = 54 + random(-4, 2);
    wisps.push({x, y, vx:random(-90,60), vy:random(-260,-160), life:0, max:random(.45,.8), hue:random(0,360), width:random(5,9), phase:random(0,6), points:[{x,y}]});
  }
  context.save(); context.lineCap = 'round'; context.lineJoin = 'round';
  for (let i = wisps.length - 1; i >= 0; i--) {
    const w = wisps[i]; w.life += dt; w.vx += Math.sin(w.life * 9 + w.phase) * 500 * dt;
    w.x += w.vx * dt; w.y += w.vy * dt; w.points.unshift({x:w.x,y:w.y});
    if (w.points.length > 12) w.points.pop();
    if (w.life > w.max) { wisps.splice(i, 1); continue; }
    for (let j = 1; j < w.points.length; j++) {
      const a = (1 - w.life / w.max) * (1 - j / w.points.length);
      context.strokeStyle = `hsla(${(w.hue + j * 28) % 360},100%,68%,${a})`;
      context.lineWidth = w.width * (1 - j / w.points.length * .6);
      context.beginPath(); context.moveTo(w.points[j-1].x,w.points[j-1].y); context.lineTo(w.points[j].x,w.points[j].y); context.stroke();
    }
  }
  context.restore();
}

// The curling spine and three-pixel slices follow Alphenex's stripChain/drawStrip.
function stripChain(tear: number): Point[] {
  const width = 356, step = 3, p = Math.min(1, tear / width);
  const points = [{x: tear, y: 54, angle: 0}];
  let x = tear, y = 54, distance = 0;
  while (distance < tear) {
    const angle = Math.min(.85, .06 + p * .42 + (.0012 + p * .0018) * distance);
    x -= Math.cos(angle) * step; y -= Math.sin(angle) * step; distance += step;
    points.push({x, y, angle});
  }
  return points;
}

function paintStrip(context: CanvasRenderingContext2D, image: HTMLImageElement, progress: number) {
  const width = 356, seam = 54, tear = width * progress;
  if (tear <= .5) return;
  const sourceHeight = image.naturalHeight * .1085;
  const drawSlice = (x: number, size: number) => context.drawImage(image, x / width * image.naturalWidth, 0, size / width * image.naturalWidth, sourceHeight, x, 0, size, seam);
  if (tear < width) drawSlice(tear, width - tear);
  const gradient = context.createLinearGradient(0, 0, tear, 0);
  ['#ff4f8b','#ffb03a','#ffe14a','#5ff08a','#4fd6ff','#8a6bff','#ff6bd6'].forEach((color, i, a) => gradient.addColorStop(i / (a.length - 1), color));
  context.save(); context.fillStyle = gradient; context.globalAlpha = .75; context.filter = 'blur(5px)'; context.fillRect(0, seam - 8, tear, 12); context.filter = 'none'; context.globalAlpha = .9; context.fillRect(0, seam - 3, tear, 3); context.restore();
  const chain = stripChain(tear);
  for (let x = 0; x < tear; x += 3) {
    const point = chain[Math.min(chain.length - 1, Math.floor((tear - x) / 3))];
    const cosine = Math.cos(point.angle), sine = Math.sin(point.angle);
    context.save(); context.transform(cosine, sine, -sine, cosine, point.x - x * cosine + seam * sine, point.y - x * sine - seam * cosine);
    drawSlice(x, Math.min(3.8, width - x));
    context.fillStyle = `rgba(0,0,20,${sine * .22})`; context.fillRect(x, 0, 3.8, seam);
    context.restore();
  }
}

export function PeelingStrip({image, bounds, progress}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({bounds, progress}); latest.current = {bounds, progress};
  useEffect(() => {
    const element = canvas.current, context = element?.getContext('2d');
    if (!element || !context) return;
    const picture = new Image(); picture.src = image;
    let frame = 0, previous = 0;
    const wisps: Wisp[] = [];
    const render = (now: number) => {
      const dt = previous ? Math.min((now - previous) / 1000, .05) : 0; previous = now;
      const ratio = Math.min(devicePixelRatio || 1, 2), w = element.clientWidth, h = element.clientHeight;
      if (element.width !== Math.round(w * ratio) || element.height !== Math.round(h * ratio)) { element.width = Math.round(w * ratio); element.height = Math.round(h * ratio); }
      context.setTransform(ratio, 0, 0, ratio, 0, 0); context.clearRect(0, 0, w, h);
      const {bounds: box, progress: value} = latest.current;
      if (picture.complete && picture.naturalWidth && value > 0) {
        const scale = box.width / 356;
        context.translate(box.left, box.seamY - 54 * scale); context.scale(scale, scale);
        paintStrip(context, picture, value);
        drawWisps(context, wisps, dt, value);
      }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [image]);
  return <canvas ref={canvas} className="pack-peeling-strip" aria-hidden="true" />;
}
