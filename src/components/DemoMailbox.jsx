export default function DemoMailbox({mails=[]}) {
  return <><h3>Caixa de e-mail simulada</h3><p>Somente para testes de recuperação de senha. Não há envio externo. Nunca use contas ou dados reais neste painel demonstrativo.</p>{mails.length?mails.map(mail=><article className="support-request" key={mail.id}><p>Para: {mail.recipient}</p><a className="text-link" href={mail.link}>Abrir recuperação de senha →</a></article>):<p>Nenhum e-mail simulado.</p>}</>;
}
