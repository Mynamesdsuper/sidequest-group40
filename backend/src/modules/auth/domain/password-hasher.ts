import bcrypt from 'bcryptjs';

/**
 * How passwords are turned into a hash and checked (A-02). An interface, so the services depend on the
 * abstraction and receive the implementation from outside: Strategy + Dependency Injection. Tests can pass a
 * cheaper implementation, and the algorithm could change without touching the services.
 */
export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  verify(plain: string, hash: string): Promise<boolean>;
}

/** Default cost factor: 2^10 bcrypt rounds, about 50-100 ms per hash on a laptop. */
export const BCRYPT_COST = 10;

/**
 * bcrypt implementation. bcrypt is slow on purpose and adds a random salt to every hash, so two users with
 * the same password get different hashes and a stolen database is very expensive to brute-force.
 */
export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly cost: number = BCRYPT_COST) {}

  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.cost);
  }

  /** Never compare hashes with ===: bcrypt.compare re-hashes `plain` with the salt stored inside `hash`. */
  verify(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
