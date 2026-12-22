<script lang="ts">
    import { createEventDispatcher, onMount } from "svelte"
    import { OUTPUT } from "../../../types/Channels"
    import { checkPrimaryOutputRouting, createOutputAudioChannel } from "../../audio/routing/audioRoutingInit"
    import { activeRename, outputs, saved } from "../../stores"
    import { send } from "../../utils/request"
    import { addOutput, checkFFmpeg, startRtmpStreaming, stopRtmpStreaming, updateOutputRtmpData } from "../helpers/output"
    import { clone } from "../helpers/array"
    import { createDestination, hasStreamableDestination } from "../helpers/rtmpDestinations"
    import { getQualitySettings, isStreamAddress } from "./streamStudio"

    const dispatch = createEventDispatcher<{ close: void }>()
    let step = 0
    let route: "obs" | "direct" = "obs"
    let quality = "1080-30"
    let finished = false
    let selectedId = ""
    let url = ""
    let key = ""
    let fps = 30
    let bitrate = 6000
    let height = 1080
    let busy = false
    let message = ""
    $: streams = Object.entries($outputs).filter(([, output]) => output.rtmp && !output.stageOutput)
    $: selected = selectedId ? $outputs[selectedId] : null
    $: streaming = !!selected?.rtmpData?.streaming
    $: valid = isStreamAddress(url)
    $: qualitySettings = getQualitySettings(quality)

    function applyQuality() {
        height = qualitySettings.height
        fps = qualitySettings.fps
        bitrate = qualitySettings.bitrate
    }

    function chooseOutput(id: string) {
        if (id) {
            const chosenQuality = quality
            load(id)
            quality = chosenQuality
        }
        else {
            selectedId = ""
            url = ""
            key = ""
            message = ""
        }
    }

    onMount(() => {
        const existing = streams.find(([, output]) => output.name.startsWith("Church Stream"))
        if (existing) load(existing[0])
        try {
            const preset = localStorage.getItem("churchProStreamQuality")
            if (preset && ["720-30", "1080-30", "1080-60"].includes(preset)) quality = preset
            if (localStorage.getItem("churchProStreamRoute") === "direct") route = "direct"
        } catch { /* Output settings remain available if local storage is disabled. */ }
    })

    function load(id: string) {
        selectedId = id
        const output = $outputs[id]
        const destination = output?.rtmpData?.destinations?.[0]
        url = destination?.url || ""
        key = destination?.key || ""
        fps = Number(output?.rtmpData?.fps) || 30
        bitrate = Number(output?.rtmpData?.bitrate) || 6000
        height = output?.bounds?.height && output.bounds.height <= 720 ? 720 : 1080
        quality = height === 720 ? "720-30" : fps === 60 ? "1080-60" : "1080-30"
        message = ""
    }

    function programState() {
        const program = Object.values($outputs).find((out) => out.enabled && out.active && !out.stageOutput && !out.rtmp && out.out)
        return clone(program?.out || {})
    }

    async function saveStream() {
        if (!valid || streaming || busy) return ""
        busy = true
        try {
            let id = selectedId
            if (!id) {
                if (!(await checkFFmpeg())) return ""
                const style = Object.values($outputs).find((out) => !out.stageOutput && !out.rtmp)?.style || ""
                id = addOutput(false, style, false, "Church Stream")
                if (!id) return ""
                const destination = { ...createDestination(), url: url.trim(), key: key.trim() }
                const initialOut = programState()
                outputs.update((all) => {
                    const out = all[id]
                    out.invisible = true
                    out.rtmp = true
                    out.enabled = true
                    out.active = true
                    out.out = initialOut
                    out.bounds = { ...out.bounds, width: height === 720 ? 1280 : 1920, height }
                    out.rtmpData = { fps, bitrate, rateControl: "cbr", encoder: "auto", destinations: [destination] }
                    return all
                })
                send(OUTPUT, ["CREATE"], { id, ...$outputs[id] })
                activeRename.set(null)
                createOutputAudioChannel(id)
                selectedId = id
            } else {
                if (!$outputs[id]?.enabled) {
                    outputs.update((all) => {
                        if (all[id]) all[id].enabled = true
                        return all
                    })
                    send(OUTPUT, ["CREATE"], { id, ...$outputs[id] })
                }
                outputs.update((all) => {
                    const out = all[id]
                    if (out?.bounds) out.bounds = { ...out.bounds, width: height === 720 ? 1280 : 1920, height }
                    return all
                })
                send(OUTPUT, ["UPDATE_BOUNDS"], { id, bounds: $outputs[id].bounds })
                const destinations = [...($outputs[id]?.rtmpData?.destinations || [])]
                destinations[0] = { ...(destinations[0] || createDestination()), url: url.trim(), key: key.trim(), enabled: true }
                updateOutputRtmpData(id, "destinations", destinations)
                updateOutputRtmpData(id, "fps", fps)
                updateOutputRtmpData(id, "bitrate", bitrate)
            }
            saved.set(false)
            message = "Stream settings saved."
            return id
        } finally {
            busy = false
        }
    }

    async function start() {
        const id = await saveStream()
        if (!id || !hasStreamableDestination($outputs[id]?.rtmpData)) return
        await startRtmpStreaming(id)
        message = "Start requested. Check the live status in your streaming platform."
    }

    function createObsWindow() {
        const existing = Object.entries($outputs).find(([, out]) => out.name === "OBS Program")
        const wasEnabled = !!existing?.[1].enabled
        const style = Object.values($outputs).find((out) => !out.stageOutput && !out.rtmp)?.style || ""
        const initialOut = programState()
        const id = existing?.[0] || addOutput(false, style, false, "OBS Program")
        if (!id) return false
        outputs.update((all) => {
            const out = all[id]
            out.enabled = true
            out.bounds = { ...out.bounds, width: height === 720 ? 1280 : 1920, height }
            if (!existing) out.out = initialOut
            return all
        })
        if (!wasEnabled) send(OUTPUT, ["CREATE"], { id, ...$outputs[id] })
        else send(OUTPUT, ["UPDATE_BOUNDS"], { id, bounds: $outputs[id].bounds })
        activeRename.set(null)
        saved.set(false)
        checkPrimaryOutputRouting()
        message = "OBS Program is ready. Keep its window open and unminimized."
        return true
    }

    async function createTemplate() {
        message = ""
        applyQuality()
        if (route === "obs") finished = createObsWindow()
        else if (await saveStream()) {
            finished = true
            message = "Your stream template is saved. Review the platform preview before starting."
        }
        if (finished) {
            try {
                localStorage.setItem("churchProStreamQuality", quality)
                localStorage.setItem("churchProStreamRoute", route)
            } catch { /* The output itself is saved through FreeShow. */ }
        }
    }

    function restart() {
        step = 0
        finished = false
        message = ""
    }
</script>

<div class="overlay">
    <section class="studio" role="dialog" aria-modal="true" aria-label="Stream setup" on:keydown|stopPropagation>
        <header>
            <div><h2>Stream setup</h2><p>FreeShow Church Pro</p></div>
            <button class="close" aria-label="Close stream setup" on:click={() => dispatch("close")}>×</button>
        </header>
        <div class="body">
            {#if finished}
                <p class="step">TEMPLATE READY</p>
                <h3>{route === "obs" ? "OBS Program" : "Church Stream"} is ready</h3>
                {#if route === "obs"}
                    <ol>
                        <li>In OBS, add a <b>Window Capture</b> source and select the <b>OBS Program</b> window. Keep it open and unminimized.</li>
                        <li>Choose <b>Transform → Fit to Screen</b>. Set the OBS canvas and output to {height === 720 ? "1280 × 720" : "1920 × 1080"} at {fps} fps in <b>Settings → Video</b>.</li>
                        <li>Add your microphone or mixer as <b>Audio Input Capture</b> and check the meters.</li>
                        <li>In <b>Settings → Stream</b>, choose your platform and enter its stream key. Start streaming in OBS when ready.</li>
                    </ol>
                {:else}
                    <p>Your output is configured for {height}p at {fps} fps. Check your audio routing and platform preview before starting.</p>
                    {#if streaming}
                        <button class="primary" on:click={() => stopRtmpStreaming(selectedId, true)}>Stop stream</button>
                    {:else}
                        <button class="primary" disabled={busy} on:click={start}>Start stream</button>
                    {/if}
                {/if}
                <div class="actions">
                    <button on:click={restart}>Set up another template</button>
                    <button on:click={() => dispatch("close")}>Done</button>
                </div>
            {:else}
                <p class="step">STEP {step + 1} OF 3</p>
                {#if step === 0}
                    <h3>How will you stream?</h3>
                    <p class="intro">Choose where your church presentation will go.</p>
                    <button class="choice" class:chosen={route === "obs"} on:click={() => (route = "obs")}><b>Through OBS Studio</b><small>Send slides to OBS to combine with cameras and audio.</small></button>
                    <button class="choice" class:chosen={route === "direct"} on:click={() => (route = "direct")}><b>Direct to a streaming platform</b><small>Send the FreeShow output to an RTMP or RTMPS server.</small></button>
                {:else if step === 1}
                    <h3>What video quality do you want?</h3>
                    <p class="intro">Choose a starting preset for your connection.</p>
                    <button class="choice" class:chosen={quality === "720-30"} on:click={() => (quality = "720-30")}><b>720p · 30 fps</b><small>Lower bandwidth · 3,500 kbps</small></button>
                    <button class="choice" class:chosen={quality === "1080-30"} on:click={() => (quality = "1080-30")}><b>1080p · 30 fps</b><small>Standard church service · 6,000 kbps</small></button>
                    <button class="choice" class:chosen={quality === "1080-60"} on:click={() => (quality = "1080-60")}><b>1080p · 60 fps</b><small>More motion detail · 9,000 kbps</small></button>
                {:else if route === "direct"}
                    <h3>Where should the stream go?</h3>
                    <p class="intro">Copy the server URL and stream key from your platform.</p>
                    <label>Stream output
                        <select value={selectedId} disabled={busy} on:change={(e) => chooseOutput(e.currentTarget.value)}>
                            <option value="">Create Church Stream</option>
                            {#each streams as [id, output]}<option value={id}>{output.name}</option>{/each}
                        </select>
                    </label>
                    <label>Server URL
                        <input type="text" placeholder="rtmps://server.example/live" bind:value={url} disabled={streaming || busy} autocomplete="off" />
                    </label>
                    <label>Stream key
                        <input type="password" placeholder="Paste your stream key" bind:value={key} disabled={streaming || busy} autocomplete="off" />
                    </label>
                    <p class="hint">The key is saved with the selected output. FFmpeg may be needed for direct streaming.</p>
                    {#if streaming}<button on:click={() => stopRtmpStreaming(selectedId, true)}>Stop current stream</button>{/if}
                {:else}
                    <h3>Review your OBS template</h3>
                    <p class="intro">FreeShow will create or update an OBS Program window at {height === 720 ? "1280 × 720" : "1920 × 1080"}.</p>
                    <p class="hint">The next screen explains how to capture it in OBS and set {fps} fps. OBS controls its own frame rate and bitrate.</p>
                {/if}
                <div class="actions">
                    {#if step > 0}<button on:click={() => { step--; message = "" }}>Back</button>{/if}
                    {#if step < 2}
                        <button class="primary" on:click={() => { if (step === 1) applyQuality(); step++ }}>Next</button>
                    {:else}
                        <button class="primary" disabled={busy || (route === "direct" && (!valid || streaming))} on:click={createTemplate}>Create template</button>
                    {/if}
                </div>
            {/if}
            {#if message}<p class="message" role="status">{message}</p>{/if}
        </div>
    </section>
</div>

<style>
    .overlay { position: fixed; inset: 0; background: #0009; z-index: 100; display: grid; place-items: center; padding: 16px; }
    .studio { width: min(560px, 100%); max-height: 90vh; display: flex; flex-direction: column; background: #1b202b; color: #eef1f7; border: 1px solid #465267; border-radius: 10px; box-shadow: 0 14px 45px #0008; overflow: hidden; }
    header { display: flex; align-items: center; justify-content: space-between; padding: 16px 18px 10px; }
    h2 { font-size: 1.4rem; } header p, .hint { color: #aeb9ca; font-size: 0.85rem; }
    .actions { display: flex; gap: 8px; }
    .body { padding: 16px 18px; overflow: auto; display: flex; flex-direction: column; gap: 12px; }
    .intro { color: #cbd6e6; }
    label { display: flex; flex-direction: column; gap: 5px; font-size: 0.85rem; }
    input, select { width: 100%; background: #11151e; color: #eef1f7; border: 1px solid #465267; border-radius: 5px; padding: 8px; font: inherit; user-select: text; }
    button { background: #293243; color: inherit; border: 1px solid #465267; border-radius: 5px; padding: 8px 12px; cursor: pointer; }
    button:hover:not(:disabled), button.chosen { background: #39465b; }
    button:disabled { opacity: 0.45; cursor: default; }
    button.primary { background: #a82c5b; border-color: #e04a83; font-weight: 700; }
    .close { font-size: 1.3rem; padding: 2px 10px; }
    ol { padding-left: 22px; display: flex; flex-direction: column; gap: 8px; line-height: 1.45; }
    .message { color: #a8caff; }
    .step { color: #a8caff; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; }
    h3 { font-size: 1.2rem; }
    .choice { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; text-align: start; padding: 12px; }
    .choice small { color: #b5c0d0; }
    .choice.chosen { border-color: #e04a83; }
    .actions { justify-content: flex-end; flex-wrap: wrap; }
</style>
