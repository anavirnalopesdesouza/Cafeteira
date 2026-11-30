import { useEffect, useState } from 'react';

export default function AccessibilityTools() {
  const [preferences,setPreferences]=useState(()=>{try{return JSON.parse(localStorage.getItem('aroma-accessibility'))||{}}catch{return {}}});
  useEffect(()=>{
    document.documentElement.dataset.contrast=preferences.contrast?'high':'normal';
    document.documentElement.dataset.textSize=preferences.largeText?'large':'normal';
    document.documentElement.dataset.motion=preferences.reduceMotion?'off':'auto';
    try{localStorage.setItem('aroma-accessibility',JSON.stringify(preferences))}catch{}
  },[preferences]);
  return <div className="shell accessibility-bar" onKeyDown={event=>{if(event.key==='Escape'){const details=event.currentTarget.querySelector('details');details.open=false;details.querySelector('summary').focus()}}}><details><summary>Acessibilidade <span aria-hidden="true">◉</span></summary><div className="accessibility-options" role="group" aria-label="Preferências de acessibilidade">{[['largeText','Texto ampliado'],['contrast','Alto contraste'],['reduceMotion','Reduzir animações']].map(([key,label])=><button key={key} type="button" aria-pressed={Boolean(preferences[key])} onClick={()=>setPreferences(p=>({...p,[key]:!p[key]}))}>{label}</button>)}<button type="button" onClick={()=>setPreferences({})}>Restaurar padrão</button><p>Suas escolhas ficam salvas neste navegador. A preferência de movimento reduzido do dispositivo também é respeitada.</p></div></details></div>;
}
