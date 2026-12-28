import { useCallback } from 'react';
import { useToast } from '../../../components/Toast/ToastProvider';
import { downloadBlob } from '../../../utils/downloadBlob';
import { canShareFiles } from '../../../utils/shareCard';
import { track } from '../../../lib/analytics';

/**
 * Hand a finished picture or film to the phone's share sheet, or save it.
 * The sheet is the only way to Instagram and Stories, and it only opens
 * straight after a tap, so the file must already be made.
 */
export function useShareFile() {
  const { showToast } = useToast();

  const save = useCallback(
    (blob: Blob, name: string) => {
      downloadBlob(blob, name);
      track('share_action', { kind: 'download' });
      showToast(blob.type.startsWith('video/') ? 'Film saved' : 'Image saved', {
        tone: 'success',
      });
    },
    [showToast],
  );

  const share = useCallback(
    async (blob: Blob, name: string, title: string, text: string) => {
      const file = new File([blob], name, { type: blob.type });
      if (canShareFiles(file)) {
        try {
          await navigator.share({ files: [file], title, text });
          track('share_action', { kind: 'native_sheet' });
          return;
        } catch (error) {
          // Closing the sheet is a choice, not a failure.
          if ((error as Error)?.name === 'AbortError') return;
        }
      }
      downloadBlob(blob, name);
      track('share_action', { kind: 'download' });
      showToast('Saved - post it from your gallery', { durationMs: 6000 });
    },
    [showToast],
  );

  return { save, share };
}
