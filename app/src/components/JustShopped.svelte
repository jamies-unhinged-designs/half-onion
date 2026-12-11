<script lang="ts">
  import { t } from '../lib/i18n.ts';
  import { justShopped, shelfPlan } from '../lib/state.ts';
  import { isPerishable, perishables } from '../lib/suggest.ts';
  import { store } from '../lib/store.svelte.ts';
  import DateChoice from './DateChoice.svelte';

  let { onclose }: { onclose: () => void } = $props();
  let picked = $state<string[]>([]);
  let dates = $state<Record<string, string | null>>({});
  let step = $state<'pick' | 'dates'>('pick');

  const grid = $derived(perishables(store.pack).filter((f) => !store.state.setup.staples.includes(f.id)));
  const plans = $derived(picked.map((id) => ({ id, food: store.food(id), plan: shelfPlan(store.food(id), store.state.setup.staples, store.today, isPerishable) })));
  const needDates = $derived(plans.filter((p) => p.plan.kind === 'ask'));

  function toggle(id: string) {
    picked = picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id];
  }

  function next() {
    if (needDates.length) step = 'dates';
    else save();
  }

  function save() {
    const entries = plans.flatMap(({ id, plan }) => {
      if (plan.kind === 'auto') return [{ foodId: id, storage: plan.storage, useBy: plan.useBy }];
      if (plan.kind === 'ask' && dates[id]) return [{ foodId: id, storage: plan.storage, useBy: dates[id] as string }];
      return [];
    });
    store.update((s) => justShopped(s, entries, store.today));
    onclose();
  }
</script>

<section class="card" aria-labelledby="shopped-title">
  <h2 id="shopped-title">{t('shopped.title')}</h2>
  {#if step === 'pick'}
    <p class="muted">{t('shopped.hint')}</p>
    <ul class="chips" aria-label={t('shopped.title')}>
      {#each grid as f (f.id)}
        <li><button type="button" class="chip" aria-pressed={picked.includes(f.id)} onclick={() => toggle(f.id)}>{f.name}</button></li>
      {/each}
    </ul>
    <div class="row">
      <button type="button" class="primary" disabled={!picked.length} onclick={next}>{t('shopped.add', { n: picked.length })}</button>
      <button type="button" onclick={onclose}>{t('add.cancel')}</button>
    </div>
  {:else}
    <p class="muted">{t('shopped.datesHint')}</p>
    {#each needDates as { id, food } (id)}
      <h3>{food?.name ?? id}</h3>
      <DateChoice today={store.today} bind:value={dates[id]} />
    {/each}
    <div class="row">
      <button type="button" class="primary" onclick={save}>{t('shopped.done')}</button>
      <button type="button" onclick={() => (step = 'pick')}>{t('tonight.back')}</button>
    </div>
  {/if}
</section>
