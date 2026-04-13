import React, { useEffect } from 'react';
import { useTripStore } from '../../stores/useTripStore.ts';
import { useUIStore } from '../../stores/useUIStore.ts';
import { getRiskTier } from '../risk/riskTiers.ts';
import { getRouteColor, routeColorToHsl } from './routeStyles.ts';
import type { ComputedRouteMetrics } from '../../types.ts';
import type { Route, TransitEdge } from '@project/types';

// ── Risk gauge ──────────────────────────────────────────────────────────────

interface RiskGaugeProps {
  pct: number;
  color: string;
}

const RiskGauge = ({ pct, color }: RiskGaugeProps): React.JSX.Element => {
  const r = 28;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (Math.min(pct, 100) / 100) * circumference;

  return (
    <svg width={80} height={80} viewBox="0 0 80 80" role="img" aria-label={`Risk: ${pct}%`}>
      <circle cx={40} cy={40} r={r} fill="none" stroke="hsl(210, 20%, 93%)" strokeWidth={8} />
      <circle
        cx={40}
        cy={40}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={8}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 40 40)"
        style={{ transition: 'stroke-dashoffset var(--duration-slow) var(--ease-default)' }}
      />
      <text x={40} y={44} textAnchor="middle" fontSize={16} fontWeight={700} fill={color}>
        {pct}%
      </text>
    </svg>
  );
};

// ── Journey step ─────────────────────────────────────────────────────────────

const MODE_ICONS: Record<string, string> = {
  flight: '✈',
  train: '🚄',
  bus: '🚌',
  taxi: '🚕',
  walk: '🚶',
};

interface StepProps {
  edge: TransitEdge;
}

const JourneyStep = ({ edge }: StepProps): React.JSX.Element => (
  <div className="flex items-start gap-2 py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
    <span className="text-base mt-0.5 w-6 text-center flex-shrink-0">
      {MODE_ICONS[edge.mode] ?? '→'}
    </span>
    <div className="flex-1 min-w-0">
      <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
        {edge.carrier ?? edge.service ?? edge.mode}
        {edge.flightNumber ? ` ${edge.flightNumber}` : ''}
      </p>
      <p className="text-xs text-gray-500">
        {edge.durationMin}min
        {edge.scheduledDeparture ? ` · Departs ${edge.scheduledDeparture}` : ''}
        {edge.onTimePct != null ? ` · ${edge.onTimePct}% on-time` : ''}
      </p>
    </div>
  </div>
);

// ── Route card ────────────────────────────────────────────────────────────────

interface RouteCardProps {
  metrics: ComputedRouteMetrics;
  isRecommended?: boolean;
}

const RouteCard = ({ metrics: m, isRecommended }: RouteCardProps): React.JSX.Element => {
  const tier = getRiskTier(m.adjustedRiskPct);
  const color = routeColorToHsl(getRouteColor(m.route.id));
  const totalHours = Math.floor(m.totalDurationMin / 60);
  const totalMins = m.totalDurationMin % 60;
  const luggageTransfers = m.route.riskFactors?.luggageTransfers ?? 0;

  return (
    <article
      className={`rounded-xl border-2 overflow-hidden ${
        isRecommended
          ? 'border-blue-500 dark:border-blue-400'
          : 'border-gray-200 dark:border-gray-700'
      }`}
    >
      {/* Card header */}
      <div
        className="px-5 py-4 flex items-start justify-between"
        style={{ backgroundColor: `${color}14` }}
      >
        <div>
          <div className="flex items-center gap-2">
            <span
              className="inline-block w-3 h-3 rounded-full"
              style={{ backgroundColor: color }}
            />
            <h2 className="font-bold text-gray-900 dark:text-gray-100">{m.route.name}</h2>
          </div>
          {isRecommended && (
            <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-full">
              ★ Recommended
            </span>
          )}
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {m.route.label}
          </p>
        </div>
        <RiskGauge pct={m.adjustedRiskPct} color={tier.color} />
      </div>

      <div className="p-5 space-y-4">
        {/* Key stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
            <p className="text-xs text-gray-400">Journey time</p>
            <p className="text-base font-bold text-gray-800 dark:text-gray-200 mt-0.5">
              {totalHours}h {totalMins > 0 ? `${totalMins}m` : ''}
            </p>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
            <p className="text-xs text-gray-400">Est. cost (2 pax)</p>
            <p className="text-base font-bold text-gray-800 dark:text-gray-200 mt-0.5">
              {m.totalCostUsd.min > 0
                ? `$${m.totalCostUsd.min.toLocaleString()}–$${m.totalCostUsd.max.toLocaleString()}`
                : 'See routes'}
            </p>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
            <p className="text-xs text-gray-400">Risk</p>
            <p
              className="text-base font-bold mt-0.5"
              style={{ color: tier.color }}
            >
              {m.adjustedRiskPct}% · {tier.label}
            </p>
          </div>
          <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
            <p className="text-xs text-gray-400">Luggage transfers</p>
            <p className="text-base font-bold text-gray-800 dark:text-gray-200 mt-0.5">
              {luggageTransfers === 0 ? 'None ✓' : `${luggageTransfers}×`}
            </p>
          </div>
        </div>

        {/* Journey steps */}
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
            Journey steps
          </p>
          <div>
            {m.segments.map((seg) => (
              <JourneyStep key={seg.id} edge={seg} />
            ))}
          </div>
        </div>

        {/* What if something goes wrong */}
        <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-3">
          <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 mb-1">
            ⚡ If something goes wrong…
          </p>
          <p className="text-xs text-amber-700 dark:text-amber-400">
            {m.route.riskFactors?.protectedTicket
              ? 'Tickets are on one booking — carrier rebooks automatically.'
              : 'Separate tickets — manual rebooking required.'}
            {' '}
            {(m.route.riskFactors?.sameDayAlternatives[0] ?? 0) > 5
              ? `${m.route.riskFactors?.sameDayAlternatives[0]} same-day alternatives on first leg.`
              : 'Limited same-day alternatives on first leg.'}
          </p>
        </div>
      </div>
    </article>
  );
};

// ── Comparison view ───────────────────────────────────────────────────────────

export const ComparisonView = (): React.JSX.Element => {
  const metrics = useTripStore((s) => s.computedMetrics);
  const selectedRoutes = useUIStore((s) => s.selectedRoutes);
  const setSelectedRoutes = useUIStore((s) => s.setSelectedRoutes);

  // Auto-select Route A + Route B for comparison on mount
  useEffect(() => {
    const hasA = selectedRoutes.includes('route-a-fco');
    const hasB = selectedRoutes.includes('route-b-flr');
    if (!hasA || !hasB) {
      setSelectedRoutes(['route-a-fco', 'route-b-flr']);
    }
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allRoutes = [...metrics].sort((a, b) => a.route.priority - b.route.priority);
  const compared = metrics
    .filter((m) => selectedRoutes.includes(m.route.id))
    .sort((a, b) => a.route.priority - b.route.priority);

  const toggleRoute = (routeId: string) => {
    if (selectedRoutes.includes(routeId)) {
      if (selectedRoutes.length > 1) {
        setSelectedRoutes(selectedRoutes.filter((id) => id !== routeId));
      }
    } else {
      setSelectedRoutes([...selectedRoutes, routeId]);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Route selector */}
      <div className="mb-6">
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-3">
          Select routes to compare:
        </p>
        <div className="flex flex-wrap gap-2">
          {allRoutes.map((m) => {
            const color = routeColorToHsl(getRouteColor(m.route.id));
            const selected = selectedRoutes.includes(m.route.id);
            return (
              <button
                key={m.route.id}
                onClick={() => toggleRoute(m.route.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                  selected
                    ? 'border-transparent text-white'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-900'
                }`}
                style={selected ? { backgroundColor: color, borderColor: color } : {}}
              >
                {selected && <span>✓</span>}
                {m.route.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cards grid */}
      {compared.length === 0 ? (
        <p className="text-center text-gray-400 py-12">Select at least one route to compare.</p>
      ) : (
        <div
          className={`grid gap-5 ${
            compared.length === 1
              ? 'grid-cols-1 max-w-sm mx-auto'
              : compared.length === 2
                ? 'grid-cols-2'
                : compared.length === 3
                  ? 'grid-cols-3'
                  : 'grid-cols-2 xl:grid-cols-4'
          }`}
        >
          {compared.map((m) => (
            <RouteCard
              key={m.route.id}
              metrics={m}
              isRecommended={m.route.label === 'Recommended'}
            />
          ))}
        </div>
      )}
    </div>
  );
};
