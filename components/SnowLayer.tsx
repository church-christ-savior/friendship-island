"use client";
import { useEffect, useState, type CSSProperties } from "react";

type Flake = { ch: string; left: number; size: number; duration: number; delay: number; drift: number; opacity: number };

const SYMBOLS = ["❄", "❅"];

export default function SnowLayer({ count = 55 }: { count?: number }) {
  const [flakes, setFlakes] = useState<Flake[]>([]);

  // випадкові значення — лише в браузері, щоб не було розбіжностей із сервером
  useEffect(() => {
    setFlakes(
      Array.from({ length: count }, (_, i) => {
        const duration = 6 + Math.random() * 8;
        return {
          ch: SYMBOLS[i % SYMBOLS.length],
          left: Math.random() * 100,
          size: 12 + Math.random() * 16,
          duration,
          delay: -(Math.random() * duration),
          drift: Math.round(Math.random() * 120 - 60),
          opacity: 0.4 + Math.random() * 0.6,
        };
      })
    );
  }, [count]);

  return (
    <div className="snow-layer" aria-hidden="true">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={
            {
              left: `${f.left}%`,
              fontSize: `${f.size}px`,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--drift": `${f.drift}px`,
            } as CSSProperties
          }
        >
          {f.ch}
        </span>
      ))}
    </div>
  );
}