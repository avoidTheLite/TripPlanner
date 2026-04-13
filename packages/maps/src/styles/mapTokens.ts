// Default visual tokens for map rendering.

export const NODE_SIZES = {
  origin: 14,
  destination: 14,
  hub: 16,
  airport: 10,
  train_station: 9,
  bus_station: 8,
  hotel: 12,
  default: 9,
} as const;

export const EDGE_STYLES = {
  // Double-line: thick outer colored line + thin inner white line → alternating color effect
  flight: { strokeWidth: 6, innerStrokeWidth: 2, strokeDasharray: 'none' },
  // Solid single line
  train:  { strokeWidth: 3, strokeDasharray: 'none' },
  // Bus: medium dashes
  bus:    { strokeWidth: 2, strokeDasharray: '6 4' },
  // Taxi/Uber: long dashes
  taxi:   { strokeWidth: 2, strokeDasharray: '14 7' },
  // Walking: short dashes
  walk:   { strokeWidth: 2, strokeDasharray: '3 5' },
  default: { strokeWidth: 2, strokeDasharray: 'none' },
} as const;

export const BUNDLE_OFFSET = 5; // pixels between parallel lines on shared segments

export const DEFAULT_NODE_COLOR = 'hsl(215, 16%, 47%)';
export const DEFAULT_EDGE_COLOR = 'hsl(215, 16%, 47%)';
export const SELECTED_STROKE = 'hsl(var(--ring))';
export const HOVER_OPACITY = 0.85;
export const INACTIVE_OPACITY = 0.25;
