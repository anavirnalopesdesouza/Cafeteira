import { basePath, deliveryPath, isDeliveryLocation, sitePath } from '../paths.js';
import { useEffect, useRef, useState } from 'react';
import { business } from '../data/business.js';
export default function Header({ count, onCart }) {
  const [open, setOpen] = useState(false);
  const toggle=useRef(null);
  useEffect(()=>{if(open)document.querySelector('#navigation a')?.focus()},[open]);
  return <><div className="topline"><p className="topline-note">Café de origem. Feito sem pressa.</p><p className="topline-hours">{business.hours} · Fortaleza · endereço de teste</p></div><header className="site-header"><div className="shell nav-wrap">
    <a className="brand" href={basePath}><img className="brand-mark" src={sitePath('images/logo-aroma-tempo.png')} alt="" width="56" height="56" /><span className="brand-name">Aroma & Tempo <span>café de todo dia</span></span></a>
    <nav onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);toggle.current?.focus()}}} id="navigation" className={`main-nav ${open ? 'is-open' : ''}`} aria-label="Navegação principal">{[['menu','Cardápio'],['offers','Promoções'],['delivery','Delivery'],['account','Minha conta'],['orders','Acompanhar pedido'],['support','Atendimento']].map(([id,label])=><a key={id} href={id==='delivery'?deliveryPath():id==='offers'&&isDeliveryLocation()?`${basePath}#offers`:`#${id}`} onClick={()=>setOpen(false)}>{label}</a>)}</nav>
    <div className="nav-actions"><button className="cart-trigger" onClick={onCart}><i className="fa-solid fa-bag-shopping" aria-hidden="true"/><span className="cart-label">Sua sacola</span><span className="cart-count">{count}</span><span className="sr-only"> {count===1?'item':'itens'}</span></button><button ref={toggle} className="menu-toggle" aria-label={open ? 'Fechar menu' : 'Abrir menu'} aria-expanded={open} aria-controls="navigation" onClick={()=>setOpen(!open)}>☰</button></div>
  </div></header></>;
}
