import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { LegPhotosService } from './leg-photos.service';

/**
 * Removes photo files that no row points at.
 *
 * Rows vanish by database cascade (a deleted journey, a rebuilt route, a
 * collected guest) and the database cannot delete files, so this is what
 * makes "deleted" true on disk as well.
 */
@Injectable()
export class LegPhotoCleanupService {
  private readonly logger = new Logger(LegPhotoCleanupService.name);

  constructor(private readonly legPhotos: LegPhotosService) {}

  @Cron('10 4 * * *')
  async sweep(): Promise<void> {
    try {
      const removed = await this.legPhotos.removeOrphanedFiles();
      if (removed > 0) this.logger.log(`Removed ${removed} orphaned photo file(s)`);
    } catch (error) {
      // Housekeeping must never take the app down.
      this.logger.error('Photo cleanup failed', error as Error);
    }
  }
}
