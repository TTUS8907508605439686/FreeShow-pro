<script lang="ts">
    import { activeShow, cachedShowsData, outLocked, outputs, showsCache, styles } from "../../stores"
    import { getActiveOutputs, getResolution, setOutput } from "../helpers/output"
    import { getCachedShow } from "../helpers/show"
    import { clearBackground, clearSlide } from "../output/clear"
    import Output from "../output/Output.svelte"
    import { getChurchPreview } from "./churchPreview"
    import { churchPreviewMode, churchSelection, churchTakeRequest } from "./churchWorkspace"

    $: showId = $activeShow && (!$activeShow.type || $activeShow.type === "show") ? $activeShow.id : ""
    $: show = $showsCache[showId]
    $: layout = show?.settings?.activeLayout || ""
    $: slides = show ? getCachedShow(showId, layout, $cachedShowsData)?.layout || [] : []
    $: index = $churchSelection?.showId === showId && $churchSelection?.layout === layout ? $churchSelection.index : null
    $: outputId = getActiveOutputs($outputs, true, false, true).find((id) => !$outputs[id]?.stageOutput) || ""
    $: resolution = getResolution(null, [$outputs, $styles], false, outputId)
    $: liveIds = getActiveOutputs($outputs, true, false, true).filter((id) => !$outputs[id]?.stageOutput)
    $: blackout = liveIds.length > 0 && liveIds.every((id) => !!$outputs[id]?.out?.blackout)
    $: preview = index !== null && show ? getChurchPreview(index, slides, show, showId, layout) : null

    function move(direction: number) {
        const next = index === null ? 0 : index + direction
        if (showId && next >= 0 && next < slides.length) churchSelection.set({ showId, layout, index: next })
    }

    function take() {
        if (!$outLocked && $churchPreviewMode && index !== null && slides[index]) churchTakeRequest.set({ showId, layout, index })
    }

    function toggleBlackout() {
        if ($outLocked) return
        liveIds.forEach((id) => setOutput("blackout", !blackout, false, id))
    }
</script>

{#if show && slides.length}
    <section class="operator" aria-label="Slide preview and live controls">
        <div class="heading"><span class="dot" /> PREVIEW <span class="count">{index === null ? "Select a slide" : (index + 1) + " / " + slides.length}</span></div>
        <div class="monitor" style="aspect-ratio: {resolution.width} / {resolution.height};">
            {#if preview && outputId}
                <Output {outputId} outOverride={preview} mirror preview style="width: 100%;" />
            {:else}
                <span>Select a slide to preview</span>
            {/if}
        </div>
        <div class="transport">
            <button on:click={() => move(-1)} disabled={!$churchPreviewMode || index === null || index <= 0} aria-label="Previous preview slide">‹</button>
            <button on:click={() => move(1)} disabled={!$churchPreviewMode || index === slides.length - 1} aria-label="Next preview slide">›</button>
            <button class="take" disabled={!$churchPreviewMode || index === null || $outLocked} on:click={take}>Take live</button>
        </div>
        <div class="live-controls" aria-label="Live output controls">
            <button disabled={$outLocked} on:click={() => clearSlide()}>Clear slide</button>
            <button disabled={$outLocked} on:click={() => clearBackground()}>Background off</button>
            <button class:engaged={blackout} disabled={$outLocked || !liveIds.length} aria-pressed={blackout} on:click={toggleBlackout}>{blackout ? "Restore" : "Blackout"}</button>
        </div>
        <label><input type="checkbox" bind:checked={$churchPreviewMode} /> Preview mode</label>
    </section>
{/if}

<style>
    .operator {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px;
        flex: 0 0 auto;
        background: #171b24;
        border-bottom: 1px solid #363d4b;
        color: #eef1f7;
    }
    .heading { display: flex; align-items: center; gap: 7px; font-size: 0.8rem; font-weight: 700; letter-spacing: 0.08em; color: #a8caff; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: #79adff; }
    .count { margin-left: auto; color: #aab4c4; font-weight: 400; letter-spacing: normal; }
    .monitor { width: 100%; min-height: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #090b10; border: 1px solid #465267; border-radius: 5px; font-size: 0.8rem; color: #a9b3c4; }
    .transport, .live-controls { display: flex; gap: 5px; }
    .live-controls { flex-wrap: wrap; }
    button { border: 1px solid #465267; border-radius: 5px; padding: 5px 8px; color: inherit; background: #262d3b; cursor: pointer; font-size: 0.76rem; }
    button:hover:not(:disabled) { filter: brightness(1.2); }
    button:disabled { opacity: 0.45; cursor: default; }
    .transport button { font-size: 1rem; min-width: 32px; }
    button.take { flex: 1; background: #b52d62; border-color: #e04a83; font-weight: 700; }
    button.engaged { background: #a72835; border-color: #e35965; }
    label { display: flex; align-items: center; gap: 5px; font-size: 0.8rem; cursor: pointer; }
    input { accent-color: #e04a83; }
</style>
