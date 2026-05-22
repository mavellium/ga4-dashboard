"use client";

import { useState } from "react";
import {
  Mail, MessageCircle, ShoppingCart, TrendingUp, UserPlus, Zap, type LucideIcon,
} from "lucide-react";
import type { ConversionRow } from "@/lib/utils";
import { formatNumber } from "@/lib/utils";

type EventMeta = { icon: LucideIcon; label: string; color: string; bg: string };
type SortKey = "total_conversions_desc" | "total_conversions_asc" | "event_name_asc";

const EVENT_META: Record<string, EventMeta> = {
  generate_lead:  { icon: TrendingUp,    label: "Leads Gerados",    color: "text-indigo-600", bg: "bg-indigo-50" },
  whatsapp_click: { icon: MessageCircle, label: "Cliques WhatsApp", color: "text-green-600",  bg: "bg-green-50"  },
  purchase:       { icon: ShoppingCart,  label: "Compras",          color: "text-violet-600", bg: "bg-violet-50" },
  contact:        { icon: Mail,          label: "Contatos",         color: "text-sky-600",    bg: "bg-sky-50"    },
  sign_up:        { icon: UserPlus,      label: "Cadastros",        color: "text-amber-600",  bg: "bg-amber-50"  },
};

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "total_conversions_desc", label: "Mais conversões" },
  { value: "total_conversions_asc",  label: "Menos conversões" },
  { value: "event_name_asc",         label: "A → Z" },
];

function getEventMeta(eventName: string): EventMeta {
  return EVENT_META[eventName] ?? {
    icon: Zap,
    label: eventName.replace(/_/g, " "),
    color: "text-gray-600",
    bg: "bg-gray-100",
  };
}

function DeltaBadge({ current, prev }: { current: number; prev: number }) {
  if (prev === 0) return null;
  const pct = ((current - prev) / prev) * 100;
  const up = pct >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums rounded-full px-2 py-0.5 ${
      up ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
    }`}>
      {up ? "▲" : "▼"} {Math.abs(pct).toFixed(0)}%
    </span>
  );
}

export default function MetricCard({
  data, prevData, days = 30,
}: {
  data: ConversionRow[];
  prevData?: ConversionRow[];
  days?: number;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("total_conversions_desc");
  const prevMap = new Map(prevData?.map((r) => [r.event_name, r.total_conversions]) ?? []);

  const sorted = [...data].sort((a, b) => {
    if (sortKey === "total_conversions_desc") return b.total_conversions - a.total_conversions;
    if (sortKey === "total_conversions_asc")  return a.total_conversions - b.total_conversions;
    return a.event_name.localeCompare(b.event_name);
  });

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Quais ações geram resultado real?</h2>
          <p className="text-sm text-gray-500 mt-0.5">Conversões por evento — últimos {days} dias</p>
        </div>
        <div className="inline-flex rounded-lg border border-gray-200 bg-white overflow-hidden shadow-sm shrink-0">
          {SORT_OPTIONS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setSortKey(value)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                sortKey === value ? "bg-indigo-600 text-white" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sorted.slice(0, 6).map((row) => {
          const { icon: Icon, label, color, bg } = getEventMeta(row.event_name);
          const prev = prevMap.get(row.event_name);
          return (
            <div key={row.event_name} className="rounded-xl border border-gray-200 bg-white p-5 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className={`inline-flex rounded-lg p-2 ${bg}`}>
                  <Icon className={`w-5 h-5 ${color}`} />
                </span>
                <span className="text-sm font-medium text-gray-700 leading-tight">{label}</span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <p className="text-4xl font-bold tabular-nums text-gray-900 leading-none">
                  {formatNumber(row.total_conversions)}
                </p>
                {prev !== undefined && <DeltaBadge current={row.total_conversions} prev={prev} />}
              </div>
              {prev !== undefined ? (
                <p className="text-xs text-gray-400">vs {formatNumber(prev)} no período anterior</p>
              ) : (
                <p className="text-xs text-gray-400">conversões nos últimos {days} dias</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
