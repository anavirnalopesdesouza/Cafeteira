import { browserDemo } from '../paths.js';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { business } from '../data/business.js';
import { money } from '../data/products.js';
import { totals } from '../cart.js';
import { useLegal } from './LegalReader.jsx';

export default function Checkout({open,onClose,cart,onChange,shop,onCreated,coupon,setCoupon,customizations,initialDelivery,onDeliveryChange}) {
  const openLegal=useLegal();
  const dialog=useRef(null),requestKey=useRef(null);
  const [step,setStep]=useState('cart'),[fulfillment,setFulfillment]=useState('pickup'),[zone,setZone]=useState('');
  const [payment,setPayment]=useState('mercadopago'),[address,setAddress]=useState({street:'',number:'',cep:'',complement:'',reference:'',recipient:'',instructions:''});
  const [whatsappUpdates,setWhatsappUpdates]=useState(false);
  const [notes,setNotes]=useState(''),[changeFor,setChangeFor]=useState(''),[redeemGift,setRedeemGift]=useState(false);
  const [quote,setQuote]=useState(null),[quoteError,setQuoteError]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[order,setOrder]=useState(null),[quoting,setQuoting]=useState(false);
  const {count,total}=totals(cart);
  const previousOpen=useRef(false);
  const input={cart,customizations,fulfillment,zone,coupon,redeemGift};
  useEffect(()=>{
    if(open){if(initialDelivery){setFulfillment(initialDelivery.fulfillment);setZone(initialDelivery.zone);if(initialDelivery.address)setAddress(initialDelivery.address)}setStep('cart');setError('');requestKey.current=crypto.randomUUID();if(!dialog.current.open)dialog.current.showModal()}
    else if(dialog.current.open)dialog.current.close();
  },[open]);
  useEffect(()=>{
    if(previousOpen.current&&!open&&onDeliveryChange)onDeliveryChange({fulfillment,zone,address});
    previousOpen.current=open;
  },[open,fulfillment,zone,address,onDeliveryChange]);
  useEffect(()=>{if(!shop.loyalty?.gifts)setRedeemGift(false)},[shop.loyalty?.gifts]);
  useEffect(()=>{if(!open)return;const old=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=old}},[open]);
  useEffect(()=>{
    setQuote(null);setQuoteError('');
    if(!open||!shop.user||!count||step==='done')return;
    let cancelled=false;setQuoting(true);
    const timer=setTimeout(async()=>{try{const result=await api('/quote',{method:'POST',body:input});if(!cancelled)setQuote(result)}catch(e){if(!cancelled)setQuoteError(e.message)}finally{if(!cancelled)setQuoting(false)}},200);
    return()=>{cancelled=true;clearTimeout(timer)};
  },[open,shop.user,cart,customizations,fulfillment,zone,coupon,redeemGift,step]);
  const goAccount=()=>{onClose();window.location.hash='account'};
  async function submit(e){
    e.preventDefault();if(busy||!quote)return;setBusy(true);setError('');
    try{
      const result=await api('/orders',{method:'POST',body:{...input,payment,address,notes,changeFor,whatsappUpdates,acceptTerms:new FormData(e.currentTarget).get('acceptTerms')==='on'},headers:{'Idempotency-Key':requestKey.current}});
      setOrder(result.order);setStep('done');setRedeemGift(false);setChangeFor('');setNotes('');setWhatsappUpdates(false);onCreated();setCoupon('');await shop.refresh();
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  async function demoPay(result){setBusy(true);setError('');try{const response=await api(`/orders/${order.id}/demo-payment`,{method:'POST',body:{result}});setOrder(response.order);await shop.refresh()}catch(e){setError(e.message)}finally{setBusy(false)}}
  return <dialog className="cart-dialog" ref={dialog} onClose={onClose} onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose()}} onCancel={e=>{if(busy)e.preventDefault()}} aria-labelledby="cartTitle"><div className="cart-panel">
    <div className="cart-head"><div><p className="section-kicker">Seu pedido, com carinho</p><h2 id="cartTitle">{step==='done'?'Pedido criado':step==='checkout'?'Detalhes da sua pausa':'Sua sacola'}</h2></div><button className="close-cart" disabled={busy} onClick={onClose} aria-label="Fechar sacola">×</button></div>
    {step==='done'&&order?<div className="order-complete"><span className="success-mark" aria-hidden="true">✓</span><h3>Pedido #{order.id.slice(0,8)}</h3><p>{browserDemo?'Registrado neste navegador.':'Registrado no servidor de demonstração.'} Não há preparo, entrega ou cobrança reais.</p><div className="order-summary"><p>{order.fulfillment==='delivery'?`Entrega: ${order.address.street}, ${order.address.number} · ${order.zone}`:'Retirada na cafeteria'}</p><p><strong>Total: {money(order.totalCents/100)}</strong></p><p>Pagamento: {order.payment==='mercadopago'?'Mercado Pago · simulado':'Na entrega/retirada · simulado'}</p><p>{order.paymentStatus==='approved'?'Pagamento simulado aprovado':order.paymentStatus==='rejected'?'Pagamento simulado recusado':'Aguardando pagamento simulado'}</p></div>
    {order.payment==='mercadopago'&&order.paymentStatus!=='approved'&&<div className="demo-payment"><h4>Mercado Pago · pagamento em teste</h4><p>Experimente o retorno de um pagamento sem usar cartão, Pix ou conta real.</p><button disabled={busy} className="button-primary checkout-button" onClick={()=>demoPay('approved')}>Simular pagamento aprovado</button><button disabled={busy} className="back-button" onClick={()=>demoPay('rejected')}>Simular pagamento recusado</button></div>}
    <button className="back-button" onClick={()=>{onClose();window.location.hash='orders'}}>Acompanhar meu pedido →</button></div>:<>
    <div className="cart-lines">{count?shop.catalog.filter(p=>cart[p.id]).map(p=><article className="cart-line" key={p.id}><div className="cart-product"><img src={p.image} alt=""/><div><h3>{p.name}</h3><p>{money(p.price)} cada</p>{customizations[p.id]&&<p>Personalização: {customizations[p.id]}</p>}</div></div><div className="quantity-control"><button disabled={busy} onClick={()=>onChange(p.id,-1)} aria-label={`Remover uma unidade de ${p.name}`}>−</button><span>{cart[p.id]}</span><button disabled={busy||cart[p.id]>=Math.min(p.stock,20)} onClick={()=>onChange(p.id,1)} aria-label={`Adicionar uma unidade de ${p.name}`}>+</button></div></article>):<div className="cart-empty"><span className="empty-cup">☕</span><p>Sua pausa está esperando.</p><button className="button-primary" onClick={onClose}>Explorar cardápio</button></div>}</div>
    {step==='checkout'&&count>0&&<form id="checkout" className="checkout-form" onSubmit={submit}>
      <p className="pickup-note">Pedido de {shop.user?.name} · {shop.user?.phone}</p>
      <fieldset><legend>Como prefere receber?</legend><div className="payment-options">{[['pickup','Retirar na casa'],['delivery','Delivery']].map(([id,label])=><label className={fulfillment===id?'selected':''} key={id}><input type="radio" name="fulfillment" checked={fulfillment===id} onChange={()=>setFulfillment(id)} disabled={busy}/>{label}</label>)}</div></fieldset>
      {fulfillment==='delivery'?<><label>Bairro de entrega<select value={zone} required disabled={busy} onChange={e=>setZone(e.target.value)}><option value="">Selecione o bairro</option>{business.delivery.map(z=><option value={z.id} key={z.id}>{z.name} · {money(z.fee)} · {z.eta}</option>)}</select></label><div className="field-pair"><label>Rua<input value={address.street} onChange={e=>setAddress({...address,street:e.target.value})} required maxLength={100} disabled={busy}/></label><label>Número<input value={address.number} onChange={e=>setAddress({...address,number:e.target.value})} required maxLength={15} disabled={busy}/></label></div><div className="field-pair"><label>CEP<input value={address.cep} onChange={e=>setAddress({...address,cep:e.target.value})} required pattern="[0-9]{5}-?[0-9]{3}" placeholder="60000-000" disabled={busy}/></label><label>Complemento<input value={address.complement} onChange={e=>setAddress({...address,complement:e.target.value})} maxLength={100} disabled={busy}/></label></div><label>Ponto de referência (opcional)<input value={address.reference||''} onChange={e=>setAddress({...address,reference:e.target.value})} maxLength={200} disabled={busy}/></label><label>Quem vai receber? (opcional)<input value={address.recipient||''} onChange={e=>setAddress({...address,recipient:e.target.value})} maxLength={60} disabled={busy}/></label><label>Orientações para a entrega (opcional)<textarea value={address.instructions||''} onChange={e=>setAddress({...address,instructions:e.target.value})} maxLength={300} disabled={busy}/></label><small>Áreas, CEP e prazos demonstrativos em Fortaleza. Não há entrega real.</small></>:<p className="checkout-disclaimer">Retirada: {business.address}. {business.hours}.</p>}
      <label>Cupom de desconto<input value={coupon} onChange={e=>setCoupon(e.target.value.toUpperCase())} maxLength={30} placeholder="Ex.: BEMVINDO10" disabled={busy}/></label>
      {shop.loyalty?.gifts>0&&<label className="check-label"><input type="checkbox" checked={redeemGift} onChange={e=>setRedeemGift(e.target.checked)} disabled={busy}/>Resgatar 1 coado da casa de brinde ({shop.loyalty.gifts} disponível)</label>}
      <fieldset><legend>Como prefere pagar?</legend><div className="payment-options">{[['mercadopago','Mercado Pago · Pix/cartão'],['card','Cartão na entrega'],['cash','Dinheiro']].map(([id,label])=><label key={id} className={payment===id?'selected':''}><input type="radio" name="payment" checked={payment===id} onChange={()=>setPayment(id)} disabled={busy}/>{label}</label>)}</div></fieldset>
      {payment==='cash'&&<label>Troco para quanto? (opcional)<input type="number" min={(quote?.totalCents||0)/100} step="0.01" value={changeFor} onChange={e=>setChangeFor(e.target.value)} disabled={busy}/></label>}
      <label className="check-label"><input type="checkbox" checked={whatsappUpdates} onChange={e=>setWhatsappUpdates(e.target.checked)} disabled={busy}/>Quero receber atualizações do pedido no meu WhatsApp ({shop.user?.phone}).</label><p className="fine-print">Envio automático ainda não conectado. A equipe pode abrir a mensagem pronta e enviar manualmente.</p><label>Observações<textarea value={notes} onChange={e=>setNotes(e.target.value)} maxLength={300} rows={2} disabled={busy}/></label>
      <div className="legal-links"><button type="button" className="legal-link" disabled={busy} onClick={()=>openLegal('terms')}>Ler termos de compra e entrega</button><button type="button" className="legal-link" disabled={busy} onClick={()=>openLegal('privacy')}>Ler política de privacidade</button></div><label className="check-label"><input type="checkbox" name="acceptTerms" required disabled={busy}/>Conferi os itens, o total, a entrega e os termos de uso.</label>
      {quote?.madeToOrder&&<p className="pickup-note">Personalizados: acrescente 3 dias úteis ao prazo de entrega.</p>}
    </form>}
    <div className="cart-bottom">{quoteError&&<p role="alert" className="form-error">{quoteError}</p>}{shop.user&&quoting&&count>0&&<p className="fine-print">Calculando total…</p>}<div className="summary-row"><span>Produtos</span><span>{money((quote?.subtotalCents??Math.round(total*100))/100)}</span></div><div className="summary-row"><span>Descontos</span><span>− {money((quote?.discountCents||0)/100)}</span></div><div className="summary-row"><span>{fulfillment==='delivery'?'Taxa de entrega':'Retirada na casa'}</span><span>{quote?money((quote.shippingCents-quote.shippingDiscountCents)/100):fulfillment==='delivery'?(zone?'Aguardando cálculo':'Selecione o bairro'):'Grátis'}</span></div><div className="cart-total"><span>{quote?'Total':'Subtotal estimado'}</span><span>{quote?money(quote.totalCents/100):money(total)}</span></div>
    {!shop.user?<button className="button-primary checkout-button" onClick={goAccount} disabled={!count}>Entrar para continuar →</button>:step==='cart'?<button className="button-primary checkout-button" disabled={!count||shop.loading} onClick={()=>setStep('checkout')}>Continuar para os detalhes →</button>:<><button className="button-primary checkout-button" type="submit" form="checkout" disabled={!quote||busy||quoting}>{busy?'Registrando…':'Confirmar pedido →'}</button><button className="back-button" disabled={busy} onClick={()=>setStep('cart')}>← Voltar à sacola</button></>}
    </div></>}{error&&<p className="form-error checkout-error" role="alert">{error}</p>}
  </div></dialog>;
}
