import React from 'react';
import type { TopologyNode, Point, NodeStyle } from '../types.ts';
import { NODE_SIZES } from '../styles/mapTokens.ts';

interface MapNodeProps {
  node: TopologyNode;
  position: Point;
  style?: NodeStyle;
  isHovered?: boolean;
  isSelected?: boolean;
  isOrigin?: boolean;
  isDestination?: boolean;
  onClick?: (nodeId: string) => void;
  onHover?: (nodeId: string | null) => void;
}

/** Renders a single transit node as an SVG group (never a root <svg>). */
export const MapNode = ({
  node,
  position,
  style,
  isHovered = false,
  isOrigin = false,
  isDestination = false,
  onClick,
  onHover,
}: MapNodeProps): React.JSX.Element => {
  const isHub = node.metadata?.hub === true;
  const size = style?.size ?? getNodeSize(node.type, isOrigin, isDestination, isHub);
  const shape = style?.shape ?? getNodeShape(node.type, isOrigin, isDestination, isHub);
  const fill = style?.fill ?? 'white';
  const stroke = style?.stroke ?? 'hsl(215, 25%, 35%)';

  const handleClick = () => onClick?.(node.id);
  const handleMouseEnter = () => onHover?.(node.id);
  const handleMouseLeave = () => onHover?.(null);
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick?.(node.id);
    }
  };

  return (
    <g
      transform={`translate(${position.x}, ${position.y})`}
      style={{
        cursor: onClick ? 'pointer' : 'default',
        filter: isHovered ? 'url(#glow)' : undefined,
        transition: `opacity var(--duration-normal) var(--ease-default)`,
      }}
      role="button"
      tabIndex={0}
      aria-label={`${node.label} — ${node.type.replace('_', ' ')}. Click for details.`}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onKeyDown={handleKeyDown}
      className="pointer-events-auto"
    >
      {shape === 'double-circle' ? (
        <>
          <circle r={size + 4} fill="none" stroke={stroke} strokeWidth={1.5} />
          <circle r={size} fill={fill} stroke={stroke} strokeWidth={2} />
        </>
      ) : shape === 'diamond' ? (
        <rect
          x={-size * 0.7}
          y={-size * 0.7}
          width={size * 1.4}
          height={size * 1.4}
          transform="rotate(45)"
          fill={fill}
          stroke={stroke}
          strokeWidth={2}
        />
      ) : shape === 'square' ? (
        <rect
          x={-size * 0.8}
          y={-size * 0.8}
          width={size * 1.6}
          height={size * 1.6}
          rx={2}
          fill={fill}
          stroke={stroke}
          strokeWidth={2}
        />
      ) : (
        <circle r={size} fill={fill} stroke={stroke} strokeWidth={2} />
      )}
    </g>
  );
};

const getNodeSize = (
  type: string,
  isOrigin: boolean,
  isDestination: boolean,
  isHub: boolean,
): number => {
  if (isOrigin || isDestination) return NODE_SIZES.origin;
  if (isHub) return NODE_SIZES.hub;
  return NODE_SIZES[type as keyof typeof NODE_SIZES] ?? NODE_SIZES.default;
};

const getNodeShape = (
  type: string,
  isOrigin: boolean,
  isDestination: boolean,
  isHub: boolean,
): NodeStyle['shape'] => {
  if (isDestination || type === 'hotel') return 'diamond';
  if (isHub) return 'double-circle';
  if (type === 'train_station') return 'square';
  return 'circle';
};
