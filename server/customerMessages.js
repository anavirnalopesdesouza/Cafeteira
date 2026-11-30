import { randomUUID } from 'node:crypto';

import { whatsappNumber, customerMessage } from '../src/customerMessages.js';
export { whatsappNumber, customerMessage };

export function prepareCustomerMessage(db,order){
  if(!order.whatsappUpdates)return;
  const message=customerMessage(order);
  if(!message)return;
  db.prepare('INSERT OR IGNORE INTO customer_messages(id,order_id,event,recipient,body,state,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(),order.id,order.status,whatsappNumber(order.phone),message,'awaiting_configuration',new Date().toISOString());
}
