import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import type { Country, Visit } from '../../types';

vi.stubEnv('VITE_API_URL', 'http://api.test');
const { apiSlice } = await import('../../store/api/apiSlice');
const { visitsApi } = await import('./visitsApi');
const { undoVisitWrite, writeVisit } = await import('./visitWrites');

const country = (id: number) => ({ id, name: `Country ${id}` }) as Country;
const visit = (id: number, countryId: number, visitType: string) =>
  ({
    id,
    countryId,
    country: country(countryId),
    visitType,
    visitedAt: null,
    notes: null,
  }) as Visit;

/** A server that answers after a beat, so edits genuinely overlap. */
let rows: Visit[];
let writes: string[];
let failWrites: boolean;

beforeEach(() => {
  rows = [visit(1, 10, 'home')];
  writes = [];
  failWrites = false;
  vi.stubGlobal('fetch', async (request: Request) => {
    const path = new URL(request.url).pathname;
    const body = request.method === 'GET' ? '' : await request.text();
    // Read as of the request, delivered later: the shape of a stale answer.
    const snapshot = JSON.stringify(rows);
    await new Promise((resolve) => setTimeout(resolve, 5));
    if (request.method === 'GET') return json(snapshot);
    writes.push(`${request.method} ${path} ${body}`.trim());
    if (failWrites) return json('{}', 500);
    if (request.method === 'POST') {
      const dto = JSON.parse(body);
      const created = {
        ...visit(rows.length + 100, dto.countryId, 'trip'),
        ...dto,
      };
      if (dto.visitType === 'home') demote(dto.countryId);
      rows.push(created);
      return json(JSON.stringify(created));
    }
    const id = Number(path.split('/').pop());
    if (request.method === 'DELETE') {
      rows = rows.filter((row) => row.id !== id);
      return json('{}');
    }
    const dto = JSON.parse(body);
    const row = rows.find((r) => r.id === id)!;
    if (dto.visitType === 'home') demote(row.countryId);
    Object.assign(row, dto);
    return json(JSON.stringify(row));
  });
});
afterEach(() => vi.unstubAllGlobals());

const json = (body: string, status = 200) =>
  new Response(body, {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
const demote = (except: number) =>
  rows
    .filter((r) => r.visitType === 'home' && r.countryId !== except)
    .forEach((r) => (r.visitType = 'trip'));

async function setup() {
  const store = configureStore({
    reducer: { [apiSlice.reducerPath]: apiSlice.reducer },
    middleware: (get) => get().concat(apiSlice.middleware),
  });
  await store.dispatch(visitsApi.endpoints.getVisits.initiate());
  const shown = () =>
    Object.fromEntries(
      (
        visitsApi.endpoints.getVisits.select()(store.getState() as never)
          .data ?? []
      ).map((v) => [v.countryId, v.visitType]),
    );
  const dispatch = store.dispatch as never as <T>(thunk: unknown) => T;
  const write = (id: number, change: object | null) =>
    dispatch<ReturnType<ReturnType<typeof writeVisit>>>(
      writeVisit(country(id), change),
    );
  const settle = () => new Promise((resolve) => setTimeout(resolve, 60));
  return { shown, write, dispatch, settle };
}

describe('writeVisit', () => {
  it('shows an edit before the server has answered', async () => {
    const { shown, write } = await setup();
    const { saved } = write(20, {});
    expect(shown()).toEqual({ 10: 'home', 20: 'trip' });
    expect(writes).toEqual([]);
    expect(await saved).toBe(true);
  });

  it('keeps quick edits in order and never paints an older state', async () => {
    const { shown, write, settle } = await setup();
    write(20, {});
    write(20, { visitType: 'lived' });
    const last = write(20, { visitType: 'wishlist' });
    const seen = new Set<string>();
    const watch = setInterval(() => seen.add(shown()[20]), 1);
    await last.saved;
    await settle();
    clearInterval(watch);
    expect([...seen]).toEqual(['wishlist']);
    expect(writes).toEqual([
      'POST /visits {"countryId":20}',
      'PATCH /visits/101 {"visitType":"lived"}',
      'PATCH /visits/101 {"visitType":"wishlist"}',
    ]);
  });

  it('removes a country whose creation is still on its way', async () => {
    const { shown, write, settle } = await setup();
    write(20, {});
    await write(20, null).saved;
    await settle();
    expect(shown()).toEqual({ 10: 'home' });
    expect(rows).toHaveLength(1);
  });

  it('puts the map back when the server refuses', async () => {
    const { shown, write } = await setup();
    failWrites = true;
    const add = write(20, {});
    const home = write(30, { visitType: 'home' });
    expect(shown()).toEqual({ 10: 'trip', 20: 'trip', 30: 'home' });
    expect(await add.saved).toBe(false);
    expect(await home.saved).toBe(false);
    expect(shown()).toEqual({ 10: 'home' });
  });

  it('undo returns the old home as well', async () => {
    const { shown, write, dispatch, settle } = await setup();
    const { undo, saved } = write(20, { visitType: 'home' });
    expect(shown()).toEqual({ 10: 'trip', 20: 'home' });
    await saved;
    expect(await dispatch(undoVisitWrite(undo))).toBe(true);
    await settle();
    expect(shown()).toEqual({ 10: 'home' });
    expect(rows.map((r) => [r.countryId, r.visitType])).toEqual([[10, 'home']]);
  });
});
