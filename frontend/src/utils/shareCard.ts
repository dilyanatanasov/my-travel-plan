/**
 * The boarding pass: one journey on a paper ticket, its map in the middle.
 *
 * No html2canvas: react-simple-maps renders a real inline <svg> with
 * serialisable paths and no external raster images, so the canvas is never
 * tainted and the output stays crisp.
 */

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
export class ShareCardError extends Error {}

const mono = (size: number, weight = '700') =>
  `${weight} ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;

function serializeSvg(svg: SVGSVGElement, width: number, height: number): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.removeAttribute('class');
  clone.removeAttribute('style');
  return new XMLSerializer().serializeToString(clone);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new ShareCardError('The map image could not be rendered'));
    image.src = src;
  });
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Shrink until it fits; long display names and headlines otherwise run off. */
function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  fontFor: (size: number) => string,
): number {
  let size = startSize;
  ctx.font = fontFor(size);
  while (ctx.measureText(text).width > maxWidth && size > 14) {
    size -= 2;
    ctx.font = fontFor(size);
  }
  return size;
}

/** Wrap into at most `maxLines`, ellipsising the last if it overflows. */
function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) return lines;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

/**
 * Draw the map to fit entirely inside a box.
 *
 * Cover-cropping a 2:1 map into a nearly-square block throws away more than
 * half its width - which cut the user's countries off the Warm and Ink cards
 * while Editorial, whose band is close to 2:1, looked right. Now the map is
 * framed to the traveller's own region, cropping is exactly the wrong move:
 * there is no filler at the edges to lose.
 *
 * Any leftover space is covered by the block's backdrop, which is set to the
 * map's ocean colour so the fit is invisible.
 */
function drawMapContain(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const scale = Math.min(w / image.width, h / image.height);
  const dw = image.width * scale;
  const dh = image.height * scale;
  ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/**
 * Wait until the world's geography is actually in the SVG.
 *
 * The countries come from a fetched TopoJSON while the routes come from data
 * already in the store, so there is a window where the map has paths - the
 * routes - but no land. Checking merely for "a path" passed in that window
 * and produced a card showing flight lines floating over an empty ocean.
 *
 * The atlas carries ~240 features, so a threshold well above the number
 * of routes anyone will have distinguishes land from lines without needing to
 * reach inside react-simple-maps.
 *
 * The timeout is generous because the geography comes from a CDN on a cold
 * load. A short one meant the very first visit to Share timed out and
 * dead-ended, while every later visit worked from the browser cache - which
 * reads as "it only breaks the first time".
 */
const MIN_GEOGRAPHY_PATHS = 60;

/**
 * Exported for the trip VIDEO too (owner repro, 2026-08-18: "share
 * first, then video works" - the card path waited for the world's
 * paths, the video path checked only data-framed, which settles from
 * airport coordinates long before the 756KB atlas arrives; a fast
 * click filmed an empty ocean).
 */
export async function waitForGeography(svg: SVGSVGElement, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  const ready = () =>
    svg.querySelectorAll('path').length >= MIN_GEOGRAPHY_PATHS &&
    // The canvas frames itself on the user's countries once their centroids
    // are known. Without waiting for that we would capture the unframed
    // first paint - the whole globe - and the card would disagree with the
    // map the user was just looking at.
    svg.getAttribute('data-framed') === '1';

  while (!ready()) {
    if (Date.now() > deadline) {
      throw new ShareCardError(
        'The map is still loading - try again in a moment',
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  // One frame for the reframed view to paint before it is serialised.
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

/* ------------------------------------------------------------------ */
/* Trip card: one journey as a boarding pass (2026-08-14).             */
/* ------------------------------------------------------------------ */

export interface TripContent {
  /** Stop chain, e.g. ["SOF", "AMS", "NRT"]. */
  routeCodes: string[];
  /** Precision-aware date label, or null for an undated journey. */
  dateLabel: string | null;
  /** Leg count - a hop may be a train or a drive, so the stub says LEGS. */
  flights: number;
  km: number;
  /** displayName, shown as PASSENGER on the stub; null → TRAVELLER. */
  passenger: string | null;
}

/** Off-screen canvas id for the trip card - distinct from the map card's. */
export const TRIP_SVG_ID = 'trip-export-canvas';

/** Can this browser share a file, rather than only a link? */
export function canShareFiles(file: File): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  );
}

/** Poll for an export SVG by id: the map builds it a moment after mounting. */
export async function findExportSvg(
  id: string,
  timeoutMs = 6000,
): Promise<SVGSVGElement | null> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const found = document.getElementById(id) as SVGSVGElement | null;
    // isConnected guards against grabbing a node mid-remount: a detached
    // SVG never loads geography, so we would wait for it until timeout.
    if ((found && found.isConnected) || Date.now() > deadline) {
      return found;
    }
    await new Promise((resolve) => setTimeout(resolve, 80));
  }
}

const TICKET = {
  bg: '#e3d3b7',
  paper: '#f8f0e1',
  text: '#201e1d',
  muted: '#645c50',
  accent: '#8c491a',
};

/* Shared ticket chrome - used by the trip card and the map's Ticket style. */

const TICKET_INSET = 24;

/** Paper on ground; returns the perforation line's y. */
function drawTicketShell(ctx: CanvasRenderingContext2D): number {
  const T = TICKET_INSET;
  ctx.fillStyle = TICKET.bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  roundedRect(ctx, T, T, CARD_WIDTH - T * 2, CARD_HEIGHT - T * 2, 48);
  ctx.fillStyle = TICKET.paper;
  ctx.fill();
  return CARD_HEIGHT - T - 170;
}

function drawTicketPair(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: string,
  x: number,
  y: number,
  alignRight = false,
) {
  if (alignRight) ctx.textAlign = 'right';
  ctx.font = mono(20, '600');
  ctx.fillStyle = TICKET.muted;
  ctx.fillText(label, x, y);
  ctx.font = mono(40, '700');
  ctx.fillStyle = TICKET.text;
  ctx.fillText(value, x, y + 30);
  ctx.textAlign = 'left';
}

/** Dashed tear line with edge notches, then the PASSENGER/domain stub. */
function drawTicketStub(
  ctx: CanvasRenderingContext2D,
  stubTop: number,
  passenger: string | null,
) {
  const T = TICKET_INSET;
  const P = 88;
  ctx.strokeStyle = TICKET.muted;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 3;
  ctx.setLineDash([4, 16]);
  ctx.beginPath();
  ctx.moveTo(T + 44, stubTop);
  ctx.lineTo(CARD_WIDTH - T - 44, stubTop);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.fillStyle = TICKET.bg;
  for (const notchX of [T, CARD_WIDTH - T]) {
    ctx.beginPath();
    ctx.arc(notchX, stubTop, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  const stubY = stubTop + 44;
  drawTicketPair(ctx, 'PASSENGER', (passenger ?? 'Traveller').toUpperCase(), P, stubY);
  ctx.textAlign = 'right';
  ctx.font = mono(26, '600');
  ctx.fillStyle = TICKET.accent;
  ctx.fillText('mycontrail.com', CARD_WIDTH - P, stubY + 34);
  ctx.textAlign = 'left';
}

function drawTicketHeader(ctx: CanvasRenderingContext2D, y: number) {
  const P = 88;
  ctx.font = mono(26, '600');
  ctx.fillStyle = TICKET.accent;
  ctx.fillText('MYCONTRAIL', P, y);
  ctx.fillStyle = TICKET.muted;
  ctx.textAlign = 'right';
  ctx.fillText('BOARDING PASS', CARD_WIDTH - P, y);
  ctx.textAlign = 'left';
}

/** The whole boarding pass, with the given map in its strip. */
function drawTripTicket(
  ctx: CanvasRenderingContext2D,
  mapImage: HTMLImageElement,
  trip: TripContent,
): void {
  ctx.textBaseline = 'top';

  /* The ticket: a rounded paper card inset on a darker ground, so the
     perforation notches read as cut-outs rather than decoration. */
  const T = TICKET_INSET;
  const stubTop = drawTicketShell(ctx);
  const P = 88;
  const inner = CARD_WIDTH - P * 2;

  // Measure the route before laying anything out.
  const route = trip.routeCodes.join(' → ');
  const routeSize = fitFont(ctx, route, inner, 84, (s) => mono(s, '700'));
  ctx.font = mono(routeSize, '700');
  const routeLines = wrap(ctx, route, inner, 2);
  const routeH = routeLines.length * routeSize * 1.15;

  const rowH = 20 + 10 + 40;
  const mapX = T + 40;
  const mapW = CARD_WIDTH - mapX * 2;
  const mapH = mapW / 2;

  const contentTop = T + 56;
  const blocksH = 30 + routeH + rowH + mapH + rowH;
  const gap = Math.max(28, (stubTop - 40 - contentTop - blocksH) / 5);

  let y = contentTop;
  drawTicketHeader(ctx, y);
  y += 30 + gap;

  ctx.font = mono(routeSize, '700');
  ctx.fillStyle = TICKET.text;
  routeLines.forEach((line, i) =>
    ctx.fillText(line, P, y + i * routeSize * 1.15),
  );
  y += routeH + gap;

  drawTicketPair(ctx, 'DATE', (trip.dateLabel ?? 'Undated').toUpperCase(), P, y);
  drawTicketPair(ctx, 'LEGS', String(trip.flights), CARD_WIDTH - P, y, true);
  y += rowH + gap;

  const mapY = y;
  ctx.save();
  roundedRect(ctx, mapX, mapY, mapW, mapH, 36);
  ctx.clip();
  // Backdrop first: any contain slack must read as paper, not a white bar.
  ctx.fillStyle = TICKET.paper;
  ctx.fillRect(mapX, mapY, mapW, mapH);
  drawMapContain(ctx, mapImage, mapX, mapY, mapW, mapH);
  ctx.restore();
  y += mapH + gap;

  drawTicketPair(
    ctx,
    'DISTANCE',
    `${Math.round(trip.km).toLocaleString()} KM`,
    P,
    y,
  );
  drawTicketPair(
    ctx,
    'STOPS',
    String(Math.max(trip.routeCodes.length - 2, 0)),
    CARD_WIDTH - P,
    y,
    true,
  );

  drawTicketStub(ctx, stubTop, trip.passenger);
}

export async function renderTripTicket(
  svg: SVGSVGElement,
  trip: TripContent,
): Promise<HTMLCanvasElement> {
  const srcWidth =
    Number(svg.getAttribute('width')) || svg.getBoundingClientRect().width;
  const srcHeight =
    Number(svg.getAttribute('height')) || svg.getBoundingClientRect().height;
  if (!srcWidth || !srcHeight) {
    throw new ShareCardError('The map is not ready yet - try again in a moment');
  }
  await waitForGeography(svg);
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* fall back to whatever is loaded */
    }
  }

  const mapImage = await loadImage(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      serializeSvg(svg, srcWidth, srcHeight),
    )}`,
  );

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ShareCardError('Your browser could not create the image');

  drawTripTicket(ctx, mapImage, trip);

  return canvas;
}
