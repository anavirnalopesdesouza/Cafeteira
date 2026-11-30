import { productPhotography } from './productPhotography.js';
import { sitePath } from '../paths.js';
export const products = [
            { id: "coado", name: "Coado da casa", category: "coffee", label: "Café", price: 9, description: "Doce, delicado e preparado na hora.", image: "https://images.unsplash.com/photo-1494314671902-399b18174975?auto=format&fit=crop&w=900&q=82", alt: "Café coado servido em uma xícara" },
            { id: "cappuccino", name: "Cappuccino", category: "coffee", label: "Clássico", price: 14, description: "Espresso, leite vaporizado e cacau.", image: "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=900&q=82", alt: "Cappuccino com leite vaporizado" },
            { id: "espresso-tonic", name: "Espresso tônica", category: "cold", label: "Gelado", price: 16, description: "Espresso duplo, tônica e um toque cítrico.", image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=900&q=82", alt: "Bebida gelada de café com gelo" },
            { id: "latte-gelado", name: "Latte gelado", category: "cold", label: "Gelado", price: 15, description: "Leite cremoso, espresso e gelo.", image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=82", alt: "Latte gelado em copo transparente" },
            { id: "pao-queijo", name: "Pão de queijo", category: "bakery", label: "Da cozinha", price: 8, description: "Quentinho, casquinha dourada e queijo de verdade.", image: "https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?auto=format&fit=crop&w=900&q=82", alt: "Pães artesanais recém-assados" },
            { id: "bolo-cenoura", name: "Bolo de cenoura", category: "bakery", label: "Da cozinha", price: 12, description: "Fatia generosa com cobertura de chocolate.", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=82", alt: "Fatia de bolo caseiro com cobertura" }
        ];
const coffeeImage = products[1].image;
const cakeImage = products[5].image;
products.push(
  { id: 'combo-cafe-tarde', name: 'Combo café da tarde', category: 'combos', label: 'Café + carinho', price: 18, originalPrice: 21, description: 'Coado da casa + bolo de cenoura. O sabor de uma pausa em casa, com R$ 3 de economia.', image: cakeImage, alt: 'Bolo ilustrativo do combo café da tarde', allergens: 'Trigo, ovos, leite e soja.' },
  { id: 'combo-dupla', name: 'Combo boa companhia', category: 'combos', label: 'Para compartilhar', price: 38, originalPrice: 44, description: '2 cappuccinos + 2 pães de queijo. Convide alguém e economize R$ 6 em relação aos itens separados.', image: coffeeImage, alt: 'Café ilustrativo do combo para duas pessoas', allergens: 'Leite e derivados. Pode conter trigo e ovos.' },
  { id: 'combo-pausa', name: 'Combo da pausa', category: 'combos', label: 'Oferta', price: 19, originalPrice: 22, description: 'Cappuccino + pão de queijo. Uma combinação para desacelerar.', image: coffeeImage, alt: 'Cappuccino ilustrativo do combo', allergens: 'Leite e derivados. Pode conter glúten e ovos.' },
  { id: 'croissant', name: 'Croissant da casa', category: 'bakery', label: 'Novo', price: 13, description: 'Massa folhada com manteiga, leve e douradinha.', image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=82', alt: 'Croissants dourados', allergens: 'Trigo, leite e ovos.' },
  { id: 'chocolate', name: 'Chocolate cremoso', category: 'coffee', label: 'Sem café', price: 16, description: 'Chocolate intenso e leite vaporizado.', image: coffeeImage, alt: 'Xícara ilustrativa de bebida quente', allergens: 'Leite e soja.' },
  { id: 'caneca-personalizada', name: 'Caneca do seu jeito', category: 'gifts', label: 'Personalizável', price: 39, description: 'Caneca de cerâmica com nome e frase. Produção: 3 dias úteis.', image: coffeeImage, alt: 'Xícara ilustrativa de cerâmica', customizable: true, eta: '3 dias úteis', allergens: 'Produto não alimentício.' },
  { id: 'pocao-dourada', name: 'Poção dourada', category: 'themed', label: 'Fantasia autoral', price: 22, description: 'Bebida cremosa de caramelo, sem álcool. Para uma pausa mágica.', image: coffeeImage, alt: 'Bebida quente ilustrativa', allergens: 'Leite e derivados.' },
  { id: 'bolo-neon', name: 'Bolo néon', category: 'themed', label: 'Universo autoral', price: 18, description: 'Chocolate com cobertura colorida em uma edição de fantasia urbana.', image: cakeImage, alt: 'Bolo ilustrativo de chocolate', allergens: 'Trigo, ovos, leite e soja.' },
  { id: 'caneca-hp-demo', name: 'Combo Hogwarts · Harry Potter', category: 'combos', label: 'Especial Hogwarts', price: 49, description: 'Sua pausa no mundo da magia: bebida temática quente ou gelada, bolo ou cupcake da casa e cookie amanteigado. A caneca temática acompanha o combo, sem custo adicional.', image: '/images/combo-hogwarts-harry-potter.png', alt: 'Pôster do Combo Hogwarts de Harry Potter com bebida coberta de chantilly, cupcake com chapéu de bruxo, cookie e caneca dourada em um salão iluminado por velas.', franchise: 'Harry Potter', suppliedArtwork: true, poster: true, variantLabel: 'Combinação do combo', variantPlaceholder: 'Escolha sua bebida e seu doce', variants: ['Quente + bolo da casa', 'Quente + cupcake da casa', 'Gelada + bolo da casa', 'Gelada + cupcake da casa'], allergens: 'Composição ilustrativa: pode conter trigo, leite, ovos, soja e castanhas. Consulte a receita antes de qualquer produção real.' },
  { id: 'kit-arcane-demo', name: 'Combo Zaun · Arcane', category: 'combos', label: 'Especial Arcane', price: 59, description: 'Uma pausa nas ruas de Zaun: bebida temática quente ou gelada, cupcake artesanal e cookie especial. Acompanha uma caneca temática, sem custo adicional no combo.', image: '/images/combo-zaun-arcane.png', alt: 'Pôster do Combo Zaun de Arcane com bebida coberta de chantilly, cupcake, cookie e caneca com Vi e Jinx em cenário de fantasia urbana.', franchise: 'Arcane', suppliedArtwork: true, poster: true, variants: ['Quente', 'Gelada'], allergens: 'Composição ilustrativa: pode conter trigo, leite, ovos, soja e castanhas. Consulte a receita antes de qualquer produção real.' }
);
for (const product of products) {
  // Apply after combo creation so existing combo images remain exactly as supplied.
  if(product.category!=='combos'&&productPhotography[product.id]) {
    const photo=productPhotography[product.id];
    product.image=photo.image;
    product.alt=photo.alt;
    if(photo.imagePosition)product.imagePosition=photo.imagePosition;
  }
  product.stock ??= product.franchise ? 10 : 40;
  if (product.image.startsWith('/')) product.image = sitePath(product.image);
  product.allergens ??= 'Consulte a composição. Pode conter leite, trigo, ovos, soja e castanhas por contato cruzado.';
  product.eta ??= 'Preparo de 15–25 min';
}
export const money = value => new Intl.NumberFormat("pt-BR", {style:"currency", currency:"BRL"}).format(value);
