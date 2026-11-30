import { test, expect } from '@playwright/test';

test.beforeEach(async ({page}) => {
  await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:4173') ? route.continue() : route.abort());
});

test('Pages demo loads images and navigates delivery inside the repository path', async ({page, baseURL}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(baseURL);
  await expect(page.locator('.menu-card')).toHaveCount(16);
  await expect(page.locator('.api-error')).toHaveCount(0);
  for (const image of await page.locator('.menu-card img').all()) {
    if ((await image.getAttribute('src')).startsWith('/')) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(element => element.complete && element.naturalWidth > 0)).toBeTruthy();
    }
  }
  await page.getByRole('navigation').getByRole('link', {name:'Delivery', exact:true}).click();
  await expect(page).toHaveURL(`${baseURL}?page=delivery`);
  await expect(page.getByRole('heading', {name:'Onde vai ser a sua pausa?'})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', {name:'Onde vai ser a sua pausa?'})).toBeVisible();
  await page.locator('.brand').click();
  await expect(page).toHaveURL(baseURL);
  expect(errors).toEqual([]);
});

test('Pages demo completes checkout, persists orders, advances status and opens admin', async ({page, baseURL}) => {
  await page.goto(baseURL);
  const account = page.locator('.account-card');
  await account.getByRole('button', {name:'Criar conta', exact:true}).click();
  await account.getByLabel('Nome', {exact:true}).fill('Cliente Demo');
  await account.getByLabel('Telefone', {exact:true}).fill('85999990000');
  await account.getByLabel('E-mail', {exact:true}).fill('pages@example.test');
  await account.getByLabel('Senha', {exact:true}).fill('demonstracao123');
  await account.getByLabel('Li os termos', {exact:false}).check();
  await account.getByRole('button', {name:'Criar minha conta', exact:true}).click();
  await expect(page.getByRole('heading', {name:'Olá, Cliente.'})).toBeVisible();
  await page.getByRole('button', {name:'Adicionar à sacola: Cappuccino', exact:true}).click();
  await page.locator('.cart-trigger').click();
  const dialog = page.locator('.cart-dialog');
  await dialog.getByRole('button', {name:'Continuar para os detalhes', exact:false}).click();
  await dialog.getByLabel('Conferi os itens', {exact:false}).check();
  await dialog.getByRole('button', {name:'Confirmar pedido', exact:false}).click();
  await expect(dialog.getByRole('heading', {name:/Pedido #/})).toBeVisible();
  await dialog.getByRole('button', {name:'Simular pagamento aprovado', exact:true}).click();
  await expect(dialog).toContainText('Pagamento simulado aprovado');
  await dialog.getByRole('button', {name:'Fechar sacola'}).click();
  await page.reload();
  for (const name of ['Em preparo','Pronto','Concluído']) {
    await page.locator('#orders').getByRole('button', {name:`Simular: ${name}`, exact:false}).click();
  }
  await expect(page.locator('#orders .status-pill')).toHaveText('Concluído');
  await page.getByText('Painel da empresa', {exact:true}).click();
  await page.getByLabel('Chave do painel').fill('aroma-demo-admin-local-2026');
  await page.getByRole('button', {name:'Abrir painel', exact:true}).click();
  await expect(page.locator('.admin-metrics')).toContainText('1');
  await expect(page.locator('.admin-table-wrap')).toContainText('Concluído');
});
