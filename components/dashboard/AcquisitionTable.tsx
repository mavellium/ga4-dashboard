"use client";

import { useState } from "react";
import { Globe, Mail, Search, Share2, TrendingUp, ArrowUp, ArrowDown, ArrowUpDown, type LucideIcon } from "lucide-react";
import type { AcquisitionRow } from "@/lib/utils";
import { formatNumber } from "@/lib/utils";

type SortKey = "source_medium" | "sessions" | "new_users";
type SortDir = "asc" | "desc";

function getChannelIcon(sourceMedium: string): LucideIcon {
  const s = sourceMedium.toLowerCase();
  if (s.includes("organic")) return Search;
  if (s.includes("cpc") || s.includes("paid") || s.includes("pago")) return TrendingUp;
  if (s.includes("social") || s.includes("instagram") || s.includes("facebook") || s.includes("linkedin")) return Share2;
  if (s.includes("email") || s.includes("newsletter")) return Mail;
  return Globe;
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

export default function AcquisitionTable({ data }: { data: AcquisitionRow[] }) {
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

  if (data.length === 0) {
    return (
      <section>
        <h2 className="text-base font-semibold text-gray-900">De onde vem a maior parte da sua atenção?</h2>
        <p className="text-sm text-gray-500 mt-0.5 mb-4">Tráfego por origem e mídia</p>
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white py-12 text-gray-400">
          <Search className="w-8 h-8 mb-2" />
          <p className="text-sm">Nenhum dado de aquisição encontrado.</p>
        </div>
      </section>
    );
  }

  return (
    <section>
      <h2 className="text-base font-semibold text-gray-900">De onde vem a maior parte da sua atenção?</h2>
      <p className="text-sm text-gray-500 mt-0.5 mb-4">Tráfego por origem e mídia — clique no cabeçalho para ordenar</p>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <Th label="Canal"          sortKey="source_medium" current={sortKey} dir={sortDir} onSort={handleSort} align="left" />
              <Th label="Sessões"        sortKey="sessions"      current={sortKey} dir={sortDir} onSort={handleSort} />
              <Th label="Novos usuários" sortKey="new_users"     current={sortKey} dir={sortDir} onSort={handleSort} />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {sorted.map((row, idx) => {
              const Icon = getChannelIcon(row.source_medium);
              const pct = Math.round((row.sessions / maxSessions) * 100);
              const isTop = idx === 0 && sortKey === "sessions" && sortDir === "desc";
              return (
                <tr key={row.source_medium} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 shrink-0 text-gray-400" />
                      <span className={isTop ? "font-medium text-gray-900" : "text-gray-700"}>
                        {row.source_medium}
                      </span>
                      {isTop && (
                        <span className="ml-1 rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-medium text-indigo-700">
                          Nº 1
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="tabular-nums font-medium text-gray-900">{formatNumber(row.sessions)}</span>
                    <div className="mt-1 h-1 w-full rounded-full bg-gray-100">
                      <div className="h-1 rounded-full bg-indigo-400" style={{ width: `${pct}%` }} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-600">
                    {formatNumber(row.new_users)}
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
