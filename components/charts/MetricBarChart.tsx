"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

type Props<T extends Record<string, number | string | null>> = {
  title: string;
  data: T[];
  bars: Array<{ key: keyof T; name: string; color: string }>;
};

export function MetricBarChart<T extends Record<string, number | string | null>>({ title, data, bars }: Props<T>) {
  return (
    <section className="card">
      <h3>{title}</h3>
      <div className="chart">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis />
            <Tooltip
              formatter={(v) => (typeof v === "number" ? v.toLocaleString() : String(v ?? ""))}
            />
            <Legend />
            {bars.map((bar) => (
              <Bar key={String(bar.key)} dataKey={String(bar.key)} name={bar.name} fill={bar.color} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
