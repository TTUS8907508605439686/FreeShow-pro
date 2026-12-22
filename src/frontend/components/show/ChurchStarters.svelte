<script lang="ts">
    import { activeProject } from "../../stores"
    import { getAccess } from "../../utils/profile"
    import { history } from "../helpers/history"
    import { checkName } from "../helpers/show"
    import { churchStarters, createChurchStarter, type ChurchStarter } from "./churchStarters"

    const readOnly = getAccess("shows").global === "read"
    const kinds = Object.keys(churchStarters) as ChurchStarter[]
    let open = false
    function create(kind: ChurchStarter) {
        if (readOnly) return
        const show = createChurchStarter(kind)
        show.name = checkName(show.name)
        history({ id: "UPDATE", newData: { data: show, remember: { project: $activeProject } }, location: { page: "show", id: "show" } })
        open = false
    }
</script>

<div class="starters">
    <div class="label">SERVICE LIBRARY</div>
    <button class="toggle" aria-expanded={open} disabled={readOnly} on:click={() => (open = !open)}>＋ Church starters <span>{open ? "▴" : "▾"}</span></button>
    {#if open}
        <div class="choices">
            {#each kinds as kind}
                <button on:click={() => create(kind)}>{churchStarters[kind].name}</button>
            {/each}
        </div>
    {/if}
</div>

<style>
    .starters { padding: 10px; background: #171b24; border-bottom: 1px solid #363d4b; }
    .label { color: #aab4c4; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.1em; margin-bottom: 6px; }
    button { color: #eef1f7; background: #262d3b; border: 1px solid #465267; border-radius: 5px; padding: 6px 9px; text-align: start; cursor: pointer; }
    button:hover { background: #333e50; }
    button:disabled { opacity: 0.5; cursor: default; }
    .toggle { width: 100%; display: flex; justify-content: space-between; }
    .choices { display: grid; gap: 4px; margin-top: 5px; }
</style>
