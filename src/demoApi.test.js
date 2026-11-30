import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoApi } from './demoApi.js';

const memory = () => {
  const values = new Map();
  return {getItem:key => values.get(key) ?? null, setItem:(key, value) => values.set(key, value), removeItem:key => values.delete(key)};
};
const account = email => ({name:'Cliente Demo', email, phone:'85999990000', password:'demonstracao123', acceptTerms:true});
const post = body => ({method:'POST', body});
const admin = {headers:{'X-Admin-Key':'aroma-demo-admin-local-2026'}};
const input = {cart:{cappuccino:2}, fulfillment:'pickup', payment:'mercadopago', acceptTerms:true, whatsappUpdates:true};

test('browser demo persists orders, isolates accounts, deduplicates and restores cancelled stock', async () => {
  const storage = memory(), sessions = memory();
  const api = createDemoApi({storage, sessions, origin:'https://example.test'});
  await api('/auth/register', post(account('one@example.test')));
  const quote = await api('/quote', post({...input, coupon:'BEMVINDO10'}));
  assert.equal(quote.totalCents, 2520);
  const options = {...post(input), headers:{'Idempotency-Key':crypto.randomUUID()}};
  const {order} = await api('/orders', options);
  assert.equal((await api('/orders', options)).order.id, order.id);
  assert.equal((await api('/store')).products.find(p => p.id === 'cappuccino').stock, 38);
  await api(`/orders/${order.id}/demo-payment`, post({result:'approved'}));
  const reloaded = createDemoApi({storage, sessions, origin:'https://example.test'});
  assert.equal((await reloaded('/orders')).orders[0].paymentStatus, 'approved');
  await api('/auth/logout', post({}));
  await api('/auth/register', post(account('two@example.test')));
  assert.equal((await api('/orders')).orders.length, 0);
  await assert.rejects(api(`/orders/${order.id}/cancel`, post({})), /não encontrado/);
  await api('/auth/login', post(account('one@example.test')));
  assert.equal((await api(`/orders/${order.id}/cancel`, post({}))).order.status, 'refunded');
  await api(`/orders/${order.id}/cancel`, post({}));
  assert.equal((await api('/store')).products.find(p => p.id === 'cappuccino').stock, 40);
  await assert.rejects(api('/admin'), /Chave/);
  assert.equal((await api('/admin/customer-messages', admin)).messages.length, 1);
});

test('browser demo awards loyalty and reserves gifts, validates delivery and expires reservations', async () => {
  const storage = memory();
  const api = createDemoApi({storage, sessions:memory(), origin:'https://example.test'});
  await api('/auth/register', post(account('loyal@example.test')));
  for (let i = 0; i < 5; i++) {
    const {order} = await api('/orders', {...post({...input, payment:'cash'}), headers:{'Idempotency-Key':crypto.randomUUID()}});
    await assert.rejects(api(`/orders/${order.id}/demo-progress`, post({status:'completed'})), /Transição/);
    for (const status of ['preparing','ready','completed']) await api(`/orders/${order.id}/demo-progress`, post({status, confirmPayment:true}));
  }
  assert.equal((await api('/me')).loyalty.gifts, 1);
  await assert.rejects(api('/orders', {...post({...input, fulfillment:'delivery', zone:'centro'}), headers:{'Idempotency-Key':crypto.randomUUID()}}), /rua/);
  const {order} = await api('/orders', {...post({...input, redeemGift:true}), headers:{'Idempotency-Key':crypto.randomUUID()}});
  assert.equal((await api('/me')).loyalty.gifts, 0);
  const state = JSON.parse(storage.getItem('aroma-browser-demo-v1'));
  state.orders.find(item => item.id === order.id).createdAt = new Date(Date.now() - 1900000).toISOString();
  storage.setItem('aroma-browser-demo-v1', JSON.stringify(state));
  await assert.rejects(api(`/orders/${order.id}/demo-payment`, post({result:'approved'})), /simulação/);
  assert.equal((await api('/orders')).orders[0].status, 'expired');
  assert.equal((await api('/me')).loyalty.gifts, 1);
});

test('browser password reset is single use and revokes previous sessions', async () => {
  const storage = memory(), sessions = memory();
  const api = createDemoApi({storage, sessions, origin:'https://example.test'});
  await api('/auth/register', post(account('reset@example.test')));
  await api('/auth/forgot', post({email:'reset@example.test'}));
  const mail = (await api('/admin', admin)).outbox[0];
  const token = new URL(mail.link).searchParams.get('reset');
  await api('/auth/reset', post({token, password:'new-demo-password'}));
  assert.equal((await api('/me')).user, null);
  await assert.rejects(api('/auth/reset', post({token, password:'another-password'})), /inválido/);
  await assert.rejects(api('/auth/login', post(account('reset@example.test'))), /incorretos/);
  assert.ok((await api('/auth/login', post({email:'reset@example.test', password:'new-demo-password'}))).user);
});
