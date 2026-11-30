import { browserDemo } from './paths.js';

export async function api(path, { method = 'GET', body, headers = {} } = {}) {
  if (browserDemo) {
    const { demoApi } = await import('./demoApi.js');
    return demoApi(path, { method, body, headers });
  }
  let response;
  try {
    response = await fetch(`/api${path}`, { method, credentials: 'same-origin', headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new Error('Servidor indisponível. Inicie o projeto com npm run dev e tente novamente.'); }
  const result = await response.json().catch(() => ({ error: 'Resposta inválida do servidor.' }));
  if (!response.ok) throw new Error(result.error || 'Não foi possível concluir.');
  return result;
}

export function downloadJSON(value, filename) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
