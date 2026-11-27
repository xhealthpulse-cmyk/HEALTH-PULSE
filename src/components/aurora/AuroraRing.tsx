import React, { useEffect, useId, useState } from 'react';

interface AuroraRingProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  colors?: [string, string, ...string[]];
  glowPulse?: boolean;
  children?: React.ReactNode;
}

export const AuroraRing: React.FC<AuroraRingProps> = ({
  value,
  max = 100,
  size = 200,
  strokeWidth = 14,
  colors = ['#4ADE80', '#22C55E', '#10B981'],
  glowPulse = false,
  children,
}) => {
  const gradId = useId();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetProgress = Math.max(0, Math.min(1, max > 0 ? value / max : 0));

  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setProgress(targetProgress);
      return;
    }
    const raf = requestAnimationFrame(() => {
      setProgress(targetProgress);
    });
    return () => cancelAnimationFrame(raf);
  }, [targetProgress]);

  const dashOffset = circumference * (1 - progress);

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {glowPulse && (
        <div
          aria-hidden="true"
          className="animate-score-glow absolute inset-3 rounded-full blur-2xl pointer-events-none"
          style={{
            background: `conic-gradient(from 140deg, ${colors[0]}45, ${colors[1]}50, ${(colors[2] || colors[1])}40, ${colors[0]}45)`,
          }}
        />
      )}

      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90 overflow-visible"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            {colors.map((c, idx) => (
              <stop
                key={`${c}-${idx}`}
                offset={`${(idx / Math.max(1, colors.length - 1)) * 100}%`}
                stopColor={c}
              />
            ))}
          </linearGradient>
        </defs>

        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-slate-900/10 dark:text-white/10"
          strokeWidth={strokeWidth}
        />

        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 0.85s cubic-bezier(0.16, 1, 0.3, 1)',
            filter: `drop-shadow(0 0 10px ${colors[0]}66)`,
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
};
