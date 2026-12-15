import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { passwordRules, strongPassword } from '../shared/password.js';
import { emailFormat, validateClaims, verifyIdentityToken, findPasswordUser, registerPassword } from '../server/auth-extras.js';
import { db } from '../server/db.js';
import { hashPassword } from '../server/core.js';

test('strong passwords require all five conditions, including maximum length',()=>{
    assert.equal(strongPassword('Nowline@123'),true);
    for(const p of ['N@1a','nowline@123','NOWLINE@123','Nowline@@@','Nowline123','Nowline 123','A1@'+ 'a'.repeat(126),null])assert.equal(strongPassword(p),false);
    assert.equal(passwordRules('Nowline@123').length,5);
});
test('email validation accepts realistic syntax and rejects malformed addresses',()=>{
    assert.equal(emailFormat('reader+test@example.com'),true);
    for(const e of ['test','@example.com','a@@example.com','a@b','a b@c.com','x'.repeat(190)+'@a.com'])assert.equal(emailFormat(e),false);
});
test('provider claims reject incorrect audience, issuer, nonce and expiration',()=>{
    const cfg={id:'client',issuers:['https://issuer.example']};const now=1000;
    const c={iss:cfg.issuers[0],aud:cfg.id,nonce:'nonce',sub:'subject',iat:900,exp:1100};
    assert.equal(validateClaims(c,cfg,'nonce',now).sub,'subject');
    for(const bad of [{aud:'other'},{iss:'https://other.example'},{nonce:'wrong'},{exp:now},{iat:now+120},{sub:''}])assert.throws(()=>validateClaims({...c,...bad},cfg,'nonce',now),/Invalid identity token/);
});
test('identity token signature is verified against the provider public key',()=>{
    const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
    const now=Math.floor(Date.now()/1000),cfg={id:'client',issuers:['https://issuer.example']};
    const header=Buffer.from(JSON.stringify({alg:'RS256',kid:'key1'})).toString('base64url');
    const payload=Buffer.from(JSON.stringify({iss:cfg.issuers[0],aud:cfg.id,sub:'person',nonce:'nonce',iat:now,exp:now+60})).toString('base64url');
    const content=header+'.'+payload, signature=sign('RSA-SHA256',Buffer.from(content),privateKey).toString('base64url');
    const jwks={keys:[{...publicKey.export({format:'jwk'}),kid:'key1',alg:'RS256'}]};
    assert.equal(verifyIdentityToken(content+'.'+signature,cfg,'nonce',jwks).sub,'person');
    const forged=Buffer.from(JSON.stringify({sub:'forged'})).toString('base64url');
    assert.throws(()=>verifyIdentityToken(header+'.'+forged+'.'+signature,cfg,'nonce',jwks),/Invalid identity signature/);
    assert.throws(()=>verifyIdentityToken(content+'.'+signature,cfg,'wrong',jwks),/Invalid identity token/);
});
test('registration validates passwords server-side before contacting email service',async()=>{
    await assert.rejects(registerPassword({name:'Reader',email:'reader@example.com',password:'abcdefgh'}),/uppercase/);
    await assert.rejects(registerPassword({name:'Reader',email:'invalid',password:'Nowline@123'}),/valid email/);
});
test('login differentiates missing email, incorrect password, pending verification and existing legacy account',async t=>{
    const base={user_id:1,name:'Reader',email:'reader@example.com',password_hash:hashPassword('oldpassword')};
    let result=[];t.mock.method(db,'execute',async()=>[result]);
    await assert.rejects(findPasswordUser(base.email,'oldpassword'),/Email not registered/);
    result=[base];await assert.rejects(findPasswordUser(base.email,'wrongpassword'),/Incorrect password/);
    assert.equal((await findPasswordUser(base.email,'oldpassword')).user_id,1);
    result=[{...base,provider:'password',email_verified_at:null}];await assert.rejects(findPasswordUser(base.email,'oldpassword'),/verify your email/);
    result=[{...base,provider:'password',email_verified_at:'2026-01-01'}];assert.equal((await findPasswordUser(base.email,'oldpassword')).user_id,1);
    result=[{...base,provider:'google'}];await assert.rejects(findPasswordUser(base.email,'oldpassword'),/Use Google/);
});
