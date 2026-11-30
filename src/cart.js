import { products } from './data/products.js';
export function restoreCart(raw) {
  try { const parsed=JSON.parse(raw); return Object.fromEntries(products.filter(p=>Number.isInteger(parsed?.[p.id])&&parsed[p.id]>0).map(p=>[p.id,Math.min(20,parsed[p.id])])); } catch { return {}; }
}
export function totals(cart) {
  return products.reduce((result,p)=>({count:result.count+(cart[p.id]||0),total:result.total+p.price*(cart[p.id]||0)}),{count:0,total:0});
}
