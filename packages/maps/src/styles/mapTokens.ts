// Default visual tokens for map rendering.

export const NODE_SIZES = {
  origin: 14,
  destination: 14,
  hub: 16,
  airport: 10,
  train_station: 9,
  bus_station: 8,
  default: 9,
} as const;

export const EDGE_STYLES = {
  flight: { strokeWidth: 4, strokeDasharray: 'none' },
  train: { strokeWidth: 3, strokeDasharray: 'none' },
  bus: { strokeWidth: 2, strokeDasharray: '4 4' },
  taxi: { strokeWidth: 2, strokeDasharray: '2 3' },
  walk: { strokeWidth: 1, strokeDasharray: '2 4' },
  default: { strokeWidth: 2, strokeDasharray: 'none' },
} as const;

export const BUNDLE_OFFSET = 5; // pixels between parallel lines on shared segments

export const DEFAULT_NODE_COLOR = 'hsl(215, 16%, 47%)';
export const DEFAULT_EDGE_COLOR = 'hsl(215, 16%, 47%)';
export const SELECTED_STROKE = 'hsl(var(--ring))';
export const HOVER_OPACITY = 0.85;
export const INACTIVE_OPACITY = 0.25;
