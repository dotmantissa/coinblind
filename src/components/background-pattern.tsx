"use client";

import { useEffect, useRef } from "react";

type Point = readonly [number, number];

interface PatternTile {
  index: number;
  ring: number;
  column: number;
  path: string;
  points: readonly Point[];
}

const VIEWBOX_SIZE = 1600;
const CENTER_X = 735;
const CENTER_Y = 680;
const COLUMNS = 20;
const RINGS = 18;
const START_RADIUS = 88;
const OUTER_RADIUS = 1480;
const SPIRAL_STEP = 0.045;
const TILE_WIDTH = 0.62;
const TILE_TWIST = 0.03;
const TAU = Math.PI * 2;
const TILE_STEP = TAU / COLUMNS;
const RADIUS_RATIO = Math.pow(OUTER_RADIUS / START_RADIUS, 1 / RINGS);

function polar(radius: number, angle: number): Point {
  return [CENTER_X + Math.cos(angle) * radius, CENTER_Y + Math.sin(angle) * radius];
}

function pathFromPoints(points: readonly Point[]) {
  return points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join("") + "Z";
}

const TILES: PatternTile[] = [];
const RING_TILES: PatternTile[][] = [];
const RING_BOUNDS = Array.from({ length: RINGS + 1 }, (_, index) => START_RADIUS * Math.pow(RADIUS_RATIO, index));

let index = 0;
for (let ring = 0; ring < RINGS; ring += 1) {
  const inner = RING_BOUNDS[ring];
  const outer = RING_BOUNDS[ring + 1];
  const middle = Math.sqrt(inner * outer);
  const halfWidth = TILE_STEP * 0.5 * TILE_WIDTH;
  const ringRotation = ring * SPIRAL_STEP;
  const ringTiles: PatternTile[] = [];

  for (let column = 0; column < COLUMNS; column += 1) {
    const angle = (column + 0.5) * TILE_STEP + ringRotation;
    const points = [
      polar(inner, angle - TILE_TWIST * 0.5),
      polar(middle, angle + halfWidth),
      polar(outer, angle + TILE_TWIST * 0.5),
      polar(middle, angle - halfWidth),
    ] as const;
    const tile = { index, ring, column, path: pathFromPoints(points), points };
    TILES.push(tile);
    ringTiles.push(tile);
    index += 1;
  }

  RING_TILES.push(ringTiles);
}

function containsPoint(tile: PatternTile, x: number, y: number) {
  let inside = false;
  const points = tile.points;

  for (let current = 0, previous = points.length - 1; current < points.length; previous = current, current += 1) {
    const [currentX, currentY] = points[current];
    const [previousX, previousY] = points[previous];
    const crosses = currentY > y !== previousY > y;
    if (crosses && x < ((previousX - currentX) * (y - currentY)) / (previousY - currentY) + currentX) {
      inside = !inside;
    }
  }

  return inside;
}

function findTile(svg: SVGSVGElement, clientX: number, clientY: number) {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;

  const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
  const x = point.x;
  const y = point.y;
  const radius = Math.hypot(x - CENTER_X, y - CENTER_Y);
  if (radius < RING_BOUNDS[0] || radius > RING_BOUNDS[RINGS]) return null;

  let angle = Math.atan2(y - CENTER_Y, x - CENTER_X);
  if (angle < 0) angle += TAU;
  const ring = RING_BOUNDS.findIndex((bound, boundIndex) => boundIndex < RINGS && radius >= bound && radius <= RING_BOUNDS[boundIndex + 1]);
  if (ring < 0) return null;

  for (const candidateRing of [ring, ring - 1, ring + 1]) {
    if (candidateRing < 0 || candidateRing >= RINGS) continue;
    const relativeAngle = ((angle - candidateRing * SPIRAL_STEP) % TAU + TAU) % TAU;
    const baseColumn = Math.floor(relativeAngle / TILE_STEP);

    for (const offset of [0, -1, 1]) {
      const column = (baseColumn + offset + COLUMNS) % COLUMNS;
      const tile = RING_TILES[candidateRing][column];
      if (containsPoint(tile, x, y)) return tile;
    }
  }

  return null;
}

export function BackgroundPattern() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const svgElement = svg;

    const elements = new Map<number, SVGPathElement>();
    svgElement.querySelectorAll<SVGPathElement>("[data-tile]").forEach((element) => {
      elements.set(Number(element.dataset.tile), element);
    });

    let activeTile: PatternTile | null = null;
    let animationFrame = 0;
    let pointerEvent: PointerEvent | null = null;
    const hiddenTiles = new Map<number, number>();
    const hideTimers = new Set<number>();

    function setActiveTile(tile: PatternTile | null) {
      if (activeTile?.index === tile?.index) return;
      if (activeTile) elements.get(activeTile.index)?.classList.remove("is-active");
      activeTile = tile;
      if (activeTile) elements.get(activeTile.index)?.classList.add("is-active");
    }

    function updateActiveTile() {
      animationFrame = 0;
      if (!pointerEvent) return;
      setActiveTile(findTile(svgElement, pointerEvent.clientX, pointerEvent.clientY));
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      pointerEvent = event;
      if (!animationFrame) animationFrame = window.requestAnimationFrame(updateActiveTile);
    }

    function onPointerLeave() {
      pointerEvent = null;
      setActiveTile(null);
    }

    function hideRandomTile() {
      if (document.visibilityState !== "visible" || hiddenTiles.size >= 8) return;
      const tile = TILES[Math.floor(Math.random() * TILES.length)];
      if (hiddenTiles.has(tile.index) || activeTile?.index === tile.index) return;

      const element = elements.get(tile.index);
      if (!element) return;
      const duration = 900 + Math.random() * 1300;
      element.classList.add("is-hidden");
      hiddenTiles.set(tile.index, duration);

      const timer = window.setTimeout(() => {
        element.classList.remove("is-hidden");
        hiddenTiles.delete(tile.index);
        hideTimers.delete(timer);
      }, duration);
      hideTimers.add(timer);
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hideInterval = reduceMotion ? null : window.setInterval(hideRandomTile, 240);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      if (hideInterval) window.clearInterval(hideInterval);
      hideTimers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg ref={svgRef} viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        {TILES.map((tile) => (
          <path key={tile.index} data-tile={tile.index} className="pattern-tile" d={tile.path} />
        ))}
      </svg>
    </div>
  );
}
