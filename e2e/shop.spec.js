import { test, expect } from '@playwright/test';

test.beforeEach(async({page})=>{
  await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:5173')?route.continue():route.abort());
  await page.goto('/');
  await expect(page.locator('.api-error')).toHaveCount(0);
});

async function register(page){
  const email=`demo-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
  const account=page.locator('.account-card');
  await account.getByRole('button',{name:'Criar conta',exact:true}).click();
  await account.getByLabel('Nome',{exact:true}).fill('Anna Demo');
  await account.getByLabel('Telefone',{exact:true}).fill('85999990000');
  await account.getByLabel('E-mail',{exact:true}).fill(email);
  await account.getByLabel('Senha',{exact:true}).fill('demonstracao123');
  await account.getByLabel('Li os termos', {exact:false}).check();
  await account.getByRole('button',{name:'Criar minha conta',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Olá, Anna.'})).toBeVisible();
  return email;
}

async function openCheckout(page,product='Cappuccino'){
  await page.getByRole('button',{name:`Adicionar à sacola: ${product}`,exact:true}).click();
  await page.locator('.cart-trigger').click();
  await page.getByRole('button',{name:'Continuar para os detalhes',exact:false}).click();
  return page.getByRole('dialog');
}

test('catalog, search, demo legal disclosures and personalization',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await expect(page.locator('.demo-banner')).toContainText('Ambiente de testes');
  await expect(page.locator('.menu-card')).toHaveCount(16);
  await page.getByRole('button',{name:'Temáticos',exact:true}).click();
  await expect(page.locator('.menu-card')).toHaveCount(4);
  await page.getByRole('searchbox').fill('Harry Potter');
  await expect(page.locator('.menu-card')).toHaveCount(1);
  const add=page.getByRole('button',{name:'Adicionar à sacola: Combo Hogwarts · Harry Potter'});
  await expect(add).toBeDisabled();
  await page.getByLabel('Combinação do combo de Combo Hogwarts · Harry Potter').selectOption('Quente + cupcake da casa');
  await add.click();
  await page.reload();
  await page.locator('.cart-trigger').click();
  await expect(page.getByRole('dialog')).toContainText('Quente + cupcake da casa');
  await page.getByRole('button',{name:'Entrar para continuar'}).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page).toHaveURL(/#account/);
  expect(errors).toEqual([]);
});

test('delivery, first purchase coupon, Mercado Pago simulation and fulfillment',async({page})=>{
  await register(page);
  await page.getByRole('button',{name:'Adicionar à sacola: Cappuccino',exact:true}).click();
  const dialog=await openCheckout(page);
  await dialog.getByLabel('Delivery',{exact:true}).check();
  await dialog.getByLabel('Bairro de entrega').selectOption('centro');
  await dialog.getByLabel('Rua',{exact:true}).fill('Rua Exemplo');
  await dialog.getByLabel('Número',{exact:true}).fill('123');
  await dialog.getByLabel('CEP',{exact:true}).fill('60000-000');
  await dialog.getByLabel('Cupom de desconto').fill('BEMVINDO10');
  await expect(dialog.locator('.cart-total')).toContainText('33,20');
  await dialog.getByLabel('Conferi os itens', {exact:false}).check();
  await dialog.getByRole('button',{name:'Confirmar pedido'}).click();
  await expect(dialog.getByRole('heading',{name:/Pedido #/})).toBeVisible();
  await dialog.getByRole('button',{name:'Simular pagamento recusado'}).click();
  await expect(dialog).toContainText('Pagamento simulado recusado');
  await dialog.getByRole('button',{name:'Simular pagamento aprovado'}).click();
  await expect(dialog).toContainText('Pagamento simulado aprovado');
  await dialog.getByRole('button',{name:'Acompanhar meu pedido'}).click();
  const order=page.locator('#orders .history-card').first();
  await expect(order).toContainText('Recebido');
  await expect(order.locator('[aria-current="step"]')).toContainText('Recebido');
  for(const name of ['Simular: Em preparo','Simular: Pronto','Simular: Saiu para entrega','Simular: Concluído']) {
    await order.getByRole('button',{name,exact:false}).click();
  }
  await expect(order.locator('.status-pill')).toHaveText('Concluído');
  await expect(order.locator('[aria-current="step"]')).toContainText('Concluído');
  await expect(page.locator('.loyalty-box')).toContainText('1 pedido concluído');
  const download=page.waitForEvent('download');await order.getByRole('button',{name:'Baixar resumo do pedido'}).click();
  expect((await download).suggestedFilename()).toMatch(/^pedido-demo-.+\.json$/);
  await expect(order.getByRole('link',{name:'Falar no WhatsApp'})).toHaveAttribute('href',/^https:\/\/wa\.me\/5585982066048\?text=/);
  await page.reload();await expect(page.locator('#orders .history-card .status-pill')).toHaveText('Concluído');
});

test('cash validation, cancellation and stock restoration',async({page})=>{
  await register(page);
  const dialog=await openCheckout(page);
  await dialog.getByLabel('Dinheiro',{exact:true}).check();
  await dialog.getByLabel('Troco para quanto?').fill('5');
  await dialog.getByLabel('Conferi os itens',{exact:false}).check();
  await dialog.getByRole('button',{name:'Confirmar pedido'}).click();
  await expect(dialog.getByRole('heading',{name:'Detalhes da sua pausa'})).toBeVisible();
  await dialog.getByLabel('Troco para quanto?').fill('50');
  await dialog.getByRole('button',{name:'Confirmar pedido'}).click();
  await dialog.getByRole('button',{name:'Acompanhar meu pedido'}).click();
  const card=page.locator('#orders .history-card').first();
  await card.getByRole('button',{name:'Cancelar pedido'}).click();
  await expect(card.locator('.status-pill')).toHaveText('Cancelado');
  await expect(page.locator('.loyalty-box')).toContainText('0 pedidos concluídos');
});

test('profile, privacy request, data export and logout',async({page})=>{
  await register(page);
  const account=page.locator('.account-card');
  await account.getByLabel('Nome',{exact:true}).fill('Maria Demo');
  await account.getByRole('button',{name:'Salvar perfil'}).click();
  await expect(page.getByRole('heading',{name:'Olá, Maria.'})).toBeVisible();
  const download=page.waitForEvent('download');await account.getByRole('button',{name:'Exportar meus dados'}).click();
  expect((await download).suggestedFilename()).toBe('meus-dados-aroma.json');
  await account.getByText('Atendimento e privacidade',{exact:true}).click();
  await account.getByLabel('Assunto',{exact:true}).selectOption('privacy');
  await account.getByLabel('Mensagem',{exact:true}).fill('Teste de teste de acesso a dados');
  await account.getByRole('button',{name:'Registrar solicitação'}).click();
  await expect(account.getByRole('status')).toContainText('Protocolo:');
  await account.getByRole('button',{name:'Sair da conta'}).click();
  await expect(page.getByRole('heading',{name:'Sua conta, sua pausa.'})).toBeVisible();
});

test('forgot password uses demo inbox and one-time reset',async({page})=>{
  const email=await register(page);
  const account=page.locator('.account-card');
  await account.getByRole('button',{name:'Sair da conta'}).click();
  await account.getByRole('button',{name:'Esqueci minha senha'}).click();
  await account.getByLabel('E-mail',{exact:true}).fill(email);
  await account.getByRole('button',{name:'Enviar instruções'}).click();
  await expect(account.getByRole('status')).toContainText('caixa de e-mail simulada');
  const admin=page.locator('.admin-section');
  await admin.getByText('Painel da empresa',{exact:true}).click();
  await admin.getByLabel('Chave do painel').fill('aroma-demo-admin-local-2026');
  await admin.getByRole('button',{name:'Abrir painel'}).click();
  const link=admin.locator('.support-request').filter({hasText:email}).getByRole('link',{name:'Abrir recuperação de senha'});
  const url=await link.getAttribute('href');await page.goto(url);
  await page.getByLabel('Nova senha',{exact:true}).fill('senha-alterada-123');
  await page.getByRole('button',{name:'Redefinir senha'}).click();
  await expect(page.locator('.account-card').getByRole('status')).toContainText('Senha atualizada');
  await page.locator('.account-card').getByLabel('E-mail',{exact:true}).fill(email);
  await page.locator('.account-card').getByLabel('Senha',{exact:true}).fill('senha-alterada-123');
  await page.locator('.account-card').getByRole('button',{name:'Entrar',exact:true}).last().click();
  await expect(page.getByRole('heading',{name:'Olá, Anna.'})).toBeVisible();
});

test('mobile menu, delivery minimum and invalid coupon feedback',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Abrir menu',exact:true}).click();
  await page.getByRole('navigation').getByRole('link',{name:'Minha conta',exact:true}).click();
  await expect(page.getByRole('button',{name:'Abrir menu',exact:true})).toHaveAttribute('aria-expanded','false');
  await register(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  const dialog=await openCheckout(page,'Coado da casa');
  await dialog.getByLabel('Delivery',{exact:true}).check();
  await dialog.getByLabel('Bairro de entrega').selectOption('meireles');
  await expect(dialog.getByRole('alert')).toContainText('Pedido mínimo');
  await dialog.getByLabel('Retirar na casa',{exact:true}).check();
  await dialog.getByLabel('Cupom de desconto').fill('INVALIDO');
  await expect(dialog.getByRole('alert')).toContainText('Cupom não encontrado');
  await expect(dialog.getByRole('button',{name:'Confirmar pedido'})).toBeDisabled();
  await dialog.getByLabel('Cupom de desconto').fill('');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});
