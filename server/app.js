import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { randomBytes, randomUUID, createHash, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import nodemailer from 'nodemailer';
import { business } from '../src/data/business.js';
import { products } from '../src/data/products.js';
import { transaction } from './store.js';
import { quoteOrder } from './pricing.js';
import { checkoutPreference } from './payments.js';
import { prepareCustomerMessage, whatsappNumber } from './customerMessages.js';

const scrypt = promisify(scryptCallback);
const digest = value => createHash('sha256').update(value).digest('hex');
const now = () => new Date().toISOString();
const fail = (message, status=400) => Object.assign(new Error(message), { status });
const text = (value,max=100) => String(value || '').trim().slice(0,max);
function account(user) { if (!user) return null; return { id:user.id, name:user.name, email:user.email, phone:user.phone, marketing:Boolean(user.marketing) }; }

export function createApp(db, env = process.env) {
  // This checkout contains a fictitious business. Prevent accidental live charging.
  if (env.DEMO_MODE === 'false') throw new Error('Empresa fictícia: operação real bloqueada. Substitua cadastro, políticas e configuração e conclua a homologação antes de habilitar produção.');
  const app=express();
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(express.json({ limit:'32kb' }));
  app.use('/api', (req,res,next)=>{res.setHeader('Cache-Control','no-store');next()});
  app.use('/api', rateLimit({ windowMs: 60000, limit: 200, message:{error:'Muitas solicitações. Aguarde um minuto e tente novamente.'}, standardHeaders:'draft-8', legacyHeaders:false }));
  const authLimit=rateLimit({ windowMs:900000, limit:30, message:{error:'Muitas tentativas. Aguarde 15 minutos.'}, standardHeaders:'draft-8',legacyHeaders:false });
  const origins = new Set(['http://localhost:5173','http://127.0.0.1:5173', env.PUBLIC_URL || 'http://127.0.0.1:3001']);
  app.use('/api',(req,res,next)=>{
    if (!['GET','HEAD'].includes(req.method) && !origins.has(req.headers.origin)) return res.status(403).json({error:'Origem da solicitação não permitida.'});
    next();
  });
  app.use((req,res,next)=>{
    const token=req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith('aroma_session='))?.slice(14);
    if(token) req.user=db.prepare('SELECT users.* FROM users JOIN sessions ON sessions.user_id=users.id WHERE sessions.token=? AND sessions.expires>?').get(digest(token),Date.now());
    next();
  });
  const authenticated=(req,res,next)=>req.user?next():res.status(401).json({error:'Entre na sua conta para continuar.'});
  const admin=(req,res,next)=>{
    const key=String(req.headers['x-admin-key']||'');
    const adminKey=env.ADMIN_KEY||'aroma-demo-admin-local-2026';
    if(!timingSafeEqual(Buffer.from(digest(key)),Buffer.from(digest(adminKey)))) return res.status(403).json({error:'Chave administrativa inválida.'});
    next();
  };
  const catalog=()=>products.map(p=>({...p,stock:db.prepare('SELECT stock FROM inventory WHERE id=?').get(p.id).stock}));
  const userOrders=id=>db.prepare('SELECT body FROM orders WHERE user_id=? ORDER BY created_at DESC').all(id).map(row=>JSON.parse(row.body));
  function loyalty(userId) {
    const orders=userOrders(userId);
    const completed=orders.filter(o=>o.status==='completed'&&o.paymentStatus==='approved').length;
    const used=orders.filter(o=>o.redeemGift&&!['cancelled','refunded','expired'].includes(o.status)).length;
    return { completed, progress:completed%business.loyalty.threshold, gifts:Math.max(0,Math.floor(completed/business.loyalty.threshold)-used), threshold:business.loyalty.threshold };
  }
  function context(id) { return {gifts:loyalty(id).gifts,previousOrders:userOrders(id).filter(o=>!['cancelled','expired','refunded'].includes(o.status)).length}; }
  function session(res,id) {
    const token=randomBytes(32).toString('hex');
    db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());
    db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),id,Date.now()+7*86400000);
    res.cookie('aroma_session',token,{httpOnly:true,sameSite:'strict',secure:env.NODE_ENV==='production',maxAge:7*86400000,path:'/'});
  }
  function save(order,event) {
    order.updatedAt=now();
    db.prepare('UPDATE orders SET body=? WHERE id=?').run(JSON.stringify(order),order.id);
    db.prepare('INSERT INTO audit(order_id,event,created_at) VALUES(?,?,?)').run(order.id,event,now());
    prepareCustomerMessage(db,order);
    return order;
  }
  function owned(id,userId) {
    const row=db.prepare('SELECT body FROM orders WHERE id=? AND user_id=?').get(id,userId);
    if(!row) throw fail('Pedido não encontrado.',404);
    return JSON.parse(row.body);
  }
  function restock(order) {
    for(const item of order.items) db.prepare('UPDATE inventory SET stock=stock+? WHERE id=?').run(item.quantity,item.id==='gift-coado'?'coado':item.id);
  }
  function advance(order, body) {
    const transitions={received:['preparing'],preparing:['ready'],ready:order.fulfillment==='delivery'?['out_for_delivery']:['completed'],out_for_delivery:['completed']};
    if(!transitions[order.status]?.includes(body.status))throw fail('Transição de status inválida.');
    if(body.status==='preparing'&&order.payment==='mercadopago'&&order.paymentStatus!=='approved')throw fail('Confirme o pagamento antes de preparar.');
    if(body.status==='completed'&&order.paymentStatus!=='approved') {if(body.confirmPayment!==true)throw fail('Confirme o recebimento simulado na entrega.');order.paymentStatus='approved';}
    order.status=body.status;return save(order,`Status alterado: ${body.status}`);
  }
  function expireReservations() {
    transaction(db,()=>{
      for(const row of db.prepare('SELECT body FROM orders').all()) {
        const order=JSON.parse(row.body);
        if(order.status==='awaiting_payment'&&Date.parse(order.createdAt)<Date.now()-30*60000) {
          restock(order);order.status='expired';order.paymentStatus='expired';save(order,'Reserva expirada');
        }
      }
    });
  }
  app.get('/api/health',(req,res)=>res.json({ok:true,demo:true}));
  app.get('/api/store',(req,res)=>{expireReservations();res.json({business,products:catalog(),demo:true,paymentProvider:'Mercado Pago · simulação'})});
  app.get('/api/me',(req,res)=>res.json({user:account(req.user),loyalty:req.user?loyalty(req.user.id):null}));
  app.post('/api/auth/register',authLimit,async(req,res)=>{
    const name=text(req.body.name,60),email=text(req.body.email,160).toLowerCase(),phone=text(req.body.phone,30),password=String(req.body.password||'');
    if(!name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||phone.replace(/\D/g,'').length<10||password.length<10||password.length>128||req.body.acceptTerms!==true)throw fail('Informe nome, e-mail, telefone, senha de 10 a 128 caracteres e aceite os termos.');
    const salt=randomBytes(16).toString('hex');
    const hash=Buffer.from(await scrypt(password,salt,64)).toString('hex');
    const id=randomUUID();
    try{db.prepare('INSERT INTO users(id,email,password,name,phone,marketing,created_at) VALUES(?,?,?,?,?,?,?)').run(id,email,`${salt}:${hash}`,name,phone,req.body.marketing===true?1:0,now())}catch{throw fail('Não foi possível criar a conta. Verifique seus dados ou entre na conta existente.',409)}
    session(res,id);res.status(201).json({user:account(db.prepare('SELECT * FROM users WHERE id=?').get(id)),loyalty:loyalty(id)});
  });
  app.post('/api/auth/login',authLimit,async(req,res)=>{
    const user=db.prepare('SELECT * FROM users WHERE email=?').get(text(req.body.email,160).toLowerCase());
    const [salt,hash]=(user?.password||`${'0'.repeat(32)}:${'0'.repeat(128)}`).split(':');
    const key=Buffer.from(await scrypt(String(req.body.password||'').slice(0,128),salt,64));
    if(!user||!timingSafeEqual(Buffer.from(hash,'hex'),key))throw fail('E-mail ou senha incorretos.',401);
    session(res,user.id);res.json({user:account(user),loyalty:loyalty(user.id)});
  });
  app.post('/api/auth/logout',(req,res)=>{
    const token=req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith('aroma_session='))?.slice(14);
    if(token)db.prepare('DELETE FROM sessions WHERE token=?').run(digest(token));
    res.clearCookie('aroma_session',{path:'/'});res.json({ok:true});
  });
  app.post('/api/auth/forgot',authLimit,async(req,res)=>{
    const user=db.prepare('SELECT * FROM users WHERE email=?').get(text(req.body.email,160).toLowerCase());
    if(user){
      const token=randomBytes(32).toString('hex');
      db.prepare('INSERT INTO resets VALUES(?,?,?)').run(digest(token),user.id,Date.now()+1800000);
      const link=`${env.PUBLIC_URL||req.headers.origin}/?reset=${token}#account`;
      if(env.SMTP_HOST) {
        const mail=nodemailer.createTransport({host:env.SMTP_HOST,port:Number(env.SMTP_PORT||587),secure:env.SMTP_PORT==='465',auth:{user:env.SMTP_USER,pass:env.SMTP_PASSWORD}});
        await mail.sendMail({from:env.SMTP_FROM,to:user.email,subject:'Redefinir senha · Aroma & Tempo',text:`Abra ${link} para redefinir a senha. Válido por 30 minutos.`});
      } else db.prepare('INSERT INTO outbox VALUES(?,?,?,?)').run(randomUUID(),user.email,link,now());
    }
    res.json({message:env.SMTP_HOST?'Se a conta existir, você receberá as instruções por e-mail.':'Se a conta existir, as instruções estarão na caixa de e-mail simulada do Painel da empresa, na página inicial. Não enviamos e-mail externo sem SMTP.'});
  });
  app.post('/api/auth/reset',authLimit,async(req,res)=>{
    const row=db.prepare('SELECT * FROM resets WHERE token=? AND expires>?').get(digest(text(req.body.token,100)),Date.now());
    const password=String(req.body.password||'');
    if(!row||password.length<10||password.length>128)throw fail('Link inválido ou senha fora dos limites.');
    const salt=randomBytes(16).toString('hex'),key=Buffer.from(await scrypt(password,salt,64)).toString('hex');
    transaction(db,()=>{db.prepare('UPDATE users SET password=? WHERE id=?').run(`${salt}:${key}`,row.user_id);db.prepare('DELETE FROM resets WHERE user_id=?').run(row.user_id);db.prepare('DELETE FROM sessions WHERE user_id=?').run(row.user_id)});
    res.json({ok:true});
  });
  app.patch('/api/me',authenticated,(req,res)=>{
    const name=text(req.body.name,60),phone=text(req.body.phone,30);
    if(!name||phone.replace(/\D/g,'').length<10)throw fail('Informe nome e telefone válidos.');
    db.prepare('UPDATE users SET name=?,phone=?,marketing=? WHERE id=?').run(name,phone,req.body.marketing===true?1:0,req.user.id);
    res.json({user:account(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id))});
  });
  app.get('/api/me/export',authenticated,(req,res)=>res.json({profile:account(req.user),orders:userOrders(req.user.id),requests:db.prepare('SELECT id,kind,message,created_at FROM requests WHERE user_id=?').all(req.user.id)}));
  app.post('/api/me/requests',authenticated,(req,res)=>{
    const kind=text(req.body.kind,30),message=text(req.body.message,1000);
    if(!['privacy','cancellation','support','deletion'].includes(kind)||!message)throw fail('Informe o tipo e a descrição da solicitação.');
    const id=randomUUID();db.prepare('INSERT INTO requests VALUES(?,?,?,?,?)').run(id,req.user.id,kind,message,now());res.status(201).json({id,message:'Solicitação registrada na demonstração. Nenhuma mensagem externa foi enviada.'});
  });
  app.post('/api/quote',authenticated,(req,res)=>{expireReservations();res.json(quoteOrder(req.body,catalog(),context(req.user.id)))});
  app.get('/api/orders',authenticated,(req,res)=>{expireReservations();res.json({orders:userOrders(req.user.id),loyalty:loyalty(req.user.id)})});
  app.post('/api/orders',authenticated,(req,res)=>{
    expireReservations();
    const requestKey=text(req.headers['idempotency-key'],80);
    if(!/^[a-zA-Z0-9-]{16,80}$/.test(requestKey))throw fail('Identificador de pedido inválido.');
    const existing=db.prepare('SELECT body FROM orders WHERE user_id=? AND request_key=?').get(req.user.id,requestKey);
    if(existing)return res.json({order:JSON.parse(existing.body),loyalty:loyalty(req.user.id)});
    if(req.body.acceptTerms!==true)throw fail('Confira e aceite os termos antes de confirmar o pedido.');
    const order=transaction(db,()=>{
      const quote=quoteOrder(req.body,catalog(),context(req.user.id));
      if(!['mercadopago','cash','card'].includes(req.body.payment))throw fail('Escolha uma forma de pagamento.');
      if(req.body.whatsappUpdates===true)whatsappNumber(req.user.phone);
      const address=quote.fulfillment==='delivery'?{street:text(req.body.address?.street,100),number:text(req.body.address?.number,15),complement:text(req.body.address?.complement,100),cep:text(req.body.address?.cep,10),reference:text(req.body.address?.reference,200),recipient:text(req.body.address?.recipient,60),instructions:text(req.body.address?.instructions,300),zone:quote.zone}:null;
      if(address&&(!address.street||!address.number||address.cep.replace(/\D/g,'').length!==8))throw fail('Preencha rua, número e CEP válido para entrega.');
      const changeFor=req.body.payment==='cash'&&req.body.changeFor?Math.round(Number(req.body.changeFor)*100):null;
      if(changeFor!==null&&(!Number.isFinite(changeFor)||changeFor<quote.totalCents))throw fail('Valor de troco menor que o total.');
      const order={...quote,id:randomUUID(),createdAt:now(),updatedAt:now(),termsAcceptedAt:now(),termsVersion:'demo-2026-11-13',whatsappUpdates:req.body.whatsappUpdates===true,whatsappConsentAt:req.body.whatsappUpdates===true?now():null,name:req.user.name,phone:req.user.phone,address,payment:req.body.payment,paymentStatus:'pending',status:req.body.payment==='mercadopago'?'awaiting_payment':'received',notes:text(req.body.notes,300),changeFor,demo:true};
      for(const item of order.items)db.prepare('UPDATE inventory SET stock=stock-? WHERE id=?').run(item.quantity,item.id==='gift-coado'?'coado':item.id);
      db.prepare('INSERT INTO orders VALUES(?,?,?,?,?)').run(order.id,req.user.id,requestKey,JSON.stringify(order),order.createdAt);
      db.prepare('INSERT INTO audit(order_id,event,created_at) VALUES(?,?,?)').run(order.id,'Pedido de demonstração criado',now());
      prepareCustomerMessage(db,order);
      return order;
    });
    res.status(201).json({order,loyalty:loyalty(req.user.id)});
  });
  app.post('/api/orders/:id/checkout',authenticated,async(req,res)=>{
    expireReservations();
    const order=owned(req.params.id,req.user.id);
    if(order.status!=='awaiting_payment'||order.payment!=='mercadopago')throw fail('Pedido não está aguardando pagamento.');
    res.json(await checkoutPreference(order,{...env,DEMO_MODE:'true'}));
  });
  app.post('/api/orders/:id/demo-payment',authenticated,(req,res)=>{
    expireReservations();
    const order=transaction(db,()=>{
      const order=owned(req.params.id,req.user.id);
      if(order.payment!=='mercadopago'||order.status!=='awaiting_payment')throw fail('Este pedido não pode receber simulação de pagamento.');
      if(req.body.result==='approved'){order.paymentStatus='approved';order.status='received';save(order,'Pagamento aprovado em simulação');}
      else if(req.body.result==='rejected'){order.paymentStatus='rejected';order.status='awaiting_payment';save(order,'Pagamento recusado em simulação');}
      else throw fail('Resultado inválido.');
      return order;
    });res.json({order});
  });
  app.post('/api/orders/:id/cancel',authenticated,(req,res)=>{
    expireReservations();
    const order=transaction(db,()=>{
      const o=owned(req.params.id,req.user.id);
      if(['awaiting_payment','received'].includes(o.status)){restock(o);o.status=o.paymentStatus==='approved'?'refunded':'cancelled';if(o.paymentStatus==='approved')o.paymentStatus='refunded';save(o,'Cancelamento e eventual reembolso simulados');}
      else if(!['cancelled','refunded','expired'].includes(o.status))throw fail('Preparo já iniciado. Solicite atendimento para avaliar o cancelamento.');
      return o;
    });res.json({order,loyalty:loyalty(req.user.id)});
  });
  app.post('/api/orders/:id/demo-progress',authenticated,(req,res)=>{
    const order=transaction(db,()=>advance(owned(req.params.id,req.user.id),req.body));
    res.json({order,loyalty:loyalty(req.user.id)});
  });
  app.get('/api/admin',admin,(req,res)=>{
    expireReservations();res.json({orders:db.prepare('SELECT body FROM orders ORDER BY created_at DESC LIMIT 200').all().map(r=>JSON.parse(r.body)),inventory:catalog(),requests:db.prepare('SELECT id,kind,message,created_at FROM requests ORDER BY created_at DESC LIMIT 100').all(),outbox:db.prepare('SELECT * FROM outbox ORDER BY created_at DESC LIMIT 30').all()});
  });
  app.get('/api/admin/customer-messages',admin,(req,res)=>res.json({connected:false,mode:'prepared',messages:db.prepare('SELECT * FROM customer_messages ORDER BY created_at DESC LIMIT 100').all()}));
  app.patch('/api/admin/orders/:id',admin,(req,res)=>{
    const order=transaction(db,()=>{
      const row=db.prepare('SELECT body FROM orders WHERE id=?').get(req.params.id);
      if(!row)throw fail('Pedido não encontrado.',404);
      return advance(JSON.parse(row.body),req.body);
    });res.json({order});
  });
  app.patch('/api/admin/inventory/:id',admin,(req,res)=>{
    if(!Number.isInteger(req.body.stock)||req.body.stock<0||req.body.stock>10000)throw fail('Estoque deve ser um número de 0 a 10000.');
    const result=db.prepare('UPDATE inventory SET stock=? WHERE id=?').run(req.body.stock,req.params.id);
    if(!result.changes)throw fail('Produto não encontrado.',404);res.json({ok:true});
  });
  app.use('/api',(req,res)=>res.status(404).json({error:'Rota não encontrada.'}));
  app.use((error,req,res,next)=>{res.status(error.status||400).json({error:error.status?error.message:error.message?.includes('SQLITE')?'Não foi possível concluir. Tente novamente.':error.message||'Erro inesperado.'})});
  return app;
}
