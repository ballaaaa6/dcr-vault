import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import PackScene, { type PackBounds, type PackSceneHandle } from "./pack-scene";
import { PackResults } from "./PackResults";
import { PeelingStrip } from "./PeelingStrip";
import { FoilRibbon } from "./FoilRibbon";
import { PACK_ART_SEAM } from "./pack-model";
import { visibleTimeout } from "./effects/visible-timeout";
import "../../styles/pack-experience.css";

export interface PackExperienceProps {
  packFront?: string;
  packs?: readonly { name: string; front: string }[];
  packBack: string;
  cards: readonly { id: string; name: string; frontImage?: string }[];
  onClose: () => void;
  onView: (id: string) => void;
}

type Phase = "browsing" | "selecting" | "selected" | "tearing" | "rip-delay" | "rays" | "revealed" | "error";

function preloadCardImage(src?: string): Promise<boolean> {
  if (!src) return Promise.resolve(false);
  const image = new Image();
  image.src = src;
  return image.decode().then(() => true, () => false);
}

function Arrow() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>;
}

export function PackExperience({ packFront = "/pack-front.svg", packs, packBack, cards, onClose, onView }: PackExperienceProps) {
  const [packRound, setPackRound] = useState(0);
  const designs = useMemo(() => {
    const choices = packs?.length ? [...packs] : Array.from({ length: 5 }, (_, index) => ({
      name: `Pack ${index + 1}`,
      front: packFront,
    }));
    const order = ["Groudon", "Rayquaza", "Blastoise", "Charizard", "Venusaur", "Lugia", "Kyogre"];
    return choices.sort((a, b) => {
      const aIndex = order.indexOf(a.name), bIndex = order.indexOf(b.name);
      return (aIndex < 0 ? order.length : aIndex) - (bIndex < 0 ? order.length : bIndex);
    });
  }, [packs, packFront, packRound]);
  const fronts = useMemo(() => designs.map(design => design.front), [designs]);
  const count = designs.length;
  const midpoint = Math.floor(count / 2);
  const [drawnCards, setDrawnCards] = useState<typeof cards>([]);
  const [cardsReady, setCardsReady] = useState(false);
  const card = drawnCards[0];
  const [phase, setPhase] = useState<Phase>("browsing");
  const [active, setActive] = useState(midpoint);
  const [selected, setSelected] = useState<number | null>(null);
  const [tear, setTear] = useState(0);
  const [heldStrip, setHeldStrip] = useState<{x: number; y: number} | null>(null);
  const [ribbon, setRibbon] = useState<{x: number; y: number; left: number; top: number; width: number; image: string} | null>(null);
  const [ribbonAnchor, setRibbonAnchor] = useState<{x: number; y: number} | null>(null);
  const [burstBounds, setBurstBounds] = useState<PackBounds | null>(null);
  const [packExiting, setPackExiting] = useState(false);
  const [bounds, setBounds] = useState<PackBounds | null>(null);
  const [fallback, setFallback] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [ready, setReady] = useState(false);
  const [sceneVersion, setSceneVersion] = useState(0);
  const [image, setImage] = useState<string | null>(null);
  const [, setAttempt] = useState(0);
  const root = useRef<HTMLElement>(null);
  const controls = useRef<PackSceneHandle>(null);
  const tearTarget = useRef<HTMLButtonElement>(null);
  const closeTarget = useRef<HTMLButtonElement>(null);
  const drawing = useRef(false);
  const restoreFocus = useRef(false);
  const tearGesture = useRef<{ id: number; start: number; width: number; progress: number; furthest: number } | null>(null);
  const tearTargetProgress = useRef(0);
  const pointerPosition = useRef<{x: number; y: number} | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const helpId = useId();
  const tearHintId = useId();
  const immersive = phase !== "browsing";
  const loading = phase === "rip-delay" || phase === "rays";
  const showingReveal = loading || phase === "revealed" || phase === "error";
  const onUnavailable = useCallback(() => { setFallback(true); setReady(true); }, []);
  const onReady = useCallback(() => setReady(true), []);
  const onPrepared = useCallback(() => {}, []);
  const onOpened = useCallback(() => setPackExiting(false), []);

  const reset = useCallback(() => {
    tearGesture.current = null;
    drawing.current = false;
    setImage(null);
    setCardsReady(false);
    setTear(0);
    tearTargetProgress.current = 0;
    setHeldStrip(null);
    setRibbon(null);
    setRibbonAnchor(null);
    setPackExiting(false);
    setBurstBounds(null);
    setBounds(null);
    setSelected(null);
    setActive(midpoint);
    setSceneVersion(value => value + 1);
    restoreFocus.current = true;
    setPhase("browsing");
  }, [midpoint]);

  const openAnother = useCallback(() => {
    setPackRound(value => value + 1);
    reset();
  }, [reset]);

  useEffect(() => {
    if (ready && phase === "browsing" && restoreFocus.current) {
      restoreFocus.current = false;
      root.current?.focus({ preventScroll: true });
    }
  }, [ready, phase, sceneVersion]);
  useEffect(() => {
    root.current?.focus({preventScroll: true});
  }, []);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (immersive) closeTarget.current?.focus({ preventScroll: true });
  }, [immersive]);
  useEffect(() => {
    if (showingReveal) closeTarget.current?.focus({ preventScroll: true });
  }, [showingReveal]);
  useEffect(() => {
    const visibility = () => root.current?.toggleAttribute("data-page-hidden", document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);
  useEffect(() => {
    if (phase !== "selecting") return;
    return visibleTimeout(() => {
      setPhase(current => current === "selecting" ? "selected" : current);
    }, 750);
  }, [phase]);
  useEffect(() => {
    if (phase === "selected" && cardsReady) tearTarget.current?.focus({ preventScroll: true });
  }, [phase, cardsReady]);
  useEffect(() => {
    if (!fallback || !["selected", "tearing"].includes(phase)) return;
    const measure = () => {
      const rect = root.current?.querySelector<HTMLElement>(".tcg-flat-pack[data-active]")?.getBoundingClientRect(), container = root.current?.getBoundingClientRect();
      if (!rect || !container) return;
      const top = rect.top - container.top, seamY = top + rect.height * PACK_ART_SEAM;
      setBounds({left: rect.left - container.left, top, width: rect.width, height: rect.height, seamY});
    };
    measure(); window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [fallback, phase]);
  useEffect(() => {
    if (phase !== "tearing") return;
    let frame = 0;
    let previous = performance.now();
    const animate = (now: number) => {
      const dt = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      setTear(current => {
        const distance = tearTargetProgress.current - current;
        if (distance <= 0) return current;
        const advance = Math.min(distance * (1 - Math.exp(-6.5 * dt)), Math.max(90 / 356, distance * 2.2) * dt * 4.2);
        return Math.min(tearTargetProgress.current, current + advance);
      });
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [phase]);
  useEffect(() => {
    if (packExiting && fallback) return visibleTimeout(onOpened, 450);
  }, [packExiting, fallback, onOpened]);
  useEffect(() => {
    if (phase !== "rip-delay") return;
    return visibleTimeout(() => setPhase(current => current === "rip-delay" ? "rays" : current), 60);
  }, [phase]);
  useEffect(() => {
    if (!loading || !card) return;
    setImage("ready");
  }, [loading, card]);
  useEffect(() => {
    if (phase !== "rays") return;
    return visibleTimeout(() => setPhase(current => current === "rays" ? "revealed" : current), 2200);
  }, [phase]);

  useEffect(() => {
    if (selected === null) return;
    let cancelled = false;
    const shuffled = [...cards];
    for (let index = shuffled.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
    }
    const drawn = shuffled.slice(0, 5);
    Promise.all(drawn.map(card => preloadCardImage(card.frontImage))).then(loaded => {
      if (cancelled) return;
      setDrawnCards(drawn.map((card, index) => loaded[index] ? card : {...card, frontImage: undefined}));
      setCardsReady(true);
    });
    return () => { cancelled = true; };
  }, [selected, cards]);

  function select(index: number) {
    if (phaseRef.current !== "browsing" || !ready) return;
    setActive(index);
    setSelected(index);
    setPhase("selecting");
  }
  function completeTear() {
    if (drawing.current || !cardsReady || !["selected", "tearing"].includes(phaseRef.current)) return;
    drawing.current = true;
    setBurstBounds(bounds);
    setTear(1);
    setPackExiting(true);
    setPhase("rip-delay");
  }
  useEffect(() => {
    if (phase !== "tearing" || tear < 0.779 || drawing.current) return;
    const position = pointerPosition.current;
    const rect = tearTarget.current?.getBoundingClientRect();
    const rootRect = root.current?.getBoundingClientRect();
    if (position && rect && rootRect && selected !== null) {
      const anchor = {x: position.x - rootRect.left, y: position.y - rootRect.top};
      setRibbonAnchor(tearGesture.current ? anchor : null);
      setRibbon({...anchor, left: rect.left - rootRect.left, top: rect.top - rootRect.top + 27 - rect.width * 54 / 356, width: rect.width, image: designs[selected].front});
    }
    completeTear();
  }, [tear, phase]);
  useEffect(() => {
    if (!ribbon || !tearGesture.current) return;
    const move = (event: globalThis.PointerEvent) => {
      if (event.pointerId !== tearGesture.current?.id || !root.current) return;
      const rect = root.current.getBoundingClientRect();
      setRibbonAnchor({x: event.clientX - rect.left, y: event.clientY - rect.top});
    };
    const release = (event: globalThis.PointerEvent) => {
      if (event.pointerId !== tearGesture.current?.id) return;
      tearGesture.current = null;
      setRibbonAnchor(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [ribbon]);
  function startTear(event: PointerEvent<HTMLButtonElement>) {
    if (!cardsReady || !["selected", "tearing"].includes(phaseRef.current) || !event.isPrimary || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const dotX = rect.left + rect.width * tear;
    if (Math.abs(event.clientX - dotX) > Math.max(30, rect.width * 0.15)) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerPosition.current = {x: event.clientX, y: event.clientY};
    tearGesture.current = { id: event.pointerId, start: event.clientX, width: rect.width, progress: tear, furthest: tear };
    setPhase("tearing");
  }
  function moveTear(event: PointerEvent<HTMLButtonElement>) {
    const gesture = tearGesture.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    pointerPosition.current = {x: event.clientX, y: event.clientY};
    const progress = Math.max(gesture.progress, Math.min(1, gesture.progress + (event.clientX - gesture.start) / gesture.width));
    gesture.furthest = Math.max(gesture.furthest, progress);
    tearTargetProgress.current = Math.max(tearTargetProgress.current, progress);
  }
  function endTear(event: PointerEvent<HTMLButtonElement>) {
    if (drawing.current) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!tearGesture.current || tearGesture.current.id !== event.pointerId) return;
    const completed = tearTargetProgress.current >= 0.78;
    tearGesture.current = null;
    setHeldStrip(null);
    setRibbonAnchor(null);
    if (!completed) {
      setTear(tearTargetProgress.current);
      setPhase("selected");
    }
  }
  function keyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") { event.preventDefault(); if (immersive) reset(); else onClose(); }
    if (!immersive && event.target === root.current && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); select(active); }
    if (event.key !== "Tab") return;
    const buttons = Array.from(root.current?.querySelectorAll<HTMLElement>("button:not([disabled]), [tabindex='0']") ?? []).filter(element => element.getClientRects().length);
    const first = buttons[0], last = buttons.at(-1);
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  const seamStyle: CSSProperties | undefined = bounds && !fallback ? { left: bounds.left, top: bounds.seamY - 27, width: bounds.width } : undefined;

  return <section ref={root} className="tcg" style={{"--pack-art-seam": PACK_ART_SEAM} as CSSProperties} data-phase={phase} data-immersive={immersive || undefined}
    data-pack-exiting={packExiting || undefined} data-peeling={tear > 0 || undefined} data-fallback={fallback || undefined} data-ready={ready || undefined} data-active-pack={active + 1}
    tabIndex={immersive ? -1 : 0} aria-roledescription={immersive ? undefined : "carousel"} aria-describedby={!immersive ? helpId : undefined}
    role="dialog" aria-modal="true" aria-label={immersive ? "Open a mystery pack" : "Vault mystery packs"} onKeyDown={keyDown}>
    <div className="tcg-ambient" aria-hidden="true"><i /><i /><span /></div>
    {!immersive ? <div className="tcg-selection" aria-label="Choose a pack">
      {designs.map((design, index) => <button type="button" key={design.name + index} className="tcg-choice" aria-label={`Select ${design.name} pack`} disabled={!ready}
        style={{"--position": index - midpoint, "--distance": Math.abs(index - midpoint)} as CSSProperties} onFocus={() => setActive(index)} onClick={() => select(index)}>
        <img src={design.front} alt="" draggable={false} />
      </button>)}
    </div> : null}
    {!fallback ? <PackScene fronts={fronts} back={packBack} selected={selected} tear={tear} heldStrip={heldStrip} hideStrip={Boolean(ribbon)} opening={packExiting} settled={phase !== "selecting"} reduced={reducedMotion}
      paused={showingReveal && !packExiting} resetVersion={sceneVersion} controls={controls} onSelect={select} onActive={onPrepared} onBounds={setBounds}
      onPrepared={onPrepared} onReady={onReady} onOpened={onOpened} onUnavailable={onUnavailable} /> : null}
    {!showingReveal || packExiting ? <>
      {fallback ? <div className="tcg-flat-packs" style={{ "--tear": tear } as CSSProperties}>
        {designs.map((design, index) => <button key={index} className="tcg-flat-pack" aria-label={`Select ${design.name}`}
          data-active={active === index || undefined} style={{ "--offset": ((index - active + count + midpoint) % count) - midpoint } as CSSProperties}
          tabIndex={-1} disabled={immersive} onClick={() => select(index)}>
          <img src={design.front} alt="" draggable={false} />
          <span className="tcg-flat-strip" style={{ backgroundImage: `url("${design.front}")` }} />
        </button>)}
      </div> : null}
      {!ready ? <p className="tcg-loading" role="status">Preparing packs…</p> : null}
      {immersive && ["selected", "tearing"].includes(phase) ? <>
        <button ref={tearTarget} className="tcg-tear" style={{...seamStyle, "--tear-progress": tear} as CSSProperties} aria-label="Tear open this pack" aria-describedby={tearHintId} disabled={!cardsReady}
          onPointerDown={startTear} onPointerMove={moveTear} onPointerUp={endTear} onPointerCancel={endTear} onLostPointerCapture={endTear}
          onClick={event => { if (event.detail === 0) completeTear(); }}>
          <span className="tcg-tear-label">Start here</span>
          <span className="tcg-tear-track"><span style={{ transform: `scaleX(${tear})` }} /></span>
          <span className="tcg-tear-light" aria-hidden="true" />
          <span className="tcg-tear-dot" style={{ left: `${tear * 100}%` }} aria-hidden="true"><Arrow /></span>
          {phase === "selected" ? <span className="tcg-gesture" aria-hidden="true"><Arrow /></span> : null}
        </button>
        <p id={tearHintId} className="tcg-opening-hint" role="status">{cardsReady ? <>Drag from the dot to the right to rip open<span className="tcg-keyboard-hint"> · or press Enter</span></> : "Preparing cards…"}</p>
      </> : null}
      {!immersive ? <>
        <p className="tcg-browse-hint" aria-hidden="true">Drag to explore. Choose a pack.</p>
        <span id={helpId} className="sr-only">Use Tab to choose a pack, then press Enter or Space to select it.</span>
        <span className="sr-only" aria-live="polite">{designs[active]?.name}. Pack {active + 1} of {count}.</span>
      </> : null}
    </> : null}
    {showingReveal ? <div className="tcg-reveal">
      {phase !== "rip-delay" ? <div className="tcg-gold-burst" aria-hidden="true"><span /><i /></div> : null}
      {phase === "rays" ? <span className="sr-only" role="status">Revealing cards…</span> : null}
      {phase === "rays" || (phase === "revealed" && image) ? <>
        <PackResults cards={drawnCards} origin={burstBounds ? {x: burstBounds.left + burstBounds.width / 2, y: burstBounds.seamY + burstBounds.height * .526} : undefined} onView={onView} onReset={openAnother} />
      </> : null}
      {phase === "error" ? <div className="tcg-error" role="alert">
        <h2>The card couldn’t load.</h2><p>Try the reveal again.</p>
        <button className="tcg-retry" onClick={() => { setAttempt(value => value + 1); setPhase("rip-delay"); }}>Try again</button>
      </div> : null}
    </div> : null}
    {fallback && bounds && selected !== null && !ribbon && !showingReveal ? <PeelingStrip image={designs[selected].front} bounds={bounds} progress={tear} target={tearTargetProgress.current} /> : null}
    {ribbon ? <FoilRibbon {...ribbon} anchor={ribbonAnchor} /> : null}
    <button ref={closeTarget} className="tcg-close" onClick={immersive ? reset : onClose} aria-label={immersive ? "Back to packs" : "Close"}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
    </button>
  </section>;
}
