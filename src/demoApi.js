import { products } from './data/products.js';
import { business } from './data/business.js';
import { quoteOrder } from '../server/pricing.js';
import { customerMessage, whatsappNumber } from './customerMessages.js';
import { basePath } from './paths.js';

const databaseKey = 'aroma-browser-demo-v1';
const sessionKey = 'aroma-browser-session-v1';
const stamp = () => new Date().toISOString();
const trim = (value, max = 100) => String(value || '').trim().slice(0, max);
const ensure = (condition, message) => { if (!condition) throw new Error(message); };
const publicUser = user => user ? Object.fromEntries(['id', 'name', 'email', 'phone', 'marketing'].map(key => [key, user[key]])) : null;

async function passwordHash(password, salt) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', bytes.encode(password), 'PBKDF2', false, ['deriveBits']);
  const hash = await crypto.subtle.deriveBits({name:'PBKDF2', salt:bytes.encode(salt), iterations:100000, hash:'SHA-256'}, key, 256);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

// This is a local simulator, never an authentication or payment backend.
// Serializing calls prevents overlapping localStorage read/modify/write cycles.
export function createDemoApi({ storage, sessions, origin }) {
  let pending = Promise.resolve();
  async function request(path, { method = 'GET', body = {}, headers = {} } = {}) {
    let state;
    try {
      state = JSON.parse(storage.getItem(databaseKey) || 'null') || {
        users:[], orders:[], requests:[], resets:[], outbox:[], messages:[],
        inventory:Object.fromEntries(products.map(product => [product.id, product.stock])),
      };
    } catch { throw new Error('Não foi possível abrir os dados desta demonstração. Limpe os dados do site no navegador para recomeçar.'); }
    let session;
    try { session = JSON.parse(sessions.getItem(sessionKey) || 'null'); } catch { session = null; }
    let user = state.users.find(item => item.id === session?.id && item.version === session?.version);
    const login = account => { sessions.setItem(sessionKey, JSON.stringify({id:account.id, version:account.version})); user = account; };
    const catalog = () => products.map(product => ({...product, stock:state.inventory[product.id]}));
    const ordersFor = id => state.orders.filter(order => order.userId === id);
    const visibleOrder = ({ userId, requestKey, ...order }) => order;
    const loyalty = id => {
      const orders = ordersFor(id);
      const completed = orders.filter(order => order.status === 'completed' && order.paymentStatus === 'approved').length;
      const used = orders.filter(order => order.redeemGift && !['cancelled','refunded','expired'].includes(order.status)).length;
      return {completed, progress:completed % business.loyalty.threshold, gifts:Math.max(0, Math.floor(completed / business.loyalty.threshold) - used), threshold:business.loyalty.threshold};
    };
    const context = () => ({gifts:loyalty(user.id).gifts, previousOrders:ordersFor(user.id).filter(order => !['cancelled','expired','refunded'].includes(order.status)).length});
    const message = order => {
      const body = order.whatsappUpdates && customerMessage(order);
      if (body && !state.messages.some(item => item.order_id === order.id && item.event === order.status)) {
        state.messages.unshift({id:crypto.randomUUID(), order_id:order.id, event:order.status, recipient:whatsappNumber(order.phone), body, state:'awaiting_configuration', created_at:stamp()});
      }
    };
    const save = order => { order.updatedAt = stamp(); message(order); return visibleOrder(order); };
    const restock = order => { for (const item of order.items) state.inventory[item.id === 'gift-coado' ? 'coado' : item.id] += item.quantity; };
    for (const order of state.orders) {
      if (order.status === 'awaiting_payment' && Date.parse(order.createdAt) < Date.now() - 1800000) {
        restock(order); order.status = 'expired'; order.paymentStatus = 'expired'; save(order);
      }
    }
    const authenticated = () => ensure(user, 'Entre na sua conta para continuar.');
    const owned = id => {
      const order = state.orders.find(order => order.id === id && order.userId === user.id);
      ensure(order, 'Pedido não encontrado.'); return order;
    };
    const advance = order => {
      const next = {received:'preparing', preparing:'ready', ready:order.fulfillment === 'delivery' ? 'out_for_delivery' : 'completed', out_for_delivery:'completed'}[order.status];
      ensure(next && next === body.status, 'Transição de status inválida.');
      ensure(body.status !== 'preparing' || order.payment !== 'mercadopago' || order.paymentStatus === 'approved', 'Confirme o pagamento antes de preparar.');
      if (next === 'completed' && order.paymentStatus !== 'approved') {
        ensure(body.confirmPayment === true, 'Confirme o recebimento simulado na entrega.'); order.paymentStatus = 'approved';
      }
      order.status = next; return save(order);
    };
    async function route() {
      if (path === '/health' && method === 'GET') return {ok:true, demo:true};
      if (path === '/store' && method === 'GET') return {business, products:catalog(), demo:true};
      if (path === '/me' && method === 'GET') return {user:publicUser(user), loyalty:user ? loyalty(user.id) : null};
      if (path === '/auth/register' && method === 'POST') {
        const name = trim(body.name, 60), email = trim(body.email, 160).toLowerCase(), phone = trim(body.phone, 30), password = String(body.password || '');
        ensure(name && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && phone.replace(/\D/g,'').length >= 10 && password.length >= 10 && password.length <= 128 && body.acceptTerms === true, 'Informe nome, e-mail, telefone, senha de 10 a 128 caracteres e aceite os termos.');
        ensure(!state.users.some(user => user.email === email), 'Esta conta já existe neste navegador. Entre na conta existente.');
        const salt = crypto.randomUUID();
        const account = {id:crypto.randomUUID(), name, email, phone, marketing:body.marketing === true, salt, hash:await passwordHash(password, salt), version:0};
        state.users.push(account); login(account); return {user:publicUser(account), loyalty:loyalty(account.id)};
      }
      if (path === '/auth/login' && method === 'POST') {
        const account = state.users.find(user => user.email === trim(body.email, 160).toLowerCase());
        ensure(account && account.hash === await passwordHash(String(body.password || ''), account.salt), 'E-mail ou senha incorretos.');
        login(account); return {user:publicUser(account), loyalty:loyalty(account.id)};
      }
      if (path === '/auth/logout' && method === 'POST') { sessions.removeItem(sessionKey); return {ok:true}; }
      if (path === '/auth/forgot' && method === 'POST') {
        const account = state.users.find(user => user.email === trim(body.email, 160).toLowerCase());
        if (account) {
          const token = crypto.randomUUID();
          state.resets.push({token, userId:account.id, expires:Date.now() + 1800000});
          state.outbox.unshift({id:crypto.randomUUID(), recipient:account.email, link:`${origin}${basePath}?reset=${token}#account`, created_at:stamp()});
        }
        return {message:'Se a conta existir neste navegador, as instruções estarão na caixa de e-mail simulada do Painel da empresa, na página inicial. Nenhum e-mail externo foi enviado.'};
      }
      if (path === '/auth/reset' && method === 'POST') {
        const reset = state.resets.find(reset => reset.token === body.token && reset.expires > Date.now());
        const password = String(body.password || '');
        ensure(reset && password.length >= 10 && password.length <= 128, 'Link inválido ou senha fora dos limites.');
        const account = state.users.find(user => user.id === reset.userId);
        account.salt = crypto.randomUUID(); account.hash = await passwordHash(password, account.salt); account.version++;
        state.resets = state.resets.filter(reset => reset.userId !== account.id); return {ok:true};
      }
      if (path.startsWith('/admin')) {
        ensure((headers['X-Admin-Key'] || headers['x-admin-key']) === 'aroma-demo-admin-local-2026', 'Chave administrativa inválida.');
        if (path === '/admin' && method === 'GET') return {orders:state.orders.map(visibleOrder), inventory:catalog(), requests:state.requests, outbox:state.outbox};
        if (path === '/admin/customer-messages' && method === 'GET') return {connected:false, mode:'prepared', messages:state.messages};
        const inventoryId = path.match(/^\/admin\/inventory\/([^/]+)$/)?.[1];
        if (inventoryId && method === 'PATCH') {
          ensure(Object.hasOwn(state.inventory, inventoryId), 'Produto não encontrado.');
          ensure(Number.isInteger(body.stock) && body.stock >= 0 && body.stock <= 10000, 'Estoque deve ser um número de 0 a 10000.');
          state.inventory[inventoryId] = body.stock; return {ok:true};
        }
        const orderId = path.match(/^\/admin\/orders\/([^/]+)$/)?.[1];
        if (orderId && method === 'PATCH') {
          const order = state.orders.find(order => order.id === orderId); ensure(order, 'Pedido não encontrado.'); return {order:advance(order)};
        }
        throw new Error('Rota não encontrada.');
      }
      authenticated();
      if (path === '/me' && method === 'PATCH') {
        ensure(trim(body.name, 60) && trim(body.phone, 30).replace(/\D/g,'').length >= 10, 'Informe nome e telefone válidos.');
        Object.assign(user, {name:trim(body.name, 60), phone:trim(body.phone, 30), marketing:body.marketing === true}); return {user:publicUser(user)};
      }
      if (path === '/me/export' && method === 'GET') return {profile:publicUser(user), orders:ordersFor(user.id).map(visibleOrder), requests:state.requests.filter(request => request.userId === user.id)};
      if (path === '/me/requests' && method === 'POST') {
        ensure(['privacy','cancellation','support','deletion'].includes(body.kind) && trim(body.message, 1000), 'Informe o tipo e a descrição da solicitação.');
        const id = crypto.randomUUID(); state.requests.unshift({id, userId:user.id, kind:body.kind, message:trim(body.message, 1000), created_at:stamp()});
        return {id, message:'Solicitação registrada neste navegador. Nenhuma mensagem externa foi enviada.'};
      }
      if (path === '/quote' && method === 'POST') return quoteOrder(body, catalog(), context());
      if (path === '/orders' && method === 'GET') return {orders:ordersFor(user.id).map(visibleOrder), loyalty:loyalty(user.id)};
      if (path === '/orders' && method === 'POST') {
        const requestKey = headers['Idempotency-Key'] || headers['idempotency-key'];
        ensure(/^[a-zA-Z0-9-]{16,80}$/.test(requestKey || ''), 'Identificador de pedido inválido.');
        const existing = ordersFor(user.id).find(order => order.requestKey === requestKey);
        if (existing) return {order:visibleOrder(existing), loyalty:loyalty(user.id)};
        ensure(body.acceptTerms === true, 'Confira e aceite os termos antes de confirmar o pedido.');
        const quote = quoteOrder(body, catalog(), context());
        ensure(['mercadopago','cash','card'].includes(body.payment), 'Escolha uma forma de pagamento.');
        if (body.whatsappUpdates === true) whatsappNumber(user.phone);
        const address = quote.fulfillment === 'delivery' ? Object.fromEntries(['street','number','cep','complement','reference','recipient','instructions'].map(key => [key, trim(body.address?.[key], key === 'instructions' ? 300 : 100)])) : null;
        ensure(!address || address.street && address.number && /^\d{5}-?\d{3}$/.test(address.cep), 'Preencha rua, número e CEP válido para entrega.');
        const changeFor = body.payment === 'cash' && body.changeFor ? Math.round(Number(body.changeFor) * 100) : null;
        ensure(changeFor === null || Number.isFinite(changeFor) && changeFor >= quote.totalCents, 'Valor de troco menor que o total.');
        const order = {...quote, id:crypto.randomUUID(), userId:user.id, requestKey, createdAt:stamp(), updatedAt:stamp(), termsAcceptedAt:stamp(), termsVersion:'demo-2026-11-13', whatsappUpdates:body.whatsappUpdates === true, whatsappConsentAt:body.whatsappUpdates === true ? stamp() : null, name:user.name, phone:user.phone, address, payment:body.payment, paymentStatus:'pending', status:body.payment === 'mercadopago' ? 'awaiting_payment' : 'received', notes:trim(body.notes, 300), changeFor, demo:true};
        for (const item of order.items) state.inventory[item.id === 'gift-coado' ? 'coado' : item.id] -= item.quantity;
        state.orders.unshift(order); message(order); return {order:visibleOrder(order), loyalty:loyalty(user.id)};
      }
      const action = path.match(/^\/orders\/([^/]+)\/(demo-payment|demo-progress|cancel)$/);
      if (action && method === 'POST') {
        const order = owned(action[1]);
        if (action[2] === 'demo-payment') {
          ensure(order.payment === 'mercadopago' && order.status === 'awaiting_payment', 'Este pedido não pode receber simulação de pagamento.');
          ensure(['approved','rejected'].includes(body.result), 'Resultado inválido.');
          order.paymentStatus = body.result; if (body.result === 'approved') order.status = 'received'; save(order);
        } else if (action[2] === 'demo-progress') advance(order);
        else {
          ensure(['awaiting_payment','received','cancelled','refunded','expired'].includes(order.status), 'Preparo já iniciado. Solicite atendimento para avaliar o cancelamento.');
          if (['awaiting_payment','received'].includes(order.status)) {
            restock(order); order.status = order.paymentStatus === 'approved' ? 'refunded' : 'cancelled';
            if (order.paymentStatus === 'approved') order.paymentStatus = 'refunded'; save(order);
          }
        }
        return {order:visibleOrder(order), loyalty:loyalty(user.id)};
      }
      throw new Error('Rota não encontrada.');
    }
    const result = await route();
    try { storage.setItem(databaseKey, JSON.stringify(state)); }
    catch { throw new Error('Não foi possível salvar a demonstração. Permita o armazenamento do site ou libere espaço no navegador.'); }
    return structuredClone(result);
  }
  return (path, options) => {
    const result = pending.then(() => request(path, options));
    pending = result.catch(() => {}); return result;
  };
}

let client;
export function demoApi(path, options) {
  client ||= createDemoApi({storage:localStorage, sessions:sessionStorage, origin:window.location.origin});
  return client(path, options);
}
