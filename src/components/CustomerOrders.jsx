import { useEffect, useState } from 'react';
import OrderTimeline from './OrderTimeline.jsx';
import { api, downloadJSON } from '../api.js';
import { money } from '../data/products.js';
import { business } from '../data/business.js';

export const statuses={awaiting_payment:'Aguardando pagamento',received:'Recebido',preparing:'Em preparo',ready:'Pronto',out_for_delivery:'Saiu para entrega',completed:'Concluído',cancelled:'Cancelado',refunded:'Reembolsado (simulado)',expired:'Reserva expirada'};
export function orderWhatsApp(order){
  const lines=[`Olá! Gostaria de conversar sobre o pedido #${order.id.slice(0,8)}.`,...order.items.map(p=>`${p.quantity} x ${p.name}${p.customization?` (${p.customization})`:''}`),`Total: ${money(order.totalCents/100)}`,'Esta mensagem é apenas uma demonstração, sem solicitação de preparo ou cobrança.'];
  return `https://wa.me/${business.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
}
export default function CustomerOrders({shop}){
  useEffect(()=>{if(!shop.user)return;const timer=setInterval(()=>{if(document.visibilityState==='visible')shop.refresh()},30000);return()=>clearInterval(timer)},[shop.user?.id,shop.refresh]);
  const [error,setError]=useState(''),[busy,setBusy]=useState('');
  async function act(order,action,body){setBusy(order.id);setError('');try{await api(`/orders/${order.id}/${action}`,{method:'POST',body:body||{}});await shop.refresh()}catch(e){setError(e.message)}finally{setBusy('')}}
  return <section className="shell history-section" id="orders"><div className="section-head"><div><p className="section-kicker">Da bancada até você</p><h2 className="section-title">Meus pedidos</h2></div><button className="filter-btn" onClick={shop.refresh}>Atualizar pedidos</button></div><p>Acompanhe seu pedido por etapas. Atualização automática a cada 30 segundos enquanto a página estiver visível. Pedidos e pagamentos de testes.</p>{!shop.user?<a className="text-link" href="#account">Entre para acompanhar seus pedidos →</a>:!shop.orders.length?<p>Sua primeira pausa está esperando no cardápio.</p>:<div className="history-grid">{shop.orders.map(order=>{
    const next={received:'preparing',preparing:'ready',ready:order.fulfillment==='delivery'?'out_for_delivery':'completed',out_for_delivery:'completed'}[order.status];
    return <article className="history-card" key={order.id}><div className="order-card-top"><h3>#{order.id.slice(0,8)}</h3><span className={`status-pill status-${order.status}`}>{statuses[order.status]}</span></div><OrderTimeline order={order}/><p>{new Date(order.createdAt).toLocaleString('pt-BR')} · {order.fulfillment==='delivery'?'Delivery':'Retirada'}</p><ul>{order.items.map(p=><li key={p.id}>{p.quantity} × {p.name}{p.customization&&<small> · {p.customization}</small>}</li>)}</ul><p>Produtos: {money(order.subtotalCents/100)}<br/>Desconto: −{money(order.discountCents/100)}<br/>Entrega: {money((order.shippingCents-order.shippingDiscountCents)/100)}<br/><strong>Total: {money(order.totalCents/100)}</strong></p>{order.address&&<p>{order.address.street}, {order.address.number} · {order.zone}<br/>CEP {order.address.cep}{order.address.complement&&<><br/>{order.address.complement}</>}{order.address.reference&&<><br/>Referência: {order.address.reference}</>}{order.address.recipient&&<><br/>Recebedor: {order.address.recipient}</>}{order.address.instructions&&<><br/>Orientações: {order.address.instructions}</>}</p>}<p>Pagamento: {order.payment==='mercadopago'?'Mercado Pago simulado':order.payment==='cash'?'Dinheiro simulado':'Cartão simulado'} · {order.paymentStatus==='approved'?'aprovado':order.paymentStatus==='refunded'?'reembolsado':order.paymentStatus==='rejected'?'recusado':'pendente'}</p>
    {order.status==='awaiting_payment'&&<><button className="button-primary checkout-button" disabled={Boolean(busy)} onClick={()=>act(order,'demo-payment',{result:'approved'})}>Simular pagamento aprovado</button><button className="back-button" disabled={Boolean(busy)} onClick={()=>act(order,'demo-payment',{result:'rejected'})}>Simular recusa</button></>}
    {next&&<button className="add-button demo-progress" disabled={Boolean(busy)} onClick={()=>act(order,'demo-progress',{status:next,confirmPayment:true})}>Simular: {statuses[next]} →</button>}
    {['awaiting_payment','received'].includes(order.status)&&<button className="back-button" disabled={Boolean(busy)} onClick={()=>act(order,'cancel')}>Cancelar pedido</button>}
    <button className="add-button receipt-button" onClick={()=>downloadJSON(order,`pedido-demo-${order.id.slice(0,8)}.json`)}>Baixar resumo do pedido ↓</button><a className="text-link" href={orderWhatsApp(order)} target="_blank" rel="noreferrer">Falar no WhatsApp ↗</a>
    </article>;
  })}</div>}{error&&<p className="form-error" role="alert">{error}</p>}</section>;
}
