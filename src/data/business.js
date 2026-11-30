export const business = {
  name: 'Aroma & Tempo', legalName: 'Aroma & Tempo Cafeteria Demonstrativa Ltda.',
  cnpj: '00.000.000/0000-00',
  phone: '(00) 00000-0000',
  address: 'Rua dos Aromas, 123 · Bairro Jardim Café · Fortaleza, CE',
  hours: 'Segunda a sábado, 9h às 19h', demo: true,
  deliveryHours: 'Segunda a sábado, 9h às 18h30',
  supportHours: 'Segunda a sábado, 9h às 19h',
  timezone: 'America/Fortaleza',
  delivery: [
    { id: 'jardim', name: 'Jardim Café', fee: 5, min: 20, eta: '25–40 min' },
    { id: 'centro', name: 'Centro', fee: 8, min: 25, eta: '35–50 min' },
    { id: 'aldeota', name: 'Aldeota', fee: 10, min: 30, eta: '40–60 min' },
    { id: 'meireles', name: 'Meireles', fee: 12, min: 35, eta: '45–65 min' },
  ],
  coupons: [
    { code: 'BEMVINDO10', description: '10% na primeira compra', min: 25, percent: 10, cap: 15, firstOnly: true },
    { code: 'PAUSA15', description: '15% em produtos a partir de R$ 60', min: 60, percent: 15, cap: 20 },
    { code: 'FRETEGRATIS', description: 'Entrega grátis a partir de R$ 80', min: 80, shipping: true },
  ],
  loyalty: { threshold: 5, gift: 'Um coado da casa', description: 'A cada 5 pedidos pagos e concluídos, ganhe 1 coado da casa no próximo pedido. Sem sorteio. Não cumulativo com cupons.' },
};
