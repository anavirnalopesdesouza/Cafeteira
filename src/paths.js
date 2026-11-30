// Node tests also import the catalog, outside Vite.
export const basePath = import.meta.env?.BASE_URL || '/';
export const browserDemo = import.meta.env?.VITE_BROWSER_DEMO === 'true';
export const sitePath = (path = '') => `${basePath}${path.replace(/^\//, '')}`;
export const deliveryPath = () => browserDemo ? `${basePath}?page=delivery` : sitePath('delivery');
export function isDeliveryLocation() {
  return typeof window !== 'undefined' && (
    new URLSearchParams(window.location.search).get('page') === 'delivery' ||
    window.location.pathname.replace(/\/$/, '') === sitePath('delivery')
  );
}
