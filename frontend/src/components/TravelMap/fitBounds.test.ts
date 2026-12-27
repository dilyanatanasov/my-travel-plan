import { describe, expect, it } from 'vitest';
import { keepWorldInView } from './fitBounds';

describe('keepWorldInView', () => {
  it('centres the world when all of it is in view', () => {
    expect(keepWorldInView({ center: [40, 30], zoom: 1 }, [-12, 0])).toEqual({
      center: [-12, 0],
      zoom: 1,
    });
  });

  it('leaves a closer view on the places it was fitted to', () => {
    const europe = { center: [15, 50] as [number, number], zoom: 3 };
    expect(keepWorldInView(europe, [0, 0])).toEqual(europe);
  });

  it('allows only part of the way at a small zoom', () => {
    expect(
      keepWorldInView({ center: [170, 0], zoom: 2 }, [0, 0]).center,
    ).toEqual([90, 0]);
  });
});
