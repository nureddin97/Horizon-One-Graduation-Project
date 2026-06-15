"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JwtService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
let JwtService = class JwtService {
    secret = process.env.JWT_SECRET ?? 'horizon-one-development-secret-change-me';
    tokenLifetimeSeconds = 8 * 60 * 60;
    sign(payload) {
        const now = Math.floor(Date.now() / 1000);
        const header = { alg: 'HS256', typ: 'JWT' };
        const fullPayload = {
            ...payload,
            iat: now,
            exp: now + this.tokenLifetimeSeconds,
        };
        const encodedHeader = this.encodeJson(header);
        const encodedPayload = this.encodeJson(fullPayload);
        const signature = this.signPart(`${encodedHeader}.${encodedPayload}`);
        return `${encodedHeader}.${encodedPayload}.${signature}`;
    }
    verify(token) {
        const [encodedHeader, encodedPayload, signature] = token.split('.');
        if (!encodedHeader || !encodedPayload || !signature) {
            throw new common_1.UnauthorizedException('Please log in to continue.');
        }
        const expectedSignature = this.signPart(`${encodedHeader}.${encodedPayload}`);
        const actualSignature = Buffer.from(signature);
        const expectedSignatureBuffer = Buffer.from(expectedSignature);
        if (actualSignature.length !== expectedSignatureBuffer.length ||
            !(0, crypto_1.timingSafeEqual)(actualSignature, expectedSignatureBuffer)) {
            throw new common_1.UnauthorizedException('Please log in to continue.');
        }
        let payload;
        try {
            payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
        }
        catch {
            throw new common_1.UnauthorizedException('Please log in to continue.');
        }
        if (!payload.sub ||
            !payload.exp ||
            payload.exp < Math.floor(Date.now() / 1000)) {
            throw new common_1.UnauthorizedException('Please log in to continue.');
        }
        return payload;
    }
    encodeJson(value) {
        return Buffer.from(JSON.stringify(value)).toString('base64url');
    }
    signPart(value) {
        return (0, crypto_1.createHmac)('sha256', this.secret).update(value).digest('base64url');
    }
};
exports.JwtService = JwtService;
exports.JwtService = JwtService = __decorate([
    (0, common_1.Injectable)()
], JwtService);
//# sourceMappingURL=jwt.service.js.map