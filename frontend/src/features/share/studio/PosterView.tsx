import { useEffect, useRef, useState } from 'react';
import Button from '../../../components/ui/Button';
import { track } from '../../../lib/analytics';
import ShareFrame from './ShareFrame';
import { canvasToPng } from './pngBlob';
import { useShareFile } from './useShareFile';

interface PosterViewProps {
  /** Draws the picture; a new function means a new picture. */
  render: () => Promise<HTMLCanvasElement>;
  /** Style name for analytics - never anything about the trip. */
  style: string;
  tall: boolean;
  alt: string;
  filename: string;
  shareTitle: string;
  shareText: string;
  onDrawn?: (canvas: HTMLCanvasElement) => void;
}

/** One poster with its Share and Save buttons. The preview is the file. */
function PosterView({
  render,
  style,
  tall,
  alt,
  filename,
  shareTitle,
  shareText,
  onDrawn,
}: PosterViewProps) {
  const { save, share } = useShareFile();
  const [picture, setPicture] = useState<{ blob: Blob; url: string; tall: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const onDrawnRef = useRef(onDrawn);
  onDrawnRef.current = onDrawn;

  useEffect(() => {
    let current = true;
    setError(null);
    render()
      .then(async (canvas) => {
        const blob = await canvasToPng(canvas);
        if (!current) return;
        setPicture({ blob, url: URL.createObjectURL(blob), tall });
        track('share_render', { style });
        onDrawnRef.current?.(canvas);
      })
      .catch((reason: unknown) => {
        if (!current) return;
        setPicture(null);
        setError(reason instanceof Error ? reason.message : 'Could not draw the picture');
      });
    return () => {
      current = false;
    };
  }, [render, style, tall, attempt]);

  useEffect(() => {
    const url = picture?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [picture]);

  // A picture of the other shape would be stretched into this frame.
  const shown = picture?.tall === tall ? picture : null;

  return (
    <div className="space-y-3">
      <ShareFrame
        tall={tall}
        waiting={shown ? null : 'Drawing your poster'}
        error={error}
        onRetry={() => setAttempt((n) => n + 1)}
      >
        {shown && <img src={shown.url} alt={alt} className="w-full h-full object-cover" />}
      </ShareFrame>
      <div className="flex gap-2">
        <Button
          className="flex-1 min-h-12 rounded-xl font-semibold"
          disabled={!shown}
          onClick={() => shown && void share(shown.blob, filename, shareTitle, shareText)}
        >
          Share
        </Button>
        <Button
          variant="outline"
          className="flex-1 min-h-12 rounded-xl font-semibold"
          disabled={!shown}
          onClick={() => shown && save(shown.blob, filename)}
        >
          Save image
        </Button>
      </div>
    </div>
  );
}

export default PosterView;
