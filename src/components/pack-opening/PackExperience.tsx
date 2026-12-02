import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import PackScene, { type PackBounds, type PackSceneHandle } from "./pack-scene";
import { PackResults } from "./PackResults";
import { RainbowBurst } from "./RainbowBurst";
import { Spotlight } from "./effects/Spotlight";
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
    for (let index = choices.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1));
      [choices[index], choices[swap]] = [choices[swap], choices[index]];
    }
    return choices.slice(0, 5);
  }, [packs, packFront, packRound]);
  const fronts = useMemo(() => designs.map(design => design.front), [designs]);
  const count = designs.length;
  const midpoint = Math.floor(count / 2);
  const [drawnCards, setDrawnCards] = useState<typeof cards>([]);
  const card = drawnCards[0];
  const [phase, setPhase] = useState<Phase>("browsing");
  const [active, setActive] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [tear, setTear] = useState(0);
  const [heldStrip, setHeldStrip] = useState<{x: number; y: number} | null>(null);
  const [packExiting, setPackExiting] = useState(false);
  const [bounds, setBounds] = useState<PackBounds | null>(null);
  const [fallback, setFallback] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [ready, setReady] = useState(false);
  const [sceneVersion, setSceneVersion] = useState(0);
  const [image, setImage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [raysIntroDone, setRaysIntroDone] = useState(false);
  const [revealReady, setRevealReady] = useState(false);
  const root = useRef<HTMLElement>(null);
  const controls = useRef<PackSceneHandle>(null);
  const tearTarget = useRef<HTMLButtonElement>(null);
  const closeTarget = useRef<HTMLButtonElement>(null);
  const drawing = useRef(false);
  const restoreFocus = useRef(false);
  const tearGesture = useRef<{ id: number; start: number; width: number; progress: number; furthest: number } | null>(null);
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
  const onIntroComplete = useCallback(() => setRaysIntroDone(true), []);

  const reset = useCallback(() => {
    tearGesture.current = null;
    drawing.current = false;
    setImage(null);
    setRaysIntroDone(false);
    setRevealReady(false);
    setTear(0);
    setHeldStrip(null);
    setPackExiting(false);
    setBounds(null);
    setSelected(null);
    setActive(0);
    setSceneVersion(value => value + 1);
    restoreFocus.current = true;
    setPhase("browsing");
  }, []);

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
    if (phase === "selected") tearTarget.current?.focus({ preventScroll: true });
  }, [phase]);
  useEffect(() => {
    if (packExiting && fallback) return visibleTimeout(onOpened, 450);
  }, [packExiting, fallback, onOpened]);
  useEffect(() => {
    if (phase !== "rip-delay") return;
    return visibleTimeout(() => setPhase(current => current === "rip-delay" ? "rays" : current), 200);
  }, [phase]);
  useEffect(() => {
    if (loading && raysIntroDone) return visibleTimeout(() => setRevealReady(true), 200);
  }, [loading, raysIntroDone]);
  useEffect(() => {
    if (!loading || !card) return;
    setImage("ready");
  }, [loading, card]);
  useEffect(() => {
    if (phase !== "rays" || !revealReady || !image) return;
    const reveal = () => { if (!document.hidden) setPhase("revealed"); };
    reveal();
    document.addEventListener("visibilitychange", reveal);
    return () => document.removeEventListener("visibilitychange", reveal);
  }, [phase, revealReady, image]);

  function select(index: number) {
    if (phaseRef.current !== "browsing" || !ready) return;
    setActive(index);
    setSelected(index);
    setPhase("selecting");
  }
  function step(direction: number) {
    if (fallback) setActive(index => (index + direction + count) % count);
    else controls.current?.step(direction);
  }
  function completeTear() {
    if (drawing.current || !["selected", "tearing"].includes(phaseRef.current)) return;
    drawing.current = true;
    const shuffled = [...cards];
    for (let index = shuffled.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
    }
    setDrawnCards(shuffled.slice(0, 5));
    tearGesture.current = null;
    setTear(1);
    setPackExiting(true);
    setPhase("rip-delay");
  }
  function startTear(event: PointerEvent<HTMLButtonElement>) {
    if (!["selected", "tearing"].includes(phaseRef.current) || !event.isPrimary || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const dotX = rect.left + rect.width * tear;
    if (Math.abs(event.clientX - dotX) > Math.max(30, rect.width * 0.15)) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    tearGesture.current = { id: event.pointerId, start: event.clientX, width: rect.width, progress: tear, furthest: tear };
    setPhase("tearing");
  }
  function moveTear(event: PointerEvent<HTMLButtonElement>) {
    const gesture = tearGesture.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    const progress = Math.max(gesture.progress, Math.min(1, gesture.progress + (event.clientX - gesture.start) / (gesture.width * 0.76)));
    gesture.furthest = Math.max(gesture.furthest, progress);
    setTear(current => Math.max(current, progress));
    if (gesture.furthest >= 1) {
      const rect = event.currentTarget.getBoundingClientRect();
      setHeldStrip({x: (event.clientX - rect.right) / rect.width, y: (event.clientY - rect.top - rect.height / 2) / rect.width});
    }
  }
  function endTear(event: PointerEvent<HTMLButtonElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!tearGesture.current || tearGesture.current.id !== event.pointerId) return;
    const completed = tearGesture.current.furthest >= 1;
    tearGesture.current = null;
    setHeldStrip(null);
    if (completed) {
      completeTear();
      return;
    }
    setPhase("selected");
  }
  function keyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") { event.preventDefault(); if (immersive) reset(); else onClose(); }
    if (!immersive && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); select(active); }
    if (!immersive && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      if (event.shiftKey && !fallback) controls.current?.spin(direction);
      else step(direction);
    }
    if (event.key !== "Tab") return;
    const buttons = Array.from(root.current?.querySelectorAll<HTMLElement>("button:not([disabled]), [tabindex='0']") ?? []).filter(element => element.getClientRects().length);
    const first = buttons[0], last = buttons.at(-1);
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  const seamStyle: CSSProperties | undefined = bounds && !fallback ? { left: bounds.left, top: bounds.seamY - 27, width: bounds.width } : undefined;

  return <section ref={root} className="tcg" data-phase={phase} data-immersive={immersive || undefined}
    data-pack-exiting={packExiting || undefined} data-fallback={fallback || undefined} data-ready={ready || undefined} data-active-pack={active + 1}
    tabIndex={immersive ? -1 : 0} aria-roledescription={immersive ? undefined : "carousel"} aria-describedby={!immersive ? helpId : undefined}
    role="dialog" aria-modal="true" aria-label={immersive ? "Open a mystery pack" : "Vault mystery packs"} onKeyDown={keyDown}>
    {!fallback ? <PackScene fronts={fronts} back={packBack} selected={selected} tear={tear} heldStrip={heldStrip} opening={packExiting} reduced={reducedMotion}
      paused={showingReveal && !packExiting} resetVersion={sceneVersion} controls={controls} onSelect={select} onActive={setActive} onBounds={setBounds}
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
        <button ref={tearTarget} className="tcg-tear" style={{...seamStyle, "--tear-progress": tear} as CSSProperties} aria-label="Tear open this pack" aria-describedby={tearHintId}
          onPointerDown={startTear} onPointerMove={moveTear} onPointerUp={endTear} onPointerCancel={endTear} onLostPointerCapture={endTear}
          onClick={event => { if (event.detail === 0) completeTear(); }}>
          <span className="tcg-tear-label">Start here</span>
          <span className="tcg-tear-track"><span style={{ transform: `scaleX(${tear})` }} /></span>
          <span className="tcg-tear-light" aria-hidden="true" />
          <span className="tcg-tear-dot" style={{ left: `${tear * 100}%` }} aria-hidden="true"><Arrow /></span>
          {phase === "selected" ? <span className="tcg-gesture" aria-hidden="true"><Arrow /></span> : null}
        </button>
        <p id={tearHintId} className="tcg-opening-hint">Drag from the dot to the right to rip open<span className="tcg-keyboard-hint"> · or press Enter</span></p>
      </> : null}
      {!immersive ? <>
        <p className="tcg-browse-hint" aria-hidden="true">Drag to explore. Choose a pack.</p>
        <span id={helpId} className="sr-only">Drag the front pack to turn it. Drag outside it or use the arrow keys to browse. Shift and an arrow key turns the front pack. Click a pack or press Enter or Space to select it.</span>
        <span className="sr-only" aria-live="polite">{designs[active]?.name}. Pack {active + 1} of {count}.</span>
      </> : null}
    </> : null}
    {showingReveal ? <div className="tcg-reveal">
      <RainbowBurst />
      {["rays", "revealed"].includes(phase) ? <Spotlight key={attempt} onIntroComplete={onIntroComplete} /> : null}
      {phase === "rays" ? <span className={revealReady ? "tcg-waiting" : "sr-only"} role="status">Revealing card…</span> : null}
      {phase === "revealed" && image ? <>
        <PackResults cards={drawnCards} onView={onView} onReset={openAnother} />
      </> : null}
      {phase === "error" ? <div className="tcg-error" role="alert">
        <h2>The card couldn’t load.</h2><p>Try the reveal again.</p>
        <button className="tcg-retry" onClick={() => { setAttempt(value => value + 1); setRaysIntroDone(false); setRevealReady(false); setPhase("rip-delay"); }}>Try again</button>
      </div> : null}
    </div> : null}
    <button ref={closeTarget} className="tcg-close" onClick={immersive ? reset : onClose} aria-label={immersive ? "Back to packs" : "Close"}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
    </button>
  </section>;
}
