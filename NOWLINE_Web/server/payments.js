import { randomUUID } from 'node:crypto';
import { rows } from './db.js';
import { amountInPaise, matchesPayment, safeUrl } from './core.js';

// Coursework deliberately uses only the sandbox endpoint: no real money moves.
export function paymentConfig() {
    const enabled = !!(process.env.CASHFREE_APP_ID?.trim() && process.env.CASHFREE_SECRET_KEY?.trim());
    return { enabled, mode: 'test', partner: (process.env.RELIEF_PARTNER_NAME || '').trim(), partnerUrl: safeUrl(process.env.RELIEF_PARTNER_URL), qr: false, qrReason: 'UPI QR is offered inside Cashfree Checkout if enabled for your sandbox account.' };
}
function fail(message, status) { return Object.assign(Error(message), { status }); }
export async function cashfree(path, method = 'GET', body, fetcher = fetch) {
    if (!paymentConfig().enabled) throw fail('Configure Cashfree sandbox App ID and Secret Key first.', 503);
    const response = await fetcher('https://sandbox.cashfree.com/pg/' + path, {
        method, headers: { 'x-client-id': process.env.CASHFREE_APP_ID.trim(), 'x-client-secret': process.env.CASHFREE_SECRET_KEY.trim(), 'x-api-version': '2025-01-01', 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(25000)
    });
    if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        let detail = typeof data.message === 'string' ? data.message : '';
        for (const secret of [process.env.CASHFREE_APP_ID, process.env.CASHFREE_SECRET_KEY]) if (secret?.trim()) detail = detail.split(secret.trim()).join('[redacted]');
        throw fail('Cashfree HTTP ' + response.status + '. ' + (response.status === 401 || response.status === 403 ? 'Check sandbox credentials and account permissions. ' : '') + detail.replace(/[\r\n]+/g, ' ').slice(0, 200), 502);
    }
    return response.json();
}
// Inject database and provider functions for repeatable offline tests.
export function donationService(query = rows, gateway = cashfree) {
    return {
        async createDonation(user, body) {
            if (!paymentConfig().enabled) throw fail('Configure Cashfree sandbox credentials first.', 503);
            let amount;
            try { amount = amountInPaise(body.amount); } catch (e) { throw fail(e.message, 400); }
            if (body.method !== 'checkout') throw fail('Use Cashfree Checkout for available payment methods.', 400);
            const article = body.articleId ?? null;
            if (article !== null && (!Number.isInteger(article) || !(await query('SELECT article_id FROM articles WHERE article_id=?', [article])).length)) throw fail('Invalid article.', 400);
            const orderId = 'nwcf_' + randomUUID().replace(/-/g, '');
            // Store the unique merchant order ID before calling the gateway.
            const record = await query('INSERT INTO donations(user_id,article_id,amount_paise,method,mode,order_id) VALUES(?,?,?,?,?,?)', [user.user_id, article, amount, 'checkout', 'test', orderId]);
            const id = record.insertId;
            const base = safeUrl(process.env.PUBLIC_SITE_URL || 'http://localhost:5173') || 'http://localhost:5173';
            const returnUrl = new URL('/donate?donation=' + id, base).href;
            // Official sandbox sample phone; no real phone number is collected.
            const order = await gateway('orders', 'POST', {
                order_id: orderId, order_amount: amount / 100, order_currency: 'INR',
                customer_details: { customer_id: 'nowline_' + user.user_id, customer_phone: '9876543210' },
                order_meta: { return_url: returnUrl }, order_note: 'NOWLINE coursework test donation'
            });
            if (order.order_id !== orderId || typeof order.payment_session_id !== 'string' || !order.payment_session_id) throw fail('Cashfree did not return a valid checkout session. Check donation history before retrying.', 502);
            return { id, method: 'checkout', orderId, paymentSessionId: order.payment_session_id, amount, mode: 'test' };
        },
        async checkDonation(user, id) {
            if (!/^\d+$/.test(String(id))) throw fail('Invalid donation ID.', 400);
            const [d] = await query('SELECT * FROM donations WHERE donation_id=? AND user_id=?', [id, user.user_id]);
            if (!d) throw fail('Donation not found.', 404);
            if (d.status === 'paid' || d.status === 'failed') return { id, status: d.status };
            // Old pending payments from another gateway must never be verified with Cashfree.
            if (d.mode !== 'test' || !/^nwcf_[a-f0-9]{32}$/.test(d.order_id || '')) throw fail('This is a legacy payment. It cannot be reconciled using Cashfree.', 409);
            const path = 'orders/' + encodeURIComponent(d.order_id);
            const order = await gateway(path);
            if (order.order_id !== d.order_id || order.order_currency !== 'INR' || Math.round(Number(order.order_amount) * 100) !== d.amount_paise) throw fail('Gateway order details do not match the donation.', 502);
            if (['EXPIRED', 'TERMINATED'].includes(order.order_status)) {
                await query("UPDATE donations SET status='failed' WHERE donation_id=? AND status='pending'", [id]);
                return { id, status: 'failed' };
            }
            if (order.order_status !== 'PAID') return { id, status: 'pending' };
            const payments = await gateway(path + '/payments');
            const payment = Array.isArray(payments) && payments.find(p => matchesPayment(p, d));
            if (!payment) return { id, status: 'pending' };
            await query("UPDATE donations SET status='paid', payment_id=?, paid_at=NOW() WHERE donation_id=? AND status='pending'", ['cf_' + payment.cf_payment_id, id]);
            return { id, status: 'paid' };
        }
    };
}
export const { createDonation, checkDonation } = donationService();
