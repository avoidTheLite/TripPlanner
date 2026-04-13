import React from 'react';
import type { Route } from '@project/types';
import { useUIStore } from '../stores/useUIStore.ts';
import { getRouteColor, routeColorToHsl } from '../features/routes/routeStyles.ts';

interface RouteLegendProps {
  routes: Route[];
}

export const RouteLegend = ({ routes }: RouteLegendProps): React.JSX.Element => {
  const selectedRoutes = useUIStore((s) => s.selectedRoutes);
  const toggleRoute = useUIStore((s) => s.toggleRoute);

  const sorted = [...routes].sort((a, b) => a.priority - b.priority);

  return (
    <div className="absolute bottom-4 left-4 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-lg p-3 shadow-md">
      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
        Routes
      </p>
      <ul className="space-y-1.5" role="list">
        {sorted.map((route) => {
          const color = getRouteColor(route.id);
          const isVisible = selectedRoutes.includes(route.id);
          const hsl = routeColorToHsl(color);

          return (
            <li key={route.id}>
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={() => toggleRoute(route.id)}
                  className="sr-only"
                />
                <span
                  className="flex-shrink-0 w-6 h-3 rounded-full transition-opacity"
                  style={{
                    backgroundColor: hsl,
                    opacity: isVisible ? 1 : 0.25,
                  }}
                  aria-hidden="true"
                />
                <span
                  className={`text-xs font-medium transition-opacity ${
                    isVisible
                      ? 'text-gray-800 dark:text-gray-200'
                      : 'text-gray-400 dark:text-gray-600'
                  }`}
                >
                  {route.name}
                </span>
                {route.label === 'Recommended' && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-medium">
                    ★
                  </span>
                )}
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
