<script lang="ts">
  import { AMOUNTS, STORAGES, addDays, defaultStorage, type Amount, type Food, type Storage } from '@half-onion/core';
  import { t } from '../lib/i18n.ts';
  import { addItem } from '../lib/state.ts';
  import { perishables } from '../lib/suggest.ts';
  import { store } from '../lib/store.svelte.ts';
  import Chips from './Chips.svelte';
  import DateChoice from './DateChoice.svelte';

  let { onclose, initialFoodId = null }: { onclose: () => void; initialFoodId?: string | null } = $props();
  let query = $state('');
  let food = $state<Food | null>(null);
  let storage = $state<Storage[]>(['fridge']);
  let amount = $state<Amount[]>(['full']);
  let useBy = $state<string | null>(null);

  $effect(() => {
    if (initialFoodId && !food) choose(store.food(initialFoodId) ?? null);
  });

  const matches = $derived(perishables(store.pack)
    .filter((f) => f.name.toLowerCase().includes(query.trim().toLowerCase()))
    .slice(0, 30));
  // A default date only exists when the pack has a sourced shelf life for this storage.
  const sourcedDate = $derived(food && food.shelfLifeDays[storage[0]] !== undefined
    ? addDays(store.today, food.shelfLifeDays[storage[0]] as number) : null);

  function choose(f: Food | null) {
    food = f;
    if (!f) return;
    let s: Storage = 'fridge';
    try { s = defaultStorage(f); } catch { s = f.category === 'veg' ? 'fridge' : 'pantry'; }
    storage = [s];
    useBy = null;
  }

  $effect(() => {
    if (sourcedDate && !useBy) useBy = sourcedDate;
  });

  function save() {
    if (!food || !useBy) return;
    const item = { foodId: food.id, storage: storage[0], amount: amount[0], useBy, origin: 'manual' as const };
    store.update((s) => addItem(s, item, store.today));
    onclose();
  }
</script>

<section class="card" aria-labelledby="add-title">
  <h2 id="add-title">{t('add.title')}</h2>
  {#if !food}
    <label class="visually-hidden" for="food-search">{t('add.search')}</label>
    <input id="food-search" type="search" placeholder={t('add.search')} bind:value={query} />
    <ul class="chips">
      {#each matches as f (f.id)}
        <li><button type="button" class="chip" onclick={() => choose(f)}>{f.name}</button></li>
      {/each}
    </ul>
    <button type="button" onclick={onclose}>{t('add.cancel')}</button>
  {:else}
    <p><strong>{food.name}</strong> <button type="button" class="link" onclick={() => (food = null)}>{t('add.cancel')}</button></p>
    <h3>{t('add.storage')}</h3>
    <Chips label={t('add.storage')} single bind:selected={storage} options={STORAGES.map((s) => ({ value: s, label: t(`storage.${s}`) }))} />
    <h3>{t('add.amount')}</h3>
    <Chips label={t('add.amount')} single bind:selected={amount} options={AMOUNTS.map((a) => ({ value: a, label: t(`amount.${a}`) }))} />
    <h3>{t('add.date')}</h3>
    <p class="muted">{t('add.dateHint')}</p>
    <DateChoice today={store.today} bind:value={useBy} suggested={sourcedDate} />
    <div class="row" style="margin-top:0.75rem">
      <button type="button" class="primary" disabled={!useBy} onclick={save}>{t('add.save')}</button>
      <button type="button" onclick={onclose}>{t('add.cancel')}</button>
    </div>
  {/if}
</section>
