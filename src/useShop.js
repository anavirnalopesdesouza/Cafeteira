import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from './api.js';
import { products } from './data/products.js';

export function useShop() {
  const [catalog,setCatalog]=useState(products);
  const [user,setUser]=useState(null);
  const [loyalty,setLoyalty]=useState(null);
  const [orders,setOrders]=useState([]);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  const started=useRef(false);
  const refresh=useCallback(async()=>{
    try {
      const [store,me]=await Promise.all([api('/store'),api('/me')]);
      setCatalog(store.products);setUser(me.user);setLoyalty(me.loyalty);
      if(me.user){const data=await api('/orders');setOrders(data.orders);setLoyalty(data.loyalty)}else setOrders([]);
      setError('');
    }catch(e){setError(e.message)}finally{setLoading(false)}
  },[]);
  useEffect(()=>{if(!started.current){started.current=true;refresh()}},[refresh]);
  return {catalog,user,loyalty,orders,error,loading,refresh};
}
