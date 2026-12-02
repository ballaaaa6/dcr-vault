import {useEffect, useRef} from 'react';
import type {PackBounds} from './pack-scene';
import {createAlphenexPeel} from './alphenex-peel';

export function PeelingStrip({image, bounds, progress, target}: {image:string; bounds:PackBounds; progress:number; target:number}) {
  const canvas=useRef<HTMLCanvasElement>(null), latest=useRef({bounds,progress,target}); latest.current={bounds,progress,target};
  useEffect(() => {
    const element=canvas.current, context=element?.getContext('2d');
    if(!element || !context) return;
    const picture=new Image(); picture.src=image;
    let frame=0, previous=0, peel:ReturnType<typeof createAlphenexPeel>|undefined;
    const render=(now:number) => {
      const dt=previous?Math.min((now-previous)/1000,.05):0;previous=now;
      const ratio=Math.min(devicePixelRatio||1,2), w=element.clientWidth,h=element.clientHeight;
      if(element.width!==Math.round(w*ratio)||element.height!==Math.round(h*ratio)){element.width=Math.round(w*ratio);element.height=Math.round(h*ratio);}
      context.setTransform(ratio,0,0,ratio,0,0);context.clearRect(0,0,w,h);
      const {bounds:box,progress:value,target:targetValue}=latest.current;
      if(picture.complete && picture.naturalWidth && value>0){
        peel ||= createAlphenexPeel(picture, box.height / box.width * 356, (box.seamY - box.top) / box.width * 356);
        const scale=box.width/356;context.translate(box.left,box.top);context.scale(scale,scale);peel.draw(context,value,dt,targetValue);
      }
      frame=requestAnimationFrame(render);
    };
    frame=requestAnimationFrame(render);return ()=>cancelAnimationFrame(frame);
  },[image]);
  return <canvas ref={canvas} className="pack-peeling-strip" aria-hidden="true" />;
}
