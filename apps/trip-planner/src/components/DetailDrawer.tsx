import React from 'react';
import { useUIStore } from '../stores/useUIStore.ts';
import { useTripStore } from '../stores/useTripStore.ts';

export const DetailDrawer = (): React.JSX.Element => {
  const open = useUIStore((s) => s.detailDrawerOpen);
  const content = useUIStore((s) => s.detailDrawerContent);
  const closeDrawer = useUIStore((s) => s.closeDrawer);
  const trip = useTripStore((s) => s.trip);

  if (!open || !content || !trip) return <></>;

  const drawerContent = (() => {
    if (content.type === 'node') {
      const node = trip.nodes.find((n) => n.id === content.id);
      if (!node) return null;
      const outbound = trip.edges.filter((e) => e.from === node.id);
      return (
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
            {node.name ?? node.city}
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">{node.type.replace('_', ' ')} · {node.country}</p>

          {outbound.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                Outbound connections
              </p>
              <ul className="space-y-2">
                {outbound.map((edge) => {
                  const toNode = trip.nodes.find((n) => n.id === edge.to);
                  return (
                    <li
                      key={edge.id}
                      className="flex items-start gap-3 p-2 rounded-md bg-gray-50 dark:bg-gray-800"
                    >
                      <span className="text-base mt-0.5">
                        {edge.mode === 'flight' ? '✈' : edge.mode === 'train' ? '🚄' : '🚌'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                          → {toNode?.name ?? toNode?.city ?? edge.to}
                        </p>
                        <p className="text-xs text-gray-500">
                          {edge.carrier ?? edge.service} · {edge.durationMin}min
                          {edge.onTimePct != null && ` · ${edge.onTimePct}% on-time`}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      );
    }

    if (content.type === 'edge') {
      const edge = trip.edges.find((e) => e.id === content.id);
      if (!edge) return null;
      const fromNode = trip.nodes.find((n) => n.id === edge.from);
      const toNode = trip.nodes.find((n) => n.id === edge.to);
      return (
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
            {edge.carrier ?? edge.service ?? edge.mode}
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {fromNode?.city} → {toNode?.city}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            {[
              ['Duration', `${edge.durationMin} min`],
              ['On-time', edge.onTimePct != null ? `${edge.onTimePct}%` : 'N/A'],
              ['Mode', edge.mode],
              edge.scheduledDeparture ? ['Departs', edge.scheduledDeparture] : null,
              edge.scheduledArrival ? ['Arrives', edge.scheduledArrival] : null,
              edge.frequencyDaily ? ['Frequency', `${edge.frequencyDaily}/day`] : null,
            ]
              .filter(Boolean)
              .map(([label, value]) => (
                <div key={label} className="bg-gray-50 dark:bg-gray-800 rounded p-2">
                  <dt className="text-xs text-gray-400">{label}</dt>
                  <dd className="text-sm font-medium text-gray-800 dark:text-gray-200 mt-0.5">
                    {value}
                  </dd>
                </div>
              ))}
          </dl>
          {edge.notes && (
            <p className="mt-3 text-xs text-gray-500 italic">{edge.notes}</p>
          )}
        </div>
      );
    }

    return null;
  })();

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/20 dark:bg-black/40 z-40"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <aside
        className="fixed right-0 top-0 h-full w-80 bg-white dark:bg-gray-950 border-l border-gray-200 dark:border-gray-800 z-50 overflow-y-auto shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label="Detail panel"
        style={{
          transition: 'transform var(--duration-enter) var(--ease-out)',
        }}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-800">
          <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Details</span>
          <button
            onClick={closeDrawer}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg leading-none"
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className="p-4">{drawerContent}</div>
      </aside>
    </>
  );
};
