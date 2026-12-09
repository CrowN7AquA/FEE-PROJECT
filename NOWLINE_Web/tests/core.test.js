import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, checkPassword, hashToken, safeUrl, normalizeArticles, amountInPaise, matchesPayment } from '../server/core.js';
test('password hashing uses random salts and rejects wrong passwords', () => { const a = hashPassword('test-password'), b = hashPassword('test-password'); assert.notEqual(a, b); assert.equal(checkPassword('test-password', a), true); assert.equal(checkPassword('wrong', a), false); assert.equal(checkPassword('wrong', 'broken'), false); });
test('session token hashing is deterministic and not plaintext', () => { assert.equal(hashToken('abc'), hashToken('abc')); assert.notEqual(hashToken('abc'), 'abc'); assert.equal(hashToken('abc').length, 64); });
test('reject unsafe source URLs', () => { for (const u of ['javascript:alert(1)', 'file:///tmp/x', 'https://user:pass@example.com', 'not a URL'])
    assert.equal(safeUrl(u), null); assert.equal(safeUrl('https://example.org/a'), 'https://example.org/a'); });
test('deduplicate news and reject removed/malformed articles', () => { const a = { title: 'Example headline', url: 'https://example.org/a', source: { name: 'Example' }, publishedAt: '2026-01-01T10:00:00Z' }; const r = normalizeArticles([a, a, { ...a, url: 'https://example.org/b', title: '[Removed]' }, null, { title: 'bad', url: 'javascript:foo' }]); assert.equal(r.length, 1); assert.equal(r[0].source, 'Example'); assert.equal(r[0].image_url, null); });
test('normalize missing news array', () => assert.deepEqual(normalizeArticles(null), []));
test('amount validated in whole rupees, converted to paise', () => { assert.equal(amountInPaise(500), 50000); assert.equal(amountInPaise(10), 1000); assert.equal(amountInPaise(100000), 10000000); for (const n of [0, 9, 100001, 10.5, '100', null, Infinity])
    assert.throws(() => amountInPaise(n)); });
test('Cashfree successful payment must match amount, currency, capture and order', () => {
    const d = { order_id: 'nwcf_a', amount_paise: 50000 };
    const p = { payment_status: 'SUCCESS', payment_currency: 'INR', order_id: 'nwcf_a', payment_amount: 500, cf_payment_id: '12345', is_captured: true };
    assert.equal(matchesPayment(p, d), true);
    for (const change of [{ payment_status: 'PENDING' }, { payment_currency: 'USD' }, { payment_amount: 100 }, { order_id: 'nwcf_b' }, { is_captured: false }, { cf_payment_id: null }]) assert.equal(matchesPayment({ ...p, ...change }, d), false);
});
