<script lang="ts">
  import { tally } from '@half-onion/core';
  import { t } from '../lib/i18n.ts';
  import { money } from '../lib/format.ts';
  import { weeklyRecap } from '../lib/rituals.ts';
  import { exportData, importData, initialState } from '../lib/state.ts';
  import { store } from '../lib/store.svelte.ts';
  import { SYNC_ENABLED } from '../lib/syncFlag.ts';

  /** Importing or deleting replaces everything, so stop sharing first: it must not wipe the household. */
  async function leaveHousehold() {
    if (SYNC_ENABLED) (await import('../lib/syncSession.svelte.ts')).session.leave();
  }

  let message = $state('');
  const pack = $derived(store.pack);
  const week = $derived(weeklyRecap(store.state, pack, store.today));
  const totals = $derived(tally(store.state.events, new Map(pack.foods.map((f) => [f.id, f])), pack.prices));

  function download() {
    const blob = new Blob([exportData($state.snapshot(store.state) as typeof store.state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `half-onion-${store.today}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function upload(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const next = importData(await file.text());
      await leaveHousehold();
      store.update(() => next);
      message = '';
    } catch (e) {
      message = (e as Error).message;
    }
  }

  async function setReminders(on: boolean) {
    if (on && 'Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    store.update((s) => ({ ...s, setup: { ...s.setup, reminders: on } }));
  }

  async function reset() {
    if (!confirm(t('more.resetConfirm'))) return;
    await leaveHousehold();
    store.update(() => initialState());
  }
</script>

<main class="stack">
  <h1>{t('more.title')}</h1>

  <section class="card" aria-labelledby="recap-title">
    <h2 id="recap-title">{t('recap.title')}</h2>
    <p>{t('recap.line', { dinners: week.dinners, rescues: week.rescues, binned: week.binned })}</p>
    <p><strong>{t('more.saved', { money: money(week.aboutSaved, pack.currency, pack.locale) })}</strong></p>
  </section>

  <section class="card">
    <p class="big">{totals.rescues} <span class="muted">{t('more.rescued')}</span></p>
    <p><strong>{t('more.saved', { money: money(totals.aboutSaved, pack.currency, pack.locale) })}</strong></p>
    <p class="muted">{t('more.savedHint')}</p>
  </section>

  <section class="card">
    <h2>{t('more.settings')}</h2>
    <label class="row"><input type="checkbox" checked={store.state.setup.nudges}
      onchange={(e) => store.update((s) => ({ ...s, setup: { ...s.setup, nudges: (e.currentTarget as HTMLInputElement).checked } }))} />
      {t('more.nudges')}</label>
    <label class="row"><input type="checkbox" checked={store.state.setup.reminders}
      onchange={(e) => setReminders((e.currentTarget as HTMLInputElement).checked)} /> {t('more.reminders')}</label>
    <p class="muted">{t('more.remindersHint')}</p>
    <label for="shop-day">{t('more.shoppingDay')}</label>
    <select id="shop-day" value={String(store.state.setup.shoppingDay ?? '')}
      onchange={(e) => { const v = (e.currentTarget as HTMLSelectElement).value; store.update((s) => ({ ...s, setup: { ...s.setup, shoppingDay: v === '' ? null : Number(v) } })); }}>
      <option value="">{t('day.none')}</option>
      {#each [1, 2, 3, 4, 5, 6, 0] as d (d)}<option value={String(d)}>{t(`day.${d}`)}</option>{/each}
    </select>
    <p><button type="button" onclick={() => store.update((s) => ({ ...s, setupDone: false }))}>{t('more.editSetup')}</button></p>
  </section>

  {#if SYNC_ENABLED}
    {#await import('./HouseholdSync.svelte') then m}<m.default />{/await}
  {/if}

  <section class="card">
    <div class="row">
      <button type="button" onclick={download}>{t('more.export')}</button>
      <label class="button-like">{t('more.import')}<input class="visually-hidden" type="file" accept="application/json" onchange={upload} /></label>
    </div>
    {#if message}<p role="alert">{message}</p>{/if}
    <p><button type="button" class="link" onclick={reset}>{t('more.reset')}</button></p>
  </section>

  <section class="card">
    <h2>{t('more.about')}</h2>
    <p>{t('more.aboutText')}</p>
    <p><a href="privacy.html">{t('more.privacy')}</a></p>
    <p>{t('more.safety')}</p>
    {#if !pack.reviewed}<p class="muted">{t('more.unreviewed')}</p>{/if}
    {#if pack.shelfLivesPending}<p class="muted">{t('more.noShelfLives')}</p>{:else}<p class="muted">{t('more.shelfSource')}</p>{/if}
    <p class="muted">Pack {pack.version}</p>
  </section>
</main>

<style>
  .big { font-size: 2rem; font-weight: 700; margin: 0; }
  .big .muted { font-size: 1rem; font-weight: 400; }
  .button-like { display: inline-flex; align-items: center; min-height: 44px; border: 1px solid var(--line); border-radius: 999px; padding: 0.5rem 1rem; background: var(--surface); cursor: pointer; }
  .button-like:focus-within { outline: var(--focus); outline-offset: 2px; }
  input[type='checkbox'] { width: 1.3rem; height: 1.3rem; }
</style>
