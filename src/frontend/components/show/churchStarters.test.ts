import { describe, expect, it, vi } from "vitest"
import { churchStarters, createChurchStarter } from "./churchStarters"

vi.mock("../../classes/Show", () => ({
    ShowObj: class {
        name = ""
        slides = {}
        layouts: Record<string, { slides: unknown[] }>
        settings: { activeLayout: string }
        constructor(_private: boolean, _category: null, layout: string) {
            this.layouts = { [layout]: { slides: [] } }
            this.settings = { activeLayout: layout }
        }
    }
}))

describe("church starters", () => {
    it("creates editable slides for every preset in layout order", () => {
        for (const kind of Object.keys(churchStarters) as (keyof typeof churchStarters)[]) {
            const show = createChurchStarter(kind)
            const layout = show.layouts[show.settings.activeLayout].slides
            expect(layout).toHaveLength(churchStarters[kind].groups.length)
            expect(layout.map((ref) => show.slides[ref.id].group)).toEqual(churchStarters[kind].groups)
            expect(layout.every((ref) => show.slides[ref.id].items.length > 0)).toBe(true)
            expect(new Set(layout.map((ref) => ref.id)).size).toBe(layout.length)
        }
    })

    it("places speaker text in a lower third", () => {
        const show = createChurchStarter("speaker")
        const slide = Object.values(show.slides)[0] as { items: { style: string }[] }
        expect(slide.items.every((item) => Number(item.style.match(/top: (\d+)px/)?.[1]) >= 780)).toBe(true)
    })
})
