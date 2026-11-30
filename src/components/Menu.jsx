import { useEffect, useState } from 'react';
import { money } from '../data/products.js';
import { productDetails } from '../data/productDetails.js';
import ProductDetails from './ProductDetails.jsx';

const categories=[['all','Tudo'],['coffee','Cafés'],['cold','Gelados'],['bakery','Da cozinha'],['combos','Combos'],['themed','Temáticos'],['gifts','Presentes']];
const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

export default function Menu({products,cart,customizations,onCustomize,onAdd}) {
  const [filter,setFilter]=useState('all');
  const [query,setQuery]=useState('');
  const [sort,setSort]=useState('featured');
  const [onlyFavorites,setOnlyFavorites]=useState(false);
  const [selected,setSelected]=useState(null);
  const [favorites,setFavorites]=useState(()=>{try{const value=JSON.parse(localStorage.getItem('aroma-favorites'));return Array.isArray(value)?value.filter(id=>typeof id==='string'):[]}catch{return []}});
  useEffect(()=>{try{localStorage.setItem('aroma-favorites',JSON.stringify(favorites))}catch{}},[favorites]);
  const visible=products.filter(p=>(filter==='all'||p.category===filter||(filter==='themed'&&p.franchise))&&normalize(`${p.name} ${p.description}`).includes(normalize(query))&&(!onlyFavorites||favorites.includes(p.id)));
  if(sort==='price-low')visible.sort((a,b)=>a.price-b.price);
  if(sort==='price-high')visible.sort((a,b)=>b.price-a.price);
  const canAdd=p=>(!p.variants||p.variants.includes(customizations[p.id]))&&p.stock>0&&(cart[p.id]||0)<Math.min(p.stock,20)&&(!p.customizable||String(customizations[p.id]||'').trim());
  const chooseMoment=category=>{setFilter(category);setQuery('');setOnlyFavorites(false)};
  const toggleFavorite=id=>setFavorites(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id]);

  return <section className="menu-section" id="menu" aria-labelledby="menuTitle"><div className="shell">
    <div className="section-head"><div><p className="section-kicker">Feito aqui, com carinho</p><h2 className="section-title" id="menuTitle">Da nossa bancada</h2></div><p className="section-intro">Um café para despertar, um combo para dividir, um presente com a sua cara. Encontre a pausa que combina com hoje.</p></div>
    <div className="moment-picker"><div><span className="section-kicker">Por onde começar?</span><h3>Qual é o seu momento?</h3></div><div className="moment-options"><button onClick={()=>chooseMoment('coffee')}>☕ Quero um café</button><button onClick={()=>chooseMoment('combos')}>♡ Quero um combo</button><button onClick={()=>chooseMoment('gifts')}>✧ Quero presentear</button></div></div>
    <div className="menu-toolbar"><div className="filter-list" role="group" aria-label="Categorias">{categories.map(([id,label])=><button key={id} className="filter-btn" aria-pressed={filter===id} onClick={()=>setFilter(id)} aria-controls="product-grid">{label}</button>)}</div><label className="search-box"><span className="sr-only">Buscar no cardápio</span><input type="search" placeholder="Busque seu próximo favorito" value={query} onChange={e=>setQuery(e.target.value)} aria-controls="product-grid"/></label></div>
    <div className="menu-results-bar"><p role="status" aria-live="polite" aria-atomic="true">{visible.length} {visible.length===1?'opção para sua pausa':'opções para sua pausa'}</p><div><button className="favorites-filter" aria-pressed={onlyFavorites} onClick={()=>setOnlyFavorites(!onlyFavorites)}>♡ Meus favoritos ({favorites.length})</button><label className="sort-control">Ordenar<select value={sort} onChange={e=>setSort(e.target.value)}><option value="featured">Destaques da casa</option><option value="price-low">Menor preço</option><option value="price-high">Maior preço</option></select></label></div></div>
    {filter==='all'&&!query&&!onlyFavorites&&<div className="combo-showcase"><div><p className="section-kicker">Combinar faz bem</p><h3>Mais sabor para a sua pausa.</h3><p>Os favoritos juntos, por menos do que os itens separados.</p></div>{products.filter(p=>p.category==='combos'&&p.originalPrice).map(p=><button key={p.id} className="combo-preview" onClick={()=>setSelected(p)} ><span>{p.id==='combo-dupla'?'Para dois':'Só para você'}</span><strong>{p.name}</strong><span>{money(p.price)} <del>{money(p.originalPrice)}</del></span><span className="combo-saving">Economize {money(p.originalPrice-p.price)} ↗</span></button>)}</div>}
    <div className="menu-grid" id="product-grid">{visible.map((p,index)=>{
      const info=productDetails[p.id];
      return <article className={`menu-card ${p.poster?'poster-product':''}`} key={p.id} style={{'--card-delay':`${Math.min(index,5)*45}ms`}}>
        <div className="card-image-wrap"><img className="card-image" style={p.imagePosition?{objectPosition:p.imagePosition}:undefined} src={p.image} alt={p.alt} loading="lazy"/><span className="card-tag">{p.label}</span><button className={`favorite-button ${favorites.includes(p.id)?'is-favorite':''}`} aria-label={`Favoritar ${p.name}`} aria-pressed={favorites.includes(p.id)} onClick={()=>toggleFavorite(p.id)}><span aria-hidden="true">{favorites.includes(p.id)?'♥':'♡'}</span></button>{p.originalPrice&&<span className="sale-tag">Economize {money(p.originalPrice-p.price)}</span>}</div>
        <div className="card-body"><div className="card-title-row"><h3 className="card-title">{p.name}</h3><span className="card-price">{p.originalPrice&&<del>{money(p.originalPrice)}</del>}{money(p.price)}</span></div><p className="product-note">{info?.note}</p><p className="card-description">{p.description}</p><p className="product-serving">{info?.serving}</p><button className="product-details-button" aria-label={`Ver detalhes de ${p.name}`} onClick={()=>setSelected(p)}>Ver detalhes <span aria-hidden="true">↗</span></button>
        <p className="product-meta">{p.eta} · {p.stock>0?'Disponível':'Esgotado'}</p><details className="allergen-info"><summary>Composição e cuidados<span className="sr-only"> de {p.name}</span></summary><p>{p.allergens}</p>{p.franchise&&<p>Conceito de teste, sem venda real, licença ou afiliação oficial. {p.suppliedArtwork?'Arte fornecida para a demonstração.':'A arte exibida é genérica.'}</p>}</details>
        {p.variants&&<label className="customize-label">{p.variantLabel||'Temperatura da bebida'}<select aria-label={`${p.variantLabel||'Temperatura da bebida'} de ${p.name}`} value={customizations[p.id]||''} onChange={e=>onCustomize(p.id,e.target.value)}><option value="">{p.variantPlaceholder||'Escolha quente ou gelada'}</option>{p.variants.map(v=><option key={v} value={v}>{v}</option>)}</select></label>}{p.customizable&&<><label className="customize-label">Personalização<input value={String(customizations[p.id]||'')} onChange={e=>onCustomize(p.id,e.target.value)} maxLength={80} placeholder="Nome e frase (até 80 caracteres)" aria-label={`Personalização de ${p.name}`} aria-describedby={`customize-help-${p.id}`}/></label><p className="customize-help" id={`customize-help-${p.id}`}>Escreva seu nome ou frase para liberar a adição. {String(customizations[p.id]||'').length}/80 caracteres.</p>{customizations[p.id]&&<p className="customization-preview">Sua ideia: <em>{String(customizations[p.id])}</em></p>}</>}
        {cart[p.id]>0&&<p className="in-cart-note" key={cart[p.id]}>{cart[p.id]} {cart[p.id]===1?'unidade na sua sacola':'unidades na sua sacola'}</p>}<button className="add-button" onClick={()=>onAdd(p)} disabled={!canAdd(p)} aria-label={`${!p.stock?'Esgotado':(cart[p.id]||0)>=Math.min(p.stock,20)?'Limite atingido':'Adicionar à sacola'}: ${p.name}`}><span>{!p.stock?'Esgotado':(cart[p.id]||0)>=Math.min(p.stock,20)?'Limite atingido':'Adicionar à sacola'}</span><span className="add-count" key={cart[p.id]||0} aria-hidden="true">+</span></button></div>
      </article>;
    })}{!visible.length&&<div className="empty-menu"><p>{onlyFavorites?'Seus favoritos ainda estão esperando um coração. Explore o cardápio e marque o que combina com você.':'Nenhum sabor encontrado. Experimente outra busca.'}</p><button className="filter-btn" onClick={()=>{setQuery('');setFilter('all');setOnlyFavorites(false)}}>Explorar todo o cardápio</button></div>}</div>
    <p className="fine-print">Fotos e porções ilustrativas. Consulte a composição e os cuidados de cada produto.</p>
    <ProductDetails product={selected} onClose={()=>setSelected(null)} onAdd={onAdd} customizations={customizations} onCustomize={onCustomize} canAdd={selected?Boolean(canAdd(selected)):false}/>
  </div></section>;
}
