import React from 'react';
import { useUIStore } from '../stores/useUIStore.ts';
import type { ViewMode } from '../types.ts';

const TABS: { id: ViewMode; label: string }[] = [
  { id: 'metro', label: 'Metro Map' },
  { id: 'geographic', label: 'Map' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'comparison', label: 'Compare' },
];

export const ViewSwitcher = (): React.JSX.Element => {
  const viewMode = useUIStore((s) => s.viewMode);
  const setViewMode = useUIStore((s) => s.setViewMode);

  return (
    <nav
      className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 px-6"
      aria-label="View mode"
    >
      <div className="flex max-w-7xl mx-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setViewMode(tab.id)}
            className={[
              'px-4 py-3 text-sm font-medium border-b-2 transition-colors',
              viewMode === tab.id
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:border-gray-300',
            ].join(' ')}
            aria-current={viewMode === tab.id ? 'page' : undefined}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </nav>
  );
};
