import { Visit } from './entities/visit.entity';
import { VisitsService } from './visits.service';

/** One visit per country and one home per person, whichever path writes. */
describe('VisitsService writes', () => {
  let rows: Visit[];
  let service: VisitsService;

  const row = (id: number, countryId: number, visitType: string) =>
    ({
      id,
      userId: 7,
      countryId,
      visitType,
      visitedAt: '2020-05-01',
      notes: 'kept',
    }) as unknown as Visit;

  beforeEach(() => {
    rows = [row(1, 10, 'home'), row(2, 20, 'trip')];
    const manager = {
      update: jest.fn(async (_entity, _where, patch) => {
        // The only bulk update the service makes: other homes become trips.
        const keep = _where.countryId.value;
        rows
          .filter((r) => r.visitType === 'home' && r.countryId !== keep)
          .forEach((r) => Object.assign(r, patch));
      }),
      save: jest.fn(async (visit: Visit) => {
        if (!visit.id) {
          visit.id = rows.length + 1;
          rows.push(visit);
        } else {
          Object.assign(rows.find((r) => r.id === visit.id)!, visit);
        }
        return visit;
      }),
    };
    const repository = {
      create: (data: Partial<Visit>) => ({ ...data }),
      findOne: async ({ where }: { where: Partial<Visit> }) => {
        const found = rows.find((r) =>
          Object.entries(where).every(([k, v]) => r[k as keyof Visit] === v),
        );
        return found ? { ...found } : null;
      },
      manager: {
        transaction: (run: (m: typeof manager) => unknown) => run(manager),
      },
    };
    service = new VisitsService(repository as never, {} as never);
  });

  const homes = () =>
    rows.filter((r) => r.visitType === 'home').map((r) => r.countryId);

  it('moves home when a visit is patched to home', async () => {
    await service.update(7, 2, { visitType: 'home' });
    expect(homes()).toEqual([20]);
    expect(rows[0].visitType).toBe('trip');
  });

  it('moves home when a new country is added as home', async () => {
    await service.setHomeCountry(7, 30);
    expect(homes()).toEqual([30]);
  });

  it('updates instead of duplicating, touching only what was sent', async () => {
    await service.create(7, { countryId: 20, visitType: 'lived' });
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({
      visitType: 'lived',
      visitedAt: '2020-05-01',
      notes: 'kept',
    });
  });

  it('does not demote a home when it is simply added again', async () => {
    await service.create(7, { countryId: 10 });
    expect(homes()).toEqual([10]);
    expect(rows).toHaveLength(2);
  });

  it('clears a date with null', async () => {
    await service.update(7, 2, { visitedAt: null });
    expect(rows[1].visitedAt).toBeNull();
  });
});
