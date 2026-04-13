import type { TransitEdge, Route } from '@project/types';
import type { ComputedRouteMetrics } from '../../types.ts';

/**
 * Compute the effective risk for a single transit leg.
 * Risk = P(delay) × P(miss connection | delay) × (1 - P(same-day recovery))
 */
export const computeLegRisk = (
  edge: TransitEdge,
  connectionBufferMin: number | null,
  sameDayAlternatives: number,
): number => {
  const delayProb = 1 - (edge.onTimePct ?? 80) / 100;

  // If there's no onward connection, missing a connection isn't applicable.
  const missProb =
    connectionBufferMin !== null ? Math.max(0, 1 - connectionBufferMin / 120) : 0;

  // More same-day alternatives = faster recovery.
  const recoveryProb = Math.min(1, sameDayAlternatives / 10);

  return delayProb * missProb * (1 - recoveryProb);
};

/**
 * Aggregate per-leg risks into a route-level risk score.
 * Formula: 1 - ∏(1 - legRisk[i])  (probability of at least one failure)
 */
export const computeRouteRisk = (route: Route, edges: TransitEdge[]): number => {
  const riskFactors = route.riskFactors;
  if (!riskFactors) return route.rebookingRiskPct / 100;

  const legRisks = route.segments.map((segId, i) => {
    const edge = edges.find((e) => e.id === segId);
    if (!edge) return 0;
    return computeLegRisk(
      edge,
      riskFactors.connectionBufferMin[i] ?? null,
      riskFactors.sameDayAlternatives[i] ?? 0,
    );
  });

  return 1 - legRisks.reduce((acc, r) => acc * (1 - r), 1);
};

/**
 * Apply backup-coverage reduction to a computed base risk.
 * Southwest backup strategy reduces effective JAX→ATL miss probability by ~80%.
 */
export const computeAdjustedRisk = (baseRisk: number, hasBackupCoverage: boolean): number =>
  hasBackupCoverage ? baseRisk * 0.2 : baseRisk;

/**
 * Total cost across all route segments for n travelers (USD estimate).
 */
export const computeRouteCost = (
  route: Route,
  edges: TransitEdge[],
  travelers: number,
): { min: number; max: number } => {
  let min = 0;
  let max = 0;

  for (const segId of route.segments) {
    const edge = edges.find((e) => e.id === segId);
    if (!edge) continue;

    if (edge.costRange) {
      min += edge.costRange.min * travelers;
      max += edge.costRange.max * travelers;
    } else if (edge.costRangeEur) {
      // Approximate EUR → USD at 1.10
      const rate = 1.1;
      min += edge.costRangeEur.min * rate * travelers;
      max += edge.costRangeEur.max * rate * travelers;
    } else if (edge.costEur) {
      const rate = 1.1;
      min += edge.costEur * rate * travelers;
      max += edge.costEur * rate * travelers;
    }
  }

  return { min: Math.round(min), max: Math.round(max) };
};

/**
 * Total duration across all route segments (minutes).
 */
export const computeRouteDuration = (route: Route, edges: TransitEdge[]): number =>
  route.segments.reduce((total, segId) => {
    const edge = edges.find((e) => e.id === segId);
    return total + (edge?.durationMin ?? 0);
  }, 0);

/**
 * Compute full metrics for a single route.
 */
export const computeRouteMetrics = (
  route: Route,
  edges: TransitEdge[],
  travelers: number,
  hasBackupCoverage: boolean,
): ComputedRouteMetrics => {
  const baseRisk = computeRouteRisk(route, edges);
  const adjustedRiskPct = Math.round(computeAdjustedRisk(baseRisk, hasBackupCoverage) * 100);

  return {
    route,
    totalDurationMin: computeRouteDuration(route, edges),
    totalCostUsd: computeRouteCost(route, edges, travelers),
    adjustedRiskPct,
    segments: route.segments
      .map((id) => edges.find((e) => e.id === id))
      .filter((e): e is TransitEdge => e !== undefined),
  };
};
