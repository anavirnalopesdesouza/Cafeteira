import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async({page})=>{
  await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:5173')?route.continue():route.abort());
  await page.goto('/');
  await expect(page.locator('.menu-card')).toHaveCount(16);
});

test('favorites persist, price sorting works and product details restore focus',async({page})=>{
  await page.getByRole('button',{name:'Favoritar Cappuccino',exact:true}).click();
  await page.reload();
  await expect(page.getByRole('button',{name:'Favoritar Cappuccino',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/Meus favoritos/}).click();
  await expect(page.locator('.menu-card')).toHaveCount(1);
  await page.getByRole('button',{name:/Meus favoritos/}).click();
  await page.getByLabel('Ordenar',{exact:false}).selectOption('price-low');
  await expect(page.locator('.menu-card').first()).toContainText('Pão de queijo');
  const opener=page.getByRole('button',{name:'Ver detalhes de Combo da pausa',exact:true});
  await opener.click();
  const dialog=page.getByRole('dialog',{name:'Combo da pausa'});
  await expect(dialog).toContainText('1 cappuccino de 200 ml');
  await expect(dialog).toContainText('Economize R$ 3,00');
  await expect(dialog.getByRole('button',{name:'Fechar detalhes do produto'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
});

test('guided combos can be added and cart feedback is available',async({page})=>{
  await page.getByRole('button',{name:'Quero um combo',exact:false}).click();
  await expect(page.locator('.menu-card')).toHaveCount(5);
  await page.getByRole('button',{name:'Ver detalhes de Combo boa companhia',exact:true}).click();
  await page.getByRole('button',{name:'Adicionar este favorito à sacola'}).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.locator('.toast')).toContainText('Combo boa companhia adicionado');
  await page.getByRole('button',{name:/Ver minha sacola/}).click();
  await expect(page.getByRole('dialog',{name:'Sua sacola'})).toContainText('Combo boa companhia');
});

test('Arcane artwork loads and drink temperature is saved in the cart',async({page})=>{
  await page.getByRole('searchbox').fill('Combo Zaun');
  const card=page.locator('.menu-card');
  await expect(card).toHaveCount(1);
  await expect(card.locator('img')).toHaveAttribute('src','/images/combo-zaun-arcane.png');
  await expect.poll(()=>card.locator('img').evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
  await expect(card.getByRole('button',{name:'Adicionar à sacola: Combo Zaun · Arcane',exact:true})).toBeDisabled();
  await card.getByRole('button',{name:'Ver detalhes de Combo Zaun · Arcane'}).click();
  const details=page.getByRole('dialog');
  await expect(details).toContainText('1 caneca temática incluída');
  await details.getByLabel('Temperatura da bebida',{exact:false}).selectOption('Gelada');
  await details.getByRole('button',{name:'Adicionar este favorito à sacola'}).click();
  await page.locator('.cart-trigger').click();
  await expect(page.getByRole('dialog',{name:'Sua sacola'})).toContainText('Gelada');
});

test('Hogwarts artwork and drink/dessert selection appear in the cart',async({page})=>{
  await page.getByRole('searchbox').fill('Hogwarts');
  const card=page.locator('.menu-card');
  await expect(card).toHaveCount(1);
  await expect(card.locator('img')).toHaveAttribute('src','/images/combo-hogwarts-harry-potter.png');
  await expect.poll(()=>card.locator('img').evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
  await card.getByRole('button',{name:'Ver detalhes de Combo Hogwarts · Harry Potter'}).click();
  const dialog=page.getByRole('dialog');
  await expect(dialog).toContainText('1 caneca de Harry Potter incluída');
  await expect(dialog.getByRole('button',{name:'Adicionar este favorito à sacola'})).toBeDisabled();
  await dialog.getByLabel('Combinação do combo',{exact:false}).selectOption('Gelada + bolo da casa');
  await dialog.getByRole('button',{name:'Adicionar este favorito à sacola'}).click();
  await page.locator('.cart-trigger').click();
  await expect(page.getByRole('dialog',{name:'Sua sacola'})).toContainText('Gelada + bolo da casa');
});

test('skip navigation and saved accessibility preferences work',async({page})=>{
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link',{name:'Pular para o conteúdo'})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
  await page.locator('.accessibility-bar summary').click();
  await page.getByRole('button',{name:'Texto ampliado',exact:true}).click();
  await page.getByRole('button',{name:'Alto contraste',exact:true}).click();
  await page.getByRole('button',{name:'Reduzir animações',exact:true}).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-text-size','large');
  await expect(page.locator('html')).toHaveAttribute('data-contrast','high');
  await expect(page.locator('html')).toHaveAttribute('data-motion','off');
  expect(await page.locator('.hero h1').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('mobile respects reduced motion and menu Escape restores the toggle',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await page.locator('.hero h1').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  await page.getByRole('button',{name:'Abrir menu',exact:true}).click();
  await page.getByRole('navigation').getByRole('link',{name:'Cardápio',exact:true}).focus();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button',{name:'Abrir menu',exact:true})).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('page and product dialog pass automated accessibility checks',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const pageResults=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(pageResults.violations).toEqual([]);
  await page.getByRole('button',{name:'Ver detalhes de Cappuccino',exact:true}).click();
  const dialogResults=await new AxeBuilder({page}).include('.product-dialog').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(dialogResults.violations).toEqual([]);
  await page.getByRole('button',{name:'Adicionar este favorito à sacola'}).click();
  const cartPageResults=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(cartPageResults.violations).toEqual([]);
  await page.locator('.cart-trigger').click();
  const cartResults=await new AxeBuilder({page}).include('.cart-dialog').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(cartResults.violations).toEqual([]);
});
