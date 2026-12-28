import { ShareStudioError } from './types';

export const canvasToPng = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new ShareStudioError('Your browser could not create the image'));
    }, 'image/png');
  });

/** The server takes link-preview pictures up to 1 MB. */
const PREVIEW_MAX_BYTES = 1_000_000;

/** The poster, made smaller until the server will take it. */
export async function previewPng(canvas: HTMLCanvasElement): Promise<Blob> {
  let blob = await canvasToPng(canvas);
  for (const scale of [0.75, 0.5]) {
    if (blob.size <= PREVIEW_MAX_BYTES) break;
    const small = document.createElement('canvas');
    small.width = Math.round(canvas.width * scale);
    small.height = Math.round(canvas.height * scale);
    const ctx = small.getContext('2d');
    if (!ctx) break;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, 0, 0, small.width, small.height);
    blob = await canvasToPng(small);
  }
  return blob;
}
