import { randomBytes, createHash, createPublicKey, verify } from 'node:crypto';
import express from 'express';
import { db, rows } from './db.js';
import { hashToken, hashPassword, checkPassword } from './core.js';
import { strongPassword, passwordMessage } from '../shared/password.js';

const fail = (status, message) => Object.assign(new Error(message), { status });
const random = () => randomBytes(32).toString('hex');
const validToken = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
export const emailFormat = email => typeof email === 'string' && email.length <= 190 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const baseUrl = () => {
    const url = new URL(process.env.PUBLIC_SITE_URL || 'http://localhost:5173');
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname))) throw fail(503, 'Set PUBLIC_SITE_URL to a secure HTTPS website URL.');
    return url.origin;
};
const cookieOptions = provider => ({ httpOnly:true, secure: provider === 'apple' || baseUrl().startsWith('https:'), sameSite: provider === 'apple' ? 'none' : 'lax', path:'/api/auth/oauth' });
const cookie = (req, name) => (req.headers.cookie || '').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1);
const emailReady = () => !!(process.env.RESEND_API_KEY && process.env.AUTH_EMAIL_FROM);
async function requestJson(url, options = {}) {
    const r = await fetch(url, {...options, signal: AbortSignal.timeout(15000)});
    if (!r.ok) throw fail(502, 'Authentication provider request failed. Please try again.');
    return r.json();
}
async function sendMail(email, purpose, raw) {
    if (!emailReady()) throw fail(503, 'Email service is not configured. Contact support.');
    const url = new URL('/auth/'+(purpose === 'verify' ? 'verify-email' : 'reset-password'),baseUrl());
    url.hash = 'token='+raw;
    const verifyEmail = purpose === 'verify';
    await requestJson('https://api.resend.com/emails', {method:'POST', headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.AUTH_EMAIL_FROM,to:[email],subject:verifyEmail?'Verify your NOWLINE email':'Reset your NOWLINE password',text:(verifyEmail?'Confirm your email only if you requested a NOWLINE account.':'You requested a NOWLINE password reset.')+'\n\n'+url.href+'\n\nThis link expires in '+(verifyEmail?'24 hours':'30 minutes')+'. If you did not request this, ignore this email.'})});
}
async function transaction(fn) {
    const c = await db.getConnection();
    try { await c.beginTransaction(); const result=await fn(async(sql,args=[]) => (await c.execute(sql,args))[0]); await c.commit(); return result; }
    catch(e){await c.rollback();throw e;} finally{c.release();}
}
async function issueMail(user, purpose) {
    if (!emailReady()) throw fail(503, 'Email service is not configured. Contact support.');
    const raw=random();
    await transaction(async q=>{
        const [u]=await q('SELECT user_id FROM users WHERE user_id=? FOR UPDATE',[user.user_id]);
        if(!u) throw fail(404,'Account not found.');
        await q('DELETE FROM auth_tokens WHERE user_id=? AND purpose=?',[user.user_id,purpose]);
        await q(`INSERT INTO auth_tokens(token_hash,user_id,purpose,expires_at) VALUES(?,?,?,DATE_ADD(NOW(),INTERVAL ${purpose==='verify'?1440:30} MINUTE))`,[hashToken(raw),user.user_id,purpose]);
    });
    try{await sendMail(user.email,purpose,raw);}catch(e){await rows('DELETE FROM auth_tokens WHERE token_hash=?',[hashToken(raw)]);throw e;}
}
export async function registerPassword({name,email,password}) {
    if(name.length<2||name.length>100||!emailFormat(email)) throw fail(400,'Enter a name and a valid email address.');
    if(!strongPassword(password)) throw fail(400,passwordMessage);
    if(!emailReady()) throw fail(503,'Email verification service is not configured. Contact support.');
    baseUrl();
    let user;
    try{user=await transaction(async q=>{
        const r=await q('INSERT INTO users(name,email,password_hash) VALUES(?,?,?)',[name,email,hashPassword(password)]);
        await q("INSERT INTO auth_accounts(user_id,provider) VALUES(?,'password')",[r.insertId]);
        return {user_id:r.insertId,email,name};
    });}catch(e){if(e.code==='ER_DUP_ENTRY')throw fail(409,'This email is already registered.');throw e;}
    try{await issueMail(user,'verify');}catch{throw fail(503,'Account created, but verification email could not be sent. Use Resend verification when email service is available.');}
    return {user:null,verificationRequired:true,message:'Check your email and open the verification link before signing in.'};
}
export async function findPasswordUser(email,password) {
    if(!emailFormat(email)) throw fail(400,'Please enter a valid email address.');
    if(typeof password!=='string'||!password||password.length>128) throw fail(401,'Incorrect password.');
    const [u]=await rows('SELECT u.*,a.provider,a.email_verified_at FROM users u LEFT JOIN auth_accounts a ON a.user_id=u.user_id WHERE u.email=?',[email]);
    if(!u)throw fail(401,'Email not registered. Please create an account.');
    if(u.provider && u.provider!=='password')throw fail(401,'Use '+(u.provider==='google'?'Google':'Apple')+' to sign in to this account.');
    if(!checkPassword(password,u.password_hash))throw fail(401,'Incorrect password.');
    if(u.provider==='password'&&!u.email_verified_at)throw fail(403,'Please verify your email address. You can resend the verification link.');
    return u;
}
async function consumeMail(raw,purpose,password) {
    if(!validToken(raw))throw fail(400,'Invalid or expired link. Request a new one.');
    if(purpose==='reset'&&!strongPassword(password))throw fail(400,passwordMessage);
    const h=hashToken(raw);
    await transaction(async q=>{
        const [candidate]=await q('SELECT user_id FROM auth_tokens WHERE token_hash=? AND purpose=?',[h,purpose]);
        if(!candidate)throw fail(400,'Invalid or expired link. Request a new one.');
        const [u]=await q('SELECT user_id FROM users WHERE user_id=? FOR UPDATE',[candidate.user_id]);
        const [t]=await q('SELECT user_id FROM auth_tokens WHERE token_hash=? AND purpose=? AND expires_at>NOW() FOR UPDATE',[h,purpose]);
        if(!u||!t)throw fail(400,'Invalid or expired link. Request a new one.');
        const [a]=await q('SELECT provider FROM auth_accounts WHERE user_id=?',[u.user_id]);
        if(a&&a.provider!=='password')throw fail(400,'Use your original sign-in provider.');
        if(purpose==='reset'){
            await q('UPDATE users SET password_hash=? WHERE user_id=?',[hashPassword(password),u.user_id]);
            await q('DELETE FROM sessions WHERE user_id=?',[u.user_id]);
        }
        await q("INSERT INTO auth_accounts(user_id,provider,email_verified_at) VALUES(?,'password',NOW()) ON DUPLICATE KEY UPDATE email_verified_at=NOW()",[u.user_id]);
        await q('DELETE FROM auth_tokens WHERE user_id=? AND '+(purpose==='reset'?"purpose IN ('verify','reset')":"purpose='verify'"),[u.user_id]);
    });
}
async function deleteLocal(userId,password,sessionHash) {
    await transaction(async q=>{
        const [u]=await q('SELECT u.password_hash,a.provider FROM users u LEFT JOIN auth_accounts a ON a.user_id=u.user_id WHERE u.user_id=? FOR UPDATE',[userId]);
        const [s]=await q('SELECT user_id FROM sessions WHERE token_hash=? AND user_id=? AND expires_at>NOW()',[sessionHash,userId]);
        if(!u||!s)throw fail(401,'Sign in again.');
        if(u.provider && u.provider!=='password')throw fail(400,'Confirm through your sign-in provider.');
        if(typeof password!=='string'||password.length>128||!checkPassword(password,u.password_hash))throw fail(401,'Incorrect password.');
        await q('DELETE FROM users WHERE user_id=?',[userId]);
    });
}
function providerConfig(provider) {
    if(provider==='google' && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) return {id:process.env.GOOGLE_CLIENT_ID,secret:process.env.GOOGLE_CLIENT_SECRET,authorize:'https://accounts.google.com/o/oauth2/v2/auth',exchange:'https://oauth2.googleapis.com/token',keys:'https://www.googleapis.com/oauth2/v3/certs',issuers:['https://accounts.google.com','accounts.google.com']};
    if(provider==='apple' && process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_SECRET && baseUrl().startsWith('https:')) return {id:process.env.APPLE_CLIENT_ID,secret:process.env.APPLE_CLIENT_SECRET,authorize:'https://appleid.apple.com/auth/authorize',exchange:'https://appleid.apple.com/auth/token',keys:'https://appleid.apple.com/auth/keys',issuers:['https://appleid.apple.com']};
    throw fail(503, (provider==='apple'?'Apple (HTTPS required)':'Google')+' sign-in is not configured.');
}
export function validateClaims(claims, config, nonce, now=Math.floor(Date.now()/1000)) {
    if(!config.issuers.includes(claims.iss)||claims.aud!==config.id||claims.nonce!==nonce||typeof claims.exp!=='number'||claims.exp<=now||typeof claims.iat!=='number'||claims.iat>now+60||typeof claims.sub!=='string'||!claims.sub||claims.sub.length>255)throw fail(401,'Invalid identity token.');
    return claims;
}
export function verifyIdentityToken(idToken,cfg,nonce,jwks) {
    if(typeof idToken!=='string'||idToken.length>16000)throw fail(401,'Invalid identity token.');
    const parts=idToken.split('.'); if(parts.length!==3)throw fail(401,'Invalid identity token.');
    const [h,p,s]=parts; const header=JSON.parse(Buffer.from(h,'base64url')); const claims=JSON.parse(Buffer.from(p,'base64url'));
    if(header.alg!=='RS256'||typeof header.kid!=='string')throw fail(401,'Invalid identity signature.');
    const jwk=jwks.keys?.find(k=>k.kid===header.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256'));
    if(!jwk||!verify('RSA-SHA256',Buffer.from(h+'.'+p),createPublicKey({key:jwk,format:'jwk'}),Buffer.from(s,'base64url')))throw fail(401,'Invalid identity signature.');
    return validateClaims(claims,cfg,nonce);
}
async function identity(idToken,cfg,nonce){return verifyIdentityToken(idToken,cfg,nonce,await requestJson(cfg.keys));}
const redirectUri = provider => baseUrl()+'/api/auth/oauth/'+provider+'/callback';
async function oauthStart(req,res,provider,user,sessionHash) {
    const cfg=providerConfig(provider); const state=random(), browser=random(), nonce=random(), verifier=random();
    await rows('DELETE FROM auth_oauth_states WHERE expires_at<=NOW()');
    await rows('INSERT INTO auth_oauth_states(state_hash,browser_hash,provider,nonce,verifier,remember_me,delete_user_id,session_hash,expires_at) VALUES(?,?,?,?,?,?,?,?,DATE_ADD(NOW(),INTERVAL 10 MINUTE))',[hashToken(state),hashToken(browser),provider,nonce,verifier,req.body.remember!==false,user?.user_id??null,sessionHash??null]);
    res.cookie('nowline_oauth_'+provider,browser,{...cookieOptions(provider),maxAge:600000});
    const url=new URL(cfg.authorize); const params={client_id:cfg.id,redirect_uri:redirectUri(provider),response_type:'code',scope:provider==='google'?'openid email profile':'name email',state,nonce};
    if(provider==='google')Object.assign(params,{prompt:'select_account',code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'});
    else params.response_mode='form_post';
    url.search=new URLSearchParams(params).toString(); res.json({url:url.href});
}
async function providerUser(provider, claims, name) {
    return transaction(async q=>{
        const [known]=await q('SELECT u.* FROM users u JOIN auth_accounts a ON a.user_id=u.user_id WHERE a.provider=? AND a.provider_subject=?',[provider,claims.sub]);
        if(known)return known;
        const email=typeof claims.email==='string'?claims.email.trim().toLowerCase():'';
        if(!emailFormat(email)||!(claims.email_verified===true||claims.email_verified==='true'))throw fail(400,'Provider did not supply a verified email address.');
        if((await q('SELECT user_id FROM users WHERE email=?',[email])).length)throw fail(409,'An account already uses this email. Sign in using its original method.');
        const display=String(name||claims.name||email.split('@')[0]||'Reader').trim().slice(0,100)||'Reader';
        const r=await q('INSERT INTO users(name,email,password_hash) VALUES(?,?,?)',[display,email,hashPassword(random())]);
        await q('INSERT INTO auth_accounts(user_id,provider,provider_subject,email_verified_at) VALUES(?,?,?,NOW())',[r.insertId,provider,claims.sub]);
        return {user_id:r.insertId,name:display,email};
    });
}
export function installAuthExtras(app,{route,auth,limit,session,token,clearSession}) {
    app.get('/api/auth/options',route(async(req,res)=>{
        let google=false,apple=false;try{providerConfig('google');google=true;}catch{}try{providerConfig('apple');apple=true;}catch{}
        res.json({google,apple,email:emailReady()});
    }));
    for(const [endpoint,purpose] of [['forgot-password','reset'],['resend-verification','verify']])app.post('/api/auth/'+endpoint,limit,route(async(req,res)=>{
        if(!emailReady())throw fail(503,'Email service is not configured. Contact support.');
        const email=String(req.body.email||'').trim().toLowerCase();if(!emailFormat(email))throw fail(400,'Please enter a valid email address.');
        const [u]=await rows('SELECT u.user_id,u.email,a.provider,a.email_verified_at FROM users u LEFT JOIN auth_accounts a ON a.user_id=u.user_id WHERE u.email=?',[email]);
        if(u&&(!u.provider||u.provider==='password')&&(purpose==='reset'||(u.provider==='password'&&!u.email_verified_at)))try{await issueMail(u,purpose);}catch(e){console.error('Auth email delivery failed:',e.status||e.name);}
        res.json({message:'If an eligible account exists, an email will be sent. Check your inbox and spam folder.'});
    }));
    app.post('/api/auth/verify-email',limit,route(async(req,res)=>{await consumeMail(req.body.token,'verify');res.json({message:'Email verified. You can now sign in.'});}));
    app.post('/api/auth/reset-password',limit,route(async(req,res)=>{await consumeMail(req.body.token,'reset',req.body.password);clearSession(res);res.json({message:'Password reset. Please sign in with your new password.'});}));
    app.delete('/api/auth/account',limit,auth,route(async(req,res)=>{
        if(req.body.confirmation!=='DELETE')throw fail(400,'Type DELETE to confirm.');
        await deleteLocal(req.user.user_id,req.body.password,hashToken(token(req)));clearSession(res);res.json({ok:true});
    }));
    app.post('/api/auth/oauth/:provider/start',limit,route(async(req,res)=>{
        if(!['google','apple'].includes(req.params.provider))throw fail(404,'Unknown sign-in provider.');
        await oauthStart(req,res,req.params.provider);
    }));
    app.post('/api/auth/oauth/:provider/delete',limit,auth,route(async(req,res)=>{
        if(req.body.confirmation!=='DELETE')throw fail(400,'Type DELETE to confirm.');
        const [a]=await rows('SELECT provider FROM auth_accounts WHERE user_id=?',[req.user.user_id]);
        if(!a||a.provider!==req.params.provider||!['google','apple'].includes(a.provider))throw fail(400,'Use your original sign-in method.');
        await oauthStart(req,res,a.provider,req.user,hashToken(token(req)));
    }));
    const callback=provider=>route(async(req,res)=>{
        const input=provider==='apple'?req.body:req.query; let deleting=false;
        try{
            const cfg=providerConfig(provider); const state=input.state, browser=cookie(req,'nowline_oauth_'+provider);
            if(!validToken(state)||!validToken(browser))throw fail(400,'Sign-in session expired. Try again.');
            const h=hashToken(state);
            const record=await transaction(async q=>{
                const [r]=await q('SELECT * FROM auth_oauth_states WHERE state_hash=? AND provider=? AND browser_hash=? AND expires_at>NOW() FOR UPDATE',[h,provider,hashToken(browser)]);
                if(!r)throw fail(400,'Sign-in session expired. Try again.');
                await q('DELETE FROM auth_oauth_states WHERE state_hash=?',[h]);return r;
            });
            deleting=!!record.delete_user_id;res.clearCookie('nowline_oauth_'+provider,cookieOptions(provider));
            if(input.error||typeof input.code!=='string')throw fail(400,'Sign-in was cancelled or failed.');
            const form={client_id:cfg.id,client_secret:cfg.secret,code:input.code,grant_type:'authorization_code',redirect_uri:redirectUri(provider)};
            if(provider==='google')form.code_verifier=record.verifier;
            const tokens=await requestJson(cfg.exchange,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(form)});
            const claims=await identity(tokens.id_token,cfg,record.nonce);
            if(deleting){
                await transaction(async q=>{
                    const [u]=await q('SELECT user_id FROM users WHERE user_id=? FOR UPDATE',[record.delete_user_id]);
                    const [a]=await q('SELECT provider,provider_subject FROM auth_accounts WHERE user_id=?',[record.delete_user_id]);
                    const [s]=await q('SELECT user_id FROM sessions WHERE token_hash=? AND user_id=? AND expires_at>NOW()',[record.session_hash,record.delete_user_id]);
                    if(!u||!s||a?.provider!==provider||a.provider_subject!==claims.sub)throw fail(401,'Choose the same account to confirm deletion.');
                    if(provider==='apple'){
                        const value=tokens.refresh_token||tokens.access_token;if(!value)throw fail(502,'Apple token revocation unavailable. Please try again.');
                        const r=await fetch('https://appleid.apple.com/auth/revoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:cfg.id,client_secret:cfg.secret,token:value,token_type_hint:tokens.refresh_token?'refresh_token':'access_token'}),signal:AbortSignal.timeout(15000)});
                        if(!r.ok)throw fail(502,'Apple authorization could not be revoked. Please try again.');
                    }
                    await q('DELETE FROM users WHERE user_id=?',[record.delete_user_id]);
                });clearSession(res);return res.redirect(303,'/login?authNotice=deleted');
            }
            let name; if(provider==='apple'&&typeof input.user==='string')try{const n=JSON.parse(input.user).name;name=[n?.firstName,n?.lastName].filter(Boolean).join(' ');}catch{}
            const u=await providerUser(provider,claims,name);await session(req,res,u,{remember:!!record.remember_me,redirect:'/home'});
        }catch(e){const message=e.status?e.message:'Authentication could not be completed. Please try again.';if(!e.status)console.error('OAuth error:',e.code||e.name);res.redirect(303,(deleting?'/account/settings':'/login')+'?authError='+encodeURIComponent(message));}
    });
    app.get('/api/auth/oauth/google/callback',limit,callback('google'));
    app.post('/api/auth/oauth/apple/callback',express.urlencoded({extended:false,limit:'32kb'}),limit,callback('apple'));
}
