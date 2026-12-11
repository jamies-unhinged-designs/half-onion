<script lang="ts">
  import { t } from '../lib/i18n.ts';
  import { daysFrom, daysLabel } from '../lib/format.ts';
  import {
    addListItem, clearTicked, onShelf, removeListItem, shelfPlan, tickListItem, untickListItem,
  } from '../lib/state.ts';
  import { isPerishable } from '../lib/suggest.ts';
  import { store } from '../lib/store.svelte.ts';
  import DateChoice from './DateChoice.svelte';
  import JustShopped from './JustShopped.svelte';
  import ShopLighter from './ShopLighter.svelte';

  let text = $state('');
  let asking = $state<string | null>(null);
  let askDate = $state<string | null>(null);
  let shopping = $state(false);
  let notice = $state<{ itemId: string; text: string } | null>(null);

  const waiting = $derived(store.state.list.filter((i) => !i.tickedOn));
  const bought = $derived(store.state.list.filter((i) => i.tickedOn));
  const query = $derived(text.trim().toLowerCase());
  const matches = $derived(query.length < 2 ? [] : store.pack.foods.filter((f) => f.name.toLowerCase().includes(query)).slice(0, 6));
  const staplesToAdd = $derived(store.state.setup.staples
    .filter((id) => !waiting.some((i) => i.foodId === id))
    .map((id) => store.food(id)).filter((f) => f !== undefined));

  function add(foodId?: string) {
    const food = foodId ? store.food(foodId) : undefined;
    const entry = food ? { foodId: food.id, text: food.name } : { text };
    store.update((s) => addListItem(s, entry, store.today));
    text = '';
  }

  function tick(id: string) {
    const item = store.state.list.find((i) => i.id === id);
    if (!item) return;
    const plan = shelfPlan(item.foodId ? store.food(item.foodId) : undefined, store.state.setup.staples, store.today, isPerishable);
    if (plan.kind === 'ask') {
      asking = id;
      askDate = null;
      return;
    }
    store.update((s) => tickListItem(s, id, store.today, plan.kind === 'auto' ? plan : undefined));
    notice = plan.kind === 'auto'
      ? { itemId: id, text: t('list.onShelf', { food: item.text, days: daysLabel(daysFrom(store.today, plan.useBy)) }) }
      : null;
  }

  function saveAsk(withShelf: boolean) {
    if (!asking) return;
    const id = asking;
    const item = store.state.list.find((i) => i.id === id);
    const plan = shelfPlan(item?.foodId ? store.food(item.foodId) : undefined, store.state.setup.staples, store.today, isPerishable);
    const storage = plan.kind === 'none' ? 'fridge' : plan.storage;
    if (withShelf && !askDate) return;
    store.update((s) => tickListItem(s, id, store.today, withShelf && askDate ? { storage, useBy: askDate } : undefined));
    if (withShelf && item) notice = { itemId: id, text: t('list.onShelfPlain', { food: item.text }) };
    asking = null;
  }

  function undo() {
    if (!notice) return;
    const id = notice.itemId;
    store.update((s) => untickListItem(s, id));
    notice = null;
  }
</script>

<main>
  <div class="row spread">
    <h1>{t('list.title')}</h1>
    {#if !shopping}<button type="button" onclick={() => (shopping = true)}>{t('list.justShopped')}</button>{/if}
  </div>

  {#if shopping}
    <JustShopped onclose={() => (shopping = false)} />
  {:else}
    <form class="row" onsubmit={(e) => { e.preventDefault(); if (text.trim()) add(matches.length === 1 ? matches[0].id : undefined); }}>
      <label class="visually-hidden" for="list-add">{t('list.addLabel')}</label>
      <input id="list-add" type="text" autocomplete="off" placeholder={t('list.addLabel')} bind:value={text} style="flex:1" />
      <button type="submit" class="primary" disabled={!text.trim()}>{t('list.add')}</button>
    </form>
    {#if matches.length}
      <ul class="chips" aria-label={t('list.matches')}>
        {#each matches as f (f.id)}
          <li><button type="button" class="chip" onclick={() => add(f.id)}>{f.name}</button></li>
        {/each}
      </ul>
    {/if}

    {#if notice}
      <p role="status" class="row spread card">
        <span>{notice.text}</span>
        <button type="button" class="link" onclick={undo}>{t('list.undo')}</button>
      </p>
    {/if}

    {#if !waiting.length && !bought.length}<p class="muted">{t('list.empty')}</p>{/if}

    <ul class="items">
      {#each waiting as item (item.id)}
        {@const left = item.foodId ? onShelf(store.state, item.foodId, store.today) : null}
        <li class="card">
          <div class="row spread">
            <button type="button" class="tick" aria-label={t('list.tick', { item: item.text })} onclick={() => tick(item.id)}>
              <span aria-hidden="true">○</span> {item.text}
            </button>
            <button type="button" class="link" aria-label={t('list.remove', { item: item.text })} onclick={() => store.update((s) => removeListItem(s, item.id))}>✕</button>
          </div>
          {#if left !== null}<p class="muted">{t('list.have', { days: daysLabel(left) })}</p>{/if}
          {#if asking === item.id}
            <p class="muted">{t('list.askDate')}</p>
            <DateChoice today={store.today} bind:value={askDate} />
            <div class="row">
              <button type="button" class="primary" disabled={!askDate} onclick={() => saveAsk(true)}>{t('list.addToShelf')}</button>
              <button type="button" onclick={() => saveAsk(false)}>{t('list.justTick')}</button>
            </div>
          {/if}
        </li>
      {/each}
    </ul>

    <ShopLighter />

    {#if staplesToAdd.length}
      <h2>{t('list.staples')}</h2>
      <ul class="chips" aria-label={t('list.staples')}>
        {#each staplesToAdd as f (f.id)}
          <li><button type="button" class="chip" onclick={() => add(f.id)}>+ {f.name}</button></li>
        {/each}
      </ul>
    {/if}

    {#if bought.length}
      <div class="row spread">
        <h2>{t('list.bought')}</h2>
        <button type="button" class="link" onclick={() => { store.update(clearTicked); notice = null; }}>{t('list.clear')}</button>
      </div>
      <ul class="items">
        {#each bought as item (item.id)}
          <li class="row spread bought">
            <button type="button" class="tick" aria-label={t('list.untick', { item: item.text })} onclick={() => store.update((s) => untickListItem(s, item.id))}>
              <span aria-hidden="true">✓</span> <s>{item.text}</s>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</main>

<style>
  .items { list-style: none; padding: 0; margin: 0.5rem 0 1rem; }
  .tick { border: none; background: none; padding: 0.25rem 0; text-align: left; font-size: 1.05rem; min-height: 44px; }
  .bought { color: var(--muted); padding: 0 0.25rem; }
</style>
