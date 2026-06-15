"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PasswordService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const util_1 = require("util");
const pbkdf2Async = (0, util_1.promisify)(crypto_1.pbkdf2);
const ITERATIONS = 120000;
const KEY_LENGTH = 64;
const DIGEST = 'sha512';
let PasswordService = class PasswordService {
    async hashPassword(password) {
        const salt = (0, crypto_1.randomBytes)(16).toString('base64url');
        const hash = await pbkdf2Async(password, salt, ITERATIONS, KEY_LENGTH, DIGEST);
        return `pbkdf2$${ITERATIONS}$${salt}$${hash.toString('base64url')}`;
    }
    async verifyPassword(password, storedHash) {
        if (!storedHash) {
            return false;
        }
        const [scheme, iterationsValue, salt, hashValue] = storedHash.split('$');
        const iterations = Number(iterationsValue);
        if (scheme !== 'pbkdf2' ||
            !Number.isInteger(iterations) ||
            iterations < 1 ||
            !salt ||
            !hashValue) {
            return false;
        }
        const expectedHash = Buffer.from(hashValue, 'base64url');
        const actualHash = await pbkdf2Async(password, salt, iterations, expectedHash.length, DIGEST);
        if (actualHash.length !== expectedHash.length) {
            return false;
        }
        return (0, crypto_1.timingSafeEqual)(actualHash, expectedHash);
    }
};
exports.PasswordService = PasswordService;
exports.PasswordService = PasswordService = __decorate([
    (0, common_1.Injectable)()
], PasswordService);
//# sourceMappingURL=password.service.js.map