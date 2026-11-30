import { createContext, useContext, useEffect, useRef, useState } from 'react';
import Legal from './Legal.jsx';

const LegalContext=createContext(()=>{});
export const useLegal=()=>useContext(LegalContext);

export default function LegalReader({children}){
  const [topic,setTopic]=useState(null);
  const dialog=useRef(null);
  useEffect(()=>{
    if(!topic)return;
    if(!dialog.current.open)dialog.current.showModal();
    const previous=document.body.style.overflow;document.body.style.overflow='hidden';
    return()=>{document.body.style.overflow=previous};
  },[topic]);
  const close=()=>{dialog.current.close();setTopic(null)};
  return <LegalContext.Provider value={setTopic}>{children}<dialog className="legal-reader" ref={dialog} aria-labelledby="legalReaderTitle" onClose={e=>{e.stopPropagation();setTopic(null)}} onClick={e=>{if(e.target===e.currentTarget)close()}}><div className="legal-reader-head"><h2 id="legalReaderTitle">{topic==='privacy'?'Política de privacidade':'Termos de uso'}</h2><button type="button" autoFocus onClick={close} aria-label="Fechar documento">×</button></div>{topic&&<Legal embedded topic={topic}/>}</dialog></LegalContext.Provider>;
}
