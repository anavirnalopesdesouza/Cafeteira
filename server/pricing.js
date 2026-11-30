import { business } from '../src/data/business.js';

export function quoteOrder(input, catalog, context = {}) {
  if (!input.cart || typeof input.cart !== 'object' || Array.isArray(input.cart)) throw new Error('Sacola inválida.');
  const keys = Object.keys(input.cart);
  if (!keys.length || keys.length > 30) throw new Error('Adicione produtos à sacola.');
  const items = keys.map(id => {
    const p = catalog.find(p => p.id === id);
    const quantity = input.cart[id];
    if (!p || !Number.isInteger(quantity) || quantity < 1 || quantity > 20 || quantity > p.stock) throw new Error('Quantidade indisponível no estoque.');
    const customization = String(input.customizations?.[id] || '').trim().slice(0, 80);
    if (p.customizable && !customization) throw new Error(`Informe a personalização de ${p.name}.`);
    if (p.variants && !p.variants.includes(customization)) throw new Error(`Escolha ${p.variantLabel?.toLowerCase() || 'a temperatura da bebida'} de ${p.name}.`);
    return { id, name: p.name, quantity, unitCents: Math.round(p.price * 100), customization, eta: p.eta };
  });
  const subtotalCents = items.reduce((s, p) => s + p.quantity * p.unitCents, 0);
  const fulfillment = input.fulfillment || 'pickup';
  if (!['pickup', 'delivery'].includes(fulfillment)) throw new Error('Escolha retirada ou entrega.');
  const zone = fulfillment === 'delivery' ? business.delivery.find(z => z.id === input.zone) : null;
  if (fulfillment === 'delivery' && !zone) throw new Error('Escolha um bairro atendido.');
  if (zone && subtotalCents < Math.round(zone.min * 100)) throw new Error(`Pedido mínimo para ${zone.name}: R$ ${zone.min.toFixed(2)} em produtos.`);
  const shippingCents = zone ? Math.round(zone.fee * 100) : 0;
  const code = String(input.coupon || '').trim().toUpperCase();
  const coupon = code ? business.coupons.find(c => c.code === code) : null;
  if (code && !coupon) throw new Error('Cupom não encontrado.');
  if (coupon && subtotalCents < coupon.min * 100) throw new Error(`Este cupom exige R$ ${coupon.min.toFixed(2)} em produtos.`);
  if (coupon?.firstOnly && context.previousOrders > 0) throw new Error('Cupom válido apenas na primeira compra.');
  if (coupon?.shipping && !zone) throw new Error('Cupom de frete válido apenas para delivery.');
  if (code && input.redeemGift) throw new Error('Escolha cupom ou brinde. Os benefícios não acumulam.');
  if (input.redeemGift && !(context.gifts > 0)) throw new Error('Você ainda não possui brinde disponível.');
  const discountCents = coupon?.percent ? Math.min(Math.round(subtotalCents * coupon.percent / 100), coupon.cap * 100) : 0;
  const shippingDiscountCents = coupon?.shipping ? shippingCents : 0;
  if (input.redeemGift) {
    const coado=catalog.find(p=>p.id==='coado');
    if(!coado||coado.stock<(input.cart.coado||0)+1)throw new Error('O brinde está indisponível no estoque. Tente em outro pedido.');
    items.push({ id: 'gift-coado', name: business.loyalty.gift + ' · brinde', quantity: 1, unitCents: 0, customization: '' });
  }
  return { items, subtotalCents, shippingCents, discountCents, shippingDiscountCents, totalCents: subtotalCents + shippingCents - discountCents - shippingDiscountCents, fulfillment, zone: zone?.name || '', eta: zone?.eta || '15–25 min', coupon: code, redeemGift: Boolean(input.redeemGift), madeToOrder: items.some(p => p.customization && catalog.find(item=>item.id===p.id)?.customizable) };
}
