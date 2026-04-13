import React, { useState } from 'react';
import { useTripStore } from '../../stores/useTripStore.ts';
import { useUIStore } from '../../stores/useUIStore.ts';
import { getRouteColor, routeColorToHsl } from './routeStyles.ts';
import type { TransitEdge } from '@project/types';

const MODE_COLORS: Record<string, string> = {
  flight: 'hsl(221, 54%, 50%)',
  train: 'hsl(152, 55%, 35%)',
  bus: 'hsl(36, 75%, 48%)',
  taxi: 'hsl(36, 75%, 48%)',
  walk: 'hsl(215, 16%, 70%)',
};

const MODE_ICONS: Record<string, string> = {
  flight: '✈',
  train: '🚄',
  bus: '🚌',
  taxi: '🚕',
  walk: '🚶',
};

const TOTAL_HOURS = 26; // Timeline spans 26h
const TOTAL_MIN = TOTAL_HOURS * 60;

// JAX departs ~14:00 ET = 18:00 UTC. Display starts at 14:00 local departure.
const TIMELINE_START_HOUR = 14; // 2 PM departure

interface SegmentTooltip {
  edge: TransitEdge;
  offsetLeft: number;
  offsetTop: number;
}

export const TimelineView = (): React.JSX.Element => {
  const metrics = useTripStore((s) => s.computedMetrics);
  const selectedRoutes = useUIStore((s) => s.selectedRoutes);
  const trip = useTripStore((s) => s.trip);
  const [tooltip, setTooltip] = useState<SegmentTooltip | null>(null);

  const visible = metrics
    .filter((m) => selectedRoutes.includes(m.route.id))
    .sort((a, b) => a.route.priority - b.route.priority);

  if (!trip || visible.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        No routes selected.
      </div>
    );
  }

  // Build a running-offset layout for each route
  const routeLayouts = visible.map((m) => {
    let cursor = 0; // minutes from departure
    const blocks = m.segments.map((edge) => {
      const start = cursor;
      const dur = edge.durationMin;
      cursor += dur;
      return { edge, startMin: start, durationMin: dur };
    });
    return { metrics: m, blocks, totalMin: cursor };
  });

  const pct = (min: number) => `${(min / TOTAL_MIN) * 100}%`;

  return (
    <div className="p-6 overflow-x-auto">
      <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-4">
        Journey Timeline — departure to arrival (door-to-door)
      </h2>

      {/* Time axis */}
      <div className="mb-2 relative h-6">
        {Array.from({ length: TOTAL_HOURS + 1 }).map((_, h) => {
          const totalH = TIMELINE_START_HOUR + h;
          const isNextDay = totalH >= 24;
          const label = isNextDay ? `+1 ${totalH - 24}:00` : `${totalH}:00`;
          return (
            <span
              key={h}
              className="absolute text-[10px] text-gray-400 -translate-x-1/2"
              style={{ left: pct(h * 60) }}
            >
              {label}
            </span>
          );
        })}
      </div>

      {/* Route rows */}
      <div className="space-y-3">
        {routeLayouts.map(({ metrics: m, blocks }) => {
          const color = routeColorToHsl(getRouteColor(m.route.id));
          const totalHours = Math.round((m.totalDurationMin / 60) * 10) / 10;

          return (
            <div key={m.route.id} className="flex items-center gap-3">
              {/* Route label */}
              <div className="w-36 flex-shrink-0 text-right">
                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 truncate">
                  {m.route.name}
                </p>
                <p className="text-[10px] text-gray-400">{totalHours}h total</p>
              </div>

              {/* Timeline bar */}
              <div className="flex-1 relative h-9">
                {/* Background track */}
                <div className="absolute inset-0 rounded-full bg-gray-100 dark:bg-gray-800" />

                {/* Segment blocks */}
                {blocks.map(({ edge, startMin, durationMin }) => {
                  const modeColor = MODE_COLORS[edge.mode] ?? color;
                  return (
                    <div
                      key={edge.id}
                      className="absolute top-1 bottom-1 rounded-sm cursor-pointer"
                      style={{
                        left: pct(startMin),
                        width: `max(${pct(durationMin)}, 4px)`,
                        backgroundColor: modeColor,
                        transition: 'opacity var(--duration-fast) var(--ease-default)',
                      }}
                      title={`${edge.carrier ?? edge.service ?? edge.mode}: ${durationMin}min`}
                      onMouseEnter={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const parent = e.currentTarget.closest('.timeline-container')?.getBoundingClientRect();
                        setTooltip({
                          edge,
                          offsetLeft: rect.left - (parent?.left ?? 0),
                          offsetTop: rect.bottom - (parent?.top ?? 0) + 4,
                        });
                      }}
                      onMouseLeave={() => setTooltip(null)}
                    >
                      {durationMin > 30 && (
                        <span className="absolute inset-0 flex items-center justify-center text-xs text-white/80 pointer-events-none select-none">
                          {MODE_ICONS[edge.mode]}
                        </span>
                      )}
                    </div>
                  );
                })}

                {/* Time grid lines */}
                {Array.from({ length: TOTAL_HOURS }).map((_, h) => (
                  <div
                    key={h}
                    className="absolute top-0 bottom-0 w-px bg-gray-200/50 dark:bg-gray-700/50 pointer-events-none"
                    style={{ left: pct(h * 60) }}
                  />
                ))}
              </div>

              {/* Risk badge */}
              <div className="w-12 flex-shrink-0 text-center">
                <span
                  className="text-xs font-bold"
                  style={{ color: color }}
                >
                  {m.adjustedRiskPct}%
                </span>
                <p className="text-[10px] text-gray-400">risk</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-md px-3 py-2 text-sm shadow-lg pointer-events-none"
          style={{ left: tooltip.offsetLeft, top: tooltip.offsetTop }}
        >
          <p className="font-semibold">
            {MODE_ICONS[tooltip.edge.mode]} {tooltip.edge.carrier ?? tooltip.edge.service ?? tooltip.edge.mode}
          </p>
          <p className="text-xs text-gray-500">
            {tooltip.edge.durationMin}min
            {tooltip.edge.onTimePct != null && ` · ${tooltip.edge.onTimePct}% on-time`}
          </p>
          {tooltip.edge.scheduledDeparture && (
            <p className="text-xs text-gray-500">
              Departs {tooltip.edge.scheduledDeparture}
              {tooltip.edge.scheduledArrival && ` → ${tooltip.edge.scheduledArrival}`}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
