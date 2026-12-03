import assert from 'assert';
import express from 'express';
import http from 'http';
import jwt from 'jsonwebtoken';
import * as mysqlMod from './database/mysql';
import authRoutes from './routes/auth';
import visitorRequestRoutes from './routes/visitorRequests';
import inviteRoutes from './routes/invites';
import serviceRoutes from './routes/services';
import communityRoutes from './routes/community';
import maintenanceRoutes from './routes/maintenance';
import notificationRoutes from './routes/notifications';
import residentRoutes from './routes/resident';
import { clearRevokedTokensCache, generateToken } from './middleware/auth';

async function requestJson(
  baseUrl: string,
  method: string,
  path: string,
  token?: string,
  body?: any
): Promise<{ status: number; json: any }> {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

function createRegressionMockPool() {
  const revokedBeforeMap = new Map<string, Date>();
  const users: Record<string, any> = {
    res_demo: {
      id: 'res_demo',
      name: 'Apple Review Demo',
      mobile: '9999911111',
      email: 'appreview@nexgate.co.in',
      role: 'RESIDENT',
      society_id: 'soc_alpha',
      status: 'ACTIVE',
      deleted_at: null,
      token_valid_after: null,
    },
    res_beta: {
      id: 'res_beta',
      name: 'Beta Resident',
      mobile: '9111122222',
      email: 'beta@nexgate.co.in',
      role: 'RESIDENT',
      society_id: 'soc_beta',
      status: 'ACTIVE',
      deleted_at: null,
      token_valid_after: null,
    },
    grd_beta: {
      id: 'grd_beta',
      name: 'Beta Guard',
      mobile: '9800099999',
      role: 'GUARD',
      society_id: 'soc_beta',
      status: 'ACTIVE',
      deleted_at: null,
      token_valid_after: null,
    },
  };

  const societies = [
    {
      id: 'soc_alpha',
      name: 'Alpha Residency',
      city: 'Pune',
      state: 'Maharashtra',
      status: 'ACTIVE',
      subscription_status: 'ACTIVE',
      subscription_expires_at: '2099-12-31 23:59:59',
      created_at: '2026-01-01 00:00:00',
    },
    {
      id: 'soc_beta',
      name: 'Beta Towers',
      city: 'Mumbai',
      state: 'Maharashtra',
      status: 'ACTIVE',
      subscription_status: 'ACTIVE',
      subscription_expires_at: '2099-12-31 23:59:59',
      created_at: '2026-02-01 00:00:00',
    },
  ];

  const flats = [
    { id: 'flat_a101', society_id: 'soc_alpha', flat_number: 'A-101', wing: 'A', floor: 1, resident_id: 'res_demo', res_name: 'Apple Review Demo', res_mobile: '9999911111' },
    { id: 'flat_b201', society_id: 'soc_beta', flat_number: 'B-201', wing: 'B', floor: 2, resident_id: null, res_name: null, res_mobile: null },
  ];

  const pool: any = {
    async query(sql: string, params: any[] = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();

      if (normalized.startsWith('SELECT id, name, mobile, email, role, society_id, status, deleted_at, token_valid_after FROM users WHERE id = ?')) {
        const u = users[params[0]];
        if (!u) return [[]];
        return [[{ ...u, token_valid_after: revokedBeforeMap.get(u.id) ?? u.token_valid_after }]];
      }
      if (normalized.includes('FROM societies WHERE UPPER(COALESCE(status')) {
        return [societies];
      }
      if (normalized.startsWith('SELECT * FROM societies WHERE id = ?')) {
        const s = societies.find(x => x.id === params[0]);
        return [s ? [s] : []];
      }
      if (normalized.includes('FROM flats f') && normalized.includes('WHERE f.society_id = ?')) {
        return [flats.filter(f => f.society_id === params[0])];
      }
      if (normalized.startsWith('SELECT * FROM flats WHERE society_id = ?')) {
        return [flats.filter(f => f.society_id === params[0])];
      }
      if (normalized.startsWith('SELECT f.*, s.name as society_name')) {
        const f = flats.find(x => x.resident_id === params[0]);
        return [f ? [{ ...f, society_name: 'Alpha Residency' }] : []];
      }
      if (normalized.startsWith('SELECT * FROM users WHERE mobile = ?')) {
        const found = Object.values(users).find(u => u.mobile === params[0]);
        return [found ? [found] : []];
      }
      if (normalized.includes('FROM users u') && normalized.includes('WHERE u.mobile = ?')) {
        const found = Object.values(users).find(u => u.mobile === params[0]);
        return [found ? [found] : []];
      }
      if (normalized.startsWith('SELECT * FROM users WHERE id = ?')) {
        const found = users[params[0]];
        return [found ? [found] : []];
      }
      if (normalized.startsWith('UPDATE users SET token_valid_after = NOW()')) {
        revokedBeforeMap.set(params[0], new Date(Date.now() + 2000));
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('SELECT * FROM visitor_invites')) {
        return [[]];
      }
      if (normalized.startsWith('SELECT * FROM notifications')) {
        return [[]];
      }
      return [[]];
    },
    async getConnection() {
      return {
        query: pool.query.bind(pool),
        beginTransaction: async () => {},
        commit: async () => {},
        rollback: async () => {},
        release: () => {},
      };
    },
  };
  return pool;
}

async function runTests() {
  clearRevokedTokensCache();
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  const origGetPool = (mysqlMod as any).getMysqlPool;
  (mysqlMod as any).getMysqlPool = async () => createRegressionMockPool();

  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/resident', residentRoutes);
  app.use('/api/visitor-requests', visitorRequestRoutes);
  app.use('/api/invites', inviteRoutes);
  app.use('/api/services', serviceRoutes);
  app.use('/api/community', communityRoutes);
  app.use('/api/resident/maintenance', maintenanceRoutes);
  app.use('/api/notifications', notificationRoutes);

  const server = await new Promise<http.Server>(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    // 1. Societies & scoped registration flats
    const socRes = await requestJson(baseUrl, 'GET', '/auth/registration/societies');
    assert.strictEqual(socRes.status, 200);
    assert.strictEqual(socRes.json.data.length, 2);
    assert.strictEqual(socRes.json.data[1].id, 'soc_beta');

    const betaFlats = await requestJson(baseUrl, 'GET', '/auth/registration/flats?societyId=soc_beta');
    assert.strictEqual(betaFlats.status, 200);
    assert.ok(betaFlats.json.data.flats.some((f: any) => f.flatNumber === 'B-201'));
    assert.strictEqual(betaFlats.json.data.flats.some((f: any) => f.flatNumber === 'A-101'), false);

    // 2. Demo OTP flow & production secrecy check
    const otpReq = await requestJson(baseUrl, 'POST', '/auth/resident/send-otp', undefined, {
      mobile: '9999911111',
    });
    assert.strictEqual(otpReq.status, 200);
    assert.strictEqual(otpReq.json.otpTest, undefined);
    assert.strictEqual(otpReq.json.devOtpHint, undefined);

    const verifyRes = await requestJson(baseUrl, 'POST', '/auth/resident/verify-otp', undefined, {
      mobile: '9999911111',
      otp: '123456',
    });
    assert.strictEqual(verifyRes.status, 200);
    const demoToken = verifyRes.json.token;
    assert.ok(demoToken);

    // 3. Society isolation on visitor-requests directory (Guard of soc_beta NEVER sees soc_alpha flats)
    const guardBetaToken = generateToken({
      id: 'grd_beta',
      name: 'Beta Guard',
      mobile: '9800099999',
      role: 'GUARD',
      societyId: 'soc_beta',
    });
    const betaDir = await requestJson(baseUrl, 'GET', '/visitor-requests/directory', guardBetaToken);
    assert.strictEqual(betaDir.status, 200);
    const dirJson = JSON.stringify(betaDir.json);
    assert.ok(dirJson.includes('B-201'));
    assert.strictEqual(dirJson.includes('A-101'), false);

    // 4. Resident authenticated feature reads
    const [meRes, invRes, notifRes] = await Promise.all([
      requestJson(baseUrl, 'GET', '/auth/me', demoToken),
      requestJson(baseUrl, 'GET', '/invites/resident', demoToken),
      requestJson(baseUrl, 'GET', '/notifications', demoToken),
    ]);
    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(invRes.status, 200);
    assert.strictEqual(notifRes.status, 200);

    // 5. Server logout immediately revokes token
    const logoutRes = await requestJson(baseUrl, 'POST', '/auth/logout', demoToken);
    assert.strictEqual(logoutRes.status, 200);

    const afterLogoutMe = await requestJson(baseUrl, 'GET', '/auth/me', demoToken);
    assert.strictEqual(afterLogoutMe.status, 401);
    assert.strictEqual(afterLogoutMe.json.error.code, 'SESSION_REVOKED');

    console.log('PHASE4_BACKEND_REGRESSION_TESTS_PASSED');
  } finally {
    process.env.NODE_ENV = prevEnv;
    (mysqlMod as any).getMysqlPool = origGetPool;
    server.close();
  }
}

runTests().catch(err => {
  console.error('PHASE 4 REGRESSION TEST FAILURE:', err);
  process.exit(1);
});
