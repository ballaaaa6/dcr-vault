import {useEffect, useRef, useState} from 'react';
import {cardFlightPose} from './card-flight';

type Card = {id: string; name: string; frontImage?: string};

export function PackResults({cards, origin, onView, onReset}: {
  cards: readonly Card[];
  origin?: {x:number; y:number};
  onView: (id: string) => void;
  onReset: () => void;
}) {
  const [selected, setSelected] = useState(0);
  const [actionsReady, setActionsReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setActionsReady(true), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 3675);
    return () => window.clearTimeout(timer);
  }, []);
  const row = useRef<HTMLDivElement>(null);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const selectedCard = cards[selected];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const elements = [...(row.current?.querySelectorAll<HTMLElement>('.pack-result') || [])];
    const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    const animations = elements.map((element, index) => {
      const slot = cards.length === 1 ? 2 : Math.round(index * 4 / (cards.length - 1));
      const final = cardFlightPose(slot, 1.5);
      const frames = Array.from({length: 46}, (_, frame) => {
        const time = frame / 30, pose = cardFlightPose(slot, time);
        const blend = Math.min(1, Math.max(0, (time - .24) / .28));
        const remaining = 1 - blend * blend * (3 - 2 * blend);
        const expectedX = window.innerWidth / 2 + 3 * scale;
        const expectedY = window.innerHeight / 2 + 65 * scale;
        const offsetX = ((origin?.x ?? expectedX) - expectedX) * remaining;
        const offsetY = ((origin?.y ?? expectedY) - expectedY) * remaining;
        return {zIndex: Math.round(pose.depth * 10), transform: `translate(${(pose.x - final.x) * scale + offsetX}px, ${(pose.y - final.y) * scale + offsetY}px) perspective(1400px) rotateZ(${pose.rotation}deg) rotateX(${pose.pitch}deg) rotateY(${pose.yaw}deg) scale(${pose.scale})`};
      });
      return element.animate(frames, {duration: 2250, easing: 'linear', fill: 'both'});
    });
    return () => animations.forEach(animation => animation.cancel());
  }, [cards, origin?.x, origin?.y]);

  return <div className="pack-results">
    <div ref={row} className="pack-results-row" aria-label="Cards from this pack">
      {cards.map((card, index) => <div className="pack-result" key={card.id}>
        <button type="button" className="pack-result-select" aria-pressed={selected === index} onClick={() => setSelected(index)}
          onPointerMove={event => {
            if (event.pointerType === 'touch') return;
            const rect = event.currentTarget.getBoundingClientRect();
            event.currentTarget.style.setProperty('--card-tilt-x', `${(0.5 - (event.clientY - rect.top) / rect.height) * 13}deg`);
            event.currentTarget.style.setProperty('--card-tilt-y', `${((event.clientX - rect.left) / rect.width - 0.5) * 15}deg`);
          }} onPointerLeave={event => {
            event.currentTarget.style.removeProperty('--card-tilt-x'); event.currentTarget.style.removeProperty('--card-tilt-y');
          }}>
          {card.frontImage && !failedImages.has(card.id) ? <img src={card.frontImage} alt={card.name} onError={() => setFailedImages(previous => new Set(previous).add(card.id))} /> : <span>{card.name}</span>}
        </button>
        <span className="pack-result-name">{card.name}</span>
      </div>)}
    </div>
    <div className="pack-result-actions" hidden={!actionsReady}>
      <button type="button" onClick={() => onView(selectedCard.id)}>View in Vault</button>
      <button type="button" onClick={onReset}>Open Another Pack</button>
    </div>
    <span className="sr-only" role="status">Opened {cards.length} cards. Selected {selectedCard.name}.</span>
  </div>;
}
