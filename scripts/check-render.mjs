import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true } });
try {
  const { default: App } = await server.ssrLoadModule('/src/App.jsx');
  const html = renderToString(React.createElement(App));
  for (const content of ['Aroma &amp; Tempo', 'Da nossa bancada', 'Cappuccino', 'Pix']) {
    assert.ok(html.includes(content), `Missing rendered content: ${content}`);
  }
  console.log('React page renders successfully with the menu and payment options.');
} finally {
  await server.close();
}
