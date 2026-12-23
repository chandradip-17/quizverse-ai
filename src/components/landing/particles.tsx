/** Fixed positions, transform and opacity only. Held still under reduced motion. */
const DOTS = [
  [6, 22, 3, 0, 30, -70], [14, 68, 2, 3, -20, -50], [23, 40, 2, 6, 26, -40], [33, 82, 3, 1, 18, -80],
  [41, 15, 2, 5, -30, 40], [48, 58, 2, 8, 22, -60], [57, 86, 2, 2, -24, -70], [66, 10, 3, 7, 16, 50],
  [74, 72, 2, 4, -18, -60], [82, 32, 2, 9, 28, -30], [91, 62, 3, 2, -26, -50], [96, 18, 2, 6, -20, 60],
] as const;

export function Particles() {
  return (
    <div className="absolute inset-0" aria-hidden="true">
      {DOTS.map(([x, y, size, delay, dx, dy], i) => (
        <span
          key={i}
          className={`absolute animate-drift rounded-full opacity-40 ${i % 3 === 0 ? "bg-signal" : "bg-brand-text"}`}
          style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, animationDelay: `-${delay}s`, "--dx": `${dx}px`, "--dy": `${dy}px` } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
