"use client";

import { useState, useEffect } from "react";

interface TimerProps {
  startedAt: string;
  durationSeconds: number;
  large?: boolean;
  onExpired?: () => void;
}

export function Timer({ startedAt, durationSeconds, large, onExpired }: TimerProps) {
  const [remaining, setRemaining] = useState(durationSeconds);

  useEffect(() => {
    const start = new Date(startedAt).getTime();

    function tick() {
      const elapsed = (Date.now() - start) / 1000;
      const left = Math.max(0, durationSeconds - elapsed);
      setRemaining(left);
      if (left <= 0) {
        onExpired?.();
      }
    }

    tick();
    const interval = setInterval(tick, 100);
    return () => clearInterval(interval);
  }, [startedAt, durationSeconds, onExpired]);

  const seconds = Math.ceil(remaining);
  const fraction = remaining / durationSeconds;
  const isLow = remaining <= 5;

  const circumference = 2 * Math.PI * 45;
  const offset = circumference * (1 - fraction);

  return (
    <div className={`relative inline-flex items-center justify-center ${large ? "w-32 h-32" : "w-20 h-20"}`}>
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50" cy="50" r="45"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          className="text-white/10"
        />
        <circle
          cx="50" cy="50" r="45"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`transition-colors ${isLow ? "text-red-500" : "text-brand"}`}
        />
      </svg>
      <span
        className={`font-bold tabular-nums ${large ? "text-4xl" : "text-2xl"} ${
          isLow ? "text-red-400" : "text-white"
        }`}
      >
        {seconds}
      </span>
    </div>
  );
}
