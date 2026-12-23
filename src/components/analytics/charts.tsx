"use client";

import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { DIFFICULTY_LABEL } from "@/constants/config";
import { shortDate } from "@/lib/format";
import type { Analytics } from "@/lib/analytics/analytics";

const axis = { tick: { fill: "var(--muted-foreground)", fontSize: 12 }, tickLine: false, axisLine: false } as const;

function Tip({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-lg border border-line-strong bg-popover px-3 py-2 text-sm shadow-xl">
      <p className="font-medium">{title}</p>
      {rows.map(([k, v]) => (
        <p key={k} className="mt-0.5 flex justify-between gap-6 text-muted-foreground">
          {k} <span className="num text-foreground">{v}</span>
        </p>
      ))}
    </div>
  );
}

type Day = Analytics["timeline"][number];

/** Charts are pictures of a table, so each one carries that table for screen readers. */
function DayTable({ data }: { data: Day[] }) {
  return (
    <table className="sr-only">
      <caption>Answers per day</caption>
      <thead><tr><th>Day</th><th>Answered</th><th>Right</th><th>Accuracy</th></tr></thead>
      <tbody>
        {data.filter((d) => d.answered > 0).map((d) => (
          <tr key={d.date}><td>{shortDate(d.date)}</td><td>{d.answered}</td><td>{d.correct}</td><td>{d.accuracy}%</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export function AccuracyChart({ data }: { data: Day[] }) {
  return (
    <div>
      <div className="h-64" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="date" tickFormatter={shortDate} minTickGap={36} {...axis} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} width={52} {...axis} />
            <Tooltip
              cursor={{ stroke: "var(--line-strong)" }}
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as Day | undefined;
                return active && d ? <Tip title={shortDate(d.date)} rows={[["Accuracy", `${d.accuracy}%`], ["Right", `${d.correct} of ${d.answered}`]]} /> : null;
              }}
            />
            <Line
              dataKey="accuracy" connectNulls type="linear" stroke="var(--chart-1)" strokeWidth={2}
              dot={{ r: 4, fill: "var(--chart-1)", stroke: "var(--surface)", strokeWidth: 2 }}
              activeDot={{ r: 6, fill: "var(--chart-1)", stroke: "var(--surface)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <DayTable data={data} />
    </div>
  );
}

export function VolumeChart({ data }: { data: Day[] }) {
  const rows = data.map((d) => ({ ...d, wrong: d.answered - d.correct }));
  return (
    <div>
      <ul className="mb-3 flex gap-5 text-sm text-muted-foreground" aria-hidden="true">
        <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-[var(--chart-1)]" /> Right</li>
        <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-[var(--chart-rest)]" /> Wrong</li>
      </ul>
      <div className="h-56" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 6, right: 6, left: -26, bottom: 0 }}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="date" tickFormatter={shortDate} minTickGap={36} {...axis} />
            <YAxis allowDecimals={false} width={52} {...axis} />
            <Tooltip
              cursor={{ fill: "rgb(148 163 184 / 0.06)" }}
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                return active && d ? <Tip title={shortDate(d.date)} rows={[["Right", String(d.correct)], ["Wrong", String(d.wrong)]]} /> : null;
              }}
            />
            <Bar dataKey="correct" stackId="a" fill="var(--chart-1)" maxBarSize={18} stroke="var(--surface)" strokeWidth={1.5} isAnimationActive={false} />
            <Bar dataKey="wrong" stackId="a" fill="var(--chart-rest)" maxBarSize={18} radius={[4, 4, 0, 0]} stroke="var(--surface)" strokeWidth={1.5} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function ResultDonut({ correct, answered }: { correct: number; answered: number }) {
  const parts = [
    { name: "Right", value: correct, fill: "var(--chart-1)" },
    { name: "Wrong", value: answered - correct, fill: "var(--chart-rest)" },
  ];
  return (
    <div className="flex items-center gap-7">
      <div className="relative size-40 shrink-0" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={parts} dataKey="value" innerRadius="74%" outerRadius="100%" startAngle={90} endAngle={-270} stroke="var(--surface)" strokeWidth={3} isAnimationActive={false}>
              {parts.map((p) => <Cell key={p.name} fill={p.fill} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <p className="absolute inset-0 grid place-items-center text-3xl font-semibold tracking-tight">{Math.round((correct / answered) * 100)}%</p>
      </div>
      <dl className="space-y-4 text-sm">
        {parts.map((p) => (
          <div key={p.name}>
            <dt className="flex items-center gap-2 text-muted-foreground"><span className="size-2.5 rounded-sm" style={{ background: p.fill }} /> {p.name}</dt>
            <dd className="num mt-0.5 text-2xl">{p.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function DifficultyChart({ data }: { data: Analytics["difficulties"] }) {
  const rows = data.map((d) => ({ ...d, label: DIFFICULTY_LABEL[d.difficulty], text: d.accuracy === null ? "No answers" : `${d.accuracy}%` }));
  return (
    <div>
      <div className="h-56" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 64, left: 0, bottom: 0 }}>
            <XAxis type="number" domain={[0, 100]} hide />
            <YAxis type="category" dataKey="label" width={96} {...axis} />
            <Tooltip
              cursor={{ fill: "rgb(148 163 184 / 0.06)" }}
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                return active && d ? <Tip title={d.label} rows={[["Accuracy", d.text], ["Right", `${d.correct} of ${d.answered}`]]} /> : null;
              }}
            />
            <Bar dataKey="accuracy" fill="var(--chart-2)" barSize={16} radius={[0, 4, 4, 0]} isAnimationActive={false}>
              <LabelList dataKey="text" position="right" fill="var(--foreground)" fontSize={12} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Accuracy by difficulty</caption>
        <thead><tr><th>Level</th><th>Answered</th><th>Accuracy</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.label}><td>{r.label}</td><td>{r.answered}</td><td>{r.text}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
