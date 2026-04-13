import React from 'react';
import type { Trip } from '@project/types';

interface TripHeaderProps {
  trip: Trip;
}

export const TripHeader = ({ trip }: TripHeaderProps): React.JSX.Element => {
  const date = new Date(trip.departureDate + 'T00:00:00');
  const formatted = date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <header className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 px-6 py-4">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
            {trip.origin.city} → {trip.destination.name ?? trip.destination.city}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {formatted} · {trip.travelers} traveler{trip.travelers !== 1 ? 's' : ''}
          </p>
        </div>

        <div className="flex items-center gap-6 text-sm text-gray-600 dark:text-gray-400">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-blue-500" />
            {trip.origin.code}
          </span>
          <span className="text-gray-300 dark:text-gray-700">→</span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-amber-500" />
            {trip.destination.code}
          </span>
          <span className="text-gray-400">·</span>
          <span>{trip.routes.length} routes compared</span>
        </div>
      </div>
    </header>
  );
};
