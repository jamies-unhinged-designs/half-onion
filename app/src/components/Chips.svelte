<script lang="ts">
  interface Option { value: string; label: string }
  let { options, selected = $bindable([]), single = false, label }: {
    options: Option[]; selected?: string[]; single?: boolean; label: string;
  } = $props();

  function toggle(value: string) {
    if (single) selected = [value];
    else selected = selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value];
  }
</script>

<ul class="chips" aria-label={label}>
  {#each options as option (option.value)}
    <li>
      <button type="button" class="chip" aria-pressed={selected.includes(option.value)} onclick={() => toggle(option.value)}>
        {option.label}
      </button>
    </li>
  {/each}
</ul>
