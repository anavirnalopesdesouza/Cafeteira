import test from 'node:test';
import assert from 'node:assert/strict';
import { products } from '../src/data/products.js';
import { quoteOrder } from './pricing.js';

test('delivery totals and coupon caps are calculated from server catalog',()=>{
  const order=quoteOrder({cart:{cappuccino:5},fulfillment:'delivery',zone:'centro',coupon:'PAUSA15',total:1},products);
  assert.equal(order.subtotalCents,7000);assert.equal(order.shippingCents,800);assert.equal(order.discountCents,1050);assert.equal(order.totalCents,6750);
  const capped=quoteOrder({cart:{cappuccino:20},coupon:'PAUSA15'},products);assert.equal(capped.discountCents,2000);
  const free=quoteOrder({cart:{cappuccino:6},fulfillment:'delivery',zone:'meireles',coupon:'FRETEGRATIS'},products);assert.equal(free.totalCents,8400);assert.equal(free.shippingDiscountCents,1200);
});
test('rejects invalid stock, areas, quantities, minimums and coupon abuse',()=>{
  for(const body of [{cart:{missing:1}},{cart:{coado:0}},{cart:{coado:21}},{cart:{coado:1.2}},{cart:{coado:1},fulfillment:'delivery',zone:'centro'},{cart:{coado:5},fulfillment:'delivery',zone:'outside'},{cart:{coado:5},coupon:'FAKE'},{cart:{coado:1},coupon:'BEMVINDO10'},{cart:{coado:5},coupon:'FRETEGRATIS'},{cart:{coado:5},coupon:'BEMVINDO10',redeemGift:true}]) assert.throws(()=>quoteOrder(body,products,{gifts:1}));
  assert.throws(()=>quoteOrder({cart:{coado:5},coupon:'BEMVINDO10'},products,{previousOrders:1}));
});
test('personalization and earned gifts are validated',()=>{
  assert.throws(()=>quoteOrder({cart:{'caneca-personalizada':1}},products));
  const quote=quoteOrder({cart:{'caneca-personalizada':1},customizations:{'caneca-personalizada':'Anna'},redeemGift:true},products,{gifts:1});
  assert.equal(quote.items.length,2);assert.equal(quote.totalCents,3900);assert.equal(quote.madeToOrder,true);
  assert.throws(()=>quoteOrder({cart:{coado:1},redeemGift:true},products,{gifts:0}));
});

test('Arcane combo requires a valid drink temperature without custom production delay',()=>{
  assert.throws(()=>quoteOrder({cart:{'kit-arcane-demo':1}},products),/temperatura/);
  for(const variant of ['Quente','Gelada']) {
    const order=quoteOrder({cart:{'kit-arcane-demo':1},customizations:{'kit-arcane-demo':variant}},products);
    assert.equal(order.items[0].customization,variant);
    assert.equal(order.totalCents,5900);
    assert.equal(order.madeToOrder,false);
  }
});

test('Hogwarts combo requires both drink and dessert choices at the displayed price',()=>{
  const input={cart:{'caneca-hp-demo':1}};
  assert.throws(()=>quoteOrder(input,products),/combo/);
  assert.throws(()=>quoteOrder({...input,customizations:{'caneca-hp-demo':'Quente'}},products));
  for(const option of ['Quente + bolo da casa','Quente + cupcake da casa','Gelada + bolo da casa','Gelada + cupcake da casa']) {
    const order=quoteOrder({...input,customizations:{'caneca-hp-demo':option}},products);
    assert.equal(order.totalCents,4900);
    assert.equal(order.items[0].customization,option);
    assert.equal(order.madeToOrder,false);
  }
});
