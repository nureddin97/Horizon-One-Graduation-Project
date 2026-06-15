import { Injectable } from '@nestjs/common';
import { pbkdf2, randomBytes, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

const pbkdf2Async = promisify(pbkdf2);
const ITERATIONS = 120000;
const KEY_LENGTH = 64;
const DIGEST = 'sha512';

@Injectable()
export class PasswordService {
  async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('base64url');
    const hash = await pbkdf2Async(
      password,
      salt,
      ITERATIONS,
      KEY_LENGTH,
      DIGEST,
    );

    return `pbkdf2$${ITERATIONS}$${salt}$${hash.toString('base64url')}`;
  }

  async verifyPassword(
    password: string,
    storedHash: string | null | undefined,
  ): Promise<boolean> {
    if (!storedHash) {
      return false;
    }

    const [scheme, iterationsValue, salt, hashValue] = storedHash.split('$');
    const iterations = Number(iterationsValue);

    if (
      scheme !== 'pbkdf2' ||
      !Number.isInteger(iterations) ||
      iterations < 1 ||
      !salt ||
      !hashValue
    ) {
      return false;
    }

    const expectedHash = Buffer.from(hashValue, 'base64url');
    const actualHash = await pbkdf2Async(
      password,
      salt,
      iterations,
      expectedHash.length,
      DIGEST,
    );

    if (actualHash.length !== expectedHash.length) {
      return false;
    }

    return timingSafeEqual(actualHash, expectedHash);
  }
}
