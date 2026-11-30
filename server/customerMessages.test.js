import test from 'node:test';
import assert from 'node:assert/strict';
import { customerMessage, prepareCustomerMessage, whatsappNumber } from './customerMessages.js';
import { openStore } from './store.js';

test('normalizes customer WhatsApp numbers and rejects invalid input',()=>{
  assert.equal(whatsappNumber('(85) 99999-0000'),'5585999990000');
  assert.equal(whatsappNumber('+55 85 99999-0000'),'5585999990000');
  assert.throws(()=>whatsappNumber('123'));
});
test('delivery update is affectionate and never claims a specific arrival time',()=>{
  const message=customerMessage({id:'abcd1234-rest',name:'Ana Silva',status:'out_for_delivery'});
  assert.match(message,/Oi, Ana!/);assert.match(message,/💛/);assert.match(message,/saiu para entrega/);assert.match(message,/abcd1234/);
  assert.equal(customerMessage({name:'Ana',id:'1234',status:'awaiting_payment'}),null);
});
test('prepares messages only with consent, once per step, without sending',()=>{
  const db=openStore(':memory:');
  try{
    db.prepare('INSERT INTO users(id,email,password,name,phone,created_at) VALUES(?,?,?,?,?,?)').run('user','ana@example.test','unused','Ana','85999990000',new Date().toISOString());
    const order={id:'order-12345678',name:'Ana',phone:'85999990000',fulfillment:'delivery',status:'received',whatsappUpdates:false};
    db.prepare('INSERT INTO orders VALUES(?,?,?,?,?)').run(order.id,'user','key',JSON.stringify(order),new Date().toISOString());
    prepareCustomerMessage(db,order);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM customer_messages').get().n,0);
    order.whatsappUpdates=true;
    prepareCustomerMessage(db,order);prepareCustomerMessage(db,order);
    order.status='out_for_delivery';prepareCustomerMessage(db,order);
    const rows=db.prepare('SELECT * FROM customer_messages').all();
    assert.equal(rows.length,2);assert.equal(rows[0].recipient,'5585999990000');assert.equal(rows[0].state,'awaiting_configuration');
  }finally{db.close()}
});
