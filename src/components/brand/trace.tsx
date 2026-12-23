import { cn } from "cn";
import { DIFFICULTY_LABEL } from "@/constants/config";
import { DIFFICULTIES, type Difficulty } from "@/types";

export interface TracePoint {
  difficulty: Difficulty;
  /** Undefined while the question is still open. */
  correct?: boolean;
}

const COL = 30;
const ROW = 17;
const TOP = 11;
const y = (d: Difficulty) => TOP + (3 - DIFFICULTIES.indexOf(d)) * ROW;

/**
 * The product's signature: one step per question, height = difficulty served.
 * Filled marks were right, hollow marks were wrong, so it reads without colour.
 */
export function Trace({
  points,
  total,
  labels = true,
  className,
}: {
  points: TracePoint[];
  total?: number;
  labels?: boolean;
  className?: string;
}) {
  const count = Math.max(total ?? points.length, 4);
  const left = labels ? 62 : 4;
  const w = left + count * COL + 6;
  const h = TOP + 3 * ROW + 11;
  const x = (i: number) => left + i * COL + COL / 2;
  const d = points
    .map((p, i) => `${i === 0 ? `M${x(0) - COL / 2 + 4} ` : `V`}${y(p.difficulty)}H${i === points.length - 1 ? x(i) : x(i) + COL / 2}`)
    .join("");
  const right = points.filter((p) => p.correct).length;
  const done = points.filter((p) => p.correct !== undefined).length;
  const last = points.at(-1);
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      style={{ maxWidth: w * 1.75 }}
      className={cn("block w-full", className)}
      role="img"
      aria-label={
        last
          ? `Difficulty path: ${done} answered, ${right} correct, now at ${DIFFICULTY_LABEL[last.difficulty]}.`
          : "Difficulty path, not started."
      }
    >
      {DIFFICULTIES.map((level) => (
        <g key={level}>
          <line x1={left} x2={w - 4} y1={y(level)} y2={y(level)} stroke="var(--line)" strokeDasharray="1.5 4" />
          {labels && (
            <text x="0" y={y(level) + 3} fontSize="8.6" fill={last?.difficulty === level ? "var(--foreground)" : "var(--muted-foreground)"}>
              {DIFFICULTY_LABEL[level]}
            </text>
          )}
        </g>
      ))}
      {points.length > 0 && (
        <path d={d} fill="none" stroke="var(--signal)" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      )}
      {points.map((p, i) => {
        const cy = y(p.difficulty);
        if (p.correct === undefined) {
          return (
            <g key={i}>
              <circle cx={x(i)} cy={cy} r="7.5" fill="var(--signal)" opacity="0.22" className="animate-breathe" />
              <circle cx={x(i)} cy={cy} r="3.6" fill="var(--foreground)" />
            </g>
          );
        }
        return p.correct ? (
          <circle key={i} cx={x(i)} cy={cy} r="4.2" fill="var(--signal)" stroke="var(--surface)" strokeWidth="1.6" />
        ) : (
          <circle key={i} cx={x(i)} cy={cy} r="3.6" fill="var(--surface)" stroke="var(--danger)" strokeWidth="1.8" />
        );
      })}
    </svg>
  );
}

export function TraceKey() {
  return (
    <p className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <svg viewBox="0 0 10 10" className="size-2.5" aria-hidden="true"><circle cx="5" cy="5" r="4.5" fill="var(--signal)" /></svg>
        Right
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg viewBox="0 0 10 10" className="size-2.5" aria-hidden="true"><circle cx="5" cy="5" r="3.8" fill="none" stroke="var(--danger)" strokeWidth="1.8" /></svg>
        Wrong
      </span>
    </p>
  );
}
