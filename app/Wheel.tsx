"use client";

import { useEffect, useId, useRef, useState } from "react";

// Three Bézier curves from the lip to the foot, in radial section.
const vase = [
  21, 30, 19, 37, 15, 54, 20, 60, 28, 70, 62, 75, 63, 109, 64, 131, 51, 152, 26,
  159,
];
const bowl = [
  88, 87, 87, 96, 86, 101, 82, 111, 76, 130, 59, 146, 45, 152, 38, 155, 34, 158,
  28, 159,
];
const lump = [
  4, 119, 15, 119, 24, 123, 30, 127, 37, 131, 42, 137, 44, 143, 46, 150, 45,
  155, 44, 159,
];
const cup = [
  42, 63, 42, 70, 42, 79, 42, 87, 42, 102, 42, 114, 41, 128, 40, 143, 36, 155,
  28, 159,
];
const cycle = [
  [0, vase, 1],
  [3.2, vase, 1],
  [5.9, bowl, 1],
  [9, bowl, 1],
  [11.1, lump, 0],
  [11.6, lump, 0],
  [13.9, cup, 0],
  [16.4, vase, 1],
  [18, vase, 1],
] as const;

const tau = Math.PI * 2;
const round = (n: number) => Math.round(n * 100) / 100;
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
function formAt(seconds: number) {
  const t = seconds % 18;
  const i = cycle.findIndex(([time]) => time > t);
  const [t0, start, s0] = cycle[i - 1],
    [t1, end, s1] = cycle[i];
  const progress = 0.5 - 0.5 * Math.cos((Math.PI * (t - t0)) / (t1 - t0));
  const profile = start.map((n, j) => mix(n, end[j], progress));
  const r = profile[0],
    y = profile[1],
    foot = profile[18];
  const point = (j: number, side: number) =>
    160 + side * profile[j * 2] + "," + profile[j * 2 + 1];
  const outline = `M${point(0, -1)} C${point(1, -1)} ${point(2, -1)} ${point(3, -1)} C${point(4, -1)} ${point(5, -1)} ${point(6, -1)} C${point(7, -1)} ${point(8, -1)} ${point(9, -1)}
    C${160 - foot},${159 + 0.24 * foot} ${160 + foot},${159 + 0.24 * foot} ${point(9, 1)}
    C${point(8, 1)} ${point(7, 1)} ${point(6, 1)} C${point(5, 1)} ${point(4, 1)} ${point(3, 1)} C${point(2, 1)} ${point(1, 1)} ${point(0, 1)} Z`;
  // Project the painted slip onto the changing surface of revolution.
  function surface(h: number, angle: number) {
    const i = Math.min(2, Math.floor(h * 3));
    const p = h * 3 - i,
      q = 1 - p;
    const bezier = (k: number) =>
      q * q * q * profile[k] +
      3 * q * q * p * profile[k + 2] +
      3 * q * p * p * profile[k + 4] +
      p * p * p * profile[k + 6];
    const radius = bezier(i * 6);
    const a = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, angle));
    return (
      round(160 + radius * Math.sin(a)) +
      "," +
      round(bezier(i * 6 + 1) + 0.176 * radius * Math.cos(a))
    );
  }
  function groove(h: number, wave: number) {
    let path = "";
    for (let k = 0; k <= 32; k++) {
      const angle = Math.PI * (k / 32 - 0.5);
      path +=
        (k ? "L" : "M") +
        surface(h + wave * Math.sin(3 * angle - (seconds * tau) / 3), angle);
    }
    return path;
  }
  const flare = Math.max(0, (r - 21) / 67);
  // The ribbon wraps around the spinning piece, like the band's path on Morgan’s mug.
  const ribbon = groove(0.62 - 0.21 * flare, 0.115 + 0.025 * flare);
  return {
    outline,
    r,
    y,
    foot,
    flare,
    groove,
    ribbon,
    slip: mix(s0, s1, progress),
  };
}

export default function Wheel({ paused = false }: { paused?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const [time, setTime] = useState(0);
  const id = "wheel" + useId().replace(/[^A-Za-z0-9]/g, "");
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false,
      last = 0,
      frame = 0;
    function step(stamp: number) {
      if (!last) last = stamp;
      if (stamp - last >= 1000 / 30 - 1) {
        const dt = Math.min(0.08, (stamp - last) / 1000);
        setTime((t) => (t + dt) % 18);
        last = stamp;
      }
      frame = requestAnimationFrame(step);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (reduced.matches) setTime(0);
      if (!reduced.matches && visible && !paused) {
        last = 0;
        frame = requestAnimationFrame(step);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(ref.current!);
    reduced.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", sync);
      cancelAnimationFrame(frame);
    };
  }, [paused]);
  const { r, y, foot, outline, slip, ribbon, groove, flare } = formAt(time);
  const ink = "#663d2a",
    cream = "#ffedca",
    mouth = r * 0.176;
  return (
    <svg
      ref={ref}
      width="100%"
      viewBox="0 0 320 210"
      role="img"
      aria-label="Clay taking shape on a spinning potter’s wheel"
      style={{ display: "block", height: "auto" }}
      stroke={ink}
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id={id + "clay"}>
          <stop stopColor="#bb6440" />
          <stop offset=".21" stopColor="#d7865c" />
          <stop offset=".46" stopColor="#ce774e" />
          <stop offset=".96" stopColor="#ae5334" />
        </linearGradient>
        <linearGradient id={id + "glaze"} x1="0%" x2="0%" y1="0%" y2="100%">
          <stop stopColor="#f2c438" />
          <stop offset=".32" stopColor="#efd373" />
          <stop offset=".53" stopColor="#98bc9c" />
          <stop offset=".75" stopColor="#589498" />
          <stop offset="1" stopColor="#28656a" />
        </linearGradient>
        <linearGradient id={id + "shade"}>
          <stop stopColor="#442412" stopOpacity=".27" />
          <stop offset=".18" stopColor="#fffef2" stopOpacity=".08" />
          <stop offset=".34" stopColor="#ffffee" stopOpacity=".27" />
          <stop offset=".58" stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="#251609" stopOpacity=".4" />
        </linearGradient>
        <linearGradient id={id + "inside"} x2="10%" y2="100%">
          <stop stopColor="#6d3823" />
          <stop offset="1" stopColor="#a45130" />
        </linearGradient>
        <clipPath id={id + "body"}>
          <path d={outline} />
        </clipPath>
      </defs>
      <path
        strokeWidth="1"
        opacity=".55"
        d="M32 181Q50 180 69 181M45 185l37 -1M214 186q30 -2 52 -1M250 179l37 1"
      />
      <path d="M129 178v14c9 5 52 6 62 0v-14" fill="#a4694d" />
      <path d="M51 161v8c3 24 209 24 218 0v-8" fill="#e1b28b" />
      <ellipse cx="160" cy="161" rx="109" ry="18.5" fill="#f5debf" />
      <ellipse
        cx="160"
        cy="161"
        rx="99"
        ry="15.2"
        strokeWidth=".9"
        opacity=".65"
      />
      <ellipse
        cx="160"
        cy="161"
        rx="75"
        ry="12.6"
        strokeWidth=".8"
        opacity=".55"
        pathLength="450"
        strokeDasharray="151 42 27 75 130 25"
        strokeDashoffset={-time * 50}
      />
      {Array.from({ length: 16 }, (_, j) => {
        const a = (j / 16 + time / 9) * tau;
        return Math.cos(a) > 0 ? (
          <path
            key={j}
            d={`M${160 + 108 * Math.sin(a)} ${163 + 18.5 * Math.cos(a)}v3.8`}
            strokeWidth="1"
          />
        ) : null;
      })}
      <ellipse
        cx="169"
        cy="162"
        rx={foot + 18}
        ry={foot * 0.2}
        stroke="none"
        fill={ink}
        opacity=".22"
      />
      <path
        d={`M${160 - foot} 157v5c2 ${foot * 0.24} ${foot * 2 - 2} ${foot * 0.24} ${foot * 2} 0v-5`}
        fill="#a95b37"
      />
      <path d={outline} fill={`url(#${id}clay)`} />
      <g clipPath={`url(#${id}body)`}>
        <g opacity={slip}>
          <path d={outline} fill={`url(#${id}glaze)`} stroke="none" />
          <path d={ribbon} stroke={cream} strokeWidth={14 - 4 * flare} />
          <path d={ribbon} stroke="#b65330" strokeWidth={12 - 4 * flare} />
          <path
            d={ribbon}
            stroke="#78361d"
            strokeWidth="1.6"
            strokeDasharray="0.1 3 0.5 5 0.1 7"
            strokeDashoffset={-time * 30}
            opacity=".6"
          />
          <path d={outline} fill={`url(#${id}shade)`} stroke="none" />
        </g>
        {[
          0.12, 0.17, 0.23, 0.29, 0.34, 0.41, 0.54, 0.66, 0.74, 0.86, 0.91,
          0.94,
        ].map((v, k) => (
          <path
            key={k}
            d={groove(v, 0.004)}
            stroke={k % 2 ? ink : cream}
            strokeWidth={k % 3 ? 1.1 : 2.5}
            opacity={0.15}
          />
        ))}
        <g opacity={slip}>
          <path d={groove(0.085, 0.003)} stroke={cream} strokeWidth="2.8" />
          <path d={groove(0.14, 0.005)} stroke={cream} strokeWidth=".85" />
          <path
            d={groove(0.909 - 0.16 * flare, 0.004)}
            stroke={cream}
            strokeWidth="1.5"
          />
        </g>
      </g>
      <path d={outline} />
      <ellipse cx="160" cy={y} rx={r + 1.4} ry={mouth + 1.4} fill="#de8f62" />
      <ellipse
        cx="160"
        cy={y}
        rx={r + 1.4}
        ry={mouth + 1.4}
        fill="#e8bc4f"
        opacity={slip}
      />
      <ellipse
        cx="160"
        cy={y}
        rx={r - 2.8}
        ry={Math.max(0.45, mouth - 0.9)}
        strokeWidth="1.1"
        fill={`url(#${id}inside)`}
      />
    </svg>
  );
}
