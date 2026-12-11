<script lang="ts">
  import { addDays, type IsoDate } from '@half-onion/core';
  import { t } from '../lib/i18n.ts';

  let { today, value = $bindable(), suggested, quickDays = [0, 1, 3, 7] }: {
    today: IsoDate; value: IsoDate | null; suggested?: IsoDate | null; quickDays?: number[];
  } = $props();
  const labels: Record<number, string> = { 0: 'date.today', 1: 'date.tomorrow', 3: 'date.3', 7: 'date.7' };
  const quick = $derived(quickDays.filter((d) => d in labels).map((days) => ({ days, label: t(labels[days]) })));
</script>

<ul class="chips" aria-label={t('add.date')}>
  {#if suggested}
    <li><button type="button" class="chip" aria-pressed={value === suggested} onclick={() => (value = suggested)}>{suggested}</button></li>
  {/if}
  {#each quick as q (q.days)}
    {@const date = addDays(today, q.days)}
    <li><button type="button" class="chip" aria-pressed={value === date} onclick={() => (value = date)}>{q.label}</button></li>
  {/each}
</ul>
<label class="muted" for="date-pick">{t('date.pick')}</label>
<input id="date-pick" type="date" min={today} value={value ?? ''} onchange={(e) => (value = (e.currentTarget as HTMLInputElement).value || null)} />
