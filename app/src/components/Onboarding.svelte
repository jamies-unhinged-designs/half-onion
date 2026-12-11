<script lang="ts">
  import { ALLERGENS, DIETS } from '@half-onion/core';
  import { REGIONS, buildPack } from '@half-onion/data';
  import { t } from '../lib/i18n.ts';
  import { STAPLE_CHOICES } from '../lib/suggest.ts';
  import { store } from '../lib/store.svelte.ts';
  import Chips from './Chips.svelte';

  const setup = store.state.setup;
  let step = $state(0);
  let region = $state([setup.region]);
  let diets = $state([...setup.diets]);
  let allergens = $state([...setup.allergens]);
  let equipment = $state([...setup.equipment]);
  let staples = $state([...setup.staples]);
  let dinnerTime = $state(setup.dinnerTime);

  const pack = $derived(buildPack(region[0]));
  const stapleOptions = $derived(STAPLE_CHOICES
    .map((id) => pack.foods.find((f) => f.id === id))
    .filter((f) => f !== undefined)
    .map((f) => ({ value: f.id, label: f.name })));

  function finish() {
    store.update((s) => ({
      ...s,
      setupDone: true,
      setup: { ...s.setup, region: region[0], diets, allergens, equipment, staples, dinnerTime },
    }));
  }
</script>

<main>
  <h1>{t('appName')}</h1>
  <p class="muted">{t('tagline')} {t('setup.welcome')}</p>

  {#if step === 0}
    <section class="card">
      <h2>{t('setup.region')}</h2>
      <Chips label={t('setup.region')} single bind:selected={region}
        options={Object.keys(REGIONS).map((id) => ({ value: id, label: t(`region.${id}`) }))} />
      <h2>{t('setup.diet')}</h2>
      <Chips label={t('setup.diet')} bind:selected={diets} options={DIETS.map((d) => ({ value: d, label: t(`diet.${d}`) }))} />
    </section>
  {:else if step === 1}
    <section class="card">
      <h2>{t('setup.allergens')}</h2>
      <p class="muted">{t('setup.allergensHint')}</p>
      <Chips label={t('setup.allergens')} bind:selected={allergens} options={ALLERGENS.map((a) => ({ value: a, label: t(`allergen.${a}`) }))} />
    </section>
  {:else}
    <section class="card">
      <h2>{t('setup.equipment')}</h2>
      <Chips label={t('setup.equipment')} bind:selected={equipment}
        options={['hob', 'oven', 'blender'].map((e) => ({ value: e, label: t(`equipment.${e}`) }))} />
      <h2>{t('setup.staples')}</h2>
      <Chips label={t('setup.staples')} bind:selected={staples} options={stapleOptions} />
      <label for="dinner-time"><h2>{t('setup.time')}</h2></label>
      <input id="dinner-time" type="time" bind:value={dinnerTime} />
    </section>
  {/if}

  <div class="row spread">
    {#if step > 0}<button type="button" onclick={() => step--}>{t('setup.back')}</button>{:else}<span></span>{/if}
    {#if step < 2}
      <button type="button" class="primary" onclick={() => step++}>{t('setup.next')}</button>
    {:else}
      <button type="button" class="primary" onclick={finish}>{t('setup.done')}</button>
    {/if}
  </div>
</main>
