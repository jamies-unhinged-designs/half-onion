<script lang="ts">
  import { onMount } from 'svelte';
  import { t, setLocale } from './lib/i18n.ts';
  import { planReminder } from './lib/reminders.ts';
  import { store } from './lib/store.svelte.ts';
  import Onboarding from './components/Onboarding.svelte';
  import Tonight from './components/Tonight.svelte';
  import Shelf from './components/Shelf.svelte';
  import More from './components/More.svelte';
  import List from './components/List.svelte';
  import { SYNC_ENABLED } from './lib/syncFlag.ts';

  type Tab = 'tonight' | 'shelf' | 'list' | 'more';
  let tab = $state<Tab>('tonight');
  const tabs: Tab[] = ['tonight', 'shelf', 'list', 'more'];

  $effect(() => setLocale(store.pack.locale));

  // Household sync is off unless built with VITE_SYNC=on; then a saved household reconnects.
  onMount(() => {
    if (!SYNC_ENABLED) return;
    if (location.hash.includes('#join=')) tab = 'more';
    import('./lib/syncSession.svelte.ts').then((m) => m.session.resume());
  });

  onMount(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') store.refreshToday(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  });

  // Schedule today's one reminder while the app is open; nothing leaves the device.
  $effect(() => {
    const plan = planReminder(store.state, (id) => store.food(id)?.name ?? id, new Date(), store.today);
    if (!plan || !('Notification' in window) || Notification.permission !== 'granted') return;
    const timer = setTimeout(() => {
      navigator.serviceWorker?.ready
        .then((reg) => reg.showNotification(plan.title, { body: plan.body, icon: 'icon-192.png', tag: 'half-onion-daily' }))
        .catch(() => new Notification(plan.title, { body: plan.body }));
    }, plan.at.getTime() - Date.now());
    return () => clearTimeout(timer);
  });
</script>

{#if !store.state.setupDone}
  <Onboarding />
{:else}
  {#if tab === 'tonight'}<Tonight />{:else if tab === 'shelf'}<Shelf />{:else if tab === 'list'}<List />{:else}<More />{/if}
  <nav aria-label="Main">
    {#each tabs as name (name)}
      <button type="button" aria-current={tab === name ? 'page' : undefined} onclick={() => (tab = name)}>{t(`nav.${name}`)}</button>
    {/each}
  </nav>
{/if}

<style>
  nav {
    position: fixed; bottom: 0; left: 0; right: 0;
    display: flex; justify-content: center; gap: 0.25rem;
    padding: 0.5rem 0.5rem calc(0.5rem + env(safe-area-inset-bottom));
    background: var(--surface); border-top: 1px solid var(--line);
  }
  nav button { flex: 1; max-width: 160px; border: none; border-radius: 10px; }
  nav button[aria-current='page'] { background: var(--green-bg); color: var(--green); font-weight: 650; }
</style>
