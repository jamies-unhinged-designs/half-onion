<script lang="ts">
  import { addDays, renderName, renderSteps, type Suggestion } from '@half-onion/core';
  import { t } from '../lib/i18n.ts';
  import { daysFrom, daysLabel, missingText, reasonText } from '../lib/format.ts';
  import { addLeftover, cook } from '../lib/state.ts';
  import { store } from '../lib/store.svelte.ts';
  import DateChoice from './DateChoice.svelte';

  let { suggestion, onclose }: { suggestion: Suggestion; onclose: () => void } = $props();
  const pack = $derived(store.pack);
  const template = $derived(pack.templates.find((x) => x.id === suggestion.templateId)!);
  let cooked = $state(false);
  let leftoverOpen = $state(false);
  let leftoverDate = $state<string | null>(null);
  const leftoverSuggested = $derived(pack.leftovers ? addDays(store.today, pack.leftovers.fridgeDays) : null);

  function cookIt() {
    store.update((s) => cook(s, suggestion, store.today));
    cooked = true;
  }

  function saveLeftover() {
    if (!leftoverDate) return;
    const name = renderName(template, suggestion, pack.foods);
    store.update((s) => addLeftover(s, name, suggestion.templateId, leftoverDate as string, store.today));
    leftoverOpen = false;
  }
</script>

<article>
  <button type="button" class="link" onclick={onclose}>← {t('tonight.back')}</button>
  <h1>{renderName(template, suggestion, pack.foods)}</h1>
  <p>{reasonText(suggestion.reason)}</p>
  {#if missingText(suggestion)}<p><span class="badge amber">{missingText(suggestion)}</span></p>{/if}

  <section class="card">
    <h2>{t('tonight.uses')}</h2>
    <ul>
      {#each suggestion.fills as fill (fill.slotIndex)}
        {@const food = pack.foods.find((f) => f.id === fill.foodId)}
        <li>
          {food?.name}
          {#if fill.shelfItem}<span class="muted"> · {daysLabel(daysFrom(store.today, fill.shelfItem.useBy))}</span>
          {:else}<span class="muted"> · {t('tonight.staples').toLowerCase()}</span>{/if}
        </li>
      {/each}
    </ul>
    {#if template.staplesNeeded?.length}
      <p class="muted">{t('tonight.also')}: {template.staplesNeeded.join(', ')}</p>
    {/if}
  </section>

  <section class="card">
    <h2>{t('tonight.steps')}</h2>
    <ol>
      {#each renderSteps(template, suggestion, pack.foods) as step, i (i)}<li>{step}</li>{/each}
    </ol>
    {#if suggestion.vegOrPulseBonus}<p class="muted">{t('tonight.nudge')}</p>{/if}
  </section>

  {#if !cooked}
    <button type="button" class="primary" onclick={cookIt}>{t('tonight.cook')}</button>
  {:else}
    <p role="status">{t('tonight.cooked')}</p>
    {#if !leftoverOpen}
      <button type="button" onclick={() => (leftoverOpen = true)}>{t('tonight.madeExtra')}</button>
    {:else}
      <section class="card">
        <h2>{t('leftover.title')}</h2>
        <p class="muted">{t('leftover.hint')}</p>
        <DateChoice today={store.today} bind:value={leftoverDate} suggested={leftoverSuggested} quickDays={[0, 1]} />
        <div class="row" style="margin-top:0.75rem">
          <button type="button" class="primary" disabled={!leftoverDate} onclick={saveLeftover}>{t('add.save')}</button>
          <button type="button" onclick={() => (leftoverOpen = false)}>{t('add.cancel')}</button>
        </div>
      </section>
    {/if}
  {/if}
</article>
