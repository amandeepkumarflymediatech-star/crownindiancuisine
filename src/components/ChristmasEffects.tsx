"use client";

import { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  opacity: number;
}

export function ChristmasEffects() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let animationFrame = 0;
    let running = false;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = width < 768 ? 35 : 85;
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.5 + 1,
        speed: Math.random() * 0.7 + 0.3,
        drift: Math.random() * 0.5 - 0.25,
        opacity: Math.random() * 0.5 + 0.35,
      }));
    };

    const drawSnow = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.opacity})`;
        ctx.fill();
        f.y += f.speed;
        f.x += f.drift;
        if (f.y > height + 5) {
          f.y = -5;
          f.x = Math.random() * width;
        }
        if (f.x > width + 5) f.x = -5;
        if (f.x < -5) f.x = width + 5;
      }
    };

    let lastTick = 0;
    const animate = (now: number) => {
      if (!running) return;
      if (now - lastTick >= 33) {
        lastTick = now;
        drawSnow();
      }
      animationFrame = requestAnimationFrame(animate);
    };

    const startSnow = () => {
      if (running || reducedMotion) return;
      running = true;
      animationFrame = requestAnimationFrame(animate);
    };

    const stopSnow = () => {
      running = false;
      cancelAnimationFrame(animationFrame);
    };

    const onVisibility = () => {
      if (document.hidden) stopSnow();
      else startSnow();
    };

    resize();
    let idleTimer: ReturnType<typeof setTimeout> | undefined;
    if (reducedMotion) {
      drawSnow();
    } else {
      idleTimer = setTimeout(() => {
        startSnow();
        document.addEventListener("visibilitychange", onVisibility);
        window.addEventListener("resize", resize, { passive: true });
      }, 800);
    }

    return () => {
      if (idleTimer) clearTimeout(idleTimer);
      stopSnow();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        id="premium-christmas-snow"
        aria-hidden="true"
      />

      <div id="premium-floating-santa" aria-hidden="true">
        <div className="santa-glow" />
        <span className="santa-snow one">✦</span>
        <span className="santa-snow two">❄</span>
        <span className="santa-snow three">✧</span>

        <svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="santaRed" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f34a4e" />
              <stop offset="100%" stopColor="#9e1020" />
            </linearGradient>

            <linearGradient id="santaGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffe9a5" />
              <stop offset="100%" stopColor="#c99435" />
            </linearGradient>

            <linearGradient id="santaWhite" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e5e8ef" />
            </linearGradient>
          </defs>

          <ellipse
            cx="90"
            cy="188"
            rx="48"
            ry="7"
            fill="#000000"
            opacity=".13"
          />

          <path
            d="M43 112 Q42 88 90 88 Q138 88 137 112 L151 177 Q90 190 29 177 Z"
            fill="url(#santaRed)"
          />
          <path d="M87 95 L94 95 L99 179 L81 179 Z" fill="#f5f0e6" />

          <circle cx="91" cy="121" r="3" fill="#d7aa51" />
          <circle cx="92" cy="143" r="3" fill="#d7aa51" />
          <circle cx="93" cy="164" r="3" fill="#d7aa51" />

          <path
            d="M35 150 Q90 160 145 150 L148 163 Q90 175 32 163 Z"
            fill="#24201d"
          />
          <rect
            x="79"
            y="151"
            width="23"
            height="19"
            rx="3"
            fill="url(#santaGold)"
          />
          <rect x="85" y="155" width="11" height="11" rx="1" fill="#29221b" />

          <ellipse cx="91" cy="76" rx="39" ry="43" fill="#f3bd91" />
          <circle cx="53" cy="77" r="9" fill="#eeb28a" />
          <circle cx="129" cy="77" r="9" fill="#eeb28a" />

          <path
            d="M53 53 Q60 3 110 17 Q130 25 139 53 Q103 42 53 53 Z"
            fill="url(#santaRed)"
          />
          <path
            d="M52 51 Q91 39 140 51 Q147 57 139 65 Q91 57 52 65 Q44 59 52 51 Z"
            fill="url(#santaWhite)"
          />
          <circle cx="137" cy="19" r="12" fill="#ffffff" />

          <ellipse cx="77" cy="75" rx="3.5" ry="4.5" fill="#38251e" />
          <ellipse cx="106" cy="75" rx="3.5" ry="4.5" fill="#38251e" />

          <path
            d="M68 66 Q77 60 84 66"
            fill="none"
            stroke="#ffffff"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M99 66 Q108 60 116 66"
            fill="none"
            stroke="#ffffff"
            strokeWidth="5"
            strokeLinecap="round"
          />

          <ellipse cx="92" cy="87" rx="9" ry="7" fill="#e99a78" />

          <path
            d="M90 95 Q75 82 66 91 Q61 105 87 107 Q93 102 90 95 Z"
            fill="#ffffff"
          />
          <path
            d="M94 95 Q108 82 119 91 Q124 105 97 107 Q91 102 94 95 Z"
            fill="#ffffff"
          />

          <path
            d="M58 101 Q48 112 60 139 Q71 157 91 161 Q113 157 124 139 Q137 112 125 101 Q112 117 91 113 Q72 117 58 101 Z"
            fill="url(#santaWhite)"
          />

          <path
            d="M82 119 Q91 128 101 119"
            fill="none"
            stroke="#c16c57"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          <path
            d="M40 112 Q16 126 26 151"
            fill="none"
            stroke="#ae1e2c"
            strokeWidth="19"
            strokeLinecap="round"
          />
          <path
            d="M26 144 Q14 139 17 153 Q23 167 36 155"
            fill="url(#santaWhite)"
          />

          <path
            d="M137 112 Q161 124 151 146"
            fill="none"
            stroke="#ae1e2c"
            strokeWidth="19"
            strokeLinecap="round"
          />
          <path
            d="M145 139 Q161 136 160 151 Q155 165 143 154"
            fill="url(#santaWhite)"
          />

          <path
            d="M153 36 L156 43 L164 44 L158 49 L160 57 L153 52 L146 57 L148 49 L142 44 L150 43 Z"
            fill="url(#santaGold)"
          />
        </svg>
      </div>
    </>
  );
}
