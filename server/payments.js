import { MercadoPagoConfig, Preference, Payment, WebhookSignatureValidator } from 'mercadopago';

export function paymentClient(env) {
  return new MercadoPagoConfig({ accessToken: env.MP_ACCESS_TOKEN, options: { timeout: 10000 } });
}

export async function checkoutPreference(order, env) {
  if (env.DEMO_MODE !== 'false') return { demo: true };
  if (!env.MP_ACCESS_TOKEN || !env.MP_WEBHOOK_SECRET || !env.PUBLIC_URL?.startsWith('https://')) throw new Error('Pagamento online não configurado.');
  const client = paymentClient(env);
  const preference = await new Preference(client).create({ body: {
    external_reference: order.id,
    items: [{ id: order.id, title: `Aroma & Tempo · pedido ${order.id.slice(0,8)}`, quantity: 1, currency_id: 'BRL', unit_price: order.totalCents / 100 }],
    notification_url: `${env.PUBLIC_URL}/api/payments/webhook`,
    back_urls: Object.fromEntries(['success','failure','pending'].map(s => [s, `${env.PUBLIC_URL}/?payment=${s}#orders`])),
    auto_return: 'approved',
  } });
  return { url: preference.init_point, preferenceId: preference.id };
}

export async function verifiedPayment(req, env) {
  const id = String(req.query['data.id'] || '');
  WebhookSignatureValidator.validate({ xSignature: req.headers['x-signature'], xRequestId: req.headers['x-request-id'], dataId: id, secret: env.MP_WEBHOOK_SECRET });
  return new Payment(paymentClient(env)).get({ id });
}
