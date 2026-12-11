<script lang="ts">
  import type { Suggestion } from '@half-onion/core';
  import { t } from '../lib/i18n.ts';
  import { quickPickShelf, resolveLeftover } from '../lib/state.ts';
  import { daysFrom, daysLabel } from '../lib/format.ts';
  import { perishables, tonight } from '../lib/suggest.ts';
  import { isUseUpNight, useUpDinner } from '../lib/rituals.ts';
  import ShopLighter from './ShopLighter.svelte';
  import { store } from '../lib/store.svelte.ts';
  import DinnerCard from './DinnerCard.svelte';
  import DinnerDetail from './DinnerDetail.svelte';

  let picking = $state(false);
  let picked = $state<string[]>([]);
  let usePicked = $state(false);
  let open = $state<Suggestion | null>(null);

  const shelf = $derived(usePicked ? quickPickShelf(picked, store.today) : store.state.shelf);
  const useUp = $derived(!usePicked && store.state.shelf.length > 0 && isUseUpNight(store.state, store.today)
    ? useUpDinner(tonight(store.state, store.pack, store.today, shelf, 20)) : null);
  const suggestions = $derived(tonight(store.state, store.pack, store.today, shelf)
    .filter((s) => s.templateId !== useUp?.templateId).slice(0, useUp ? 2 : 3));
  const foods = $derived(perishables(store.pack).filter((f) => f.role !== 'base' || f.tags.includes('cooked')));

  function toggle(id: string) {
    picked = picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id];
  }
</script>

<main>
  {#if open}
    <DinnerDetail suggestion={open} onclose={() => (open = null)} />
  {:else if picking}
    <h1>{t('quick.title')}</h1>
    <p class="muted">{t('quick.hint')}</p>
    <ul class="chips" aria-label={t('quick.title')}>
      {#each foods as food (food.id)}
        <li><button type="button" class="chip" aria-pressed={picked.includes(food.id)} onclick={() => toggle(food.id)}>{food.name}</button></li>
      {/each}
    </ul>
    <div class="row quick-actions">
      <button type="button" class="primary" disabled={picked.length === 0} onclick={() => { usePicked = true; picking = false; }}>{t('quick.go')}</button>
      <button type="button" onclick={() => { picked = []; usePicked = false; picking = false; }}>{t('quick.clear')}</button>
    </div>
  {:else}
    <h1>{t('tonight.title')}</h1>
    {#if store.state.shelf.length === 0 && !usePicked}
      <p class="muted">{t('tonight.empty')}</p>
    {/if}
    {#if useUp}
      <section aria-labelledby="useup-title">
        <h2 id="useup-title">{t('useup.title')}</h2>
        <p class="muted">{t('useup.hint')}</p>
        <DinnerCard suggestion={useUp} onopen={() => (open = useUp)} />
        <ShopLighter />
      </section>
    {/if}
    {#each store.state.leftovers as left (left.id)}
      <section class="card">
        <p><strong>{t('leftover.title')}: {left.name}</strong></p>
        <p class="muted">{daysLabel(daysFrom(store.today, left.useBy))}</p>
        <div class="row">
          <button type="button" onclick={() => store.update((st) => resolveLeftover(st, left.id, 'used', store.today))}>{t('shelf.used')}</button>
          <button type="button" onclick={() => store.update((st) => resolveLeftover(st, left.id, 'binned', store.today))}>{t('shelf.binned')}</button>
        </div>
      </section>
    {/each}
    {#each suggestions as s (s.templateId)}
      <DinnerCard suggestion={s} onopen={() => (open = s)} />
    {:else}
      <p>{t('tonight.none')}</p>
    {/each}
    <button type="button" onclick={() => (picking = true)}>{t('tonight.quickPick')}</button>
  {/if}
</main>

<style>
  .quick-actions { position: sticky; bottom: 5rem; background: var(--bg); padding: 0.5rem 0; }
</style>
