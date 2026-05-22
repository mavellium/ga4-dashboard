"use client";

import { useRouter, useSearchParams } from "next/navigation";

const PRESETS = [
  { label: "7 dias",  value: 7  },
  { label: "30 dias", value: 30 },
  { label: "90 dias", value: 90 },
] as const;

export default function DateRangeFilter({ current }: { current: number }) {
  const router = useRouter();
  const params = useSearchParams();

  function select(days: number) {
    const next = new URLSearchParams(params.toString());
    next.set("days", String(days));
    router.push(`?${next.toString()}`);
  }

  return (
    <div className="inline-flex rounded-lg border border-gray-200 bg-white overflow-hidden shadow-sm">
      {PRESETS.map(({ label, value }) => {
        const active = current === value;
        return (
          <button
            key={value}
            onClick={() => select(value)}
            className={`px-3 py-1.5 text-xs font-medium transition-colors ${
              active
                ? "bg-indigo-600 text-white"
                : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
