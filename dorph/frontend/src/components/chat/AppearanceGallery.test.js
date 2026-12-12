import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import AppearanceGallery from './AppearanceGallery';
import { applyTheme, THEMES } from '../../lib/themes/registry';

test('gallery lists eight themes with Arctic Silver under Light', () => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => {
    root.render(<AppearanceGallery />);
  });
  const cards = host.querySelectorAll('[data-theme-id]');
  expect(cards).toHaveLength(8);
  const light = host.querySelector('[aria-label="Light"]');
  expect(light.querySelectorAll('[data-theme-id]')).toHaveLength(1);
  expect(light.querySelector('[data-theme-id="arctic-silver"]')).toBeTruthy();
  root.unmount();
  host.remove();
});

test('activating Emerald Forest applies that theme', () => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => {
    root.render(<AppearanceGallery />);
  });
  const card = host.querySelector('[data-theme-id="emerald-forest"]');
  act(() => {
    card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  expect(document.documentElement.getAttribute('data-chat-theme')).toBe('emerald-forest');
  expect(card.getAttribute('aria-checked')).toBe('true');
  applyTheme('twilight');
  root.unmount();
  host.remove();
  expect(THEMES['emerald-forest'].id).toBe('emerald-forest');
});
