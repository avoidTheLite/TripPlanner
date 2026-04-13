import React, { useEffect } from 'react';
import { TripHeader } from './components/TripHeader.tsx';
import { ViewSwitcher } from './components/ViewSwitcher.tsx';
import { DetailDrawer } from './components/DetailDrawer.tsx';
import { RiskPanel } from './components/RiskPanel.tsx';
import { MetroView } from './features/routes/MetroView.tsx';
import { GeoView } from './features/routes/GeoView.tsx';
import { TimelineView } from './features/routes/TimelineView.tsx';
import { ComparisonView } from './features/routes/ComparisonView.tsx';
import { useTripStore } from './stores/useTripStore.ts';
import { useUIStore } from './stores/useUIStore.ts';
import { florenceTripData } from './data/loadTrip.ts';
import { registerRouteColorProperties } from './features/routes/routeStyles.ts';

export const App = (): React.JSX.Element => {
  const loadTrip = useTripStore((s) => s.loadTrip);
  const trip = useTripStore((s) => s.trip);
  const viewMode = useUIStore((s) => s.viewMode);

  // Load trip data and register CSS custom properties on mount
  useEffect(() => {
    registerRouteColorProperties();
    loadTrip(florenceTripData);
  }, [loadTrip]);

  if (!trip) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <div className="text-center">
          <div className="text-3xl mb-3 animate-spin">⊙</div>
          <p className="text-gray-500">Loading trip data…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-950">
      <TripHeader trip={trip} />
      <ViewSwitcher />

      {/* Main content area */}
      <main className="flex-1 overflow-hidden">
        {viewMode === 'metro' && <MetroView />}
        {viewMode === 'geographic' && <GeoView />}
        {viewMode === 'timeline' && <TimelineView />}
        {viewMode === 'comparison' && <ComparisonView />}
      </main>

      <RiskPanel />
      <DetailDrawer />
    </div>
  );
};
