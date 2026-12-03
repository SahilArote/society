const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const jwt = require(path.resolve(__dirname, '../node_modules/jsonwebtoken'));

const JWT_SECRET = process.env.JWT_SECRET || 'greengate_secret_jwt_key_2026_super_secure';

const mysqlMod = require(path.resolve(__dirname, '../dist/database/mysql.js'));
const authMw = require(path.resolve(__dirname, '../dist/middleware/auth.js'));
const dbMod = require(path.resolve(__dirname, '../dist/database/db.js'));
const residentRouter = require(path.resolve(__dirname, '../dist/routes/resident.js')).default;
const authRouter = require(path.resolve(__dirname, '../dist/routes/auth.js')).default;

function getRouteStack(router, method, routePath) {
  const layer = router.stack.find(
    (l) => l.route && l.route.path === routePath && l.route.methods[method.toLowerCase()]
  );
  assert(layer, `Route ${method.toUpperCase()} ${routePath} not found`);
  return layer.route.stack.map((s) => s.handle);
}

async function runMiddlewareChain(handlers, req) {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };

  let idx = 0;
  async function next() {
    if (idx >= handlers.length) return;
    const fn = handlers[idx++];
    let nextCalled = false;
    await fn(req, res, () => {
      nextCalled = true;
    });
    if (nextCalled) {
      await next();
    }
  }
  await next();
  return res;
}

function createStatefulMockPool(initialUsers = {}) {
  const users = { ...initialUsers };
  const executedSql = [];
  let failOnQuerySubstr = null;

  const conn = {
    rolledBack: false,
    committed: false,
    released: false,
    async beginTransaction() {
      this.rolledBack = false;
      this.committed = false;
    },
    async query(sql, params = []) {
      executedSql.push({ sql, params });
      if (failOnQuerySubstr && sql.includes(failOnQuerySubstr)) {
        throw new Error(`Simulated DB error at ${failOnQuerySubstr}`);
      }
      if (sql.includes('FROM users WHERE id = ? LIMIT 1 FOR UPDATE')) {
        const u = users[params[0]];
        return [u ? [u] : []];
      }
      if (sql.includes('FROM lost_found_items WHERE author_id = ?')) {
        return [[{ image_url: null }]];
      }
      if (sql.includes('FROM event_registrations WHERE user_id = ?')) {
        return [[{ event_id: 'evt_1', guest_count: 2 }]];
      }
      if (sql.startsWith('DELETE FROM users WHERE id = ?')) {
        const existed = Boolean(users[params[0]]);
        delete users[params[0]];
        return [{ affectedRows: existed ? 1 : 0 }];
      }
      return [{ affectedRows: 1 }];
    },
    async commit() {
      this.committed = true;
    },
    async rollback() {
      this.rolledBack = true;
    },
    release() {
      this.released = true;
    },
  };

  return {
    users,
    executedSql,
    conn,
    setFailOn(substr) {
      failOnQuerySubstr = substr;
    },
    async getConnection() {
      return conn;
    },
    async query(sql, params = []) {
      executedSql.push({ sql, params });
      if (sql.includes('FROM users WHERE id = ? LIMIT 1')) {
        const u = users[params[0]];
        return [u ? [u] : []];
      }
      if (sql.startsWith('UPDATE users SET token_valid_after')) {
        const u = users[params[0]];
        if (u) u.token_valid_after = new Date(Date.now() + 1000).toISOString();
        return [{ affectedRows: u ? 1 : 0 }];
      }
      return [{ affectedRows: 1 }];
    },
  };
}

test('Auth middleware rejects legacy mock bypasses, unsigned/forged tokens, and expired tokens with 401', async () => {
  authMw.clearRevokedTokensCache();
  const pool = createStatefulMockPool({
    res_1: { id: 'res_1', name: 'A', mobile: '9876543210', role: 'RESIDENT', society_id: 'soc_1', status: 'ACTIVE', deleted_at: null },
  });
  mysqlMod.getMysqlPool = async () => pool;

  const badTokens = [
    null,
    'backup_admin_token_default',
    'admin_mock_jwt_token_2026',
    'gg_fake_token',
    'some_admin_substring',
    jwt.sign({ id: 'res_1', role: 'RESIDENT', societyId: 'soc_1' }, 'wrong_secret'),
    jwt.sign({ id: 'res_1', role: 'RESIDENT', societyId: 'soc_1', exp: Math.floor(Date.now() / 1000) - 60 }, JWT_SECRET),
  ];

  for (const tok of badTokens) {
    const req = { headers: tok ? { authorization: `Bearer ${tok}` } : {}, query: {} };
    const res = await runMiddlewareChain([authMw.authenticateToken], req);
    assert.strictEqual(res.statusCode, 401, `Token ${tok} should be rejected with 401`);
  }
});

test('DELETE /api/resident/account deletes only authenticated resident, anonymizes maintenance financial ledger, and revokes old JWTs', async () => {
  authMw.clearRevokedTokensCache();
  const pool = createStatefulMockPool({
    res_owner: {
      id: 'res_owner',
      name: 'Test Resident',
      mobile: '9876500001',
      role: 'RESIDENT',
      society_id: 'soc_1',
      status: 'ACTIVE',
      deleted_at: null,
      token_valid_after: null,
    },
    res_other: {
      id: 'res_other',
      name: 'Other Resident',
      mobile: '9876500002',
      role: 'RESIDENT',
      society_id: 'soc_1',
      status: 'ACTIVE',
      deleted_at: null,
      token_valid_after: null,
    },
  });
  mysqlMod.getMysqlPool = async () => pool;

  const ownerToken = authMw.generateToken({
    id: 'res_owner',
    name: 'Test Resident',
    mobile: '9876500001',
    role: 'RESIDENT',
    societyId: 'soc_1',
  });

  const deleteStack = getRouteStack(residentRouter, 'DELETE', '/account');

  // 1. Reject invalid confirmation text
  const badConfirmRes = await runMiddlewareChain(deleteStack, {
    headers: { authorization: `Bearer ${ownerToken}` },
    query: {},
    body: { confirmation: 'WRONG' },
  });
  assert.strictEqual(badConfirmRes.statusCode, 400);
  assert(pool.users.res_owner, 'Owner must remain after rejected confirmation');

  // 2. Client passing someone else's userId must still delete ONLY owner (and never touch res_other)
  const delRes = await runMiddlewareChain(deleteStack, {
    headers: { authorization: `Bearer ${ownerToken}` },
    query: {},
    body: { confirmation: 'DELETE', userId: 'res_other', residentId: 'res_other' },
  });
  assert.strictEqual(delRes.statusCode, 200);
  assert.strictEqual(delRes.body.success, true);
  assert.strictEqual(pool.users.res_owner, undefined, 'Authenticated owner deleted from users');
  assert(pool.users.res_other, 'Other resident must NOT be affected by spoofed body IDs');

  // Financial ledger anonymized rather than cascade-deleted
  assert(
    pool.executedSql.some((q) => q.sql.includes('UPDATE maintenance_invoices SET resident_id = NULL WHERE resident_id = ?') && q.params[0] === 'res_owner'),
    'maintenance_invoices detached cleanly'
  );
  assert(
    pool.executedSql.some((q) => q.sql.includes('UPDATE maintenance_payments SET resident_id = NULL WHERE resident_id = ?') && q.params[0] === 'res_owner'),
    'maintenance_payments anonymized instead of deleted'
  );
  assert(
    pool.executedSql.some((q) => q.sql.includes('DELETE FROM fcm_tokens WHERE user_id = ?') && q.params[0] === 'res_owner'),
    'fcm_tokens purged'
  );
  assert(
    pool.executedSql.some((q) => q.sql.includes('DELETE FROM resident_registrations WHERE mobile = ?') && q.params[0] === '9876500001'),
    'resident_registrations cleaned for clean future re-registration'
  );
  assert.strictEqual(pool.conn.committed, true);
  assert.strictEqual(pool.conn.released, true);

  // 3. Reusing the deleted account's old JWT fails immediately (401 SESSION_REVOKED), including repeated DELETE
  const replayRes = await runMiddlewareChain(deleteStack, {
    headers: { authorization: `Bearer ${ownerToken}` },
    query: {},
    body: { confirmation: 'DELETE' },
  });
  assert.strictEqual(replayRes.statusCode, 401);
});

test('DELETE /api/auth/account alias enforces RESIDENT role and rolls back cleanly on DB error', async () => {
  authMw.clearRevokedTokensCache();
  const pool = createStatefulMockPool({
    admin_1: {
      id: 'admin_1',
      name: 'Society Admin',
      mobile: '9999988888',
      role: 'ADMIN',
      society_id: 'soc_1',
      status: 'ACTIVE',
      deleted_at: null,
    },
    res_2: {
      id: 'res_2',
      name: 'Resident Two',
      mobile: '9876500099',
      role: 'RESIDENT',
      society_id: 'soc_1',
      status: 'ACTIVE',
      deleted_at: null,
    },
  });
  mysqlMod.getMysqlPool = async () => pool;

  const authDeleteStack = getRouteStack(authRouter, 'DELETE', '/account');

  // Admin blocked by role guard
  const adminToken = authMw.generateToken({
    id: 'admin_1',
    name: 'Society Admin',
    mobile: '9999988888',
    role: 'ADMIN',
    societyId: 'soc_1',
  });
  const adminRes = await runMiddlewareChain(authDeleteStack, {
    headers: { authorization: `Bearer ${adminToken}` },
    query: {},
    body: { confirmation: 'DELETE' },
  });
  assert.strictEqual(adminRes.statusCode, 403);

  // DB failure rolls back and leaves user intact & session unrevoked
  pool.setFailOn('DELETE FROM users');
  const resToken = authMw.generateToken({
    id: 'res_2',
    name: 'Resident Two',
    mobile: '9876500099',
    role: 'RESIDENT',
    societyId: 'soc_1',
  });
  const failRes = await runMiddlewareChain(authDeleteStack, {
    headers: { authorization: `Bearer ${resToken}` },
    query: {},
    body: { confirmation: 'DELETE' },
  });
  assert.strictEqual(failRes.statusCode, 500);
  assert.strictEqual(pool.conn.rolledBack, true);
  assert(pool.users.res_2, 'User must remain after failed DB transaction');
});

test('POST /api/auth/logout invalidates active token immediately', async () => {
  authMw.clearRevokedTokensCache();
  const pool = createStatefulMockPool({
    res_3: {
      id: 'res_3',
      name: 'Logout Resident',
      mobile: '9876511122',
      role: 'RESIDENT',
      society_id: 'soc_1',
      status: 'ACTIVE',
      deleted_at: null,
      token_valid_after: null,
    },
  });
  mysqlMod.getMysqlPool = async () => pool;

  const token = authMw.generateToken({
    id: 'res_3',
    name: 'Logout Resident',
    mobile: '9876511122',
    role: 'RESIDENT',
    societyId: 'soc_1',
  });

  const logoutStack = getRouteStack(authRouter, 'POST', '/logout');
  const logoutRes = await runMiddlewareChain(logoutStack, {
    headers: { authorization: `Bearer ${token}` },
    query: {},
    body: {},
  });
  assert.strictEqual(logoutRes.statusCode, 200);

  const meRes = await runMiddlewareChain([authMw.authenticateToken], {
    headers: { authorization: `Bearer ${token}` },
    query: {},
  });
  assert.strictEqual(meRes.statusCode, 401);
});
