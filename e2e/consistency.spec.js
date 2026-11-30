import {test,expect} from '@playwright/test';

test.beforeEach(async({page})=>{
  await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:5173')?route.continue():route.abort());
  await page.goto('/');
});
async function register(page){
  const email=`consistency-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
  const account=page.locator('.account-card');
  await account.getByRole('button',{name:'Criar conta',exact:true}).click();
  await account.getByLabel('Nome',{exact:true}).fill('Cliente Revisão');
  await account.getByLabel('Telefone',{exact:true}).fill('85999990000');
  await account.getByLabel('E-mail',{exact:true}).fill(email);
  await account.getByLabel('Senha',{exact:true}).fill('demonstracao123');
  await account.getByLabel('Li os termos',{exact:false}).check();
  await account.getByRole('button',{name:'Criar minha conta',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Olá, Cliente.'})).toBeVisible();
  return email;
}

test('coupon survives delivery navigation and edited address survives reopening checkout',async({page})=>{
  await page.getByRole('button',{name:'Usar PAUSA15'}).click();
  await page.getByRole('navigation').getByRole('link',{name:'Delivery',exact:true}).click();
  await register(page);
  await page.getByRole('button',{name:'Adicionar à sacola: Cappuccino',exact:true}).click();
  await page.locator('.cart-trigger').click();
  await page.getByRole('button',{name:'Continuar para os detalhes'}).click();
  let dialog=page.getByRole('dialog',{name:'Detalhes da sua pausa'});
  await expect(dialog.getByLabel('Cupom de desconto')).toHaveValue('PAUSA15');
  await expect(dialog.locator('.cart-total')).toContainText('Subtotal estimado');
  await dialog.getByLabel('Cupom de desconto').fill('');
  await dialog.getByLabel('Delivery',{exact:true}).check();
  await dialog.getByLabel('Bairro de entrega').selectOption('jardim');
  await dialog.getByLabel('Rua',{exact:true}).fill('Rua revisada');
  await dialog.getByLabel('Número',{exact:true}).fill('42');
  await dialog.getByLabel('CEP',{exact:true}).fill('60000-000');
  await dialog.getByLabel('Ponto de referência (opcional)').fill('Portão atualizado');
  await dialog.getByRole('button',{name:'Fechar sacola'}).click();
  await page.locator('.cart-trigger').click();
  await page.getByRole('button',{name:'Continuar para os detalhes'}).click();
  dialog=page.getByRole('dialog',{name:'Detalhes da sua pausa'});
  await expect(dialog.getByLabel('Rua',{exact:true})).toHaveValue('Rua revisada');
  await expect(dialog.getByLabel('Ponto de referência (opcional)')).toHaveValue('Portão atualizado');
  await dialog.getByRole('button',{name:'Fechar sacola'}).click();
  await expect(page.locator('.delivery-address-form').getByLabel('Rua / avenida')).toHaveValue('Rua revisada');
});

test('successful order clears change and notes for the next order',async({page})=>{
  await register(page);
  await page.getByRole('button',{name:'Adicionar à sacola: Cappuccino',exact:true}).click();
  await page.locator('.cart-trigger').click();
  await page.getByRole('button',{name:'Continuar para os detalhes'}).click();
  let dialog=page.getByRole('dialog');
  await dialog.getByRole('radio',{name:'Dinheiro',exact:true}).check();
  await dialog.getByLabel('Troco para quanto?').fill('50');
  await dialog.getByLabel('Observações',{exact:true}).fill('Somente neste pedido');
  await dialog.getByLabel('Conferi os itens',{exact:false}).check();
  await dialog.getByRole('button',{name:'Confirmar pedido'}).click();
  await dialog.getByRole('button',{name:'Acompanhar meu pedido'}).click();
  await page.getByRole('button',{name:'Adicionar à sacola: Cappuccino',exact:true}).click();
  await page.locator('.cart-trigger').click();
  await page.getByRole('button',{name:'Continuar para os detalhes'}).click();
  dialog=page.getByRole('dialog');
  await expect(dialog.getByLabel('Troco para quanto?')).toHaveValue('');
  await expect(dialog.getByLabel('Observações',{exact:true})).toHaveValue('');
});

test('password reset works with an existing signed-in session',async({page})=>{
  const email=await register(page);
  await page.request.post('/api/auth/forgot',{headers:{Origin:'http://127.0.0.1:5173'},data:{email}});
  const response=await page.request.get('/api/admin',{headers:{'X-Admin-Key':'aroma-demo-admin-local-2026'}});
  const mailbox=(await response.json()).outbox.find(mail=>mail.recipient===email);
  await page.goto(mailbox.link);
  await page.getByLabel('Nova senha',{exact:true}).fill('nova-demonstracao123');
  await page.getByRole('button',{name:'Redefinir senha'}).click();
  await expect(page.locator('.account-card').getByRole('status')).toContainText('Senha atualizada');
  await expect(page.getByRole('heading',{name:'Sua conta, sua pausa.'})).toBeVisible();
});
