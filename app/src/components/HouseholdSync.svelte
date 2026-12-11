<script lang="ts">
  // Shown only in builds made with VITE_SYNC=on. NOT REVIEWED: see AI/PLANS/SYNC_THREAT_MODEL.md.
  import { onMount } from 'svelte';
  import { t } from '../lib/i18n.ts';
  import { session } from '../lib/syncSession.svelte.ts';

  let code = $state('');
  let error = $state('');
  let copied = $state(false);

  onMount(() => {
    if (location.hash.includes('#join=')) {
      code = location.hash;
      // The code holds the household key, so take it out of the address bar.
      history.replaceState(null, '', location.pathname + location.search);
    }
  });

  async function join() {
    error = '';
    if (!(await session.join(code))) error = t('sync.badCode');
    else code = '';
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(session.joinLink);
      copied = true;
    } catch {
      copied = false;
    }
  }

  function leave() {
    if (confirm(t('sync.leaveConfirm'))) session.leave();
  }
</script>

<section class="card" aria-labelledby="sync-title">
  <h2 id="sync-title">{t('sync.title')}</h2>
  <p class="warn">{t('sync.unreviewed')}</p>
  {#if session.status === 'none'}
    <p>{t('sync.intro')}</p>
    <button type="button" onclick={() => session.create()}>{t('sync.create')}</button>
    <label for="sync-code">{t('sync.joinLabel')}</label>
    <input id="sync-code" bind:value={code} autocomplete="off" spellcheck="false" />
    <button type="button" disabled={!code.trim()} onclick={join}>{t('sync.join')}</button>
    {#if error}<p role="alert">{error}</p>{/if}
  {:else}
    <p role="status">{t(`sync.status.${session.status}`)}</p>
    <p>{t('sync.shareHint')}</p>
    <button type="button" onclick={copy}>{copied ? t('sync.copied') : t('sync.copy')}</button>
    <button type="button" onclick={leave}>{t('sync.leave')}</button>
  {/if}
</section>

<style>
  .warn { color: var(--amber, inherit); font-weight: 600; }
  label { display: block; margin-top: 0.75rem; }
  input { width: 100%; }
</style>
