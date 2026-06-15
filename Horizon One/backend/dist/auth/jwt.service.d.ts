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
export declare class JwtService {
    private readonly secret;
    private readonly tokenLifetimeSeconds;
    sign(payload: Omit<JwtPayload, 'iat' | 'exp'>): string;
    verify(token: string): JwtPayload;
    private encodeJson;
    private signPart;
}
