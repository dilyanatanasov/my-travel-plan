const PHOTO_WAIT_MS = 8000;

/**
 * The owner's own stop photos, ready to draw. A photo that is missing or slow
 * is left out: the film flies past that stop rather than waiting for it.
 */
export async function loadStopPhotos(legIds: number[]): Promise<Map<number, HTMLImageElement>> {
  const base = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';
  const photos = new Map<number, HTMLImageElement>();
  await Promise.all(
    legIds.map(async (id) => {
      let url: string | null = null;
      try {
        const response = await fetch(`${base}/flights/legs/${id}/photo`, {
          credentials: 'include',
          signal: AbortSignal.timeout(PHOTO_WAIT_MS),
        });
        if (!response.ok) return;
        url = URL.createObjectURL(await response.blob());
        const image = new Image();
        image.src = url;
        // Decoded now, so the address can be given back straight away.
        await image.decode();
        photos.set(id, image);
      } catch {
        /* see above */
      } finally {
        if (url) URL.revokeObjectURL(url);
      }
    }),
  );
  return photos;
}
