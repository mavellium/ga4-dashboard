"use client";

import { useState } from "react";
import { Globe, Mail, Search, Share2, TrendingUp, ArrowUp, ArrowDown, ArrowUpDown, type LucideIcon } from "lucide-react";
import type { ChannelConversionRow } from "@/lib/utils";
import { formatNumber } from "@/lib/utils";

type SortKey = "source_medium" | "sessions" | "conversions" | "conversion_rate";
type SortDir = "asc" | "desc";

function getChannelIcon(sourceMedium: string): LucideIcon {
  const s = sourceMedium.toLowerCase();
  if (s.includes("organic")) return Search;
  if (s.includes("cpc") || s.includes("paid")) return TrendingUp;
  if (s.includes("social") || s.includes("instagram") || s.includes("facebook") || s.includes("linkedin")) return Share2;
  if (s.includes("email") || s.includes("newsletter")) return Mail;
  return Globe;
}

function RateBadge({ rate }: { rate: number }) {
  const color =
    rate >= 5   ? "bg-green-50 text-green-700 border-green-200" :
    rate >= 2.5 ? "bg-blue-50 text-blue-700 border-blue-200"   :
                  "bg-gray-50 text-gray-600 border-gray-200";
  return (
    <span className={`inline-block rounded-full border px-2 py-0.5 text-xs font-semibold tabular-nums ${color}`}>
      {rate.toFixed(1)}%
    </span>
  );
}

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) return <ArrowUpDown className="w-3 h-3 opacity-30" />;
  return dir === "asc" ? <ArrowUp className="w-3 h-3 text-indigo-600" /> : <ArrowDown className="w-3 h-3 text-indigo-600" />;
}

function Th({ label, sortKey, current, dir, onSort, align = "right" }: {
  label: string; sortKey: SortKey; current: SortKey; dir: SortDir;
  onSort: (k: SortKey) => void; align?: "left" | "right";
}) {
  const active = current === sortKey;
  return (
    <th className={`px-4 py-3 text-${align}`}>
      <button
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wide transition-colors ${
          active ? "text-indigo-600" : "text-gray-400 hover:text-gray-600"
        }`}
      >
        {label} <SortIcon active={active} dir={dir} />
      </button>
    </th>
  );
}

export default function ConversionRateTable({ data }: { data: ChannelConversionRow[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("sessions");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir(key === "source_medium" ? "asc" : "desc");
    }
  }

  const sorted = [...data].sort((a, b) => {
    const mul = sortDir === "asc" ? 1 : -1;
    if (sortKey === "source_medium") return mul * a.source_medium.localeCompare(b.source_medium);
    return mul * (a[sortKey] - b[sortKey]);
  });

  const maxSessions = Math.max(...data.map((r) => r.sessions), 1);

  return (
    <section>
      <h2 className="text-base font-semibold text-gray-900">Qual canal converte melhor, não só traz mais gente?</h2>
      <p className="text-sm text-gray-500 mt-0.5 mb-4">Taxa de conversão por canal — clique no cabeçalho para ordenar</p>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <Th label="Canal"       sortKey="source_medium"   current={sortKey} dir={sortDir} onSort={handleSort} align="left" />
              <Th label="Sessões"     sortKey="sessions"        current={sortKey} dir={sortDir} onSort={handleSort} />
              <Th label="Conversões"  sortKey="conversions"     current={sortKey} dir={sortDir} onSort={handleSort} />
              <Th label="Taxa"        sortKey="conversion_rate" current={sortKey} dir={sortDir} onSort={handleSort} />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {sorted.map((row) => {
              const Icon = getChannelIcon(row.source_medium);
              const pct = Math.round((row.sessions / maxSessions) * 100);
              return (
                <tr key={row.source_medium} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 shrink-0 text-gray-400" />
                      <span className="text-gray-700">{row.source_medium}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="tabular-nums text-gray-900">{formatNumber(row.sessions)}</span>
                    <div className="mt-1 h-1 w-full rounded-full bg-gray-100">
                      <div className="h-1 rounded-full bg-gray-300" style={{ width: `${pct}%` }} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-600">
                    {formatNumber(row.conversions)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RateBadge rate={row.conversion_rate} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
