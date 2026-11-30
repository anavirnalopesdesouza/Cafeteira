import { basePath, browserDemo, isDeliveryLocation } from './paths.js';
import { useEffect, useState } from 'react';
import AccessibilityTools from './components/AccessibilityTools.jsx';
import Reveal from './components/Reveal.jsx';
import { money } from './data/products.js';
import ServiceHours from './components/ServiceHours.jsx';
import Delivery, { DeliveryEntry } from './components/Delivery.jsx';
import { restoreDelivery } from './delivery.js';
import Support, { supportLink } from './components/Support.jsx';
import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import Story from './components/Story.jsx';
import Visit from './components/Visit.jsx';
import Menu from './components/Menu.jsx';
import Checkout from './components/Checkout.jsx';
import Account from './components/Account.jsx';
import Promotions from './components/Promotions.jsx';
import CustomerOrders from './components/CustomerOrders.jsx';
import Legal from './components/Legal.jsx';
import Admin from './components/Admin.jsx';
import Extras, { Payments, FAQ } from './components/Extras.jsx';
import { restoreCart, totals } from './cart.js';
import { useShop } from './useShop.js';
import { business } from './data/business.js';

export default function App(){
  const shop=useShop();
  const [cart,setCart]=useState(()=>{try{return restoreCart(localStorage.getItem('aroma-cart'))}catch{return {}}});
  const [customizations,setCustomizations]=useState(()=>{try{const stored=JSON.parse(localStorage.getItem('aroma-customizations'));return stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{}}catch{return {}}});
  const isDeliveryPage=isDeliveryLocation();
  useEffect(()=>{document.title=isDeliveryPage?'Delivery | Aroma & Tempo':'Aroma & Tempo | Cafeteria'},[isDeliveryPage]);
  const [deliveryChoice,setDeliveryChoice]=useState(()=>{try{return restoreDelivery(sessionStorage.getItem('aroma-delivery'))}catch{return null}});
  useEffect(()=>{try{if(deliveryChoice)sessionStorage.setItem('aroma-delivery',JSON.stringify(deliveryChoice))}catch{}},[deliveryChoice]);
  const [open,setOpen]=useState(false),[notice,setNotice]=useState(''),[coupon,setCoupon]=useState(()=>{try{return sessionStorage.getItem('aroma-coupon')||''}catch{return ''}});
  useEffect(()=>{try{sessionStorage.setItem('aroma-coupon',coupon)}catch{}},[coupon]);
  useEffect(()=>{try{localStorage.setItem('aroma-cart',JSON.stringify(cart));localStorage.setItem('aroma-customizations',JSON.stringify(customizations))}catch{}},[cart,customizations]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),3000);return()=>clearTimeout(timer)},[notice]);
  const change=(id,delta)=>setCart(previous=>{
    const product=shop.catalog.find(p=>p.id===id);if(!product)return previous;
    const next={...previous};next[id]=Math.min(product.stock,20,Math.max(0,(next[id]||0)+delta));if(!next[id])delete next[id];return next;
  });
  return <><a className="skip-link" href="#main-content">Pular para o conteúdo</a><Reveal/><div className="demo-banner">{browserDemo?'Demonstração no navegador · use dados fictícios · dados salvos só neste dispositivo':'Ambiente de testes · pagamentos sem cobrança · entregas não operacionais'}</div><Header count={totals(cart).count} onCart={()=>setOpen(true)}/><AccessibilityTools/><main id="main-content" tabIndex={-1}>{!isDeliveryPage&&<Hero/>}{shop.error&&<div className="shell api-error" role="alert">{shop.error}<button className="filter-btn" onClick={shop.refresh}>Tentar novamente</button></div>}{!isDeliveryPage&&<><ServiceHours/><Promotions selectedCoupon={coupon} onCoupon={code=>{setCoupon(code);setNotice(`Cupom ${code} selecionado. Confira as regras na sacola.`)}}/><Extras/><DeliveryEntry/></>}{isDeliveryPage&&<Delivery initialChoice={deliveryChoice} onSelect={choice=>{setDeliveryChoice(choice);setNotice('Recebimento salvo. Escolha seus favoritos no cardápio.');window.location.hash='menu'}}/>}<Menu products={shop.catalog} cart={cart} customizations={customizations} onCustomize={(id,text)=>setCustomizations(previous=>({...previous,[id]:text}))} onAdd={p=>{if((cart[p.id]||0)>=Math.min(p.stock,20)){setNotice('Limite de quantidade atingido.');return}change(p.id,1);setNotice(`${p.name} adicionado à sacola. ${(cart[p.id]||0)+1} deste item na sacola.`)}}/>{!isDeliveryPage&&<Story/>}<Payments/><Account shop={shop}/><CustomerOrders shop={shop}/>{!isDeliveryPage&&<FAQ/>}<Support/>{!isDeliveryPage&&<Visit/>}<Legal/>{!isDeliveryPage&&<Admin onRefresh={shop.refresh}/>}</main><footer className="site-footer"><div className="shell footer-inner"><a className="footer-brand" href={basePath}>Aroma & Tempo</a><p className="copyright">© {new Date().getFullYear()} · {business.name}</p><a className="social-link" href={`https://wa.me/${business.whatsapp}?text=${encodeURIComponent('Olá! Estou visitando a demonstração da cafeteria.')}`} target="_blank" rel="noreferrer">WhatsApp ↗</a><a className="social-link" href="#legal">Termos e privacidade</a></div></footer><>{totals(cart).count>0&&!open&&<button className="floating-cart" onClick={()=>setOpen(true)}><span className="floating-cart-count" key={totals(cart).count}>{totals(cart).count}</span><span>Ver minha sacola<small>Confira entrega e benefícios</small></span><strong>{money(totals(cart).total)} <span aria-hidden="true">↗</span></strong></button>}</><a className="support-float" href={supportLink} target="_blank" rel="noreferrer">WhatsApp <span className="sr-only">de atendimento (abre em outra aba)</span><span aria-hidden="true">↗</span></a><Checkout onDeliveryChange={setDeliveryChoice} initialDelivery={deliveryChoice} open={open} onClose={()=>setOpen(false)} cart={cart} onChange={change} shop={shop} onCreated={()=>{setCart({});setCustomizations({})}} coupon={coupon} setCoupon={setCoupon} customizations={customizations}/><div className={`toast ${notice?'visible':''}`} role="status">{notice}</div></>;
}
