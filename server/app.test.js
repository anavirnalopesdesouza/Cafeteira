import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { openStore } from './store.js';
import { createApp } from './app.js';

test('account, orders, isolation, idempotency, payment, loyalty and cancellation integrate',async()=>{
  const db=openStore(':memory:');
  const server=createApp(db,{}).listen(0,'127.0.0.1');await once(server,'listening');
  const base=`http://127.0.0.1:${server.address().port}`;
  let cookie='';
  async function req(path,method='GET',body,headers={}) {
    const r=await fetch(base+'/api'+path,{method,headers:{Origin:'http://127.0.0.1:5173',...(body?{'Content-Type':'application/json'}:{}),Cookie:cookie,...headers},body:body?JSON.stringify(body):undefined});
    const data=await r.json();const set=r.headers.get('set-cookie');if(set)cookie=set.split(';')[0];return {status:r.status,data};
  }
  try {
    assert.equal((await req('/orders')).status,401);
    const signup=await req('/auth/register','POST',{name:'Cliente Demo',email:'demo@example.test',phone:'85999990000',password:'demonstracao123',acceptTerms:true});assert.equal(signup.status,201);assert.ok(cookie);
    assert.equal((await req('/me')).data.user.name,'Cliente Demo');
    const body={acceptTerms:true,cart:{cappuccino:2},payment:'mercadopago',fulfillment:'pickup'};
    const key=randomUUID(),first=await req('/orders','POST',body,{'Idempotency-Key':key});assert.equal(first.status,201);assert.equal(first.data.order.totalCents,2800);
    const id=first.data.order.id;
    assert.equal((await req('/orders','POST',{...body,acceptTerms:false},{'Idempotency-Key':randomUUID()})).status,400);
    assert.ok(first.data.order.termsAcceptedAt);
    const expiring=await req('/orders','POST',{...body,cart:{coado:1}},{'Idempotency-Key':randomUUID()});
    const expiredOrder=expiring.data.order;
    expiredOrder.createdAt=new Date(Date.now()-31*60000).toISOString();
    db.prepare('UPDATE orders SET body=? WHERE id=?').run(JSON.stringify(expiredOrder),expiredOrder.id);
    assert.equal((await req(`/orders/${expiredOrder.id}/demo-payment`,'POST',{result:'approved'})).status,400);
    assert.equal(JSON.parse(db.prepare('SELECT body FROM orders WHERE id=?').get(expiredOrder.id).body).status,'expired');

    assert.equal((await req('/orders','POST',body,{'Idempotency-Key':key})).data.order.id,id);
    assert.equal(db.prepare('SELECT stock FROM inventory WHERE id=?').get('cappuccino').stock,38);
    assert.equal((await req(`/orders/${id}/demo-progress`,'POST',{status:'preparing'})).status,400);
    assert.equal((await req(`/orders/${id}/demo-payment`,'POST',{result:'approved'})).status,200);
    assert.equal((await req(`/orders/${id}/demo-payment`,'POST',{result:'rejected'})).status,400);
    for(const status of ['preparing','ready','completed'])assert.equal((await req(`/orders/${id}/demo-progress`,'POST',{status,confirmPayment:true})).status,200);
    for(let i=0;i<4;i++) {
      const created=await req('/orders','POST',{acceptTerms:true,cart:{coado:1},payment:'cash'}, {'Idempotency-Key':randomUUID()});
      assert.equal(created.status,201);
      for(const status of ['preparing','ready','completed'])assert.equal((await req(`/orders/${created.data.order.id}/demo-progress`,'POST',{status,confirmPayment:true})).status,200);
    }
    assert.equal((await req('/me')).data.loyalty.gifts,1);
    const gift=await req('/orders','POST',{acceptTerms:true,cart:{coado:1},payment:'cash',redeemGift:true},{'Idempotency-Key':randomUUID()});assert.equal(gift.status,201);assert.equal(gift.data.order.items.length,2);assert.equal((await req('/me')).data.loyalty.gifts,0);
    assert.equal((await req(`/orders/${gift.data.order.id}/cancel`,'POST',{})).status,200);assert.equal((await req('/me')).data.loyalty.gifts,1);
    const ownerCookie=cookie;
    await req('/auth/logout','POST',{});
    await req('/auth/register','POST',{name:'Outro Cliente',email:'outro@example.test',phone:'85999990001',password:'demonstracao456',acceptTerms:true});
    assert.equal((await req(`/orders/${id}/cancel`,'POST',{})).status,404);assert.equal((await req('/orders')).data.orders.length,0);
    cookie=ownerCookie;assert.equal((await req('/me')).data.user,null);
    assert.equal((await req('/admin')).status,403);
    const inventory=await req('/admin','GET',null,{'X-Admin-Key':'aroma-demo-admin-local-2026'});assert.equal(inventory.status,200);
    await req('/auth/forgot','POST',{email:'demo@example.test'});
    const mailbox=(await req('/admin','GET',null,{'X-Admin-Key':'aroma-demo-admin-local-2026'})).data.outbox;
    const reset=new URL(mailbox[0].link).searchParams.get('reset');
    assert.equal((await req('/auth/reset','POST',{token:reset,password:'novasenha12345'})).status,200);
    assert.equal((await req('/auth/reset','POST',{token:reset,password:'novasenha54321'})).status,400);
    assert.equal((await req('/auth/login','POST',{email:'demo@example.test',password:'novasenha12345'})).status,200);
    assert.ok((await req('/me/export')).data.orders.length>=5);
    assert.equal((await req('/me/requests','POST',{kind:'privacy',message:'Solicitação fictícia'})).status,201);
    const foreign=await req('/auth/logout','POST',{}, {Origin:'https://evil.test'});assert.equal(foreign.status,403);
  } finally {await new Promise(resolve=>server.close(resolve));db.close();}
});

test('fictitious business cannot enable production charging',()=>{
  const db=openStore(':memory:');try{assert.throws(()=>createApp(db,{DEMO_MODE:'false'}),/fictícia/)}finally{db.close()}
});
