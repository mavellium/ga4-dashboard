"use client";

import { useState } from "react";
import { FileText, ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import type { TopPageRow } from "@/lib/utils";
import { formatNumber } from "@/lib/utils";

type SortKey = "page_path" | "pageviews" | "unique_visitors";
type SortDir = "asc" | "desc";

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

export default function TopPagesTable({ data }: { data: TopPageRow[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("pageviews");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir(key === "page_path" ? "asc" : "desc");
    }
  }

  if (data.length === 0) {
    return (
      <section>
        <h2 className="text-base font-semibold text-gray-900">Onde a atenção está sendo gasta?</h2>
        <p className="text-sm text-gray-500 mt-0.5 mb-4">Páginas mais acessadas</p>
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white py-12 text-gray-400">
          <FileText className="w-8 h-8 mb-2" />
          <p className="text-sm">Nenhum dado de páginas encontrado.</p>
        </div>
      </section>
    );
  }

  const sorted = [...data].sort((a, b) => {
    const mul = sortDir === "asc" ? 1 : -1;
    if (sortKey === "page_path") return mul * a.page_path.localeCompare(b.page_path);
    return mul * (a[sortKey] - b[sortKey]);
  });

  const maxViews = Math.max(...data.map((r) => r.pageviews), 1);

  return (
    <section>
      <h2 className="text-base font-semibold text-gray-900">Onde a atenção está sendo gasta?</h2>
      <p className="text-sm text-gray-500 mt-0.5 mb-4">Páginas mais acessadas — clique no cabeçalho para ordenar</p>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <Th label="Página"           sortKey="page_path"       current={sortKey} dir={sortDir} onSort={handleSort} align="left" />
              <Th label="Pageviews"        sortKey="pageviews"       current={sortKey} dir={sortDir} onSort={handleSort} />
              <Th label="Visitantes únicos" sortKey="unique_visitors" current={sortKey} dir={sortDir} onSort={handleSort} />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {sorted.map((row, idx) => {
              const pct = Math.round((row.pageviews / maxViews) * 100);
              return (
                <tr key={row.page_path} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs tabular-nums text-gray-400 w-4 shrink-0">{idx + 1}</span>
                      <span className="font-mono text-xs text-gray-700 truncate max-w-xs" title={row.page_path}>
                        {row.page_path}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="tabular-nums font-medium text-gray-900">{formatNumber(row.pageviews)}</span>
                    <div className="mt-1 h-1 w-full rounded-full bg-gray-100">
                      <div className="h-1 rounded-full bg-indigo-400" style={{ width: `${pct}%` }} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-600">
                    {formatNumber(row.unique_visitors)}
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
