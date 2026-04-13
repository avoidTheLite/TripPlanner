import { useState, useCallback } from 'react';
import type { InteractionConfig } from '../types.ts';

export interface MapInteractionState {
  hoveredNodeId: string | null;
  hoveredEdgeId: string | null;
  mousePos: { x: number; y: number };
}

export interface MapInteractionHandlers {
  handleNodeHover: (nodeId: string | null) => void;
  handleNodeClick: (nodeId: string) => void;
  handleEdgeHover: (edgeId: string | null, pos?: { x: number; y: number }) => void;
  handleEdgeClick: (edgeId: string) => void;
  handleMouseMove: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const useMapInteraction = (
  config?: InteractionConfig,
): MapInteractionState & MapInteractionHandlers => {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const handleNodeHover = useCallback(
    (nodeId: string | null) => {
      setHoveredNodeId(nodeId);
      config?.onNodeHover?.(nodeId);
    },
    [config],
  );

  const handleNodeClick = useCallback(
    (nodeId: string) => {
      config?.onNodeClick?.(nodeId);
    },
    [config],
  );

  const handleEdgeHover = useCallback(
    (edgeId: string | null) => {
      setHoveredEdgeId(edgeId);
      config?.onEdgeHover?.(edgeId);
    },
    [config],
  );

  const handleEdgeClick = useCallback(
    (edgeId: string) => {
      config?.onEdgeClick?.(edgeId);
    },
    [config],
  );

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }, []);

  return {
    hoveredNodeId,
    hoveredEdgeId,
    mousePos,
    handleNodeHover,
    handleNodeClick,
    handleEdgeHover,
    handleEdgeClick,
    handleMouseMove,
  };
};
