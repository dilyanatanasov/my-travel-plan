import {
  Injectable,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { hash, verify } from '@node-rs/argon2';
import { User } from '../users/entities/user.entity';
import { FlightJourney } from '../flights/entities/flight-journey.entity';
import { Visit } from '../visits/entities/visit.entity';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import { LegPhotosService } from '../flights/leg-photos.service';
import { PushSubscription } from '../push/push-subscription.entity';
import { AuthTokensService } from './auth-tokens.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './jwt.strategy';
import { UserIdentity } from './entities/user-identity.entity';
import { GoogleProfile } from './google-auth.service';

export interface PublicUser {
  id: number;
  /** Null for a guest, which is how the client knows to show the save prompt. */
  email: string | null;
  displayName: string | null;
  isGuest: boolean;
  /** False until the verify link is clicked; gates sharing, nothing else. */
  emailVerified: boolean;
  /** False for guests and for accounts that only sign in through Google. */
  hasPassword: boolean;
  /** Outside sign-in methods linked to this account ("google"). */
  providers: string[];
  createdAt: Date;
}

/** How a Google sign-in resolved - the funnel event the frontend records. */
export type SocialOutcome = 'login' | 'signup' | 'guest_convert';

export interface SocialAuthResult extends AuthResult {
  outcome: SocialOutcome;
}

export interface AuthResult {
  user: PublicUser;
  accessToken: string;
  /** Number of pre-existing rows adopted by the first account, if any. */
  claimed?: { visits: number; flightJourneys: number };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly mailService: MailService,
    private readonly authTokensService: AuthTokensService,
    private readonly legPhotosService: LegPhotosService,
  ) {}

  private toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      isGuest: user.isGuest,
      email: user.email,
      displayName: user.displayName,
      emailVerified: user.emailVerified,
      hasPassword: Boolean(user.passwordHash),
      providers: (user.identities ?? []).map((identity) => identity.provider),
      createdAt: user.createdAt,
    };
  }

  private issueToken(user: User): string {
    // email is null for guests; the subject id is what identifies the row.
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email ?? undefined,
      tv: user.tokenVersion ?? 0,
    };
    return this.jwtService.sign(payload);
  }

  /**
   * Start an anonymous session.
   *
   * A real row, so every scoped query and guard works untouched, and so
   * registering later can upgrade this same row instead of migrating data
   * between two accounts.
   */
  async createGuest(): Promise<AuthResult> {
    const user = await this.userRepository.save(
      this.userRepository.create({
        email: null,
        passwordHash: null,
        displayName: null,
        isGuest: true,
      }),
    );

    return { user: this.toPublicUser(user), accessToken: this.issueToken(user) };
  }

  /**
   * Best-effort user id from a token.
   *
   * /auth/register is @Public, so the guard never populates req.user even
   * when a valid guest cookie is present — without this the upgrade path
   * could never fire and every guest who signed up would be orphaned from
   * their own data. Returns undefined for anything invalid or absent.
   */
  userIdFromToken(token?: string): number | undefined {
    if (!token) return undefined;
    try {
      const payload = this.jwtService.verify<JwtPayload>(token);
      return typeof payload?.sub === 'number' ? payload.sub : undefined;
    } catch {
      return undefined;
    }
  }

  /** Whether a session token is a live one for this very account. */
  private isSessionOf(user: User, token?: string): boolean {
    if (!token) return false;
    try {
      const payload = this.jwtService.verify<JwtPayload>(token);
      return (
        payload?.sub === user.id && (payload.tv ?? 0) === (user.tokenVersion ?? 0)
      );
    } catch {
      return false;
    }
  }

  /** Keeps the cleanup sweep from collecting an account still in use. */
  async touch(userId: number): Promise<void> {
    await this.userRepository.update({ id: userId }, { lastSeenAt: new Date() });
  }

  /**
   * Create an account, or upgrade the guest session making the request.
   *
   * If this is the very first account it also adopts pre-existing travel data
   * (rows written before auth existed, with user_id IS NULL), in the same
   * transaction so a partial claim is impossible.
   */
  async register(dto: RegisterDto, guestUserId?: number): Promise<AuthResult> {
    if (await this.usersService.emailExists(dto.email)) {
      throw new ConflictException('An account with that email already exists');
    }

    const passwordHash = await hash(dto.password);

    const result = await this.dataSource.transaction(async (manager) => {
      /*
        Signing up from a guest session converts that row rather than creating
        a new one. Everything the guest built is already attached to this id,
        so there is nothing to copy and nothing that can be dropped in
        transit.
      */
      if (guestUserId !== undefined) {
        const guest = await manager.findOne(User, {
          where: { id: guestUserId, isGuest: true },
        });
        if (guest) {
          guest.email = dto.email.trim().toLowerCase();
          guest.passwordHash = passwordHash;
          guest.displayName = dto.displayName || null;
          guest.isGuest = false;
          const upgraded = await manager.save(guest);
          return {
            user: this.toPublicUser(upgraded),
            accessToken: this.issueToken(upgraded),
          };
        }
      }

      const isFirstUser = (await manager.count(User)) === 0;

      let user: User;
      try {
        user = await manager.save(
          manager.create(User, {
            email: dto.email.trim().toLowerCase(),
            passwordHash,
            displayName: dto.displayName || null,
          }),
        );
      } catch (err: any) {
        // Unique violation — someone registered the same email concurrently.
        if (err?.code === '23505') {
          throw new ConflictException(
            'An account with that email already exists',
          );
        }
        throw err;
      }

      let claimed: AuthResult['claimed'];
      if (isFirstUser) {
        const visitsResult = await manager.query(
          `UPDATE visits SET user_id = $1 WHERE user_id IS NULL`,
          [user.id],
        );
        const journeysResult = await manager.query(
          `UPDATE flight_journeys SET user_id = $1 WHERE user_id IS NULL`,
          [user.id],
        );

        // node-postgres returns [rows, rowCount] for UPDATE via query()
        claimed = {
          visits: Number(visitsResult?.[1] ?? 0),
          flightJourneys: Number(journeysResult?.[1] ?? 0),
        };

        if (claimed.visits > 0 || claimed.flightJourneys > 0) {
          this.logger.log(
            `First account ${user.email} claimed ${claimed.visits} visits ` +
              `and ${claimed.flightJourneys} flight journeys`,
          );
        }
      }

      return {
        user: this.toPublicUser(user),
        accessToken: this.issueToken(user),
        claimed,
      };
    });

    // Outside the transaction, and not awaited: a mail outage must never
    // fail or slow a signup. The banner's resend button covers the gap.
    if (result.user.email) {
      this.sendVerificationTo(result.user.id, result.user.email);
    }

    return result;
  }

  /** Fire-and-forget: issue a verify token and email the link. */
  private sendVerificationTo(userId: number, email: string): void {
    void (async () => {
      const token = await this.authTokensService.issue(userId, 'verify');
      const link = `${this.mailService.appUrl()}/verify-email?token=${token}`;
      await this.mailService.sendVerificationEmail(email, link);
    })().catch((err) =>
      this.logger.error(`Verification email to ${email} failed: ${err}`),
    );
  }

  /**
   * Uniform by design: the response never says whether the account exists,
   * and the mail is sent out-of-band so timing gives little away either.
   */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.usersService.findByEmail(email);
    // An account with no password (Google sign-in only) may SET one through
    // this same link - it is how such an account gains a second way in.
    if (!user || user.isGuest || !user.email) {
      return;
    }
    const to = user.email;
    void (async () => {
      const token = await this.authTokensService.issue(user.id, 'reset');
      const link = `${this.mailService.appUrl()}/reset-password?token=${token}`;
      await this.mailService.sendPasswordResetEmail(to, link);
    })().catch((err) =>
      this.logger.error(`Password reset email to ${to} failed: ${err}`),
    );
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const userId = await this.authTokensService.redeem(token, 'reset');
    if (userId === null) {
      throw new BadRequestException('This link is invalid or has expired');
    }
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (user && !user.emailVerified) {
      // Whoever signed up never proved this address, so devices they
      // subscribed must not keep receiving the owner's notifications.
      await this.dataSource
        .getRepository(PushSubscription)
        .delete({ userId });
    }
    const passwordHash = await hash(password);
    // Arriving here proves control of the email — that is exactly what
    // verification asks, so an unverified account gets verified for free.
    await this.userRepository.update(
      { id: userId },
      {
        passwordHash,
        emailVerified: true,
        // A reset is what someone does when they fear another person is in:
        // every session issued before it ends here.
        tokenVersion: () => '"token_version" + 1',
      },
    );
  }

  /**
   * The link proves who reads the inbox, not who opened the account: anyone
   * can sign up with somebody else's address. Marking the account verified
   * on the click alone would leave a stranger's password on it, so the
   * person clicking must also be the one holding the account - signed in to
   * it here, or able to give its password. An address owner who is neither
   * goes through the password reset, which removes the stranger.
   */
  async verifyEmail(
    token: string,
    proof: { sessionToken?: string; password?: string } = {},
  ): Promise<void> {
    const invalid = () =>
      new BadRequestException('This link is invalid or has expired');

    // Looked up first and used up last, so a mistyped password does not
    // cost the person their link.
    const userId = await this.authTokensService.peek(token, 'verify');
    const user =
      userId === null
        ? null
        : await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw invalid();
    }

    if (!this.isSessionOf(user, proof.sessionToken)) {
      if (!proof.password) {
        throw new ForbiddenException('Enter your password to verify this email');
      }
      const matches = user.passwordHash
        ? await verify(user.passwordHash, proof.password).catch(() => false)
        : false;
      if (!matches) {
        throw new ForbiddenException('Wrong password');
      }
    }

    if ((await this.authTokensService.redeem(token, 'verify')) === null) {
      throw invalid();
    }
    await this.userRepository.update({ id: userId }, { emailVerified: true });
  }

  /** Idempotent: verified accounts get an ok and no mail. */
  async resendVerification(userId: number): Promise<void> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException();
    }
    if (user.isGuest || !user.email) {
      throw new BadRequestException('This account has no email address');
    }
    if (user.emailVerified) {
      return;
    }
    this.sendVerificationTo(user.id, user.email);
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.usersService.findByEmail(dto.email);

    // Same message for "no such user" and "wrong password" so this endpoint
    // is not a user-enumeration oracle.
    const invalid = () =>
      new UnauthorizedException('Incorrect email or password');

    if (!user || !user.passwordHash) {
      // Hash anyway so a missing account is not detectably faster than a
      // wrong password. A guest row has no hash and can never be logged into.
      await hash(dto.password).catch(() => undefined);
      throw invalid();
    }

    let passwordMatches = false;
    try {
      passwordMatches = await verify(user.passwordHash, dto.password);
    } catch {
      passwordMatches = false;
    }

    if (!passwordMatches) {
      throw invalid();
    }

    return {
      user: this.toPublicUser(user),
      accessToken: this.issueToken(user),
    };
  }

  /**
   * Sign in or sign up with a verified Google profile (2026-10-03).
   *
   * Resolution order, all inside one transaction:
   *   1. an identity already linked to this Google subject -> that account;
   *   2. an account whose email matches Google's verified email -> link the
   *      identity to it. If that account had never proven its email, its
   *      password was set by someone unknown, so the password, sessions and
   *      push subscriptions are all dropped before the owner is let in;
   *   3. the guest session making the request -> upgrade that row in place,
   *      exactly as password registration does, so nothing is orphaned;
   *   4. otherwise a brand new account with no password.
   *
   * Unverified Google emails are refused outright: step 2 is only safe
   * because Google vouched for the address, and an unverified one could
   * claim somebody else's account.
   */
  async signInWithGoogle(
    profile: GoogleProfile,
    guestUserId?: number,
  ): Promise<SocialAuthResult> {
    if (!profile.emailVerified) {
      throw new UnauthorizedException(
        'Google has not verified this email address',
      );
    }
    const email = profile.email.trim().toLowerCase();
    const provider = 'google';

    return this.dataSource.transaction(async (manager) => {
      const link = (user: User) =>
        manager.save(
          manager.create(UserIdentity, {
            userId: user.id,
            provider,
            providerSubject: profile.subject,
            email,
          }),
        );
      const finish = async (
        userId: number,
        outcome: SocialOutcome,
      ): Promise<SocialAuthResult> => {
        const user = await manager.findOne(User, {
          where: { id: userId },
          relations: ['identities'],
        });
        return {
          user: this.toPublicUser(user),
          accessToken: this.issueToken(user),
          outcome,
        };
      };

      const identity = await manager.findOne(UserIdentity, {
        where: { provider, providerSubject: profile.subject },
      });
      if (identity) {
        return finish(identity.userId, 'login');
      }

      const existing = await manager.findOne(User, { where: { email } });
      if (existing) {
        await link(existing);
        if (!existing.emailVerified) {
          await manager.update(
            User,
            { id: existing.id },
            {
              emailVerified: true,
              passwordHash: null,
              tokenVersion: (existing.tokenVersion ?? 0) + 1,
            },
          );
          await manager.delete(PushSubscription, { userId: existing.id });
        }
        return finish(existing.id, 'login');
      }

      if (guestUserId !== undefined) {
        const guest = await manager.findOne(User, {
          where: { id: guestUserId, isGuest: true },
        });
        if (guest) {
          guest.email = email;
          guest.displayName = guest.displayName || profile.name || null;
          guest.isGuest = false;
          guest.emailVerified = true;
          await manager.save(guest);
          await link(guest);
          return finish(guest.id, 'guest_convert');
        }
      }

      let created: User;
      try {
        created = await manager.save(
          manager.create(User, {
            email,
            passwordHash: null,
            displayName: profile.name || null,
            isGuest: false,
            emailVerified: true,
          }),
        );
      } catch (err: any) {
        if (err?.code === '23505') {
          throw new ConflictException(
            'An account with that email already exists',
          );
        }
        throw err;
      }
      await link(created);
      return finish(created.id, 'signup');
    });
  }

  async getProfile(userId: number): Promise<PublicUser> {
    const user = await this.usersService.findByIdWithIdentities(userId);
    if (!user) {
      throw new UnauthorizedException();
    }
    return this.toPublicUser(user);
  }

  /**
   * Change password while signed in (2026-08-14). The current password is
   * required — a stolen session must not be able to lock the owner out.
   * Guests have no password to change; they set one by registering.
   *
   * Ends every other session. Returns a fresh token so the device making
   * the change stays signed in.
   */
  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string,
  ): Promise<string> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException();
    }
    const matches = await verify(user.passwordHash, currentPassword).catch(
      () => false,
    );
    if (!matches) {
      throw new UnauthorizedException('Wrong password');
    }
    user.passwordHash = await hash(newPassword);
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await this.userRepository.save(user);
    return this.issueToken(user);
  }

  /**
   * GDPR right to erasure (2026-08-14).
   *
   * Registered accounts confirm with their password — a stolen session must
   * not be enough to destroy someone's data. Guests have no password and may
   * delete freely; their rows are throwaway by design.
   *
   * Deletion is one user-row delete: visits, journeys+legs, auth tokens and
   * the share card all cascade in the database. saved_duels is token-keyed
   * with no FK (revoking a token must break bookmarks), so our own rows are
   * removed explicitly. Bookmarks OTHER users hold against this account's
   * token die naturally — the token no longer resolves.
   */
  async deleteAccount(userId: number, password?: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException();
    }
    if (user.passwordHash) {
      const passwordMatches = password
        ? await verify(user.passwordHash, password).catch(() => false)
        : false;
      if (!passwordMatches) {
        throw new UnauthorizedException('Wrong password');
      }
    }

    await this.dataSource.query('DELETE FROM saved_duels WHERE user_id = $1', [
      userId,
    ]);
    // Read before the delete: the cascade takes the rows that name the files.
    const photoFiles = await this.legPhotosService.filenamesOf(userId);
    await this.userRepository.delete(userId);
    this.legPhotosService.removeFiles(photoFiles);
    // The id only — never the email — so the log itself stays clean of
    // personal data about someone who just asked to be forgotten.
    this.logger.log(`Account ${userId} deleted at the user's request`);
  }

  /**
   * GDPR right to portability: everything the account owns, as plain JSON.
   * Shape mirrors the import format where possible so a re-import is
   * conceivable. No internal ids beyond the journey's own, no hashes.
   */
  async exportMyData(userId: number) {
    const user = await this.usersService.findByIdWithIdentities(userId);
    if (!user) {
      throw new UnauthorizedException();
    }

    const journeys = await this.dataSource.getRepository(FlightJourney).find({
      where: { userId },
      relations: ['legs', 'legs.departureAirport', 'legs.arrivalAirport'],
      order: { journeyDate: 'ASC', sortIndex: 'ASC' },
    });
    const visits = await this.dataSource.getRepository(Visit).find({
      where: { userId },
      relations: ['country'],
    });

    return {
      exportedAt: new Date().toISOString(),
      profile: {
        email: user.email,
        displayName: user.displayName,
        emailVerified: user.emailVerified,
        signInMethods: [
          ...(user.passwordHash ? ['password'] : []),
          ...(user.identities ?? []).map((identity) => identity.provider),
        ],
        createdAt: user.createdAt,
      },
      visits: visits.map((visit) => ({
        country: visit.country?.name ?? null,
        countryIso: visit.country?.isoCode2 ?? null,
        visitType: visit.visitType ?? 'trip',
        notes: visit.notes ?? null,
        createdAt: visit.createdAt,
      })),
      journeys: journeys.map((journey) => {
        const legs = [...(journey.legs ?? [])].sort(
          (a, b) => a.legOrder - b.legOrder,
        );
        return {
          date: journey.journeyDate ?? null,
          datePrecision: journey.datePrecision,
          isRoundTrip: journey.isRoundTrip,
          notes: journey.notes ?? null,
          legs: legs.map((leg) => ({
            from: leg.departureAirport?.iataCode ?? null,
            to: leg.arrivalAirport?.iataCode ?? null,
            distanceKm: Number(leg.distanceKm) || 0,
          })),
        };
      }),
    };
  }
}
