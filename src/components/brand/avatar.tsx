import { cn } from "cn";

/** Eight geometric marks. Drawn, not photographed, so nobody is depicted. */
const ART: Record<string, { bg: string; ink: string; path: React.ReactNode }> = {
  orbit: { bg: "#3b2a7a", ink: "#c4b5fd", path: <><circle cx="16" cy="16" r="4" /><ellipse cx="16" cy="16" rx="11" ry="5" fill="none" strokeWidth="2" transform="rotate(-28 16 16)" /></> },
  prism: { bg: "#0d4a5a", ink: "#67e8f9", path: <><path d="M16 6 26 24H6Z" fill="none" strokeWidth="2.2" strokeLinejoin="round" /><path d="M16 6v18l10 0Z" /></> },
  ridge: { bg: "#5a2147", ink: "#f9a8d4", path: <path d="M4 24 12 11l5 7 4-5 7 11Z" /> },
  pulse: { bg: "#14532d", ink: "#86efac", path: <path d="M4 17h6l3-8 5 15 3-7h7" fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /> },
  helix: { bg: "#5b3a0e", ink: "#fcd34d", path: <path d="M10 5c0 8 12 6 12 12s-12 4-12 10M22 5c0 8-12 6-12 12s12 4 12 10" fill="none" strokeWidth="2.4" strokeLinecap="round" /> },
  delta: { bg: "#1e3a6e", ink: "#93c5fd", path: <><path d="M16 5 25 16 16 27 7 16Z" fill="none" strokeWidth="2.2" strokeLinejoin="round" /><path d="M16 11 20 16 16 21 12 16Z" /></> },
  tide: { bg: "#134e4a", ink: "#5eead4", path: <path d="M4 12c4-4 8-4 12 0s8 4 12 0M4 20c4-4 8-4 12 0s8 4 12 0" fill="none" strokeWidth="2.6" strokeLinecap="round" /> },
  ember: { bg: "#6b2218", ink: "#fdba74", path: <path d="M17 4c1 6 8 8 8 15a9 9 0 0 1-18 0c0-4 2-6 4-8 0 3 2 4 3 4 2-3 1-7 3-11Z" /> },
};

export function PlayerAvatar({ id, className }: { id: string; className?: string }) {
  const art = ART[id] ?? ART.orbit;
  return (
    <svg viewBox="0 0 32 32" className={cn("size-9 shrink-0 rounded-[28%]", className)} style={{ background: art.bg }} aria-hidden="true">
      <g fill={art.ink} stroke={art.ink} strokeWidth="0">
        {art.path}
      </g>
    </svg>
  );
}
