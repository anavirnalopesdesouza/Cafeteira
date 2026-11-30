import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreCart, totals } from './cart.js';
test('recovers safely from corrupt or obsolete stored carts',()=>{
  assert.deepEqual(restoreCart('invalid'),{});
  assert.deepEqual(restoreCart('null'),{});
  assert.deepEqual(restoreCart('{"coado":2,"missing":4,"cappuccino":-1,"latte-gelado":"3","pao-queijo":1000}'),{coado:2,'pao-queijo':20});
});
test('calculates item count and total from catalog prices',()=>{
  assert.deepEqual(totals({coado:2,cappuccino:1}),{count:3,total:32});
  assert.deepEqual(totals({}),{count:0,total:0});
});
