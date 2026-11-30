import { useState } from 'react';
import { basePath } from '../paths.js';
import { api, downloadJSON } from '../api.js';
import { business } from '../data/business.js';
import { useLegal } from './LegalReader.jsx';

export default function Account({shop}) {
  const openLegal=useLegal();
  const [mode,setMode]=useState('login'),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  const [requestKind,setRequestKind]=useState('support');
  const resetToken=typeof window!=='undefined'?new URLSearchParams(window.location.search).get('reset'):null;
  async function submit(e) {
    e.preventDefault();setBusy(true);setError('');setMessage('');
    const data=Object.fromEntries(new FormData(e.currentTarget));
    try {
      if(shop.user&&!resetToken) {await api('/me',{method:'PATCH',body:{...data,marketing:data.marketing==='on'}});setMessage('Perfil atualizado.');}
      else if(resetToken) {await api('/auth/reset',{method:'POST',body:{token:resetToken,password:data.password}});window.history.replaceState({},'',window.location.pathname+'#account');setMessage('Senha atualizada. Entre com a nova senha.');}
      else if(mode==='forgot') {const r=await api('/auth/forgot',{method:'POST',body:data});setMessage(r.message);}
      else {await api(`/auth/${mode}`,{method:'POST',body:{...data,acceptTerms:data.acceptTerms==='on',marketing:data.marketing==='on'}});setMessage(mode==='register'?'Conta criada.':'Você entrou na sua conta.');}
      await shop.refresh();
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <section id="account" className="account-section shell" aria-labelledby="accountTitle"><div><p className="section-kicker">Seu cantinho na casa</p><h2 className="section-title" id="accountTitle">{shop.user?`Olá, ${shop.user.name.split(' ')[0]}.`:'Sua conta, sua pausa.'}</h2><p>Sua conta reúne seus dados, pedidos e benefícios do Clube Aroma.</p><div className="loyalty-box"><h3>Clube Aroma</h3><p>{business.loyalty.description}</p><div className="loyalty-stamps" aria-label={`${shop.loyalty?.progress||0} de 5 compras no ciclo`}>{[0,1,2,3,4].map(i=><span className={(shop.loyalty?.progress||0)>i?'earned':''} key={i}>☕</span>)}</div><p><strong>{shop.loyalty?.gifts||0} {shop.loyalty?.gifts===1?'brinde disponível':'brindes disponíveis'}</strong> · {shop.loyalty?.completed||0} {shop.loyalty?.completed===1?'pedido concluído':'pedidos concluídos'}</p><small>Somente pedidos pagos e concluídos contam. Cancelamentos não geram pontos.</small></div></div>
    <div className="account-card">{!shop.user&&!resetToken&&<div className="filter-list">{[['login','Entrar'],['register','Criar conta']].map(([id,label])=><button className="filter-btn" aria-pressed={mode===id} key={id} onClick={()=>{setMode(id);setError('');setMessage('')}}>{label}</button>)}</div>}
    <form onSubmit={submit} className="stack-form" key={shop.user?.id||mode}>
      {(shop.user||mode==='register')&&!resetToken&&<><label>Nome<input name="name" autoComplete="name" maxLength={60} defaultValue={shop.user?.name} required/></label><label>Telefone<input name="phone" autoComplete="tel" type="tel" minLength={10} maxLength={30} defaultValue={shop.user?.phone} required placeholder="(85) 99999-0000"/></label></>}
      {!resetToken&&<label>E-mail<input name="email" type="email" autoComplete="email" maxLength={160} defaultValue={shop.user?.email} disabled={Boolean(shop.user)} required/></label>}
      {(resetToken||!shop.user&&mode!=='forgot')&&<label>{resetToken?'Nova senha':'Senha'}<input aria-label={resetToken?'Nova senha':'Senha'} name="password" type="password" autoComplete={mode==='register'||resetToken?'new-password':'current-password'} required minLength={10} maxLength={128}/><small>Mínimo de 10 caracteres.</small></label>}
      {mode==='register'&&!shop.user&&<div className="consent-block"><div className="legal-links"><button type="button" className="legal-link" onClick={()=>openLegal('terms')}>Ler os termos de uso</button><button type="button" className="legal-link" onClick={()=>openLegal('privacy')}>Ler a política de privacidade</button></div><label className="check-label"><input name="acceptTerms" type="checkbox" required/>Li os termos de uso e a política de privacidade.</label></div>}
      {(shop.user||mode==='register')&&!resetToken&&<label className="check-label"><input name="marketing" type="checkbox" defaultChecked={shop.user?.marketing}/>Quero receber ofertas. Posso desativar esta opção a qualquer momento.</label>}
      <button className="button-primary" disabled={busy}>{busy?'Aguarde…':resetToken?'Redefinir senha':shop.user?'Salvar perfil':mode==='register'?'Criar minha conta':mode==='forgot'?'Enviar instruções':'Entrar'}</button>
    </form>
    {!shop.user&&!resetToken&&<button className="back-button" onClick={()=>{setMode(mode==='forgot'?'login':'forgot');setError('');setMessage('')}}>{mode==='forgot'?'Voltar para entrar':'Esqueci minha senha'}</button>}
    {shop.user&&!resetToken&&<div className="account-actions"><button className="filter-btn" onClick={async()=>{try{await api('/auth/logout',{method:'POST'});await shop.refresh();setMessage('Você saiu da conta.')}catch(e){setError(e.message)}}}>Sair da conta</button><button className="filter-btn" onClick={async()=>{try{downloadJSON(await api('/me/export'),'meus-dados-aroma.json')}catch(e){setError(e.message)}}}>Exportar meus dados</button></div>}
    {shop.user&&<details><summary>Atendimento e privacidade</summary><form className="stack-form" onSubmit={async e=>{e.preventDefault();setError('');setMessage('');try{const data=new FormData(e.currentTarget);const r=await api('/me/requests',{method:'POST',body:{kind:requestKind,message:data.get('message')}});setMessage(`${r.message} Protocolo: ${r.id.slice(0,8)}`);e.target.reset()}catch(err){setError(err.message)}}}><label>Assunto<select aria-label="Assunto" value={requestKind} onChange={e=>setRequestKind(e.target.value)}><option value="support">Atendimento</option><option value="privacy">Privacidade e correção</option><option value="deletion">Solicitar exclusão de dados</option><option value="cancellation">Cancelamento e reembolso</option></select></label><label>Mensagem<textarea name="message" maxLength={1000} required/></label><button className="add-button">Registrar solicitação</button></form></details>}
    {mode==='forgot'&&<a className="text-link" href={`${basePath}#company`}>Abrir painel e caixa de e-mail simulada →</a>}{message&&<p role="status" className="form-message">{message}</p>}{error&&<p role="alert" className="form-error">{error}</p>}</div>
  </section>;
}
