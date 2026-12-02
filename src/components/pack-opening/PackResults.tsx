import {useState, type CSSProperties} from 'react';

type Card = {id: string; name: string; frontImage?: string};

export function PackResults({cards, onView, onReset}: {
  cards: readonly Card[];
  onView: (id: string) => void;
  onReset: () => void;
}) {
  const [selected, setSelected] = useState(0);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const selectedCard = cards[selected];

  return <div className="pack-results">
    <div className="pack-results-row" aria-label="Cards from this pack">
      {cards.map((card, index) => <div className="pack-result" key={card.id} style={{'--card-index': index} as CSSProperties}>
        <button type="button" className="pack-result-select" aria-pressed={selected === index} onClick={() => setSelected(index)}>
          {card.frontImage && !failedImages.has(card.id) ? <img src={card.frontImage} alt={card.name} onError={() => setFailedImages(previous => new Set(previous).add(card.id))} /> : <span>{card.name}</span>}
        </button>
        <span className="pack-result-name">{card.name}</span>
      </div>)}
    </div>
    <div className="pack-result-actions">
      <button type="button" onClick={() => onView(selectedCard.id)}>View in Vault</button>
      <button type="button" onClick={onReset}>Open Another Pack</button>
    </div>
    <span className="sr-only" role="status">Opened {cards.length} cards. Selected {selectedCard.name}.</span>
  </div>;
}
