"use client";

import { clsx } from "clsx";

export function StorageUsage({ used, total }) {
  const pct = Math.min((used / total) * 100, 100);
  const isWarning = pct >= 80;
  const isCritical = pct >= 90;

  return (
    <div className="card p-5 space-y-4">
      <h2 className="text-sm font-semibold text-gray-900">Storage Usage</h2>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Used</span>
          <span className="font-medium text-gray-900">{used.toFixed(2)} GB</span>
        </div>
        <div className="h-3 w-full rounded-full bg-gray-100 overflow-hidden">
          <div
            className={clsx(
              "h-full rounded-full transition-all",
              isCritical ? "bg-red-500" : isWarning ? "bg-amber-500" : "bg-brand-500"
            )}
            style={{ width: `${pct}%` }}
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-400">
          <span>{pct.toFixed(1)}% used</span>
          <span>{total} GB total</span>
        </div>
      </div>
      {isWarning && (
        <p className={clsx("text-xs rounded-lg px-3 py-2", isCritical ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700")}>
          {isCritical ? "⚠️ Storage almost full. Please upgrade your plan." : "Storage usage is above 80%. Consider upgrading."}
        </p>
      )}
      <div className="text-xs text-gray-400">Left: {(total - used).toFixed(2)} GB</div>
    </div>
  );
}
