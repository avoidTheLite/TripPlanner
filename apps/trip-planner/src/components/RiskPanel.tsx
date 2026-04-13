import React, { useState } from 'react';
import { useTripStore } from '../stores/useTripStore.ts';
import { useUIStore } from '../stores/useUIStore.ts';
import { getRiskTier } from '../features/risk/riskTiers.ts';

export const RiskPanel = (): React.JSX.Element => {
  const [expanded, setExpanded] = useState(false);
  const metrics = useTripStore((s) => s.computedMetrics);
  const selectedRoutes = useUIStore((s) => s.selectedRoutes);

  const visibleMetrics = metrics
    .filter((m) => selectedRoutes.includes(m.route.id))
    .sort((a, b) => a.route.priority - b.route.priority);

  return (
    <div className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-6 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors"
        aria-expanded={expanded}
      >
        <span className="flex items-center gap-2">
          <span className="text-base">⚡</span>
          Risk comparison
        </span>
        <span className="text-gray-400">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="px-6 pb-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {visibleMetrics.map((m) => {
            const tier = getRiskTier(m.adjustedRiskPct);
            return (
              <div
                key={m.route.id}
                className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3 border border-gray-100 dark:border-gray-800"
              >
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 truncate mb-1">
                  {m.route.name}
                </p>
                <div className="flex items-baseline gap-1">
                  <span
                    className="text-2xl font-bold"
                    style={{ color: tier.color }}
                  >
                    {m.adjustedRiskPct}%
                  </span>
                </div>
                <p className="text-xs mt-0.5" style={{ color: tier.color }}>
                  {tier.label}
                </p>

                {/* Per-leg risk bars */}
                {m.route.riskFactors && (
                  <div className="mt-2 space-y-1">
                    {m.segments.map((seg, i) => {
                      const legPct = Math.round(
                        (m.route.riskFactors?.legDelayProbability[i] ?? 0) * 100,
                      );
                      return (
                        <div key={seg.id} className="flex items-center gap-1.5">
                          <span className="text-[10px] text-gray-400 w-8 flex-shrink-0 uppercase">
                            {seg.mode.slice(0, 3)}
                          </span>
                          <div className="flex-1 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${legPct}%`,
                                backgroundColor: tier.color,
                              }}
                            />
                          </div>
                          <span className="text-[10px] text-gray-400 w-6 text-right">
                            {legPct}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
