<script lang="ts">
  import { renderName, type Suggestion } from '@half-onion/core';
  import { t } from '../lib/i18n.ts';
  import { missingText, reasonText } from '../lib/format.ts';
  import { store } from '../lib/store.svelte.ts';

  let { suggestion, onopen }: { suggestion: Suggestion; onopen: () => void } = $props();
  const template = $derived(store.pack.templates.find((x) => x.id === suggestion.templateId)!);
  const missing = $derived(missingText(suggestion));
</script>

<button type="button" class="card dinner" onclick={onopen}>
  <span class="name">{renderName(template, suggestion, store.pack.foods)}</span>
  <span class="reason">{reasonText(suggestion.reason)}</span>
  <span class="row meta">
    {#if missing}<span class="badge amber">{missing}</span>{/if}
    {#if template.timeMinutes}<span class="muted">{t('tonight.minutes', { n: template.timeMinutes })}</span>{/if}
  </span>
</button>

<style>
  .dinner { display: block; width: 100%; text-align: left; border-radius: var(--radius); padding: 1rem; }
  .name { display: block; font-size: 1.15rem; font-weight: 650; margin-bottom: 0.25rem; }
  .reason { display: block; color: var(--muted); margin-bottom: 0.4rem; }
  .meta { gap: 0.75rem; }
</style>
