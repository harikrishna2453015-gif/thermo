import './source-loader.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';

const { DashboardRoutes } = await import('../src/App.tsx');
const { ThermoLoopProvider } = await import('../src/context/ThermoLoopContext.tsx');
const { NAV_ITEMS } = await import('../src/config/navigation.ts');

assert.equal(new Set(NAV_ITEMS.map(item => item.path)).size, 10);
for (const { path, label } of NAV_ITEMS) {
  test('Render ' + path + ' with the simulation provider', () => {
    const html = renderToStaticMarkup(h(ThermoLoopProvider, null,
      h(StaticRouter, { location: path }, h(DashboardRoutes))));
    assert.equal(html.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1], label);
    assert.match(html, /Simulated data only/);
    assert.match(html, /Emergency stop/i);
    assert.equal(html.match(/NaN|Infinity|undefined\s?(?:W|V|A|°C)|\$\{/)?.[0], undefined);
    for (const item of NAV_ITEMS) assert.ok(html.includes('href="' + item.path + '"'));
  });
}
