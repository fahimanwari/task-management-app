const test = require('node:test');
const assert = require('node:assert');

const { isSuperAdminUser, SUPER_ADMIN_USERNAME } = require('../src/utils/superAdmin');

test('SUPER_ADMIN_USERNAME defaults to su-admin', () => {
  assert.strictEqual(SUPER_ADMIN_USERNAME, process.env.SUPER_ADMIN_USERNAME || 'su-admin');
});

test('recognizes the super admin by username', () => {
  assert.strictEqual(isSuperAdminUser({ username: SUPER_ADMIN_USERNAME }), true);
});

test('recognizes the super admin by JWT role', () => {
  assert.strictEqual(isSuperAdminUser({ username: 'someone', role: 'super_admin' }), true);
});

test('rejects regular users', () => {
  assert.strictEqual(isSuperAdminUser({ username: 'alice', role: null }), false);
  assert.strictEqual(isSuperAdminUser({ username: 'su-admin2' }), false);
});

test('rejects missing user', () => {
  assert.strictEqual(isSuperAdminUser(null), false);
  assert.strictEqual(isSuperAdminUser(undefined), false);
  assert.strictEqual(isSuperAdminUser({}), false);
});
