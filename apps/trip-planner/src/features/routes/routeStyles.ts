// Route color system — each route gets a distinct, bold color in Beck metro style.
// Colors are registered as CSS custom properties so Tailwind hsl(var(...)) works.

export interface RouteColor {
  hue: number;
  sat: number;
  light: number;
  label: string;
  hex: string;
}

export const ROUTE_COLORS: Record<string, RouteColor> = {
  'route-a-fco': { hue: 221, sat: 54, light: 50, label: 'Rome + Train', hex: '#2E5FA1' },
  'route-b-flr': { hue: 0, sat: 30, light: 45, label: 'Direct to Florence', hex: '#A0373F' },
  'route-c-mxp': { hue: 152, sat: 55, light: 35, label: 'Milan + Train', hex: '#1D8B5F' },
  'route-d-vce': { hue: 178, sat: 70, light: 35, label: 'Venice + Train', hex: '#0E7A85' },
  'route-e-nap': { hue: 36, sat: 75, light: 48, label: 'Naples + Train', hex: '#D4881C' },
};

export const ROUTE_COLOR_FALLBACK: RouteColor = {
  hue: 215,
  sat: 16,
  light: 47,
  label: 'Route',
  hex: '#64748B',
};

export const getRouteColor = (routeId: string): RouteColor =>
  ROUTE_COLORS[routeId] ?? ROUTE_COLOR_FALLBACK;

export const routeColorToHsl = ({ hue, sat, light }: RouteColor): string =>
  `hsl(${hue}, ${sat}%, ${light}%)`;

/** Register all route colors as CSS custom properties on :root */
export const registerRouteColorProperties = (): void => {
  const root = document.documentElement;
  for (const [id, color] of Object.entries(ROUTE_COLORS)) {
    const key = id.replace(/[^a-z0-9]/g, '-');
    root.style.setProperty(`--route-${key}`, `${color.hue} ${color.sat}% ${color.light}%`);
  }
};
