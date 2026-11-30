import { business } from './data/business.js';
export function restoreDelivery(raw){
  try{
    const value=JSON.parse(raw);
    if(!value||!['delivery','pickup'].includes(value.fulfillment))return null;
    const address=Object.fromEntries(Object.entries({street:100,number:15,cep:10,complement:100,reference:200,recipient:60,instructions:300}).map(([key,max])=>[key,typeof value.address?.[key]==='string'?value.address[key].slice(0,max):'']));
    return {fulfillment:value.fulfillment,zone:business.delivery.some(z=>z.id===value.zone)?value.zone:'',address};
  }catch{return null}
}
