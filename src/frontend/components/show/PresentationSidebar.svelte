<script lang="ts">
    import { activeProfile, activeShow, categories, focusMode, sortedShowsList } from "../../stores"
    import { getAccess } from "../../utils/profile"
    import VirtualList from "../drawer/VirtualList.svelte"
    import ShowButton from "../inputs/ShowButton.svelte"
    import SelectElem from "../system/SelectElem.svelte"
    import Projects from "./Projects.svelte"

    let tab: "playlists" | "library" = "playlists"
    let search = ""
    $: access = $activeProfile ? getAccess("shows") : {}
    $: library = $sortedShowsList.filter((show) =>
        access[show.category || ""] !== "none" &&
        !$categories[show.category || ""]?.isArchive &&
        (show.name || "").toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
    )
</script>

{#if $focusMode}
    <Projects />
{:else}
    <div class="sidebar">
        <nav aria-label="Presentation sidebar">
            <button class:active={tab === "playlists"} aria-pressed={tab === "playlists"} on:click={() => (tab = "playlists")}>Playlists</button>
            <button class:active={tab === "library"} aria-pressed={tab === "library"} on:click={() => (tab = "library")}>Library</button>
        </nav>
        {#if tab === "playlists"}
            <div class="panel"><Projects /></div>
        {:else}
            <div class="search"><input aria-label="Search presentation library" placeholder="Search library" bind:value={search} /></div>
            <div class="panel library">
                {#if library.length}
                    <VirtualList items={library} let:item activeIndex={library.findIndex((show) => show.id === $activeShow?.id)}>
                        <SelectElem id="show_drawer" data={{ id: item.id }} shiftRange={library} draggable>
                            <ShowButton id={item.id} show={item} icon class="#drawer_show_button" />
                        </SelectElem>
                    </VirtualList>
                {:else}
                    <p>No presentations found.</p>
                {/if}
            </div>
        {/if}
    </div>
{/if}

<style>
    .sidebar { display: flex; flex-direction: column; height: 100%; min-height: 0; background: var(--primary-darker); }
    nav { display: flex; flex: 0 0 auto; background: var(--primary-darkest); border-bottom: 1px solid var(--primary-lighter); }
    button { flex: 1; padding: 11px 6px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--text); font: inherit; font-size: 0.86rem; font-weight: 600; cursor: pointer; opacity: 0.7; }
    button.active { border-bottom-color: var(--secondary); background: var(--primary); opacity: 1; }
    button:hover { opacity: 1; }
    .panel { flex: 1; min-height: 0; overflow: hidden; }
    .search { padding: 8px; }
    input { box-sizing: border-box; width: 100%; padding: 7px 9px; border: 1px solid var(--primary-lighter); border-radius: 4px; background: var(--primary-darkest); color: var(--text); font: inherit; user-select: text; }
    .library p { padding: 12px; opacity: 0.7; font-size: 0.85rem; }
</style>
