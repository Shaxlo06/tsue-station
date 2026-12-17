"use client";

import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const BRAND = "#103d2e";
const PALETTE = ["#103d2e", "#7fae3a", "#6b56a3", "#c48a1d", "#2f74b5", "#a34f6b", "#3d8a7a", "#66736b"];
const axis = { fontSize: 12, fill: "#66736b" };

export function MonthlyLine({ data, label }: { data: { month: string; count: number }[]; label: string }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid stroke="#e6e8e3" vertical={false} />
        <XAxis dataKey="month" tick={axis} tickFormatter={(m: string) => m.slice(5)} axisLine={false} tickLine={false} />
        <YAxis tick={axis} allowDecimals={false} axisLine={false} tickLine={false} />
        <Tooltip formatter={(v) => [v, label]} />
        <Line type="monotone" dataKey="count" stroke={BRAND} strokeWidth={2.5} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function HBars({ data, label }: { data: { name: string; value: number }[]; label: string }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 34)}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="#e6e8e3" horizontal={false} />
        <XAxis type="number" tick={axis} allowDecimals={false} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="name" tick={axis} width={150} axisLine={false} tickLine={false} />
        <Tooltip formatter={(v) => [v, label]} cursor={{ fill: "#f7f8f5" }} />
        <Bar dataKey="value" fill={BRAND} radius={[0, 4, 4, 0]} barSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data }: { data: { name: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="h-44 w-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2} stroke="none">
              {data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} aria-hidden />
            <span className="flex-1">{d.name}</span>
            <span className="font-mono text-muted">{d.value}{total ? ` · ${Math.round((d.value / total) * 100)}%` : ""}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MoneyBars({ data, label }: { data: { month: string; amount: number }[]; label: string }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="#e6e8e3" vertical={false} />
        <XAxis dataKey="month" tick={axis} tickFormatter={(m: string) => m.slice(5)} axisLine={false} tickLine={false} />
        <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={(v: number) => (v >= 1e6 ? `${Math.round(v / 1e6)}M` : String(v))} />
        <Tooltip formatter={(v) => [Number(v).toLocaleString(), label]} cursor={{ fill: "#f7f8f5" }} />
        <Bar dataKey="amount" fill="#7fae3a" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
