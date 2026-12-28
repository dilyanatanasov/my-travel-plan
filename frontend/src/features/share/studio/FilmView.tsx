import { useCallback, useEffect, useRef, useState } from 'react';
import Button from '../../../components/ui/Button';
import { track } from '../../../lib/analytics';
import { canShareFiles } from '../../../utils/shareCard';
import ShareFrame from './ShareFrame';
import { FILM_FPS, filmExtension, makeFilm, pickFilmMaker, type FilmMaker } from './encodeFilm';
import { useShareFile } from './useShareFile';
import type { Film } from './types';

interface FilmViewProps {
  /** Prepares the film; a new function means a new film. */
  load: () => Promise<Film>;
  /** Style name for analytics - never anything about the trip. */
  style: string;
  label: string;
  /** Without the extension: the browser decides between mp4 and webm. */
  filename: string;
  shareTitle: string;
  shareText: string;
}

/** The preview is drawn at a third of the pixels; the file is full size. */
const PREVIEW_SCALE = 0.6;

/**
 * Plays the film at once and builds the file meanwhile, so Share is usually
 * ready by the time it has been watched. Browsers that can only record live
 * do that on request, because it takes as long as the film.
 */
function FilmView({ load, style, label, filename, shareTitle, shareText }: FilmViewProps) {
  const { save, share } = useShareFile();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startedRef = useRef(0);
  const jobRef = useRef<AbortController | null>(null);
  const [film, setFilm] = useState<Film | null>(null);
  const [maker, setMaker] = useState<FilmMaker | undefined>(undefined);
  const [progress, setProgress] = useState<number | null>(null);
  const [file, setFile] = useState<Blob | null>(null);
  const [playing, setPlaying] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [error, setError] = useState<string | null>(null);
  const [makeError, setMakeError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const make = useCallback(
    async (target: Film, how: Exclude<FilmMaker, null>) => {
      jobRef.current?.abort();
      const job = new AbortController();
      jobRef.current = job;
      setMakeError(null);
      setFile(null);
      setProgress(0);
      let shown = 0;
      try {
        const blob = await makeFilm(target, how, {
          signal: job.signal,
          onProgress: (fraction) => {
            const percent = Math.floor(fraction * 100);
            if (percent !== shown && !job.signal.aborted) {
              shown = percent;
              setProgress(percent);
            }
          },
        });
        if (job.signal.aborted) return;
        setFile(blob);
        track('share_render', { style, maker: how });
      } catch (reason) {
        if (job.signal.aborted) return;
        const message = reason instanceof Error ? reason.message : 'Could not make the film';
        console.error('[film] failed:', reason);
        track('video_error', { stage: how, message: message.slice(0, 100) });
        setMakeError(message);
      }
      if (!job.signal.aborted) setProgress(null);
    },
    [style],
  );

  useEffect(() => {
    let current = true;
    setFilm(null);
    setFile(null);
    setProgress(null);
    setError(null);
    setMakeError(null);
    setMaker(undefined);
    load()
      .then(async (loaded) => {
        if (!current) return;
        startedRef.current = performance.now();
        setFilm(loaded);
        const how = await pickFilmMaker(loaded);
        if (!current) return;
        setMaker(how);
        if (how === 'fast') void make(loaded, how);
      })
      .catch((reason: unknown) => {
        if (current) setError(reason instanceof Error ? reason.message : 'Could not draw the film');
      });
    return () => {
      current = false;
      jobRef.current?.abort();
    };
  }, [load, make, attempt]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !film) return;
    canvas.width = Math.round(film.width * PREVIEW_SCALE);
    canvas.height = Math.round(film.height * PREVIEW_SCALE);
    const paint = (seconds: number) => {
      ctx.setTransform(PREVIEW_SCALE, 0, 0, PREVIEW_SCALE, 0, 0);
      film.draw(ctx, seconds);
    };
    // Standing still, the ending is the frame that says the most.
    if (!playing) {
      paint(film.duration - 0.05);
      return;
    }
    let frame = 0;
    let painted = -1;
    const tick = (now: number) => {
      const seconds = Math.max(0, (now - startedRef.current) / 1000) % film.duration;
      // The film's own rate is enough, and leaves the time for making the file.
      const index = Math.floor(seconds * FILM_FPS);
      if (index !== painted) paint(seconds);
      painted = index;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [film, playing]);

  const replay = () => {
    startedRef.current = performance.now();
    setPlaying(true);
  };

  const name = `${filename}.${file ? filmExtension(file) : 'mp4'}`;
  const canShare = file ? canShareFiles(new File([file], name, { type: file.type })) : true;
  const busy = progress !== null;

  return (
    <div className="space-y-3">
      <ShareFrame
        tall
        waiting={film ? null : 'Preparing your film'}
        error={error}
        onRetry={() => setAttempt((n) => n + 1)}
      >
        <canvas ref={canvasRef} role="img" aria-label={label} className="w-full h-full" />
        {film && (
          <button
            type="button"
            onClick={() => (playing ? setPlaying(false) : replay())}
            aria-label={playing ? 'Stop the film' : 'Play the film'}
            className="absolute inset-0 flex items-center justify-center focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-brand-500"
          >
            {!playing && (
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/55 text-white">
                <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true">
                  <path d="M8 5.5v13l11-6.5z" />
                </svg>
              </span>
            )}
          </button>
        )}
      </ShareFrame>

      {makeError && (
        <p role="alert" className="text-sm text-danger text-center">
          {makeError}
        </p>
      )}

      {maker === null ? (
        <p className="text-sm text-ink-muted text-center">
          This browser can play the film but not save it. Try Chrome, Edge or Safari.
        </p>
      ) : file ? (
        <>
          <div className="flex gap-2">
            {canShare && (
              <Button
                className="flex-1 min-h-12 rounded-xl font-semibold"
                onClick={() => void share(file, name, shareTitle, shareText)}
              >
                Share film
              </Button>
            )}
            <Button
              variant={canShare ? 'outline' : 'primary'}
              className="flex-1 min-h-12 rounded-xl font-semibold"
              onClick={() => save(file, name)}
            >
              Save film
            </Button>
          </div>
          {!canShare && (
            <p className="text-xs text-ink-muted text-center">
              Open mycontrail.com on your phone to share straight to Instagram.
            </p>
          )}
        </>
      ) : (
        <Button
          fullWidth
          className="relative overflow-hidden min-h-12 rounded-xl font-semibold"
          disabled={!film || !maker || busy}
          onClick={() => film && maker && void make(film, maker)}
        >
          {busy && (
            <span
              className="absolute inset-y-0 left-0 bg-white/25"
              style={{ width: `${progress}%` }}
              aria-hidden="true"
            />
          )}
          <span className="relative">
            {busy
              ? maker === 'live'
                ? `Recording, keep this page open: ${progress}%`
                : `Making the file: ${progress}%`
              : makeError
                ? 'Try again'
                : maker === 'live'
                  ? 'Record the film'
                  : 'Preparing'}
          </span>
        </Button>
      )}
    </div>
  );
}

export default FilmView;
