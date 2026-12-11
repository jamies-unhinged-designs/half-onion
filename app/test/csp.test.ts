import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { contentSecurityPolicy } from '../scripts/csp.ts';

const components = join(import.meta.dirname, '..', 'src', 'components');

test('a normal build talks to nothing but its own files', () => {
  const policy = contentSecurityPolicy(false, 'ws://localhost:8787');
  assert.match(policy, /connect-src 'self'(;|$)/);
  assert.doesNotMatch(policy, /unsafe|wasm/);
});

test('a sync build may reach only its relay', () => {
  const policy = contentSecurityPolicy(true, 'wss://relay.example.org/path');
  assert.match(policy, /connect-src 'self' wss:\/\/relay\.example\.org;/);
  assert.match(policy, /script-src 'self' 'wasm-unsafe-eval';/);
  assert.doesNotMatch(policy, /'unsafe-inline'|'unsafe-eval'/);
});

test('no component uses inline styles, which the policy would block', () => {
  for (const file of readdirSync(components).filter((f) => f.endsWith('.svelte'))) {
    const markup = readFileSync(join(components, file), 'utf8').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
    assert.doesNotMatch(markup, /\sstyle(=|:)/, `${file} has an inline style`);
  }
});

test('static pages carry no inline scripts or styles', () => {
  const pub = join(import.meta.dirname, '..', 'public');
  for (const file of readdirSync(pub).filter((f) => f.endsWith('.html'))) {
    const html = readFileSync(join(pub, file), 'utf8');
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)|<style|\sstyle=/, `${file} has inline code or styles`);
  }
});
