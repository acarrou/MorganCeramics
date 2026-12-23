"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PawPrint, Heart } from "lucide-react";
import "./bugs.css";
import { asset } from "../lib/paths";

// A single, shared sheet of 100 rendered poses. Wait for it to decode before
// starting the visit so even a slow connection sees the entire peek.
let reel: Promise<HTMLImageElement> | undefined;
function loadReel() {
  if (!reel) {
    const img = new Image();
    img.src = asset("/images/bugs-peek.webp");
    reel = img
      .decode()
      .then(() => img)
      .catch((error) => {
        reel = undefined;
        throw error;
      });
  }
  return reel;
}

const duration = 5000;
const frameWidth = 260,
  frameHeight = 250;

function BugsDrawing({ film }: { film: HTMLImageElement }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let request = 0;
    let start = -1;
    let previous = -1;
    const paint = (now: number) => {
      if (start < 0) start = now;
      const elapsed = now - start;
      // With reduced motion, show the listening pose. Only the eye on the left
      // of the image opens, including when Bugs turns his head.
      const pose = reduced.matches
        ? 36
        : Math.min(99, Math.floor((100 * elapsed) / duration));
      if (pose !== previous) {
        ctx.clearRect(0, 0, frameWidth, frameHeight);
        ctx.drawImage(
          film,
          (pose % 10) * frameWidth,
          Math.floor(pose / 10) * frameHeight,
          frameWidth,
          frameHeight,
          0,
          0,
          frameWidth,
          frameHeight,
        );
        previous = pose;
      }
      if (!reduced.matches && elapsed < duration)
        request = requestAnimationFrame(paint);
    };
    request = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(request);
  }, [film]);
  return (
    <canvas
      width={frameWidth}
      height={frameHeight}
      className="bugs-art"
      aria-hidden="true"
      ref={canvas}
    />
  );
}

// A short visit on entry, with long gaps if the visitor stays on the cover.
// The drawing is unmounted between visits. Nothing covers links or takes focus.
function usePeek(delay?: number, repeat = false) {
  const mount = useRef<HTMLDivElement>(null);
  const [film, setFilm] = useState<HTMLImageElement | null>(null);
  const [greeting, greet] = useState(0);
  useEffect(() => {
    if (!film) {
      greet(0);
      return;
    }
    const end = window.setTimeout(() => setFilm(null), duration + 40);
    return () => window.clearTimeout(end);
  }, [film]);
  const waiting = useRef(0);
  function visit(manual = false) {
    const id = ++waiting.current;
    loadReel()
      .then((image) => {
        if (waiting.current !== id) return;
        setFilm(image);
        if (manual) greet((n) => n + 1);
      })
      .catch(() => {});
  }
  useEffect(() => {
    const target = mount.current;
    if (!target || delay === undefined) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false,
      timer = 0;
    function show() {
      visit();
      if (repeat) timer = window.setTimeout(show, 22000);
    }
    function sync() {
      window.clearTimeout(timer);
      if (visible && !document.hidden && !reduced.matches)
        timer = window.setTimeout(show, delay);
      else {
        ++waiting.current;
        setFilm(null);
      }
    }
    const watcher = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.65;
        sync();
      },
      { threshold: [0, 0.65] },
    );
    watcher.observe(target);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      ++waiting.current;
      watcher.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
      window.clearTimeout(timer);
    };
  }, [delay, repeat]);
  const hello = () => visit(true);
  const heart =
    film && greeting > 0 ? (
      <Heart
        key={greeting}
        className="bugs-heart"
        fill="currentColor"
        aria-hidden="true"
      />
    ) : null;
  return { mount, film, hello, heart };
}

export function CoverBugs() {
  const { mount, film, hello, heart } = usePeek(950, true);
  return (
    <div className="cover-visit">
      <div className="pot-frame">
        <div className="pot-friend" ref={mount}>
          {film && <BugsDrawing film={film} />}
          {heart}
          <button
            type="button"
            onClick={hello}
            aria-label="Say hi to Bugs by the turquoise pot"
            title="Say hi to Bugs"
          />
        </div>
      </div>
    </div>
  );
}

export function ShelfBugs() {
  const { mount, film } = usePeek(1300);
  return (
    <div className="shelf-friend" aria-hidden="true" ref={mount}>
      {film && <BugsDrawing film={film} />}
    </div>
  );
}

export function BugsPhoto({ children }: { children: ReactNode }) {
  const { film, hello, heart } = usePeek();
  return (
    <button
      type="button"
      className="snapshot"
      onClick={hello}
      aria-label="Say hi to Bugs"
    >
      <span className="snapshot-print">
        {children}
        {film && (
          <span className="bugs-postcard">
            <BugsDrawing film={film} />
            {heart}
          </span>
        )}
      </span>
      <span className="say-hi">
        <PawPrint size={15} fill="currentColor" /> Say hi
      </span>
      <span className="bugs-response" role="status">
        {film
          ? "Bugs puts his paws up, tilts his head and sticks out his tongue."
          : ""}
      </span>
    </button>
  );
}
