import { ShareStudioError, type Film } from './types';

export const FILM_FPS = 30;
const MAX_BITRATE = 5_000_000;
/** Chat apps still accept this much, so a longer film gets fewer bits a second. */
const MAX_FILE_BITS = 16_000_000 * 8;
const bitrateOf = (film: Film) =>
  Math.round(Math.min(MAX_BITRATE, MAX_FILE_BITS / film.duration));

/**
 * How this browser can make a film file.
 * fast: frame by frame, as quickly as the device can draw.
 * live: by playing it once and recording, so it takes as long as the film.
 */
export type FilmMaker = 'fast' | 'live' | null;

interface EncodeOptions {
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}

/** The encoder is only fetched by someone who opens a film. */
const loadEncoder = () => import('./encoder');

const LIVE_TYPES = [
  // Instagram and iMessage want H.264 MP4, and Safari records nothing else.
  'video/mp4;codecs=avc1',
  'video/mp4',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
];

const liveType = (): string | null => {
  if (typeof MediaRecorder === 'undefined') return null;
  if (typeof HTMLCanvasElement.prototype.captureStream !== 'function') return null;
  return LIVE_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
};

export async function pickFilmMaker(film: Film): Promise<FilmMaker> {
  if (typeof VideoEncoder !== 'undefined') {
    try {
      const { canEncodeVideo, Quality } = await loadEncoder();
      const works = await canEncodeVideo('avc', {
        width: film.width,
        height: film.height,
        frameRate: FILM_FPS,
        quality: new Quality({ bitrate: bitrateOf(film) }),
      });
      if (works) return 'fast';
    } catch {
      // The encoder could not be fetched or asked: recording may still work.
    }
  }
  return liveType() ? 'live' : null;
}

const filmCanvas = (film: Film) => {
  const canvas = document.createElement('canvas');
  canvas.width = film.width;
  canvas.height = film.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ShareStudioError('Your browser could not create the film');
  return { canvas, ctx };
};

const stopIfAborted = (signal?: AbortSignal) => {
  if (signal?.aborted) throw new DOMException('Film cancelled', 'AbortError');
};

/** Give the page a turn, so the preview keeps playing and taps are answered. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
/** Longest stretch of drawing before giving the page a turn. */
const SLICE_MS = 12;

async function buildFilm(film: Film, { onProgress, signal }: EncodeOptions): Promise<Blob> {
  const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, Quality } = await loadEncoder();
  const { canvas, ctx } = filmCanvas(film);
  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target,
  });
  const source = new CanvasSource(canvas, {
    codec: 'avc',
    quality: new Quality({ bitrate: bitrateOf(film) }),
  });
  output.addVideoTrack(source, { frameRate: FILM_FPS });

  try {
    await output.start();
    const frames = Math.max(1, Math.round(film.duration * FILM_FPS));
    let turnStarted = performance.now();
    for (let i = 0; i < frames; i++) {
      stopIfAborted(signal);
      film.draw(ctx, i / FILM_FPS);
      await source.add(i / FILM_FPS, 1 / FILM_FPS);
      onProgress?.((i + 1) / frames);
      if (performance.now() - turnStarted > SLICE_MS) {
        await breathe();
        turnStarted = performance.now();
      }
    }
    await output.finalize();
  } catch (error) {
    await output.cancel().catch(() => undefined);
    throw error;
  }
  if (!target.buffer?.byteLength) {
    throw new ShareStudioError('The film came out empty - try again');
  }
  return new Blob([target.buffer], { type: 'video/mp4' });
}

/**
 * Recording stalls when the page is hidden, so say so instead of handing over
 * a broken file, and keep the screen awake meanwhile.
 */
function guardRecording(onStop: (error: Error) => void): () => void {
  let lock: WakeLockSentinel | null = null;
  let released = false;
  navigator.wakeLock
    ?.request('screen')
    .then((held) => {
      if (released) void held.release();
      else lock = held;
    })
    .catch(() => undefined);
  const onVisibility = () => {
    if (document.hidden) {
      onStop(new ShareStudioError('Keep this page open while the film records - try again'));
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    released = true;
    document.removeEventListener('visibilitychange', onVisibility);
    void lock?.release().catch(() => undefined);
  };
}

async function recordFilm(film: Film, { onProgress, signal }: EncodeOptions): Promise<Blob> {
  const type = liveType();
  if (!type) throw new ShareStudioError('This browser cannot make a film');
  const { canvas, ctx } = filmCanvas(film);
  film.draw(ctx, 0);
  const stream = canvas.captureStream(FILM_FPS);
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bitrateOf(film) });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };
  let release = () => {};
  let frame = 0;

  try {
    await new Promise<void>((resolve, reject) => {
      release = guardRecording(reject);
      recorder.onerror = () => reject(new ShareStudioError('Recording failed - try again'));
      recorder.start();
      const started = performance.now();
      const tick = (now: number) => {
        try {
          stopIfAborted(signal);
          // The first frame's timestamp can be earlier than `started`.
          const seconds = Math.min(film.duration, Math.max(0, (now - started) / 1000));
          film.draw(ctx, Math.min(seconds, film.duration - 0.001));
          onProgress?.(seconds / film.duration);
          if (seconds >= film.duration) resolve();
          else frame = requestAnimationFrame(tick);
        } catch (error) {
          reject(error);
        }
      };
      frame = requestAnimationFrame(tick);
    });
    await new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
      recorder.stop();
    });
  } finally {
    cancelAnimationFrame(frame);
    release();
    if (recorder.state !== 'inactive') recorder.stop();
    stream.getTracks().forEach((track) => track.stop());
  }
  const blob = new Blob(chunks, { type: type.split(';')[0] });
  if (!blob.size) throw new ShareStudioError('The film came out empty - try again');
  return blob;
}

/** The type has no codec suffix: Android refuses to share a file that has one. */
export const makeFilm = (
  film: Film,
  maker: Exclude<FilmMaker, null>,
  options: EncodeOptions = {},
): Promise<Blob> => (maker === 'fast' ? buildFilm(film, options) : recordFilm(film, options));

export const filmExtension = (blob: Blob): 'mp4' | 'webm' =>
  blob.type.includes('mp4') ? 'mp4' : 'webm';
