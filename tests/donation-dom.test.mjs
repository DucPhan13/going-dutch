import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

 test('404 offers donation after QR loads while retaining its return link', async () => {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost/missing' });
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Node', 'MutationObserver', 'getComputedStyle', 'CustomEvent', 'Event', 'NodeFilter']) Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true, writable: true });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  let preload;
  globalThis.Image = class { constructor() { preload = this; } set src(value) { this.url = value; } };
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const React = await import('react');
    const { createRoot } = await import('react-dom/client');
    const { act } = await import('react');
    const { MemoryRouter } = await import('react-router-dom');
    const { PreferencesProvider } = await vite.ssrLoadModule('/src/contexts/PreferencesContext.tsx');
    const { default: NotFound } = await vite.ssrLoadModule('/src/pages/NotFound.tsx');
    const root = createRoot(document.getElementById('root'));
    await act(async () => root.render(React.createElement(MemoryRouter, { initialEntries: ['/missing'] }, React.createElement(PreferencesProvider, null, React.createElement(NotFound)))));
    assert.match(document.body.textContent, /404/);
    assert.equal(document.querySelector('a[href="/"]') !== null, true);
    assert.equal(document.querySelector('[data-testid="donation-trigger"]'), null);
    assert.ok(preload, '404 should preload the donation QR');
    await act(async () => preload.onload());
    const trigger = document.querySelector('[data-testid="donation-trigger"]');
    assert.ok(trigger);
    await act(async () => { trigger.focus(); trigger.click(); });
    assert.ok(document.querySelector('[role="dialog"]'));
    assert.match(document.body.textContent, /Support is completely voluntary/);
    await act(async () => document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    await act(async () => new Promise(resolve => setTimeout(resolve, 20)));
    assert.equal(document.querySelector('[role="dialog"]'), null);
    assert.ok(document.activeElement === trigger, 'Escape restores focus to trigger');
    await act(async () => trigger.click());
    const image = document.querySelector('img[alt="MoMo donation QR code"]');
    assert.ok(image);
    await act(async () => image.dispatchEvent(new window.Event('error')));
    await new Promise(resolve => setTimeout(resolve, 50));
    assert.equal(document.querySelector('[role="dialog"]'), null);
    assert.equal(document.querySelector('[data-testid="donation-trigger"]'), null);
    assert.ok(document.activeElement === document.querySelector('a[href="/"]'), 'focus returns to the home link');
    const { default: Layout } = await vite.ssrLoadModule('/src/components/layout/Layout.tsx');
    await act(async () => root.render(React.createElement(MemoryRouter, null, React.createElement(PreferencesProvider, null, React.createElement(Layout, { title: 'Test' }, 'Page content')))));
    assert.match(document.querySelector('main').textContent, /Page content/);
    assert.equal(document.querySelector('[data-testid="donation-trigger"]'), null);
    await act(async () => preload.onerror());
    assert.equal(document.querySelector('[data-testid="donation-trigger"]'), null);
    await act(async () => root.unmount());
  } finally {
    await vite.close();
    dom.window.close();
  }
});
