<script lang="ts">
    import AiFloating from "./ai/components/floating/AiFloating.svelte"
    import { customActionActivation } from "./components/actions/actions"
    import DrawTabs from "./components/draw/DrawTabs.svelte"
    import Navigation from "./components/edit/Navigation.svelte"
    import LazyLoad from "./components/helpers/LazyLoad.svelte"
    import ChatWidget from "./components/chat/ChatWidget.svelte"
    import ProfileChangerMenu from "./components/main/ProfileChangerMenu.svelte"
    import Tipbar from "./components/main/Tipbar.svelte"
    import Top from "./components/main/Top.svelte"
    import Preview from "./components/output/preview/Preview.svelte"
    import SettingsTabs from "./components/settings/SettingsTabs.svelte"
    import Projects from "./components/show/Projects.svelte"
    import ChurchStarters from "./components/show/ChurchStarters.svelte"
    import { getActiveOutputs, setOutput } from "./components/helpers/output"
    import StreamStudio from "./components/stream/StreamStudio.svelte"
    import Show from "./components/show/Show.svelte"
    import ShowTools from "./components/show/ShowTools.svelte"
    import StageLayouts from "./components/stage/StageLayouts.svelte"
    import Resizeable from "./components/system/Resizeable.svelte"
    import Timeline from "./components/timeline/Timeline.svelte"
    import { activeEdit, activePage, activeProfile, activeProject, activeShow, activeStage, ai, currentWindow, editMode, focusMode, loaded, os, outLocked, outputs, projectView, resized, showChangeProfileMenu, showsCache, special } from "./stores"
    import { DEFAULT_WIDTH } from "./utils/common"

    $: page = $activePage
    $: isWindows = !$currentWindow && $os.platform === "win32"
    let streamStudioOpen = false
    $: audienceIds = getActiveOutputs($outputs, true, false, true).filter((id) => !$outputs[id]?.stageOutput)
    $: blackout = audienceIds.length > 0 && audienceIds.every((id) => !!$outputs[id]?.out?.blackout)

    function toggleBlackout() {
        if ($outLocked) return
        audienceIds.forEach((id) => setOutput("blackout", !blackout, false, id))
    }

    let previousId = ""
    $: if ($activeShow?.id !== previousId) showOpened()
    function showOpened() {
        if (!$activeShow?.id || $activeShow?.type !== "show") return

        // allow show to actually open before triggering
        setTimeout(() => customActionActivation("show_opened"), 50)
        previousId = $activeShow?.id
    }
</script>

<div class="column">
    {#if !$focusMode}
        <Top {isWindows} />
    {/if}
    <div class="row">
        <Resizeable id="leftPanel">
            <div class="left">
                {#if page === "show"}
                    {#if !$focusMode}<ChurchStarters />{/if}
                    {#key $activeProfile}
                        <Projects />
                    {/key}
                {:else if page === "edit"}
                    <Navigation />
                {:else if page === "stage"}
                    <StageLayouts />
                {:else if page === "draw"}
                    <DrawTabs />
                {:else if page === "settings"}
                    <SettingsTabs />
                {/if}
            </div>
        </Resizeable>

        <div class="center">
            {#if page === "show"}
                {#if $focusMode}
                    <LazyLoad component={() => import("./components/show/focus/FocusMode.svelte")} show={$focusMode} />
                {:else}
                    <Show />
                {/if}
            {:else if page === "edit"}
                <LazyLoad component={() => import("./components/edit/Editor.svelte")} show={page === "edit"} />
            {:else if page === "draw"}
                <LazyLoad component={() => import("./components/draw/Slide.svelte")} show={page === "draw"} />
            {:else if page === "settings"}
                <LazyLoad component={() => import("./components/settings/Settings.svelte")} show={page === "settings"} />
            {:else if page === "stage"}
                <LazyLoad component={() => import("./components/stage/StageLayout.svelte")} show={page === "stage"} />
            {/if}
        </div>

        <Resizeable id="rightPanel" defaultWidth={340} let:width side="right">
            <div class="right" class:row={page !== "show" && width > DEFAULT_WIDTH * 1.8} class:show-workspace={page === "show"}>
                {#if page === "show" && !$focusMode}
                    <button class="stream-launch" on:click={() => (streamStudioOpen = true)}>● Stream setup</button>
                    <div class="live-heading"><span /> LIVE OUTPUT <button class="blackout" disabled={$outLocked || !audienceIds.length} aria-pressed={blackout} on:click={toggleBlackout}>{blackout ? "Restore" : "Blackout"}</button></div>
                {/if}
                <Preview />
                {#if page === "show"}
                    {#if $activeShow && ($activeShow.type === "show" || $activeShow.type === undefined) && !$focusMode}
                        <ShowTools />
                    {/if}
                {:else if page === "edit"}
                    {#if $activeEdit.type === "media" || $activeEdit.type === "camera"}
                        <LazyLoad component={() => import("./components/edit/MediaTools.svelte")} show={$activeEdit.type === "media" || $activeEdit.type === "camera"} />
                    {:else if $activeEdit.type === "audio"}
                        <LazyLoad component={() => import("./components/edit/AudioTools.svelte")} show={$activeEdit.type === "audio"} />
                    {:else if $activeEdit.type === "effect"}
                        <LazyLoad component={() => import("./components/edit/EffectTools.svelte")} show={$activeEdit.type === "effect"} />
                    {:else if $activeEdit.type === "scene"}
                        <LazyLoad component={() => import("./components/edit/SceneTools.svelte")} show={$activeEdit.type === "scene"} />
                    {:else if $activeEdit.type === "overlay" || $activeEdit.type === "template" || $showsCache[$activeShow?.id || ""]}
                        {#if $focusMode || (($activeEdit.type || "show") === "show" && $editMode !== "default")}
                            <!-- show nothing -->
                        {:else}
                            <LazyLoad component={() => import("./components/edit/EditTools.svelte")} show={!$focusMode} />
                        {/if}
                    {/if}
                {:else if page === "draw"}
                    <LazyLoad component={() => import("./components/draw/DrawSettings.svelte")} show={page === "draw"} />
                {:else if page === "stage" && $activeStage.id}
                    <LazyLoad component={() => import("./components/stage/StageTools.svelte")} show={page === "stage" && !!$activeStage.id} />
                {:else if page === "settings"}
                    <LazyLoad component={() => import("./components/settings/SettingsTools.svelte")} show={page === "settings"} />
                {/if}
            </div>
        </Resizeable>
    </div>

    {#if page === "show" && $special.projectTimelineActive && $activeProject && !$projectView}
        <Resizeable id="project_timeline" side="bottom" maxWidth={DEFAULT_WIDTH} minWidth={40}>
            {#key $activeProject}
                <Timeline type="project" isClosed={$resized.project_timeline <= 40} />
            {/key}
        </Resizeable>
    {/if}

    {#if $loaded && (page === "show" || page === "edit")}
        <LazyLoad component={() => import("./components/drawer/Drawer.svelte")} show={$loaded && (page === "show" || page === "edit")} />
    {/if}

    {#if $showChangeProfileMenu && $activeProfile !== null}
        <ProfileChangerMenu />
    {/if}

    <ChatWidget />
    {#if $ai.enabled}
        <AiFloating />
    {/if}

    <Tipbar />
    {#if streamStudioOpen}
        <StreamStudio on:close={() => (streamStudioOpen = false)} />
    {/if}
</div>

<style>
    .stream-launch {
        margin: 8px 10px;
        padding: 8px 10px;
        border: 1px solid #465267;
        background: #262d3b;
        border-radius: 5px;
        color: #eef1f7;
        cursor: pointer;
        flex: 0 0 auto;
        text-align: start;
    }
    .stream-launch:hover { background: #333e50; }
    .live-heading {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 10px 12px;
        background: #171b24;
        border-bottom: 1px solid #363d4b;
        color: #ff8b98;
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.09em;
        flex: 0 0 auto;
    }
    .live-heading span { width: 8px; height: 8px; border-radius: 50%; background: #ed5669; }
    .blackout { margin-inline-start: auto; padding: 4px 8px; border: 1px solid #465267; border-radius: 4px; background: #262d3b; color: #eef1f7; cursor: pointer; letter-spacing: normal; }
    .blackout[aria-pressed="true"] { background: #a72835; }
    .blackout:disabled { opacity: 0.45; cursor: default; }
    .column,
    .row {
        display: flex;
        justify-content: space-between;
        /* background: var(--primary-darker); */
    }

    .column {
        flex-direction: column;
        height: 100%;
    }

    .row {
        flex: 1;
        overflow: hidden;
    }

    .center {
        position: relative;

        flex: 1;
        min-width: 0;
        background-color: var(--primary-darker);
        overflow: auto;

        scroll-behavior: smooth;
    }

    .left,
    .right {
        position: relative;

        display: flex;
        flex-direction: column;
        flex: 1;
        justify-content: space-between;
        overflow: hidden;
    }
    .right.row {
        flex-direction: row-reverse;
    }
    .row > :global(#leftPanel), .row > :global(#rightPanel) { flex: 0 0 auto; }
    .right.show-workspace { justify-content: flex-start; overflow-y: auto; }
    .right.show-workspace :global(#previewArea) { flex: 0 0 auto; min-width: 0; width: 100%; }

    .right :global(.border) {
        border-top: 2px solid var(--primary-lighter);
    }
    .right.row :global(.border) {
        border: none;
        border-inline-end: 2px solid var(--primary-lighter);
        min-width: 50%;
    }

    .right.row :global(.textfield .picker) {
        left: unset !important;
        right: 0;
    }
    @media (max-width: 1100px) {
        .row > :global(#leftPanel) { max-width: 24vw; }
        .row > :global(#rightPanel) { max-width: 34vw; }
    }
</style>
