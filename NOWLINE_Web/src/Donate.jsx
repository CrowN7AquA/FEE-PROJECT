import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp, useRemote } from './hooks';
import { api } from './api';
import { PageHead, Loading, ErrorState, money } from './components';
let checkoutLoader;
function loadCheckout() {
    if (window.Cashfree) return Promise.resolve();
    if (!checkoutLoader) checkoutLoader = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
        script.onload = () => { if (window.Cashfree) resolve(); else { checkoutLoader = null; script.remove(); reject(Error('Cashfree SDK unavailable.')); } };
        script.onerror = () => { checkoutLoader = null; script.remove(); reject(Error('Could not load Cashfree checkout.')); };
        document.head.appendChild(script);
    });
    return checkoutLoader;
}
export default function Donate() {
    const cfg = useRemote('/donations/config'), totals = useRemote('/donations/totals');
    const { user } = useApp(), nav = useNavigate(), loc = useLocation(), [params] = useSearchParams();
    const articleId = /^\d+$/.test(params.get('article') || '') ? Number(params.get('article')) : null;
    const returnId = /^\d+$/.test(params.get('donation') || '') ? Number(params.get('donation')) : null;
    const [amount, setAmount] = useState('500'), [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [donation, setDonation] = useState(null);
    const mounted = useRef(true);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
    const c = cfg.data;
    async function check(id) {
        setBusy(true);
        try {
            const d = await api('/donations/' + id + '/check', { method: 'POST', body: {} });
            if (!mounted.current) return;
            setDonation(prev => ({ ...prev, id, status: d.status }));
            setMessage(d.status === 'paid' ? 'Test payment verified. No real money donated.' : d.status === 'failed' ? 'Payment expired or failed. You may create a new contribution.' : 'Payment not yet confirmed. Check again before creating another donation.');
            totals.retry();
        } catch (e) { if (mounted.current) setMessage(e.message); }
        finally { if (mounted.current) setBusy(false); }
    }
    useEffect(() => {
        if (returnId && user) { setDonation({ id: returnId, status: 'pending' }); check(returnId); }
    }, [returnId, user?.user_id]);
    async function start() {
        if (!user) { nav('/login', { state: { from: loc.pathname + loc.search } }); return; }
        const n = Number(amount);
        if (!Number.isInteger(n) || n < 10 || n > 100000) { setMessage('Enter a whole amount between ₹10 and ₹100,000.'); return; }
        setBusy(true); setMessage('');
        try {
            await loadCheckout();
            const d = await api('/donations', { method: 'POST', body: { amount: n, method: 'checkout', articleId } });
            setDonation({ ...d, status: 'pending' });
            const cashfree = window.Cashfree({ mode: 'sandbox' });
            await cashfree.checkout({ paymentSessionId: d.paymentSessionId, redirectTarget: '_modal' });
            if (mounted.current) await check(d.id);
        } catch (e) { if (mounted.current) setMessage(e.message + ' Check donation history before retrying.'); }
        finally { if (mounted.current) setBusy(false); }
    }
    const testTotal = totals.data?.find(x => x.mode === 'test'); const liveTotal = totals.data?.find(x => x.mode === 'live'); return <><PageHead eyebrow="RELIEF DESK / RESPONSIBLE GIVING" title="Make attention count." description="Choose a contribution amount and use the Cashfree payment flow. This coursework project uses the sandbox only; no real donations are collected."/><section className="wrap section donationgrid"><div><div className="donationimage"/><div className="panel"><div className="eyebrow">TRANSPARENCY</div><h2>Payment records, not promises.</h2><p>Confirmed contributions appear only after server-side payment verification. News stories are context, not proof of a verified fundraiser.</p>{c?.partner && c.partnerUrl ? <p>Configured partner: <a href={c.partnerUrl} target="_blank" rel="noreferrer">{c.partner} ↗</a>. Confirm the organization independently.</p> : <p>No verified relief partner configured. This is a demonstration.</p>}{totals.loading ? <Loading text="Reading payment totals…"/> : totals.error ? <ErrorState {...totals}/> : <div className="metricgrid two"><div className="metric"><small>Verified test payments</small><strong>{money(testTotal?.total || 0)}</strong><small>{testTotal?.count || 0} records · simulated funds</small></div><div className="metric"><small>Captured live payments</small><strong>{money(liveTotal?.total || 0)}</strong><small>Not proof of beneficiary distribution</small></div></div>}</div></div><div className="panel form"><div className="eyebrow">CONTRIBUTION / INR</div><h2>Choose your amount</h2>{cfg.loading ? <Loading text="Checking payment configuration…"/> : cfg.error ? <ErrorState {...cfg}/> : <div className="notice">{c?.enabled ? 'TEST MODE · No real payment' : 'Payments not configured. Add Cashfree test credentials in the server .env file.'}</div>}{articleId && <p className="muted">Linked to news article #{articleId} for context only.</p>}<div className="amounts">{[100, 250, 500, 1000, 2500].map(n => <button key={n} className={Number(amount) === n ? 'active' : ''} disabled={busy} onClick={() => setAmount(String(n))}>₹{n}</button>)}</div><label>Amount (₹)<input type="number" min="10" max="100000" step="1" value={amount} disabled={busy} onChange={e => setAmount(e.target.value)}/></label><button className="btn" disabled={busy || !c?.enabled} onClick={start}>{busy ? 'Processing…' : user ? 'Continue with Cashfree →' : 'Sign in to donate →'}</button>{c?.enabled && <small>UPI / payment QR options appear inside Cashfree Checkout if supported by your sandbox account. Use official test payment details; no real money is transferred.</small>}{message && <div role="status" className="notice">{message}</div>}{donation && <div className="qrpanel"><strong>Donation #{donation.id} · {donation.status}</strong>{donation.status === 'pending' && <button className="outline" disabled={busy} onClick={() => check(donation.id)}>Check payment status</button>}</div>}<div className="shareqr">{c?.pageQr && <img src={c.pageQr} alt="QR opening the donation page, not a payment QR"/>}<div><strong>Share this donation page</strong><small>Page QR only · no money is transferred by scanning it.</small></div></div><Link to="/account/donations">View my donation history →</Link></div></section></>; }
