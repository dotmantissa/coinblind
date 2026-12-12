"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HolderPoint, LiquidityEvent, OhlcvPoint } from "@/lib/types/product";
import { formatCompactUsd, formatNumber } from "@/lib/format";
import { formatShortDate } from "@/lib/date";

function ChartTooltip({ active, payload, label, mode }: { active?: boolean; payload?: Array<{ value: number }>; label?: number; mode: "price" | "holders" }) {
  if (!active || !payload?.length || !label) return null;
  return (
    <div className="rounded-sm border border-ink/10 bg-ink px-3 py-2 text-[10px] text-paper shadow-xl">
      <p className="font-mono text-paper/45">{formatShortDate(label)}</p>
      <p className="mt-1 font-mono text-sm text-lime">
        {mode === "price" ? formatCompactUsd(payload[0]?.value) : `${formatNumber(payload[0]?.value)} holders`}
      </p>
    </div>
  );
}

export function PriceChart({ data, liquidityEvents }: { data: OhlcvPoint[]; liquidityEvents: LiquidityEvent[] | null }) {
  if (data.length < 2) {
    return <ChartEmpty label="Price history is unavailable for this token." />;
  }
  const markers = (liquidityEvents ?? []).slice(0, 12);

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#b9ff42" stopOpacity={0.32} />
              <stop offset="100%" stopColor="#b9ff42" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(11,13,12,0.07)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="timestamp" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={(value) => formatShortDate(Number(value))} tick={{ fontSize: 9, fill: "#6c7068" }} axisLine={false} tickLine={false} minTickGap={24} />
          <YAxis hide domain={["auto", "auto"]} />
          <Tooltip content={<ChartTooltip mode="price" />} />
          {markers.map((event) => (
            <ReferenceLine
              key={event.id}
              x={event.timestamp}
              stroke={event.kind === "remove" ? "#d94d3d" : "#2d7d5a"}
              strokeOpacity={0.45}
              strokeDasharray="2 4"
            />
          ))}
          <Area type="monotone" dataKey="close" stroke="#0b0d0c" strokeWidth={1.7} fill="url(#priceFill)" dot={false} activeDot={{ r: 3 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HolderChart({ data }: { data: HolderPoint[] }) {
  if (data.length < 2) {
    return <ChartEmpty label="Holder history is unavailable for this token." />;
  }

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="rgba(11,13,12,0.07)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="timestamp" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={(value) => formatShortDate(Number(value))} tick={{ fontSize: 9, fill: "#6c7068" }} axisLine={false} tickLine={false} minTickGap={24} />
          <YAxis hide domain={["auto", "auto"]} />
          <Tooltip content={<ChartTooltip mode="holders" />} />
          <Line type="monotone" dataKey="count" stroke="#0b0d0c" strokeWidth={1.7} dot={false} activeDot={{ r: 3, fill: "#b9ff42", stroke: "#0b0d0c" }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function ChartEmpty({ label }: { label: string }) {
  return (
    <div className="flex h-[220px] items-center justify-center rounded-sm border border-dashed border-line bg-paper/50 px-6 text-center text-xs leading-5 text-muted">
      {label}
    </div>
  );
}
