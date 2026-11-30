import { useEffect, useRef } from 'react';
import { money } from '../data/products.js';
import { productDetails } from '../data/productDetails.js';

export default function ProductDetails({product,onClose,onAdd,canAdd,customizations,onCustomize}) {
  const dialog=useRef(null);
  const details=product?productDetails[product.id]:null;
  useEffect(()=>{
    if(!product)return;
    if(!dialog.current.open)dialog.current.showModal();
    const previous=document.body.style.overflow;document.body.style.overflow='hidden';
    return()=>{document.body.style.overflow=previous;if(dialog.current?.open)dialog.current.close()};
  },[product]);
  if(!product)return null;
  return <dialog ref={dialog} className="product-dialog" aria-labelledby="productDetailTitle" onClose={onClose} onClick={e=>{if(e.target===e.currentTarget)onClose()}}><div className="product-dialog-content"><img className={product.poster?'poster-artwork':undefined} src={product.image} alt={product.alt}/><div className="product-detail-body"><button className="detail-close" onClick={onClose} aria-label="Fechar detalhes do produto" autoFocus>×</button><p className="section-kicker">{product.label}</p><h2 id="productDetailTitle">{product.name}</h2><p className="detail-note">{details?.note}</p><p>{details?.details||product.description}</p>{details?.includes&&<><h3>O que vem no combo</h3><ul>{details.includes.map(item=><li key={item}>{item}</li>)}</ul></>}<dl><div><dt>Porção ilustrativa</dt><dd>{details?.serving||'1 unidade'}</dd></div><div><dt>Preparo</dt><dd>{product.eta}</dd></div><div><dt>Composição e cuidados</dt><dd>{product.allergens}</dd></div></dl><p className="pairing-note">{details?.pairing}</p>{product.variants&&<label className="customize-label">{product.variantLabel||'Temperatura da bebida'}<select value={customizations[product.id]||''} onChange={e=>onCustomize(product.id,e.target.value)}><option value="">{product.variantPlaceholder||'Escolha quente ou gelada'}</option>{product.variants.map(v=><option key={v} value={v}>{v}</option>)}</select></label>}<div className="detail-purchase"><strong>{money(product.price)}</strong>{product.originalPrice&&<span>Economize {money(product.originalPrice-product.price)}</span>}</div><button className="button-primary checkout-button" disabled={!canAdd} onClick={()=>{onAdd(product);onClose()}}>Adicionar este favorito à sacola →</button>{product.customizable&&<p className="fine-print">Preencha a personalização no cartão do produto antes de adicionar.</p>}<p className="fine-print">Fotos e porções ilustrativas.</p></div></div></dialog>;
}
