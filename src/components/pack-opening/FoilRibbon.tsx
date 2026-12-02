import {useEffect, useRef} from 'react';
import {createAlphenexRibbon} from './alphenex-ribbon';

export function FoilRibbon({image, x, y, left, top, width, anchor}: {
  image:string; x:number; y:number; left:number; top:number; width:number; anchor:{x:number; y:number}|null;
}) {
  const canvas=useRef<HTMLCanvasElement>(null), latest=useRef(anchor); latest.current=anchor;
  useEffect(() => {
    const element=canvas.current, context=element?.getContext('2d');
    if(!element || !context) return;
    const scale=width/356;
    const ribbon=createAlphenexRibbon((x-left)/scale,(y-top)/scale,'#245dc2');
    let previous=performance.now(), frame=0;
    const render=(now:number) => {
      const dt=Math.min((now-previous)/1000,.05); previous=now;
      const ratio=Math.min(devicePixelRatio||1,2), w=element.clientWidth, h=element.clientHeight;
      if(element.width!==Math.round(w*ratio)||element.height!==Math.round(h*ratio)){element.width=Math.round(w*ratio);element.height=Math.round(h*ratio);}
      context.setTransform(ratio,0,0,ratio,0,0);context.clearRect(0,0,w,h);
      context.translate(left,top);context.scale(scale,scale);
      const point=latest.current;
      ribbon.update(dt,point?(point.x-left)/scale:0,point?(point.y-top)/scale:0,Boolean(point),context);
      if(ribbon.active) frame=requestAnimationFrame(render);
    };
    frame=requestAnimationFrame(render);
    return ()=>cancelAnimationFrame(frame);
  },[image,x,y,left,top,width]);
  return <canvas ref={canvas} className="pack-foil-ribbon" aria-hidden="true" />;
}
