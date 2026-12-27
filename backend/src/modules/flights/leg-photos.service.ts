import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { createReadStream, existsSync, unlinkSync, mkdirSync } from 'fs';
import { readdir, stat } from 'fs/promises';
import { join } from 'path';
import type { ReadStream } from 'fs';
import { LegPhoto } from './entities/leg-photo.entity';
import { FlightLeg } from './entities/flight-leg.entity';
import { ImageProcessingService } from '../../common/services/image-processing.service';

/** Compressed photos live here, on the uploads volume in production. */
export const LEG_PHOTOS_DIR = join(process.cwd(), 'uploads', 'leg-photos');

/** Younger files may belong to an upload that has not saved its row yet. */
const ORPHAN_MIN_AGE_MS = 60 * 60 * 1000;

/**
 * Trip photos: one per stop, private to their owner.
 *
 * Serving goes through requireOwned + a stream — deliberately NOT public
 * static /uploads (the one divergence from the ia-fitness pattern): travel
 * photos are personal, and an unguessable URL is still a URL that leaks.
 * Every path 404s rather than 403s, matching the journeys API — the
 * existence of someone else's photo is itself information.
 */
@Injectable()
export class LegPhotosService {
  /*
    Uploads process strictly one at a time. sharp inflates a phone photo to
    raw pixels (~190MB for 48MP); two concurrent uploads on the 2GB droplet
    would stack spikes toward the OOM killer, whose aim includes Postgres.
    A promise chain is the whole queue — waiting a second beats dying.
  */
  private processingChain: Promise<unknown> = Promise.resolve();

  constructor(
    @InjectRepository(LegPhoto)
    private readonly photoRepository: Repository<LegPhoto>,
    @InjectRepository(FlightLeg)
    private readonly legRepository: Repository<FlightLeg>,
    private readonly imageProcessing: ImageProcessingService,
  ) {
    mkdirSync(LEG_PHOTOS_DIR, { recursive: true });
  }

  /** The leg, only if it belongs to this user's journey; 404 otherwise. */
  private async requireOwnedLeg(
    userId: number,
    legId: number,
  ): Promise<FlightLeg> {
    const leg = await this.legRepository.findOne({
      where: { id: legId },
      relations: ['journey'],
    });
    if (!leg || leg.journey?.userId !== userId) {
      throw new NotFoundException('Stop not found');
    }
    return leg;
  }

  async upload(
    userId: number,
    legId: number,
    file: Express.Multer.File,
  ): Promise<{ legId: number }> {
    if (!file) throw new BadRequestException('No photo provided');
    try {
      await this.requireOwnedLeg(userId, legId);
    } catch (error) {
      // Multer has already written the file; a refused upload must not
      // leave 10MB behind each time.
      this.deletePath(file.path);
      throw error;
    }

    const run = this.processingChain.then(() =>
      this.imageProcessing.processUpload(file, {
        width: 1600,
        format: 'jpeg',
        quality: 80,
      }),
    );
    // The chain must survive a failed job, or one bad file wedges uploads
    // for the rest of the process's life.
    this.processingChain = run.catch(() => undefined);
    const { filename } = await run;

    // One per stop: replace the row and remove the file it pointed at.
    const existing = await this.photoRepository.findOne({ where: { legId } });
    if (existing) {
      this.removeFile(existing.filename);
      await this.photoRepository.delete(existing.id);
    }
    await this.photoRepository.save(
      this.photoRepository.create({ legId, userId, filename }),
    );
    return { legId };
  }

  /** Stream the photo to its owner; 404 for everyone and everything else. */
  async stream(
    userId: number,
    legId: number,
  ): Promise<{ stream: ReadStream }> {
    const photo = await this.photoRepository.findOne({
      where: { legId, userId },
    });
    const path = photo ? join(LEG_PHOTOS_DIR, photo.filename) : null;
    if (!photo || !path || !existsSync(path)) {
      throw new NotFoundException('Photo not found');
    }
    return { stream: createReadStream(path) };
  }

  async remove(userId: number, legId: number): Promise<void> {
    const photo = await this.photoRepository.findOne({
      where: { legId, userId },
    });
    if (!photo) throw new NotFoundException('Photo not found');
    this.removeFile(photo.filename);
    await this.photoRepository.delete(photo.id);
  }

  /** Leg ids that have photos, for the owner's own journeys — one query
   *  the frontend uses to decorate stops and schedule postcards. */
  async listLegIds(userId: number): Promise<number[]> {
    const rows = await this.photoRepository.find({
      where: { userId },
      select: ['legId'],
    });
    return rows.map((row) => row.legId);
  }

  /** Every file this account owns; read it before deleting the account. */
  async filenamesOf(userId: number): Promise<string[]> {
    const rows = await this.photoRepository.find({
      where: { userId },
      select: ['id', 'filename'],
    });
    return rows.map((row) => row.filename);
  }

  removeFiles(filenames: string[]): void {
    filenames.forEach((filename) => this.removeFile(filename));
  }

  /** Delete files no row points at. Returns how many went. */
  async removeOrphanedFiles(dir: string = LEG_PHOTOS_DIR): Promise<number> {
    // Files first, rows second: a photo saved in between then has its row
    // seen, never its file mistaken for an orphan.
    const files = await readdir(dir);
    const rows = await this.photoRepository.find({ select: ['id', 'filename'] });
    // No rows at all looks more like an unrestored database than a world
    // without photos. Wiping the volume on that guess is not recoverable.
    if (rows.length === 0) return 0;

    const known = new Set(rows.map((row) => row.filename));
    let removed = 0;
    for (const name of files) {
      if (known.has(name)) continue;
      const path = join(dir, name);
      const info = await stat(path).catch(() => null);
      if (!info?.isFile() || Date.now() - info.mtimeMs < ORPHAN_MIN_AGE_MS) {
        continue;
      }
      if (this.deletePath(path)) removed += 1;
    }
    return removed;
  }

  private removeFile(filename: string): void {
    this.deletePath(join(LEG_PHOTOS_DIR, filename));
  }

  private deletePath(path: string): boolean {
    if (existsSync(path)) {
      try {
        unlinkSync(path);
        return true;
      } catch {
        /* the daily sweep retries it; not a request error */
      }
    }
    return false;
  }
}
