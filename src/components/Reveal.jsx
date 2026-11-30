import { useEffect } from 'react';
export default function Reveal(){
  useEffect(()=>{
    if(!('IntersectionObserver' in window))return;
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add('section-arrived');observer.unobserve(entry.target)}
    }),{threshold:.08});
    document.querySelectorAll('.section-head,.benefits article,.offer-card,.story-copy,.loyalty-box').forEach(el=>observer.observe(el));
    return()=>observer.disconnect();
  },[]);
  return null;
}
