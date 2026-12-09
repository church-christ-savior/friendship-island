"use client";
import { useEffect, useRef } from "react";

type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; a: number };

export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const parent = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !parent || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // м'яка сніжинка: малюємо один раз і масштабуємо
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const sc = sprite.getContext("2d")!;
    const g = sc.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    sc.fillStyle = g;
    sc.fillRect(0, 0, 64, 64);

    let w = 0, h = 0, raf = 0, last = performance.now();
    let flakes: Flake[] = [];

    const make = (anywhere: boolean): Flake => {
      const depth = Math.random(); // 0 — далеко, 1 — близько
      const r = 1.2 + depth * depth * 5;
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -r * 4,
        r,
        vy: 0.25 + depth * 1.1,
        sway: 8 + Math.random() * 28,
        phase: Math.random() * Math.PI * 2,
        a: 0.35 + depth * 0.6,
      };
    };

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(180, Math.max(50, (w * h) / 8000)));
      flakes = Array.from({ length: count }, () => make(true));
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        const x = f.x + Math.sin(t * 0.0007 * (0.5 + f.vy) + f.phase) * f.sway;
        ctx.globalAlpha = f.a;
        ctx.drawImage(sprite, x - f.r * 2, f.y - f.r * 2, f.r * 4, f.r * 4);
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      const dt = Math.min(now - last, 50) / 16.7;
      last = now;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy * dt;
        f.x += 0.12 * f.r * dt; // легкий вітер
        if (f.y > h + f.r * 4 || f.x > w + 40) flakes[i] = make(false);
      }
      draw(now);
      raf = requestAnimationFrame(tick);
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) draw(0);
    });
    ro.observe(parent);

    if (reduce) draw(0);
    else raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="snow" aria-hidden="true" />;
}