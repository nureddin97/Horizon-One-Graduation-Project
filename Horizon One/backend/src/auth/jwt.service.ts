import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';

export type JwtPayload = {
  sub: number;
  email: string;
  name: string;
  role: string;
  isOwner?: boolean;
  companyId: number;
  iat: number;
  exp: number;
};

@Injectable()
export class JwtService {
  private readonly secret =
    process.env.JWT_SECRET ?? 'horizon-one-development-secret-change-me';
  private readonly tokenLifetimeSeconds = 8 * 60 * 60;

  sign(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
    const now = Math.floor(Date.now() / 1000);
    const header = { alg: 'HS256', typ: 'JWT' };
    const fullPayload: JwtPayload = {
      ...payload,
      iat: now,
      exp: now + this.tokenLifetimeSeconds,
    };
    const encodedHeader = this.encodeJson(header);
    const encodedPayload = this.encodeJson(fullPayload);
    const signature = this.signPart(`${encodedHeader}.${encodedPayload}`);

    return `${encodedHeader}.${encodedPayload}.${signature}`;
  }

  verify(token: string): JwtPayload {
    const [encodedHeader, encodedPayload, signature] = token.split('.');

    if (!encodedHeader || !encodedPayload || !signature) {
      throw new UnauthorizedException('Please log in to continue.');
    }

    const expectedSignature = this.signPart(
      `${encodedHeader}.${encodedPayload}`,
    );
    const actualSignature = Buffer.from(signature);
    const expectedSignatureBuffer = Buffer.from(expectedSignature);

    if (
      actualSignature.length !== expectedSignatureBuffer.length ||
      !timingSafeEqual(actualSignature, expectedSignatureBuffer)
    ) {
      throw new UnauthorizedException('Please log in to continue.');
    }

    let payload: JwtPayload;

    try {
      payload = JSON.parse(
        Buffer.from(encodedPayload, 'base64url').toString('utf8'),
      ) as JwtPayload;
    } catch {
      throw new UnauthorizedException('Please log in to continue.');
    }

    if (
      !payload.sub ||
      !payload.exp ||
      payload.exp < Math.floor(Date.now() / 1000)
    ) {
      throw new UnauthorizedException('Please log in to continue.');
    }

    return payload;
  }

  private encodeJson(value: unknown): string {
    return Buffer.from(JSON.stringify(value)).toString('base64url');
  }

  private signPart(value: string): string {
    return createHmac('sha256', this.secret).update(value).digest('base64url');
  }
}
