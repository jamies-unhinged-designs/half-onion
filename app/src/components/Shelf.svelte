<script lang="ts">
  import { urgency } from '@half-onion/core';
  import { t } from '../lib/i18n.ts';
  import { daysFrom, daysLabel } from '../lib/format.ts';
  import { resolveItem, staleItems, updateItem } from '../lib/state.ts';
  import { store } from '../lib/store.svelte.ts';
  import AddItem from './AddItem.svelte';
  import DateChoice from './DateChoice.svelte';

  let adding = $state(false);
  let freezing = $state<string | null>(null);
  let freezeDate = $state<string | null>(null);

  const items = $derived([...store.state.shelf].sort((a, b) => a.useBy.localeCompare(b.useBy) || a.foodId.localeCompare(b.foodId)));
  const stale = $derived(new Set(staleItems(store.state, store.today)));

  function act(id: string, type: 'used' | 'binned') {
    const item = store.state.shelf.find((s) => s.id === id);
    store.update((s) => resolveItem(s, id, type, store.today, item && store.food(item.foodId)));
  }

  function freeze(id: string) {
    const item = store.state.shelf.find((s) => s.id === id);
    const food = item && store.food(item.foodId);
    if (food?.shelfLifeDays.freezer !== undefined) {
      store.update((s) => resolveItem(s, id, 'frozen', store.today, food));
    } else {
      freezing = id;
      freezeDate = null;
    }
  }

  function saveFreeze() {
    if (!freezing || !freezeDate) return;
    const id = freezing;
    store.update((s) => resolveItem(s, id, 'frozen', store.today, undefined, freezeDate as string));
    freezing = null;
  }
</script>

<main>
  <div class="row spread">
    <h1>{t('shelf.title')}</h1>
    {#if !adding}<button type="button" class="primary" onclick={() => (adding = true)}>{t('shelf.add')}</button>{/if}
  </div>
  <p class="muted">{t('shelf.hint')}</p>

  {#if adding}<AddItem onclose={() => (adding = false)} />{/if}

  {#each items as item (item.id)}
    {@const food = store.food(item.foodId)}
    {@const days = daysFrom(store.today, item.useBy)}
    {@const level = urgency(item, store.today)}
    <section class="card">
      <div class="row spread">
        <strong>{food?.name ?? item.foodId}</strong>
        <span class="badge {level}">{t(`urgency.${level}`)}</span>
      </div>
      <p class="muted">
        {food?.dateType === 'use_by' && days < 0 ? t('days.pastUseBy') : daysLabel(days)}
        · {t(`storage.${item.storage}`)} · {t(`amount.${item.amount}`)}
      </p>
      {#if stale.has(item.id)}
        <div class="row">
          <span>{t('shelf.stale')}</span>
          <button type="button" onclick={() => store.update((s) => updateItem(s, item.id, { addedOn: store.today }))}>{t('shelf.keep')}</button>
          <button type="button" onclick={() => act(item.id, 'binned')}>{t('shelf.gone')}</button>
        </div>
      {:else if freezing === item.id}
        <p>{t('shelf.freezeAsk')}</p>
        <DateChoice today={store.today} bind:value={freezeDate} quickDays={[]} />
        <div class="row" style="margin-top:0.5rem">
          <button type="button" class="primary" disabled={!freezeDate} onclick={saveFreeze}>{t('shelf.froze')}</button>
          <button type="button" onclick={() => (freezing = null)}>{t('add.cancel')}</button>
        </div>
      {:else}
        <div class="row">
          <button type="button" onclick={() => act(item.id, 'used')}>{t('shelf.used')}</button>
          {#if item.storage !== 'freezer'}<button type="button" onclick={() => freeze(item.id)}>{t('shelf.froze')}</button>{/if}
          <button type="button" onclick={() => act(item.id, 'binned')}>{t('shelf.binned')}</button>
        </div>
      {/if}
    </section>
  {:else}
    {#if !adding}<p>{t('shelf.empty')}</p>{/if}
  {/each}
</main>
