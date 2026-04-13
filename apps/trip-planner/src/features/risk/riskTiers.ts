// Risk display tier mapping — variant names align with shadcn/ui CVA variant system.

export type RiskVariant = 'success' | 'info' | 'warning' | 'destructive';

export interface RiskTier {
  label: string;
  variant: RiskVariant;
  color: string;
}

export const getRiskTier = (pct: number): RiskTier => {
  if (pct <= 5) return { label: 'Very low', variant: 'success', color: 'hsl(var(--success))' };
  if (pct <= 10) return { label: 'Low', variant: 'info', color: 'hsl(var(--info))' };
  if (pct <= 20) return { label: 'Moderate', variant: 'warning', color: 'hsl(var(--warning))' };
  if (pct <= 35)
    return { label: 'Elevated', variant: 'destructive', color: 'hsl(var(--destructive))' };
  return { label: 'High', variant: 'destructive', color: 'hsl(var(--destructive))' };
};
