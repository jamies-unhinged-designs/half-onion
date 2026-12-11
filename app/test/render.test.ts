// Renders the real Svelte app on the server to check each screen draws.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const root = new URL('..', import.meta.url).pathname;
const server = await createServer({ root, configFile: `${root}vite.config.ts`, server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
after(() => server.close());

async function renderWith(saved: unknown): Promise<string> {
  const store = new Map<string, string>();
  if (saved) store.set('half-onion:v1', JSON.stringify(saved));
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  };
  server.moduleGraph.invalidateAll();
  const { render } = await server.ssrLoadModule('svelte/server');
  const App = (await server.ssrLoadModule('/src/App.svelte')).default;
  return render(App).body as string;
}

test('a new household sees the first setup question', async () => {
  const html = await renderWith(null);
  assert.match(html, /Where do you shop\?/);
  assert.match(html, /South Africa/);
});

test('a set-up household with spinach sees three dinners', async () => {
  const { initialState } = await server.ssrLoadModule('/src/lib/state.ts');
  const { localToday, addDays } = await server.ssrLoadModule('@half-onion/core');
  const s = initialState('za');
  s.setupDone = true;
  s.setup.staples = ['maize_meal', 'eggs', 'onions', 'tinned_tomatoes'];
  s.shelf = [{ id: 'a', foodId: 'spinach', storage: 'fridge', amount: 'full', useBy: addDays(localToday(), 1), addedOn: localToday() }];
  const html = await renderWith(s);
  assert.match(html, /Tonight&#39;s dinners|Tonight's dinners/);
  assert.equal((html.match(/class="card dinner/g) ?? []).length, 3);
  assert.match(html, /uses spinach, 1 day left/);
});

test('the list screen draws waiting and bought items, and the staples row', async () => {
  const { initialState } = await server.ssrLoadModule('/src/lib/state.ts');
  const { localToday } = await server.ssrLoadModule('@half-onion/core');
  const s = initialState('za');
  s.setupDone = true;
  s.setup.staples = ['maize_meal', 'eggs'];
  s.list = [
    { id: 'l1', foodId: 'spinach', text: 'Spinach', addedOn: localToday() },
    { id: 'l2', text: 'Kitchen roll', addedOn: localToday(), tickedOn: localToday() },
  ];
  await renderWith(s);
  const { render } = await server.ssrLoadModule('svelte/server');
  const List = (await server.ssrLoadModule('/src/components/List.svelte')).default;
  const html = render(List).body as string;
  assert.match(html, /Shopping list/);
  assert.match(html, /Tick off Spinach/);
  assert.match(html, /<s[^>]*>Kitchen roll<\/s>/);
  assert.match(html, /Running low on a staple\?/);
  assert.match(html, /\+ Maize meal/);
});

test('on use-up night Tonight leads with the clear-the-fridge dinner and the shop-lighter list', async () => {
  const { initialState } = await server.ssrLoadModule('/src/lib/state.ts');
  const { weekday } = await server.ssrLoadModule('/src/lib/rituals.ts');
  const { localToday, addDays } = await server.ssrLoadModule('@half-onion/core');
  const today = localToday();
  const s = initialState('gb');
  s.setupDone = true;
  s.setup.staples = ['rice', 'eggs', 'onions', 'tinned_tomatoes'];
  s.setup.shoppingDay = weekday(addDays(today, 1));
  s.shelf = [
    { id: 'a', foodId: 'spinach', storage: 'fridge', amount: 'full', useBy: addDays(today, 1), addedOn: today },
    { id: 'b', foodId: 'carrots', storage: 'fridge', amount: 'full', useBy: addDays(today, 10), addedOn: today },
  ];
  const html = await renderWith(s);
  assert.match(html, /Use-up night/);
  assert.match(html, /Shop lighter/);
  assert.match(html, /Carrots: you still have some/);
  assert.equal((html.match(/class="card dinner/g) ?? []).length, 3);
});
