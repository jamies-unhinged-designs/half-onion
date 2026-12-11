<script lang="ts">
  import { t } from '../lib/i18n.ts';
  import { daysLabel } from '../lib/format.ts';
  import { shopLighter } from '../lib/rituals.ts';
  import { store } from '../lib/store.svelte.ts';

  const hints = $derived(shopLighter(store.state, store.today));
</script>

{#if hints.length}
  <section class="card" aria-labelledby="lighter-title">
    <h2 id="lighter-title">{t('lighter.title')}</h2>
    <ul>
      {#each hints as h (h.foodId + h.kind)}
        {@const name = store.food(h.foodId)?.name ?? h.foodId}
        <li>{h.kind === 'still_have'
          ? t('lighter.stillHave', { food: name, days: daysLabel(h.days ?? 0) })
          : t('lighter.oftenBinned', { food: name, n: h.times ?? 2 })}</li>
      {/each}
    </ul>
  </section>
{/if}
