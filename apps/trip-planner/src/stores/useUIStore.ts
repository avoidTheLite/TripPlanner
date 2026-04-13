import { create } from 'zustand';
import type { ViewMode } from '../types.ts';

interface DetailDrawerContent {
  type: 'node' | 'edge' | 'route';
  id: string;
}

interface UIState {
  viewMode: ViewMode;
  selectedRoutes: string[];
  hoveredNodeId: string | null;
  hoveredEdgeId: string | null;
  detailDrawerOpen: boolean;
  detailDrawerContent: DetailDrawerContent | null;

  setViewMode: (mode: ViewMode) => void;
  toggleRoute: (routeId: string) => void;
  setSelectedRoutes: (routeIds: string[]) => void;
  setHoveredNode: (id: string | null) => void;
  setHoveredEdge: (id: string | null) => void;
  openDrawer: (content: DetailDrawerContent) => void;
  closeDrawer: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  viewMode: 'metro',
  selectedRoutes: ['route-a-fco', 'route-b-flr', 'route-c-mxp', 'route-d-vce', 'route-e-nap'],
  hoveredNodeId: null,
  hoveredEdgeId: null,
  detailDrawerOpen: false,
  detailDrawerContent: null,

  setViewMode: (mode) => set({ viewMode: mode }),

  toggleRoute: (routeId) =>
    set((state) => ({
      selectedRoutes: state.selectedRoutes.includes(routeId)
        ? state.selectedRoutes.filter((id) => id !== routeId)
        : [...state.selectedRoutes, routeId],
    })),

  setSelectedRoutes: (routeIds) => set({ selectedRoutes: routeIds }),

  setHoveredNode: (id) => set({ hoveredNodeId: id }),

  setHoveredEdge: (id) => set({ hoveredEdgeId: id }),

  openDrawer: (content) => set({ detailDrawerOpen: true, detailDrawerContent: content }),

  closeDrawer: () => set({ detailDrawerOpen: false, detailDrawerContent: null }),
}));
