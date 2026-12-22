<script lang="ts">
    import { createEventDispatcher } from "svelte"
    import type { Show, SlideData } from "../../../types/Show"
    import { outputs, styles } from "../../stores"
    import { getActiveOutputs, getResolution, setOutput } from "../helpers/output"
    import { clearBackground, clearSlide } from "../output/clear"
    import Output from "../output/Output.svelte"
    import { getChurchPreview } from "./churchPreview"

    export let showId: string
    export let layout: string
    export let index: number | null
    export let slides: SlideData[]
    export let show: Show
    export let previewMode = true
    export let locked = false

    const dispatch = createEventDispatcher<{ take: void; select: number }>()
    $: outputId = getActiveOutputs($outputs, true, false, true)[0] || ""
    $: resolution = getResolution(null, [$outputs, $styles], false, outputId)
    $: liveIds = getActiveOutputs($outputs, true, false, true).filter((id) => !$outputs[id]?.stageOutput)
    $: blackout = liveIds.length > 0 && liveIds.every((id) => !!$outputs[id]?.out?.blackout)
    $: preview = index === null ? null : getChurchPreview(index, slides, show, showId, layout)

    function move(direction: number) {
        const next = index === null ? 0 : index + direction
        if (next >= 0 && next < slides.length) dispatch("select", next)
    }

    function toggleBlackout() {
        if (locked) return
        liveIds.forEach((id) => setOutput("blackout", !blackout, false, id))
    }
</script>

<section class="operator" aria-label="Church Pro slide preview">
    <div class="monitor" style="aspect-ratio: {resolution.width} / {resolution.height};">
        {#if preview && outputId}
            <Output {outputId} outOverride={preview} mirror preview style="width: 100%;" />
        {:else}
            <span>Select a slide</span>
        {/if}
    </div>
    <div class="controls">
        <div class="heading"><span class="dot" /> PREVIEW <span class="count">{index === null ? "No slide selected" : `Slide ${index + 1} of ${slides.length}`}</span></div>
        <div class="buttons">
            <button on:click={() => move(-1)} disabled={!previewMode || index === null || index <= 0} aria-label="Previous preview slide">‹</button>
            <button on:click={() => move(1)} disabled={!previewMode || index === slides.length - 1} aria-label="Next preview slide">›</button>
            <button class="take" disabled={!previewMode || index === null || locked} on:click={() => dispatch("take")}>Take live</button>
        </div>
        <div class="buttons live-controls" aria-label="Live output controls">
            <button disabled={locked} on:click={() => clearSlide()}>Clear slide</button>
            <button disabled={locked} on:click={() => clearBackground()}>Background off</button>
            <button class:engaged={blackout} disabled={locked || !liveIds.length} aria-pressed={blackout} on:click={toggleBlackout}>{blackout ? "Restore output" : "Blackout"}</button>
        </div>
        <label><input type="checkbox" bind:checked={previewMode} /> Preview mode</label>
        <small>{previewMode ? "Select a slide, then take it live." : "Click a slide to send it live."}</small>
    </div>
</section>

<style>
    .operator {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 14px;
        padding: 10px 14px;
        flex: 0 0 auto;
        background: #171b24;
        border-bottom: 1px solid #363d4b;
        color: #eef1f7;
    }
    .monitor {
        width: clamp(125px, 23%, 220px);
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        background: #090b10;
        border: 1px solid #465267;
        border-radius: 5px;
        font-size: 0.8rem;
        color: #a9b3c4;
    }
    .controls { display: flex; flex-direction: column; gap: 5px; }
    .heading { display: flex; align-items: center; gap: 7px; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.09em; color: #a8caff; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: #79adff; }
    .count { color: #aab4c4; font-weight: 400; letter-spacing: normal; }
    .buttons { display: flex; gap: 5px; }
    button { border: 1px solid #465267; border-radius: 5px; padding: 4px 12px; color: inherit; background: #262d3b; cursor: pointer; }
    button:hover:not(:disabled) { filter: brightness(1.2); }
    button:disabled { opacity: 0.45; cursor: default; }
    button.take { background: #b52d62; border-color: #e04a83; font-weight: 600; }
    button.engaged { background: #a72835; border-color: #e35965; }
    .live-controls { flex-wrap: wrap; }
    .live-controls button { font-size: 0.72rem; padding: 3px 7px; }
    label { display: flex; align-items: center; gap: 5px; font-size: 0.8rem; cursor: pointer; }
    input { accent-color: #e04a83; }
    small { color: #aab4c4; font-size: 0.73rem; }
</style>
