import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hash } from '@node-rs/argon2';
import { AuthService } from './auth.service';

/**
 * Clicking the emailed link proves who reads the inbox, not who opened the
 * account. These specs pin that a stranger's account never becomes verified
 * just because the address owner clicked.
 */

const jwt = new JwtService({ secret: 'test-secret' });
const session = (sub: number, tv = 0) => jwt.sign({ sub, tv });

let passwordHash: string;
let users: { findOne: jest.Mock; update: jest.Mock };
let tokens: { peek: jest.Mock; redeem: jest.Mock };
let service: AuthService;

beforeAll(async () => {
  passwordHash = await hash('correct-horse');
});

beforeEach(() => {
  users = {
    findOne: jest.fn().mockResolvedValue({ id: 7, passwordHash, tokenVersion: 1 }),
    update: jest.fn(),
  };
  tokens = {
    peek: jest.fn().mockResolvedValue(7),
    redeem: jest.fn().mockResolvedValue(7),
  };
  service = new AuthService(
    {} as never,
    jwt,
    users as never,
    {} as never,
    {} as never,
    tokens as never,
    {} as never,
  );
});

const expectUntouched = () => {
  expect(tokens.redeem).not.toHaveBeenCalled();
  expect(users.update).not.toHaveBeenCalled();
};

describe('AuthService.verifyEmail', () => {
  it('verifies in the browser signed in to that account', async () => {
    await service.verifyEmail('t', { sessionToken: session(7, 1) });
    expect(users.update).toHaveBeenCalledWith({ id: 7 }, { emailVerified: true });
  });

  it.each([
    ['no session', undefined],
    ['another account', session(8, 1)],
    ['a session that was ended', session(7, 0)],
    ['a forged session', new JwtService({ secret: 'x' }).sign({ sub: 7, tv: 1 })],
  ])('asks for the password with %s, keeping the link', async (_n, sessionToken) => {
    await expect(service.verifyEmail('t', { sessionToken })).rejects.toThrow(
      ForbiddenException,
    );
    expectUntouched();
  });

  it('keeps the link after a wrong password', async () => {
    await expect(
      service.verifyEmail('t', { password: 'wrong' }),
    ).rejects.toThrow(ForbiddenException);
    expectUntouched();
  });

  it('verifies with the right password and uses the link up', async () => {
    await service.verifyEmail('t', { password: 'correct-horse' });
    expect(tokens.redeem).toHaveBeenCalledWith('t', 'verify');
    expect(users.update).toHaveBeenCalledWith({ id: 7 }, { emailVerified: true });
  });

  it('refuses a dead link even with a session', async () => {
    tokens.peek.mockResolvedValue(null);
    await expect(
      service.verifyEmail('t', { sessionToken: session(7, 1) }),
    ).rejects.toThrow(BadRequestException);
    expectUntouched();
  });

  it('loses a race for the same link without verifying twice', async () => {
    tokens.redeem.mockResolvedValue(null);
    await expect(
      service.verifyEmail('t', { password: 'correct-horse' }),
    ).rejects.toThrow(BadRequestException);
    expect(users.update).not.toHaveBeenCalled();
  });
});
