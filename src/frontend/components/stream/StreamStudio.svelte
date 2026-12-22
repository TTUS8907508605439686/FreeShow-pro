<script lang="ts">
    import { createEventDispatcher, onMount } from "svelte"
    import { OUTPUT } from "../../../types/Channels"
    import { checkPrimaryOutputRouting, createOutputAudioChannel } from "../../audio/routing/audioRoutingInit"
    import { activeRename, outputs, saved } from "../../stores"
    import { send } from "../../utils/request"
    import { addOutput, checkFFmpeg, startRtmpStreaming, stopRtmpStreaming, updateOutputRtmpData } from "../helpers/output"
    import { clone } from "../helpers/array"
    import { createDestination, hasStreamableDestination } from "../helpers/rtmpDestinations"
    import { isStreamAddress } from "./streamStudio"

    const dispatch = createEventDispatcher<{ close: void }>()
    let tab: "studio" | "obs" = "studio"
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

    onMount(() => {
        const existing = streams.find(([, output]) => output.name.startsWith("Church Stream"))
        if (existing) load(existing[0])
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
        const existing = Object.values($outputs).find((out) => out.name === "OBS Program")
        if (existing) {
            message = "OBS Program already exists. Enable it in Settings → Display outputs."
            return
        }
        const style = Object.values($outputs).find((out) => !out.stageOutput && !out.rtmp)?.style || ""
        const initialOut = programState()
        const id = addOutput(false, style, false, "OBS Program")
        if (!id) return
        outputs.update((all) => {
            all[id].enabled = true
            all[id].out = initialOut
            return all
        })
        send(OUTPUT, ["CREATE"], { id, ...$outputs[id] })
        activeRename.set(null)
        saved.set(false)
        checkPrimaryOutputRouting()
        message = "OBS Program window created. Select it in OBS Window Capture."
    }
</script>

<div class="overlay">
    <section class="studio" role="dialog" aria-modal="true" aria-label="Stream studio" on:keydown|stopPropagation>
        <header>
            <div><h2>Stream studio</h2><p>Church Pro broadcast setup</p></div>
            <button class="close" aria-label="Close stream studio" on:click={() => dispatch("close")}>×</button>
        </header>
        <nav aria-label="Stream studio pages">
            <button class:chosen={tab === "studio"} on:click={() => { tab = "studio"; message = "" }}>Direct stream</button>
            <button class:chosen={tab === "obs"} on:click={() => { tab = "obs"; message = "" }}>OBS guide</button>
        </nav>
        <div class="body">
            {#if tab === "studio"}
                <p class="intro">Broadcast the presentation directly to an RTMP or RTMPS destination.</p>
                <label>Stream output
                    <select value={selectedId} disabled={busy || streaming} on:change={(e) => load(e.currentTarget.value)}>
                        <option value="">Create a new stream</option>
                        {#each streams as [id, output]}<option value={id}>{output.name}</option>{/each}
                    </select>
                </label>
                <label>Server URL
                    <input type="text" placeholder="rtmps://server.example/live" bind:value={url} disabled={streaming || busy} autocomplete="off" />
                </label>
                <label>Stream key
                    <input type="password" placeholder="Paste your stream key" bind:value={key} disabled={streaming || busy} autocomplete="off" />
                </label>
                <div class="fields">
                    <label>Resolution
                        <select bind:value={height} disabled={!!selectedId || busy}>
                            <option value={1080}>1080p</option><option value={720}>720p</option>
                        </select>
                    </label>
                    <label>Frame rate
                        <select bind:value={fps} disabled={streaming || busy}>
                            <option value={30}>30 fps</option><option value={60}>60 fps</option>
                        </select>
                    </label>
                    <label>Bitrate (kbps)
                        <input type="number" min="500" max="50000" step="100" bind:value={bitrate} disabled={streaming || busy} />
                    </label>
                </div>
                <p class="hint">Use the settings recommended by your platform. Check audio routing before going live. Existing outputs may have additional enabled destinations. FFmpeg may need to be installed on first use.</p>
                <div class="actions">
                    {#if streaming}
                        <button class="primary" on:click={() => stopRtmpStreaming(selectedId, true)}>Stop stream</button>
                    {:else}
                        <button disabled={!valid || busy || !Number.isFinite(bitrate) || bitrate < 500 || bitrate > 50000} on:click={saveStream}>Save settings</button>
                        <button class="primary" disabled={!valid || busy || !Number.isFinite(bitrate) || bitrate < 500 || bitrate > 50000} on:click={start}>Start stream</button>
                    {/if}
                </div>
            {:else}
                <p class="intro">Send your slide output into OBS, then let OBS handle your broadcast.</p>
                <ol>
                    <li>Click <b>Create OBS Program window</b>. Keep the resulting output window open and unminimized.</li>
                    <li>In OBS, add a <b>Window Capture</b> source and select the <b>OBS Program</b> FreeShow window. On systems where window capture is unavailable, use Display Capture and crop to the output.</li>
                    <li>Right-click the source in OBS, choose <b>Transform → Fit to Screen</b>, and check the canvas in Preview.</li>
                    <li>Add your microphone or mixer under <b>Audio Input Capture</b>. Check the OBS audio meters and avoid capturing the same audio twice.</li>
                    <li>In OBS, open <b>Settings → Stream</b>, choose your platform and enter its stream key. Click <b>Start Streaming</b> in OBS.</li>
                </ol>
                <button class="primary" on:click={createObsWindow}>Create OBS Program window</button>
                <p class="hint">The OBS route uses the output window and does not require starting the direct stream above.</p>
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
    nav, .actions { display: flex; gap: 8px; }
    nav { padding: 0 18px 10px; border-bottom: 1px solid #394355; }
    .body { padding: 16px 18px; overflow: auto; display: flex; flex-direction: column; gap: 12px; }
    .intro { color: #cbd6e6; }
    label { display: flex; flex-direction: column; gap: 5px; font-size: 0.85rem; }
    input, select { width: 100%; background: #11151e; color: #eef1f7; border: 1px solid #465267; border-radius: 5px; padding: 8px; font: inherit; user-select: text; }
    .fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    button { background: #293243; color: inherit; border: 1px solid #465267; border-radius: 5px; padding: 8px 12px; cursor: pointer; }
    button:hover:not(:disabled), button.chosen { background: #39465b; }
    button:disabled { opacity: 0.45; cursor: default; }
    button.primary { background: #a82c5b; border-color: #e04a83; font-weight: 700; }
    .close { font-size: 1.3rem; padding: 2px 10px; }
    ol { padding-left: 22px; display: flex; flex-direction: column; gap: 8px; line-height: 1.45; }
    .message { color: #a8caff; }
</style>
