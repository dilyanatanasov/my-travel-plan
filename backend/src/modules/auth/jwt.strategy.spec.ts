import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';

/** Raising users.token_version must end every session issued before it. */
describe('JwtStrategy.validate', () => {
  const strategyFor = (user: object | null) =>
    new JwtStrategy(
      { get: () => 'test-secret' } as never,
      { findById: jest.fn().mockResolvedValue(user) } as never,
    );
  const user = (tokenVersion: number) => ({ id: 7, email: null, tokenVersion });

  it('accepts a token of the current version', async () => {
    await expect(
      strategyFor(user(2)).validate({ sub: 7, tv: 2 }),
    ).resolves.toEqual({ id: 7, email: null });
  });

  it('accepts a token from before versions existed until the first bump', async () => {
    await expect(strategyFor(user(0)).validate({ sub: 7 })).resolves.toBeTruthy();
    await expect(strategyFor(user(1)).validate({ sub: 7 })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects an outdated token and a deleted account', async () => {
    await expect(
      strategyFor(user(3)).validate({ sub: 7, tv: 2 }),
    ).rejects.toThrow(UnauthorizedException);
    await expect(strategyFor(null).validate({ sub: 7 })).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
