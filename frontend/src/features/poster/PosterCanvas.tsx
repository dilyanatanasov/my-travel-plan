import { memo, useEffect, useRef } from 'react';
import { loadStudioWorld, type StudioWorld } from '../share/studio/painter';

export type Scene = (
  g: CanvasRenderingContext2D,
  width: number,
  height: number,
  world: StudioWorld,
) => void;

interface PosterCanvasProps {
  /** Keep it stable (module scope or useCallback): a new one is a redraw. */
  draw: Scene;
  /** Slower ingredients, such as the road a train takes; drawn again after. */
  prepare?: () => Promise<void>;
  /** What the picture says. Left out when the words beside it say it all. */
  label?: string;
  className?: string;
}

/** A still from the poster painter, redrawn only when its box changes. */
function PosterCanvas({ draw, prepare, label, className }: PosterCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    let world: StudioWorld | null = null;
    let active = true;
    const paint = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!active || !world || !w || !h) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(g, w, h, world);
    };
    const observer = new ResizeObserver(paint);
    // The words stand without the picture, so a failed load is not an error.
    loadStudioWorld()
      .then((loaded) => {
        world = loaded;
        if (active) observer.observe(canvas);
        return prepare?.().then(paint);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [draw, prepare]);

  return (
    <canvas
      ref={ref}
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}

export default memo(PosterCanvas);
