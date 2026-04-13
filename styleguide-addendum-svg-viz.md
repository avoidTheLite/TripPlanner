# Style Guide Addendum — SVG, Visualization & Data Loading

> Extension to the core JavaScript Style Guide. These conventions apply to any
> package in the monorepo that renders SVG, builds interactive visualizations,
> or loads structured data files as a primary data source.

---

## Table of Contents

- [SVG Component Conventions](#svg-component-conventions)
- [Animation and Transition Tokens](#animation-and-transition-tokens)
- [Visualization Accessibility](#visualization-accessibility)
- [Data Loading Patterns](#data-loading-patterns)
- [Drag-and-Drop Conventions](#drag-and-drop-conventions)
- [Additional Design Tokens](#additional-design-tokens)

---

## SVG Component Conventions

### Principle

SVG elements in React are first-class components. They follow the same
conventions as DOM components (arrow functions, `Props` suffix, named exports,
explicit return types on exports) with additional rules for SVG-specific
concerns.

### File Organization

SVG components live alongside DOM components in the same feature directory.
There is no separate `svg/` directory unless the package is a dedicated SVG
rendering service (see Map Service architecture).

```
src/
  components/
    game/
      GameBoard.tsx          ← DOM component
      BoardGrid.tsx          ← SVG component (renders <g> groups)
      CountryShape.tsx       ← SVG component (renders <path>)
      boardLayout.ts         ← Layout computation (pure functions)
```

### Component Structure

SVG components return SVG elements (`<g>`, `<rect>`, `<path>`, `<text>`,
etc.), **never** a root `<svg>`. The root `<svg>` element is owned by a
single container component that establishes the viewBox, coordinate system,
and top-level event handlers.

```tsx
// ✗ Avoid — SVG child component owns <svg> root
const StationNode = ({ x, y, label }: StationNodeProps): React.JSX.Element => (
  <svg>
    <circle cx={x} cy={y} r={8} />
  </svg>
);

// ✓ Preferred — returns SVG group, composed inside parent's <svg>
const StationNode = ({ x, y, label }: StationNodeProps): React.JSX.Element => (
  <g transform={`translate(${x}, ${y})`}>
    <circle r={8} className="fill-[hsl(var(--primary))]" />
    <text dy={-14} textAnchor="middle" className="text-xs fill-[hsl(var(--foreground))]">
      {label}
    </text>
  </g>
);
```

### The SVG Container Pattern

Each visualization has exactly one SVG container component. This component:

1. Renders the root `<svg>` element with `viewBox` and responsive sizing
2. Defines `<defs>` (markers, gradients, clip paths, patterns)
3. Manages coordinate system transformations (pan, zoom)
4. Delegates content rendering to child SVG components

```tsx
const MapCanvas = ({ width, height, children }: MapCanvasProps): React.JSX.Element => (
  <svg
    viewBox={`0 0 ${width} ${height}`}
    className="w-full h-auto"
    role="img"
    aria-label="Route comparison map"
  >
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5"
        markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M2 1L8 5L2 9" fill="none" stroke="currentColor"
          strokeWidth="1.5" strokeLinecap="round" />
      </marker>
    </defs>
    {children}
  </svg>
);
```

### Styling SVG Elements

Tailwind classes work on SVG elements but with caveats:

- **`fill` and `stroke`** are SVG-specific properties. Use arbitrary value
  syntax to reference theme tokens: `fill-[hsl(var(--primary))]`
- **`className`** works on all SVG elements in React (React normalizes to
  the `class` attribute)
- **Hover states** on SVG groups require `pointer-events` to be set explicitly.
  Use `pointer-events-auto` on interactive groups, `pointer-events-none` on
  decorative overlays.

When Tailwind classes become unwieldy for SVG styling (complex stroke
patterns, dynamic computed values), use inline `style` props with
CSS custom property references:

```tsx
<line
  x1={from.x} y1={from.y} x2={to.x} y2={to.y}
  style={{
    stroke: `hsl(var(--${routeColor}))`,
    strokeWidth: isHighlighted ? 4 : 2,
    strokeDasharray: mode === 'train' ? 'none' : '6 3',
  }}
/>
```

This is an **exception** to the Tailwind-only rule from the core styleguide.
SVG elements with dynamic geometric properties (computed coordinates, data-
driven dimensions) benefit from inline styles. The escalation rule still
applies: if you find yourself building a parallel styling system for SVG,
flag it.

### Coordinate Systems and Layout

- **Separate layout computation from rendering.** Layout functions are pure
  TypeScript functions that take data and return coordinates. They live in
  dedicated `*Layout.ts` files, not inside components.

  ```ts
  // metroLayout.ts — pure function, no React
  export const computeMetroLayout = (
    nodes: TransitNode[],
    edges: TransitEdge[],
  ): LayoutResult => {
    // Beck-style coordinate assignment
    // Returns { nodePositions: Map<string, Point>, edgePaths: Map<string, Path> }
  };
  ```

- **ViewBox dimensions are data-driven.** Compute the viewBox from the layout
  output, not hardcoded. Add padding constants.

- **Use `transform` for positioning.** Prefer `<g transform="translate(x,y)">`
  over individual `cx`/`cy`/`x`/`y` props on child elements. This makes
  the group movable as a unit.

### SVG Performance

- **Memoize expensive SVG subtrees.** Large SVG documents (100+ elements) benefit
  from `React.memo` on stable subtrees. Memoize the container group, not
  individual leaf elements.

- **Avoid re-rendering the entire SVG on hover.** Use CSS for hover effects
  where possible (`:hover` works on SVG elements). When hover state must be
  in React (for tooltips), isolate the tooltip component outside the SVG and
  position it with CSS `position: absolute` relative to a wrapper div.

- **Use `will-change: transform` on elements that animate** (zoom, pan groups).

---

## Animation and Transition Tokens

### CSS Custom Properties

Add these to the global stylesheet alongside the existing theme tokens:

```css
@layer base {
  :root {
    /* Existing theme tokens ... */

    /* Duration */
    --duration-fast: 100ms;
    --duration-normal: 200ms;
    --duration-slow: 400ms;
    --duration-enter: 250ms;
    --duration-exit: 150ms;

    /* Easing */
    --ease-default: cubic-bezier(0.4, 0, 0.2, 1);
    --ease-in: cubic-bezier(0.4, 0, 1, 1);
    --ease-out: cubic-bezier(0, 0, 0.2, 1);
    --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  }
}
```

### Tailwind Theme Extension

Register animation tokens in the Tailwind config so they're available as
utility classes:

```ts
// tailwind.config.ts
export default {
  theme: {
    extend: {
      transitionDuration: {
        fast: 'var(--duration-fast)',
        normal: 'var(--duration-normal)',
        slow: 'var(--duration-slow)',
      },
      transitionTimingFunction: {
        default: 'var(--ease-default)',
        spring: 'var(--ease-spring)',
      },
    },
  },
};
```

### Usage

```tsx
// DOM element — use Tailwind utilities
<div className="transition-opacity duration-normal ease-default" />

// SVG element — use inline style with tokens
<g style={{
  transition: `opacity var(--duration-normal) var(--ease-default)`,
  opacity: isHighlighted ? 1 : 0.4,
}} />
```

### Motion Preferences

All animations must respect `prefers-reduced-motion`. Tailwind provides
`motion-safe:` and `motion-reduce:` variants. For inline SVG transitions,
check the media query:

```ts
const prefersReducedMotion =
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
```

---

## Visualization Accessibility

### ARIA for SVG

- The root `<svg>` of every visualization must have `role="img"` and a
  descriptive `aria-label`.
- Interactive SVG elements (clickable nodes, draggable segments) must have
  `role="button"`, `tabIndex={0}`, and `aria-label`.
- Non-interactive decorative elements use `aria-hidden="true"`.

```tsx
<g
  role="button"
  tabIndex={0}
  aria-label={`Station: ${node.name}. Click for connection options.`}
  onClick={() => onNodeClick(node.id)}
  onKeyDown={(e) => e.key === 'Enter' && onNodeClick(node.id)}
>
  <circle r={8} />
</g>
```

### Keyboard Navigation

Interactive visualizations must be fully keyboard-navigable:

- **Tab** moves between interactive nodes
- **Enter/Space** activates the focused node
- **Arrow keys** navigate between adjacent nodes (when focus is within the SVG)
- **Escape** closes any open popups/tooltips

### Screen Reader Fallback

Provide a text-based alternative for complex visualizations. This can be:

- A visually hidden `<table>` summarizing the data
- An `aria-describedby` region with a prose description
- A toggle to switch between visual and tabular views

---

## Data Loading Patterns

### Client-Side Data Files

For data that ships with the app (not fetched from an API), use static
imports with type assertions:

```ts
import tripData from '../data/florence-trip-routes.json' with { type: 'json' };
```

If the JSON import assertion is not supported in the build toolchain, use a
typed loader function:

```ts
// data/loadTrip.ts
import type { Trip } from '@routeplanner/types';

export const loadTrip = async (filename: string): Promise<Trip> => {
  const response = await fetch(`/data/${filename}`);
  const raw = await response.json();
  return TripSchema.parse(raw); // Zod validation
};
```

**Always validate loaded data with Zod**, even for static files. This catches
schema drift between the data file and the TypeScript types.

### User-Uploaded Data

For data provided by the user at runtime (uploaded JSON files):

```ts
const handleFileUpload = async (file: File): Promise<Trip> => {
  const text = await file.text();
  const raw = JSON.parse(text);
  return TripSchema.parse(raw);
};
```

### Derived/Computed Data

Data that is computed from loaded data (layout coordinates, risk scores, cost
totals) should be memoized at the appropriate level:

- **`useMemo`** for data derived within a component from props/state
- **Zustand computed selectors** for data derived from store state
- **Standalone pure functions** for heavy computation (layout algorithms),
  called from `useMemo` or `useEffect`

Do not use TanStack Query for client-computed data. TanStack Query is for
server-originated state only (per the core styleguide).

---

## Drag-and-Drop Conventions

### Library

**`@dnd-kit/core`** is the standard drag-and-drop library. It is headless,
accessible by default, supports keyboard DnD, and works with both DOM and
SVG elements.

### Pattern

```tsx
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';

const RouteBuilder = (): React.JSX.Element => (
  <DndContext onDragEnd={handleDragEnd}>
    <AvailableSegments />  {/* draggable items */}
    <RouteCanvas />         {/* droppable zones */}
  </DndContext>
);
```

### Conventions

- DnD context wraps only the area that participates in drag-and-drop, not
  the entire app.
- Draggable items must have a visible drag handle and keyboard activation.
- Drop zones must provide visual feedback (border change, background highlight)
  during drag-over.
- Invalid drops (incompatible segments) show a warning indicator, not a
  silent rejection.

---

## Additional Design Tokens

### Spacing Scale Extension

For visualization-specific spacing (padding around SVG content, gap between
route lines), extend the theme:

```css
@layer base {
  :root {
    --viz-padding: 40px;
    --viz-node-gap: 60px;
    --viz-line-bundle-gap: 4px;
    --viz-label-offset: 14px;
  }
}
```

### Elevation

For tooltips, popovers, and floating panels over visualizations:

```css
@layer base {
  :root {
    --shadow-tooltip: 0 4px 12px rgba(0, 0, 0, 0.15);
    --shadow-panel: 0 8px 24px rgba(0, 0, 0, 0.12);
  }

  .dark {
    --shadow-tooltip: 0 4px 12px rgba(0, 0, 0, 0.4);
    --shadow-panel: 0 8px 24px rgba(0, 0, 0, 0.35);
  }
}
```

### Breakpoints (Visualization-Specific)

Visualizations may need breakpoints independent of the standard responsive
grid. Define these as constants, not CSS:

```ts
// viz/constants.ts
export const VIZ_BREAKPOINTS = {
  compact: 480,    // Show simplified/collapsed visualization
  standard: 768,   // Full interactive visualization
  expanded: 1200,  // Additional detail panels alongside visualization
} as const;
```

Use these in components with `useMediaQuery` or `ResizeObserver`, not CSS
media queries. This keeps the visualization's responsive behavior in JS
where it can coordinate with SVG viewBox changes.
