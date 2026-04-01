"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

type Props<T extends Record<string, number | string | null>> = {
  title: string;
  data: T[];
  lines: Array<{ key: keyof T; name: string; color: string }>;
  unit?: string;
};

export function MetricLineChart<T extends Record<string, number | string | null>>({
  title,
  data,
  lines,
  unit = "",
}: Props<T>) {
  return (
    <section className="card">
      <h3>{title}</h3>
      <div className="chart">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis tickFormatter={(v) => `${v}${unit}`} />
            <Tooltip
              formatter={(v) => `${typeof v === "number" ? v.toLocaleString() : String(v ?? "")}${unit}`}
            />
            <Legend />
            {lines.map((line) => (
              <Line
                key={String(line.key)}
                type="monotone"
                dataKey={String(line.key)}
                name={line.name}
                stroke={line.color}
                strokeWidth={2}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
