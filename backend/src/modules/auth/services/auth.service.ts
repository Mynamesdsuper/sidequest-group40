import { UnauthorizedError, ValidationError } from '../../../shared/errors';
import type { Viewer } from '../../../shared/ports';
import type { AuthCredentials, AuthUser, NewAccount } from '../../users';
import type { PasswordHasher } from '../domain/password-hasher';
import { PasswordPolicy } from '../domain/password-policy';
import type { TokenService } from '../domain/token-service';
import { toSessionUserDto, type LoginBody, type RegisterBody, type SessionDto } from '../dto/auth.dto';

/** What AuthService needs from the `users` module: given from outside (Dependency Injection), see index.ts. */
export interface AccountStore {
  createAccount(input: NewAccount): Promise<AuthUser>;
  findAuthByEmail(email: string): Promise<AuthCredentials | null>;
  incrementTokenVersion(id: string): Promise<void>;
}

/**
 * Register and login (R01, A-02). The rules live here, in the service, not in the routes: the routes only
 * validate the shape of the request.
 */
export class AuthService {
  /**
   * Hash compared when the email does not exist, so that "unknown email" takes as long as "wrong password":
   * the response time does not reveal which emails are registered.
   */
  private dummyHash: Promise<string> | undefined;

  constructor(
    private readonly accounts: AccountStore,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly nicknamePattern: RegExp,
    private readonly policy: PasswordPolicy = new PasswordPolicy(),
  ) {}

  async register(input: RegisterBody): Promise<SessionDto> {
    const fields: Record<string, string> = {};
    const passwordProblems = this.policy.check(input.password);
    if (passwordProblems.length) fields['body.password'] = passwordProblems.join('; ');
    if (!this.nicknamePattern.test(input.nickname)) {
      fields['body.nickname'] = 'may contain only letters, digits and underscores';
    }
    if (Object.keys(fields).length) throw new ValidationError('The request is not valid', { fields });

    // Always a USER: the role is never taken from the request.
    const user = await this.accounts.createAccount({
      email: input.email,
      nickname: input.nickname,
      passwordHash: await this.hasher.hash(input.password),
    });
    return this.session(user, 0);
  }

  /**
   * Wrong email, wrong password and suspended account all give the same 401 INVALID_CREDENTIALS
   * (module-contracts.md): an attacker cannot use login to find out which accounts exist.
   */
  async login(input: LoginBody): Promise<SessionDto> {
    const account = await this.accounts.findAuthByEmail(input.email);
    const hashToCheck = account?.passwordHash ?? (await this.getDummyHash());
    const passwordOk = await this.hasher.verify(input.password, hashToCheck);
    if (!account || !passwordOk || account.status !== 'ACTIVE') {
      throw new UnauthorizedError('Email or password is not correct', 'INVALID_CREDENTIALS');
    }
    return this.session(account, account.tokenVersion);
  }

  /**
   * Real server-side logout (A-02): tokenVersion + 1, so this token AND every other token of the user (other
   * browsers, other devices) stop working. The user id comes from the Viewer, never from the request body.
   */
  async logout(viewer: Viewer): Promise<void> {
    await this.accounts.incrementTokenVersion(viewer.id);
  }

  private session(user: AuthUser, tokenVersion: number): SessionDto {
    const token = this.tokens.issue({ id: user.id, role: user.role, tokenVersion });
    return { user: toSessionUserDto(user), token };
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.hasher.hash('dummy-password-for-timing');
    return this.dummyHash;
  }
}
