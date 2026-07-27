import { Injectable } from '@nestjs/common';

@Injectable()
export class AuthService {
  private readonly refreshTokens = new Map<string, { userId: string; role: string; tenantId: string }>();

  async register(firstName: string, lastName: string, email: string, password: string) {
    if (!firstName || !lastName || !email || !password) {
      throw new Error('Missing registration details');
    }

    const role = email.includes('admin') ? 'admin' : 'customer';
    const tenantId = 'tenant-1';
    const userId = role === 'admin' ? 'admin-user' : 'customer-user';

    const accessToken = this.createToken({ sub: userId, role, tenantId }, '15m');
    const refreshToken = this.createToken({ sub: userId, role, tenantId, type: 'refresh' }, '7d');

    this.refreshTokens.set(refreshToken, { userId, role, tenantId });

    return {
      accessToken,
      refreshToken,
      user: { id: userId, name: `${firstName} ${lastName}`, role, tenantId, email }
    };
  }

  async login(email: string, password: string) {
    if (!email || !password) {
      throw new Error('Invalid credentials');
    }

    const role = email.includes('admin') ? 'admin' : 'customer';
    const tenantId = 'tenant-1';
    const userId = role === 'admin' ? 'admin-user' : 'customer-user';

    const accessToken = this.createToken({ sub: userId, role, tenantId }, '15m');
    const refreshToken = this.createToken({ sub: userId, role, tenantId, type: 'refresh' }, '7d');

    this.refreshTokens.set(refreshToken, { userId, role, tenantId });

    return {
      accessToken,
      refreshToken,
      user: { id: userId, name: role === 'admin' ? 'Admin User' : 'Customer User', role, tenantId, email }
    };
  }

  async refreshToken(refreshToken: string) {
    const stored = this.refreshTokens.get(refreshToken);
    if (!stored) {
      throw new Error('Invalid refresh token');
    }

    const accessToken = this.createToken({ sub: stored.userId, role: stored.role, tenantId: stored.tenantId }, '15m');
    return { accessToken };
  }

  private createToken(payload: Record<string, unknown>, expiresIn: string) {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + this.toSeconds(expiresIn) })).toString('base64url');
    return `${header}.${body}.signature`;
  }

  private toSeconds(value: string) {
    if (value.endsWith('m')) return parseInt(value, 10) * 60;
    if (value.endsWith('h')) return parseInt(value, 10) * 3600;
    if (value.endsWith('d')) return parseInt(value, 10) * 86400;
    return 900;
  }
}
