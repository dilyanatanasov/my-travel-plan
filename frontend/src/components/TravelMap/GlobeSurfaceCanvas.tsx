import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useMapColors } from '../../theme/mapColors';
import { useTheme } from '../../features/theme/ThemeContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import {
  getCountryColor,
  getCountryHoverColor,
  type CountryDisplayInfo,
} from './countryColors';
import type { GlobeGeometry, GlobeSkin, GlobeSurface } from './globeSurface';

/** Same wash-in the SVG countries have when one is added. */
const WASH_MS = 400;
/** Search landing: three dips, as .country-blink does on the flat map. */
const BLINK_MS = 550;
const BLINKS = 3;

interface GlobeSurfaceCanvasProps {
  width: number;
  height: number;
  radius: number;
  center: [number, number];
  countryDisplayMap: Map<string, CountryDisplayInfo>;
  showVisitColors: boolean;
  hoveredIso: string | null;
  landedIsoCode: string | null;
  blinkIsoCode: string | null;
  /** The world is drawn; hands over the geometry taps are looked up in. */
  onReady: (geometry: GlobeGeometry) => void;
  /** No WebGL here, or it was taken away: go back to the SVG globe. */
  onUnavailable: () => void;
}

/** The WebGL globe under the SVG overlays. Draws with the same commit they do. */
function GlobeSurfaceCanvas({
  width,
  height,
  radius,
  center,
  countryDisplayMap,
  showVisitColors,
  hoveredIso,
  landedIsoCode,
  blinkIsoCode,
  onReady,
  onUnavailable,
}: GlobeSurfaceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<GlobeSurface | null>(null);
  const [geometry, setGeometry] = useState<GlobeGeometry | null>(null);
  const { map: colors, hover } = useMapColors();
  const { resolved: theme } = useTheme();
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  const viewRef = useRef({ width, height, radius, center });
  viewRef.current = { width, height, radius, center };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (typeof WebGL2RenderingContext === 'undefined') {
      onUnavailable();
      return;
    }
    let active = true;
    const handleLost = () => {
      if (active) onUnavailable();
    };
    canvas.addEventListener('webglcontextlost', handleLost);
    void (async () => {
      try {
        const { createGlobeSurface, loadGlobeGeometry } = await import(
          './globeSurface'
        );
        const world = await loadGlobeGeometry();
        if (!active) return;
        const surface = createGlobeSurface(canvas, world);
        if (!surface) {
          onUnavailable();
          return;
        }
        surfaceRef.current = surface;
        setGeometry(world);
      } catch {
        if (active) onUnavailable();
      }
    })();
    return () => {
      active = false;
      canvas.removeEventListener('webglcontextlost', handleLost);
      surfaceRef.current?.dispose();
      surfaceRef.current = null;
    };
  }, [onReady, onUnavailable]);

  /* What is on screen now, so a change can wash in from there. */
  const shownRef = useRef<Uint8Array | null>(null);
  const themeRef = useRef(theme);

  useLayoutEffect(() => {
    const surface = surfaceRef.current;
    if (!surface || !geometry) return;
    const skin: GlobeSkin = {
      ocean: colors.ocean,
      graticule: colors.countryBorder,
      graticuleOpacity: 0.16,
      limb: colors.countryBorder,
      glow: theme === 'dark' ? '#96e2d6' : '#1f6f6b',
      glowOpacity: theme === 'dark' ? 0.34 : 0.3,
      shade: theme === 'dark' ? 0.3 : 0.16,
    };
    surface.setSkin(skin);
  }, [geometry, colors, theme]);

  useLayoutEffect(() => {
    const surface = surfaceRef.current;
    if (!surface || !geometry) return;
    const total = geometry.countries.length;
    const target = new Uint8Array(total * 8);
    let blinkIndex = -1;
    const put = (at: number, hex: string) => {
      const value = parseInt(hex.slice(1), 16);
      target[at] = (value >> 16) & 255;
      target[at + 1] = (value >> 8) & 255;
      target[at + 2] = value & 255;
      target[at + 3] = 255;
    };
    geometry.countries.forEach(({ iso }, i) => {
      const info = iso ? countryDisplayMap.get(iso) : undefined;
      const type = (showVisitColors && info?.visitType) || 'none';
      const isHome = (showVisitColors && info?.isHome) || false;
      const flashes = iso !== null && (iso === landedIsoCode || iso === blinkIsoCode);
      if (iso !== null && iso === blinkIsoCode) blinkIndex = i;
      put(
        i * 4,
        flashes
          ? colors.home
          : iso !== null && iso === hoveredIso
            ? getCountryHoverColor(hover, type, isHome)
            : getCountryColor(colors, type, isHome),
      );
      put(
        (total + i) * 4,
        flashes
          ? colors.home
          : type !== 'none'
            ? colors.visitedBorder
            : colors.countryBorder,
      );
    });

    const show = (bytes: Uint8Array) => {
      shownRef.current = bytes;
      surface.setCountryColors(bytes.subarray(0, total * 4), bytes.subarray(total * 4));
      surface.draw(viewRef.current);
    };

    const from = shownRef.current;
    const instant = !from || reducedMotion || themeRef.current !== theme;
    themeRef.current = theme;
    if (instant) show(target);
    if ((instant && blinkIndex < 0) || reducedMotion) return;

    const start = performance.now();
    const length = blinkIndex >= 0 ? BLINK_MS * BLINKS : WASH_MS;
    let raf = requestAnimationFrame(function step(now) {
      const elapsed = Math.max(0, now - start);
      const t = Math.min(1, elapsed / WASH_MS);
      const eased = 1 - (1 - t) ** 2;
      const mixed = from && !instant
        ? target.map((value, i) => from[i] + (value - from[i]) * eased)
        : target.slice();
      if (blinkIndex >= 0 && elapsed < length) {
        const dip = 0.8 * Math.sin((elapsed / BLINK_MS) * Math.PI) ** 2;
        const sea = parseInt(colors.ocean.slice(1), 16);
        [sea >> 16, sea >> 8, sea].forEach((channel, c) => {
          const at = blinkIndex * 4 + c;
          mixed[at] += ((channel & 255) - mixed[at]) * dip;
        });
      }
      show(mixed);
      if (elapsed < length) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [
    geometry,
    countryDisplayMap,
    showVisitColors,
    hoveredIso,
    landedIsoCode,
    blinkIsoCode,
    colors,
    hover,
    theme,
    reducedMotion,
  ]);

  // After the colours above, so the first frame is already painted right.
  useLayoutEffect(() => {
    surfaceRef.current?.draw(viewRef.current);
  }, [geometry, width, height, radius, center]);

  useEffect(() => {
    if (geometry) onReady(geometry);
  }, [geometry, onReady]);

  return (
    <canvas
      ref={canvasRef}
      data-globe
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ visibility: geometry ? 'visible' : 'hidden' }}
    />
  );
}

export default memo(GlobeSurfaceCanvas);
