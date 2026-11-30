import {test,expect} from '@playwright/test';
test('delivery updates are prepared for the consenting customer and shown as not sent',async({page})=>{
  await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:5173')?route.continue():route.abort());
  const headers={Origin:'http://127.0.0.1:5173'};
  const register=await page.request.post('/api/auth/register',{headers,data:{name:'Bia Cliente',email:`avisos-${Date.now()}@example.test`,phone:'85999990000',password:'demonstracao123',acceptTerms:true}});
  expect(register.status()).toBe(201);
  const created=await page.request.post('/api/orders',{headers:{...headers,'Idempotency-Key':crypto.randomUUID()},data:{cart:{cappuccino:2},fulfillment:'delivery',zone:'jardim',address:{street:'Rua Teste',number:'1',cep:'60000-000'},payment:'cash',acceptTerms:true,whatsappUpdates:true}});
  expect(created.status()).toBe(201);
  const order=(await created.json()).order;
  for(const status of ['preparing','ready','out_for_delivery']) {
    expect((await page.request.post(`/api/orders/${order.id}/demo-progress`,{headers,data:{status}})).status()).toBe(200);
  }
  const result=await page.request.get('/api/admin/customer-messages',{headers:{'X-Admin-Key':'aroma-demo-admin-local-2026'}});
  const data=await result.json();expect(data.connected).toBe(false);
  const messages=data.messages.filter(m=>m.order_id===order.id);
  expect(messages).toHaveLength(3);
  expect(messages.every(m=>m.recipient==='5585999990000'&&m.state==='awaiting_configuration')).toBe(true);
  await page.goto('/#company');
  const admin=page.locator('.admin-section');
  await admin.getByText('Painel da empresa',{exact:true}).click();
  await admin.getByLabel('Chave do painel').fill('aroma-demo-admin-local-2026');
  await admin.getByRole('button',{name:'Abrir painel'}).click();
  const update=admin.locator('.customer-message-panel .support-request').filter({hasText:'saiu para entrega'}).filter({hasText:order.id.slice(0,8)});
  await expect(update).toContainText('Oi, Bia!');
  await expect(admin.locator('.customer-message-panel')).toContainText('Nenhuma mensagem foi enviada');
  await expect(update.getByRole('link',{name:'Abrir mensagem para o cliente'})).toHaveAttribute('href',/^https:\/\/wa\.me\/5585999990000\?text=/);
});
