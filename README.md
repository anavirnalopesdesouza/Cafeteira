# Aroma & Tempo · empresa fictícia

[Abrir a demonstração no navegador](https://anavirnalopesdesouza.github.io/Cafeteira/)

Demonstração de cafeteria com React, Vite, API Node/Express e SQLite. Nome empresarial, CNPJ inválido, endereço, produtos, áreas de entrega, preços e taxas são fictícios. **Não há vendas, cobranças, entregas ou emissão fiscal reais. Use somente dados fictícios.**

## Demonstração no GitHub Pages

A versão publicada funciona diretamente no navegador: catálogo, busca, filtros, favoritos, personalizações, cadastro e login de teste, sacola, cupons, delivery, pagamentos simulados, acompanhamento, cancelamento, fidelidade, painel, exportação de dados e recuperação de senha pela caixa de e-mail simulada.

Os dados ficam no `localStorage` deste site e a sessão no `sessionStorage`. Cada navegador tem sua própria demonstração; não existe conta compartilhada entre dispositivos nem acesso a dados de outros visitantes. Use somente dados e senhas de teste. Limpar os dados do site reinicia a demonstração. O painel usa a chave pública `aroma-demo-admin-local-2026` e mostra apenas os dados deste navegador. As solicitações de atendimento também ficam apenas no navegador; não são recebidas por uma equipe.

No Pages, Delivery usa `?page=delivery` para permitir abrir links e atualizar a página sem erro de rota. Imagens, scripts e links respeitam a pasta do repositório. Não há API, SQLite, envio de e-mail, cobrança ou envio automático de WhatsApp nessa versão. O funcionamento local com Node e SQLite continua disponível com os comandos abaixo.

Para conferir a versão do Pages localmente:

```sh
npm ci
npm run build:pages
node scripts/preview-pages.mjs
```

Abra http://127.0.0.1:4173/Cafeteira/. Para validar essa versão no Chrome, execute `npm run test:pages`.

## Executar

Requer Node 24.17 ou posterior (SQLite embutido), npm e Chrome para os testes de navegador.

```sh
npm ci
npm run dev
```

Abra http://localhost:5173. O comando inicia o frontend e a API local na porta 3001. Para encerrar ambos, use Ctrl+C. Se as portas estiverem ocupadas, encerre a instância anterior antes de iniciar outra.

O Delivery tem página própria em http://localhost:5173/delivery. O menu e o botão da página inicial levam a ela. O formulário reúne recebimento (entrega ou retirada), bairro, rua, número, CEP, complemento, referência, recebedor e orientações. O recebimento salvo é mantido em `sessionStorage` até encerrar a sessão do navegador, preenchido no checkout e gravado no pedido após a confirmação. Use dados fictícios.

Cupons selecionados também sobrevivem à navegação entre a página inicial e Delivery durante a sessão. Alterações no endereço feitas na sacola são sincronizadas de volta ao formulário. Depois de concluir um pedido, observações, troco e seleção de brinde são limpos. Sem cotação válida, o valor mostrado é identificado como subtotal estimado.

Novos pedidos exigem aceite dos termos no servidor e registram sua versão e o instante do aceite. Reservas vencidas não podem receber aprovação de pagamento simulado, mesmo antes de uma atualização da lista. A recuperação de senha funciona com ou sem sessão ativa; no modo sem SMTP, a caixa de e-mail fica no Painel da empresa da página inicial.

```sh
npm run build
npm start
```

Após o build, `npm start` também serve os arquivos de produção em http://127.0.0.1:3001. Nesse modo, ajuste PUBLIC_URL para essa URL em `.env.local`. `npm run preview` inicia somente o frontend estático e requer API rodando separadamente; use `npm start` para conferir o sistema completo.

## Experimentar o fluxo

1. Em Minha conta, crie uma conta com nome, telefone e e-mail fictícios e senha de pelo menos 10 caracteres.
2. Busque e filtre produtos. Preencha nome/frase nos personalizados antes de adicioná-los.
3. Na sacola, escolha retirada ou delivery. Para entrega, selecione um bairro atendido e preencha rua, número e CEP fictícios.
4. Teste BEMVINDO10 (primeira compra, mínimo R$ 25, 10%, teto R$ 15), PAUSA15 (mínimo R$ 60, 15%, teto R$ 20) ou FRETEGRATIS (delivery, mínimo R$ 80).
5. Confira o detalhamento e confirme o pedido fictício. Um só cupom por pedido; não acumula com brinde.
6. Escolha Mercado Pago e simule aprovação/recusa sem cartão nem Pix. Para dinheiro/cartão na entrega, o recebimento é simulado ao concluir.
7. Em Meus pedidos, avance preparo → pronto → entrega (se aplicável) → concluído. Esses controles são exclusivos da demonstração. Pedidos pagos e concluídos geram selos.
8. A cada 5 pedidos pagos e concluídos, o cliente recebe um coado de brinde no pedido seguinte. O benefício é reservado ao criar o pedido e devolvido no cancelamento. Não há sorteio nem conversão em dinheiro.
9. Antes do preparo, cancele: o estoque é devolvido e eventual reembolso é fictício. Após o início, use Atendimento e privacidade para registrar uma solicitação.
10. Baixe o comprovante JSON (não fiscal), exporte dados da conta e consulte o histórico no servidor. O link do WhatsApp usa **+55 85 98206-6048**, abre uma mensagem demonstrativa e exige que o usuário a envie; o código nunca envia mensagens automaticamente.

Pedidos Mercado Pago não pagos reservam estoque por 30 minutos. A expiração é aplicada nas consultas e na criação de pedidos; uma operação real precisaria também de processamento agendado. Personalizados acrescentam 3 dias úteis aos prazos fictícios. As zonas são selecionadas manualmente; não há validação de geolocalização/CEP.

## Painel da empresa e recuperação

Abra Painel da empresa no final da página. Chave demonstrativa pública: `aroma-demo-admin-local-2026`. O painel mostra pedidos, receita fictícia concluída, solicitações e permite ajustar estoque. A chave pode ser substituída com ADMIN_KEY em `.env.local`.

Em Esqueci minha senha, peça instruções. Sem SMTP, o link fica na **caixa de e-mail simulada do painel**. O token expira em 30 minutos, só funciona uma vez e invalida sessões antigas. O painel e a caixa pública são intencionalmente demonstrativos: não adequados para dados reais. SMTP é opcional e só envia e-mails quando configurado.

## Configuração e arquitetura

Copie `.env.example` para `.env.local` se quiser substituir portas, chave do painel, caminho do banco ou SMTP. Reinicie o servidor após mudanças. Não coloque credenciais em variáveis `VITE_`, que são públicas.

- `src/data/business.js`: cadastro fictício, WhatsApp, bairros, taxas, cupons e fidelidade.
- `src/data/products.js`: catálogo, ofertas, estoque inicial, personalizações e alergênicos ilustrativos.
- `src/components/`: componentes React.
- `src/styles/`: estilos responsivos em tons terrosos.
- `server/app.js`: autenticação, sessão, pedidos, estoque, administração e solicitações.
- `server/pricing.js`: valores em centavos, descontos, entrega e elegibilidade de brindes no servidor.
- `server/store.js`: banco SQLite, transações, índice de idempotência e registro de eventos.
- `server/payments.js`: adaptador de Checkout Pro e validação de assinatura pelo SDK oficial, **inativo nesta empresa fictícia**.

Senhas têm hash scrypt com salt; sessões usam tokens aleatórios com apenas hash no banco e cookie HttpOnly/SameSite. Há limites de requisição, verificação de origem e isolamento de pedidos por cliente. Em HTTPS com NODE_ENV=production, o cookie é Secure. Nunca marque uma compra como paga com base em parâmetros de retorno do navegador.

O banco `data/cafeteria.sqlite` persiste após reiniciar. Para zerar a demonstração, encerre o servidor e remova os arquivos `cafeteria.sqlite`, `cafeteria.sqlite-wal` e `cafeteria.sqlite-shm` de `data/`, se existirem. Isso apaga contas, pedidos, estoque ajustado e solicitações. Limpe também o armazenamento do site no navegador para apagar a sacola antiga.

## Experiência e acessibilidade

O menu inclui Delivery, Acompanhar pedido e Atendimento. A aba Delivery consulta taxas e mínimos por bairro e leva a seleção à sacola. A casa e o atendimento têm agenda fictícia de segunda a sábado, 9h–19h; o delivery recebe pedidos até 18h30, no fuso de Fortaleza. Domingos são fechados, mas o simulador continua disponível. O status de horário é atualizado a cada minuto.

Meus pedidos mostra a etapa atual, última atualização e prazo ilustrativo. A lista é consultada automaticamente a cada 30 segundos enquanto a página está visível e o cliente está conectado, além da atualização manual. Não há GPS, entregador real ou mapa de localização. O atendimento tem seção própria e atalho flutuante para WhatsApp. As promoções aparecem logo após o quadro de horários.

O cardápio inclui favoritos persistentes neste navegador, ordenação por preço e um seletor de ocasiões. Cada produto tem detalhes de porção ilustrativa, perfil, composição e sugestão de combinação. Os três combos mostram o conteúdo e a economia frente aos itens separados; não há contagem regressiva ou avaliações inventadas.

O controle Acessibilidade acima da apresentação permite ampliar o texto, reforçar o contraste e reduzir animações; as escolhas ficam salvas no dispositivo. A preferência `prefers-reduced-motion` do sistema também é respeitada. Há link para pular ao conteúdo, foco visível, retorno de foco dos diálogos, fechamento por Escape, contagem anunciada de resultados e avisos ao adicionar itens. A sacola flutuante mostra o subtotal estimado; a entrega e os descontos são calculados no checkout.

As animações são curtas, sem flashes ou conteúdo oculto aguardando rolagem. A auditoria automatizada com axe verifica regras WCAG A/AA da página e dos diálogos, complementada por testes de teclado e celular. Esses testes não substituem uma avaliação manual completa com tecnologias assistivas.

## Comandos de validação

```sh
npm test
npm run test:render
npm run test:e2e
npm run build
```

Os testes HTTP usam banco em memória. Os testes de navegador iniciam a aplicação automaticamente (ou reutilizam uma instância local fora do CI) e criam dados fictícios. Instale o Chrome antes de executá-los: `npx playwright install chrome`. Fontes e imagens externas são bloqueadas nos testes para reduzir dependência da rede. O ambiente de demonstração depende de fontes, ícones e fotografias externas apenas para apresentação.

## Publicar o código no GitHub

O repositório inclui código, imagens, testes e o arquivo de dependências `package-lock.json`. O `.gitignore` exclui dependências instaladas, build, relatórios, banco de dados e configurações privadas. Mantenha credenciais apenas em `.env.local`; `.env.example` contém somente exemplos e campos vazios.

Crie um repositório vazio no GitHub, sem adicionar README, licença ou `.gitignore` pelo site. Na pasta deste projeto, execute os comandos abaixo, substituindo `SEU_USUARIO` e `SEU_REPOSITORIO`:

```sh
git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
git push -u origin main
```

O projeto foi preparado com a branch `main` e um commit inicial. Para registrar alterações futuras, use `git add .`, confira `git diff --cached` e execute `git commit -m "Descreva a alteração"` antes de `git push`. Se o Git solicitar sua identidade para o commit, configure `git config user.name "Seu nome"` e `git config user.email "Seu e-mail do GitHub"` (pode ser o endereço privado `noreply` fornecido pelo GitHub) e repita o commit.

O workflow em `.github/workflows/ci.yml` instala as dependências com `npm ci` e executa testes, renderização, build e testes de navegador a cada push ou pull request. Ele usa um banco de demonstração separado.

O workflow `.github/workflows/pages.yml` publica a demonstração estática a cada push na `main`, após os testes. Em **Settings → Pages → Build and deployment → Source**, selecione **GitHub Actions**. O build define `VITE_BROWSER_DEMO=true` e a pasta do repositório em `VITE_BASE_PATH`; o conteúdo de `dist-pages/` é publicado. Esses parâmetros são públicos e não recebem credenciais. Para outro nome de repositório, o workflow adapta a pasta automaticamente; atualize também o link da demonstração neste README.

GitHub Pages não executa a API Node. Para usar contas e pedidos centralizados com SQLite, execute a versão com servidor, que exige armazenamento persistente. Ambas as versões mantêm pagamentos e entregas simulados. Consulte a [documentação dos workflows do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

Nenhuma licença de distribuição foi definida. Antes de escolher uma, confira também as permissões das imagens e demais materiais de terceiros descritos neste README.

## Atualizações do pedido pelo WhatsApp

O checkout permite que o cliente escolha receber atualizações no WhatsApp informado na conta. As etapas recebido, preparo, pronto para retirada, saída para entrega e conclusão geram textos carinhosos automaticamente, com nome e referência do pedido. Cada etapa gera no máximo um registro por pedido. Não são geradas mensagens retroativas de pedidos antigos sem esse aceite.

**A API do WhatsApp ainda não está conectada. Nenhuma mensagem é enviada automaticamente.** Os avisos ficam na tabela `customer_messages`, com estado `awaiting_configuration`, e aparecem no Painel da empresa. A equipe pode clicar em Abrir mensagem para o cliente, revisar o texto e confirmar o envio pelo próprio WhatsApp. O sistema não marca esse clique como envio ou entrega confirmados.

Para enviar sem intervenção humana será necessário cadastrar e conectar a conta da cafeteria na [WhatsApp Business Platform da Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview), configurar credenciais privadas no servidor, modelos de mensagem apropriados e as confirmações de entrega. Essa conexão e o processamento de envios externos ainda não estão implementados. Não use automações de WhatsApp Web como substituto da API.

Os avisos repetidos de empresa fictícia foram retirados da apresentação. Continua visível a indicação de testes, pois os pagamentos e entregas ainda não são operacionais. O cadastro empresarial de exemplo não é apresentado como uma empresa regularizada.

## Pagamentos e preparação para produção

Mercado Pago nesta interface é **uma simulação própria**, não um sandbox homologado nem uma cobrança processada pelo provedor. O adaptador usa o SDK oficial para preparar Checkout Pro, mas nenhuma credencial é necessária ou usada na demonstração. A aplicação recusa iniciar com DEMO_MODE=false para impedir cobrança acidental com dados empresariais fictícios. O endpoint de cobrança real e o webhook de produção não estão publicados.

Para uma futura operação real, substitua integralmente o cadastro e as políticas fictícias, implemente e homologue os endpoints do provedor, webhook assinado, conferência de valor/moeda/conta/reference e idempotência, conciliação, reembolso, e-mail transacional e acompanhamento de entrega. Remova os controles de simulação, a chave pública de administração e a caixa de e-mail simulada. Adicione autorização por função, verificação de e-mail, monitoramento, backups, HTTPS e plano de recuperação. Confira a [documentação oficial do Checkout Pro](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/payment-notifications).

## Conteúdo legal demonstrativo

O site apresenta termos, privacidade, alergênicos, regras de entrega, fidelidade e descontos, e um canal de solicitações. Isso **não constitui certificação de conformidade jurídica**. Uma empresa real precisa validar seus dados de identificação, tributos, emissão fiscal, licenças locais e operação com contador, assessoria jurídica e vigilância sanitária.

- Identificação do fornecedor, preço, despesas e atendimento devem ser revisados conforme o [Decreto 7.962/2013](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm) e o [CDC](https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm).
- A política real deve especificar controlador, bases legais, retenção e atendimento aos [direitos dos titulares — ANPD](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados/direito-dos-titulares). Aqui não há prazo automático de retenção nem processamento automático de exclusão: solicitações são registradas para análise.
- Produção e transporte de alimentos exigem avaliação das [boas práticas sanitárias — Anvisa](https://www.gov.br/anvisa/pt-br/centraisdeconteudo/publicacoes/alimentos/manuais-guias-e-orientacoes/cartilha-boas-praticas-para-servicos-de-alimentacao.pdf) e regras locais.
- A fidelidade é determinística, sem sorteio. Uma mecânica real de premiação deve ser avaliada conforme as [orientações de promoções comerciais — Ministério da Fazenda](https://www.gov.br/fazenda/pt-br/composicao/orgaos/secretaria-de-premios-e-apostas/promocao-comercial/promocao-comercial/).
- Harry Potter e Arcane são conceitos de demonstração, sem venda ou vínculo oficial. Os combos Zaun e Hogwarts utilizam as artes fornecidas pela usuária em `public/images/`. Uso comercial deve ser autorizado pelos titulares conforme a [Lei 9.610/1998](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm) e a [Lei 9.279/1996](https://www.planalto.gov.br/ccivil_03/leis/l9279.htm). As fotografias são genéricas e ilustrativas.
