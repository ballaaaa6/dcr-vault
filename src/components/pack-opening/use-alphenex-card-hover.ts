import {useEffect, type RefObject} from 'react';
import {AlphenexSpring} from './alphenex-spring';

// Hover lift and pointer tilt use the same spring targets as the original scene.
export function useAlphenexCardHover(row:RefObject<HTMLDivElement|null>) {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !row.current) return;
    const cards=[...row.current.querySelectorAll<HTMLButtonElement>('.pack-result-select')];
    const states=cards.map(card=>({card,lift:new AlphenexSpring(0,200,20),tx:new AlphenexSpring(0,170,18),ty:new AlphenexSpring(0,170,18),hover:false,u:0,v:0}));
    const listeners=states.map(state=>{
      const move=(event:PointerEvent)=>{if(event.pointerType==='touch')return;const r=state.card.getBoundingClientRect();state.hover=true;state.u=Math.max(-1,Math.min(1,(event.clientX-r.left)/r.width*2-1));state.v=Math.max(-1,Math.min(1,(event.clientY-r.top)/r.height*2-1));};
      const leave=()=>{state.hover=false;};
      state.card.addEventListener('pointermove',move);state.card.addEventListener('pointerleave',leave);
      return ()=>{state.card.removeEventListener('pointermove',move);state.card.removeEventListener('pointerleave',leave);};
    });
    let previous=performance.now(),frame=0;
    const render=(now:number)=>{
      const dt=Math.min((now-previous)/1000,.05);previous=now;
      for(const state of states){
        state.lift.t=state.hover?1:0;state.tx.t=state.hover?-state.v*13:0;state.ty.t=state.hover?state.u*15:0;
        state.lift.step(dt);state.tx.step(dt);state.ty.step(dt);
        state.card.style.setProperty('--lift',String(state.lift.v));
        state.card.style.setProperty('--card-tilt-x',`${state.tx.v}deg`);
        state.card.style.setProperty('--card-tilt-y',`${state.ty.v}deg`);
        state.card.style.setProperty('--glare-x',`${40+state.ty.v*2.2}%`);
        state.card.style.setProperty('--glare-y',`${40-state.tx.v*2.2}%`);
      }
      frame=requestAnimationFrame(render);
    };
    frame=requestAnimationFrame(render);
    return ()=>{cancelAnimationFrame(frame);listeners.forEach(dispose=>dispose());};
  },[row]);
}
