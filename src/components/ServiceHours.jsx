import { useEffect, useState } from 'react';
import { business } from '../data/business.js';
import { serviceStatus } from '../serviceHours.js';

export default function ServiceHours(){
  const [status,setStatus]=useState(()=>serviceStatus());
  useEffect(()=>{const timer=setInterval(()=>setStatus(serviceStatus()),60000);return()=>clearInterval(timer)},[]);
  return <section className="shell service-hours" id="hours" aria-labelledby="hoursTitle"><div><p className="section-kicker">Pode chegar, pode chamar</p><h2 id="hoursTitle">Sua pausa tem hora. Nosso cuidado também.</h2><span className={`opening-status ${status.open?'is-open':''}`}>{status.open?'Dentro do horário da casa':'Fora do horário da casa'}</span></div><dl><div><dt>Funcionamento e retirada</dt><dd>{business.hours}</dd></div><div><dt>Pedidos de delivery</dt><dd>{business.deliveryHours}</dd></div><div><dt>Atendimento pelo WhatsApp</dt><dd>{business.supportHours}</dd></div></dl><p className="hours-note">Domingos: fechado. Horário de Fortaleza (UTC−3). {status.delivery?'Delivery dentro do horário previsto.':'Delivery fora do horário previsto.'}</p></section>;
}
