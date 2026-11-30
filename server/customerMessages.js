import { randomUUID } from 'node:crypto';

export function whatsappNumber(phone){
  let digits=String(phone||'').replace(/\D/g,'');
  if(digits.length===10||digits.length===11)digits=`55${digits}`;
  if(!/^55[1-9]\d\d{8,9}$/.test(digits))throw new Error('Informe um WhatsApp válido com DDD para receber as atualizações.');
  return digits;
}

export function customerMessage(order){
  const name=order.name.trim().split(/\s+/)[0];
  const reference=order.id.slice(0,8);
  const greetings=`Oi, ${name}! 💛`;
  const body={
    received:`Recebemos seu pedido #${reference} na Aroma & Tempo! Vamos cuidar de cada detalhe para deixar sua pausa mais gostosa. Você pode acompanhar as próximas etapas pelo site. ☕`,
    preparing:`Seu pedido #${reference} está sendo preparado com muito carinho por aqui. Já já tem coisa gostosa chegando à sua pausa! ☕`,
    ready:order.fulfillment==='pickup'?`Seu pedido #${reference} ficou prontinho e está esperando por você na cafeteria! Vai ser um prazer te receber. Até já! ☕`:null,
    out_for_delivery:`Seu pedido #${reference} saiu para entrega! Preparamos tudo com carinho e esperamos deixar seu dia um pouquinho mais gostoso. Acompanhe a entrega pelo site. Até já! ☕`,
    completed:`Seu pedido #${reference} foi concluído. Obrigado por dividir sua pausa com a Aroma & Tempo! Que cada gole e cada pedacinho tragam um momento gostoso para o seu dia. Volte sempre! ☕`,
  }[order.status];
  return body?`${greetings}\n\n${body}\n\nCom carinho, equipe Aroma & Tempo.`:null;
}

export function prepareCustomerMessage(db,order){
  if(!order.whatsappUpdates)return;
  const message=customerMessage(order);
  if(!message)return;
  db.prepare('INSERT OR IGNORE INTO customer_messages(id,order_id,event,recipient,body,state,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(),order.id,order.status,whatsappNumber(order.phone),message,'awaiting_configuration',new Date().toISOString());
}
