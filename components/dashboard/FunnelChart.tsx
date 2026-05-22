"use client";

import { ArrowRight, MousePointerClick, Users, Zap } from "lucide-react";
import type { FunnelRow } from "@/lib/utils";
import { formatNumber } from "@/lib/utils";

const STAGE_META = [
  { icon: Users,            color: "text-indigo-600", bg: "bg-indigo-50" },
  { icon: MousePointerClick, color: "text-violet-600", bg: "bg-violet-50" },
  { icon: Zap,              color: "text-green-600",  bg: "bg-green-50"  },
];

const STAGE_ORDER = ["Visitantes", "Engajados", "Convertidos"];

function DeltaBadge({ current, prev }: { current: number; prev: number }) {
  if (prev === 0) return null;
  const pct = ((current - prev) / prev) * 100;
  const up = pct >= 0;
  return (
    <span
      className={`text-xs font-semibold tabular-nums ${up ? "text-green-600" : "text-red-500"}`}
    >
      {up ? "▲" : "▼"} {Math.abs(pct).toFixed(0)}%
    </span>
  );
}

export default function FunnelChart({
  data,
  prevData,
  days = 30,
}: {
  data: FunnelRow[];
  prevData?: FunnelRow[];
  days?: number;
}) {
  const sorted = STAGE_ORDER
    .map((stage) => data.find((r) => r.stage === stage))
    .filter(Boolean) as FunnelRow[];

  const prevMap = new Map(prevData?.map((r) => [r.stage, r.count]) ?? []);
  const visitors = sorted[0]?.count ?? 0;

  return (
    <section>
      <h2 className="text-base font-semibold text-gray-900">Onde o funil está vazando?</h2>
      <p className="text-sm text-gray-500 mt-0.5 mb-4">
        Visitantes → Engajados → Convertidos — últimos {days} dias
      </p>
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          {sorted.map((row, idx) => {
            const { icon: Icon, color, bg } = STAGE_META[idx] ?? STAGE_META[0];
            const pct = visitors > 0 ? ((row.count / visitors) * 100).toFixed(1) : "100";
            const dropPct =
              idx > 0 && sorted[idx - 1]
                ? (((sorted[idx - 1].count - row.count) / sorted[idx - 1].count) * 100).toFixed(0)
                : null;
            const prevCount = prevMap.get(row.stage);

            return (
              <div key={row.stage} className="flex items-center gap-4">
                <div className="flex flex-col items-center text-center min-w-[120px]">
                  <span className={`inline-flex rounded-lg p-2 ${bg} mb-3`}>
                    <Icon className={`w-5 h-5 ${color}`} />
                  </span>
                  <p className="text-3xl font-bold tabular-nums text-gray-900 leading-none">
                    {formatNumber(row.count)}
                  </p>
                  {prevCount !== undefined && (
                    <div className="mt-1">
                      <DeltaBadge current={row.count} prev={prevCount} />
                    </div>
                  )}
                  <p className="text-sm font-medium text-gray-700 mt-1">{row.stage}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{pct}% do total</p>
                </div>

                {idx < sorted.length - 1 && (
                  <div className="flex flex-col items-center gap-1 text-gray-300">
                    <ArrowRight className="w-5 h-5" />
                    {dropPct && (
                      <span className="text-xs text-red-400 font-medium">−{dropPct}%</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
