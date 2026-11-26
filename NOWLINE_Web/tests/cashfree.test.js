import test from 'node:test';
import assert from 'node:assert/strict';
import { cashfree, donationService, paymentConfig } from '../server/payments.js';
process.env.CASHFREE_APP_ID = 'mock-app';
process.env.CASHFREE_SECRET_KEY = 'mock-secret';
const user = { user_id: 7 };
const orderId = 'nwcf_' + 'a'.repeat(32);
const donation = { donation_id: 3, user_id: 7, order_id: orderId, mode: 'test', status: 'pending', amount_paise: 50000 };
const order = { order_id: orderId, order_currency: 'INR', order_amount: 500, order_status: 'PAID' };
const payment = { order_id: orderId, payment_currency: 'INR', payment_amount: 500, payment_status: 'SUCCESS', is_captured: true, cf_payment_id: '12345' };
test('sandbox only and credentials never returned', () => { const c = paymentConfig(); assert.equal(c.enabled, true); assert.equal(c.mode, 'test'); assert.equal(c.key, undefined); assert.equal(JSON.stringify(c).includes('mock-secret'), false); });
test('Cashfree HTTP request uses sandbox and server headers; errors redact keys', async () => {
    await cashfree('orders', 'POST', { order_amount: 500 }, async (url, opts) => { assert.equal(url, 'https://sandbox.cashfree.com/pg/orders'); assert.equal(opts.headers['x-api-version'], '2025-01-01'); assert.equal(opts.headers['x-client-secret'], 'mock-secret'); assert.equal(JSON.parse(opts.body).order_amount, 500); return { ok: true, json: async () => ({}) }; });
    await assert.rejects(cashfree('orders', 'GET', undefined, async () => ({ ok: false, status: 401, json: async () => ({ message: 'mock-secret' }) })), e => e.status === 502 && !e.message.includes('mock-secret'));
});
test('create stores order and correct paise before issuing session', async () => {
    let saved;
    const service = donationService(async (sql, params) => { assert.match(sql, /INSERT INTO donations/); saved = params; return { insertId: 3 }; }, async (path, method, data) => { assert.equal(path, 'orders'); assert.equal(method, 'POST'); assert.equal(data.order_amount, 500); assert.equal(data.order_currency, 'INR'); assert.equal(data.order_id, saved[5]); assert.equal(saved[2], 50000); assert.match(data.order_meta.return_url, /donation=3/); return { order_id: data.order_id, payment_session_id: 'session_mock' }; });
    const result = await service.createDonation(user, { amount: 500, method: 'checkout' });
    assert.equal(result.paymentSessionId, 'session_mock'); assert.equal(result.amount, 50000);
    await assert.rejects(service.createDonation(user, { amount: 1, method: 'checkout' }), { status: 400 });
    await assert.rejects(service.createDonation(user, { amount: 500, method: 'qr' }), { status: 400 });
});
test('server verification records only matching payment; repeat is idempotent', async () => {
    const record = { ...donation }; let writes = 0;
    const service = donationService(async (sql, params) => { if (sql.startsWith('SELECT')) { assert.deepEqual(params, [3, 7]); return [record]; } writes++; assert.equal(params[0], 'cf_12345'); record.status = 'paid'; return { affectedRows: 1 }; }, async path => path.endsWith('/payments') ? [payment] : order);
    assert.equal((await service.checkDonation(user, 3)).status, 'paid'); assert.equal((await service.checkDonation(user, 3)).status, 'paid'); assert.equal(writes, 1);
});
test('unpaid, mismatched and cross-user/legacy records cannot become paid', async () => {
    for (const [o, p] of [[{ ...order, order_status: 'ACTIVE' }, payment], [order, { ...payment, payment_amount: 1 }], [order, { ...payment, payment_status: 'FAILED' }]]) {
        const service = donationService(async sql => { assert.match(sql, /^SELECT/); return [donation]; }, async path => path.endsWith('/payments') ? [p] : o);
        assert.equal((await service.checkDonation(user, 3)).status, 'pending');
    }
    const wrongOrder = donationService(async () => [donation], async () => ({ ...order, order_amount: 1 })); await assert.rejects(wrongOrder.checkDonation(user, 3), { status: 502 });
    await assert.rejects(donationService(async () => [], async () => assert.fail()).checkDonation(user, 3), { status: 404 });
    await assert.rejects(donationService(async () => [{ ...donation, order_id: 'order_old' }], async () => assert.fail()).checkDonation(user, 3), { status: 409 });
});
