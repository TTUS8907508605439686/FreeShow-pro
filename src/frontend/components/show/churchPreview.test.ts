import { describe, expect, it } from "vitest"
import type { Show, SlideData } from "../../../types/Show"
import { getChurchPreview } from "./churchPreview"

const show = {
    slides: { a: { settings: {} }, b: { settings: {} }, c: { settings: { backgroundImage: "slide.jpg" } } },
    media: { image: { path: "worship.jpg", type: "image" } }
} as unknown as Show

describe("church preview", () => {
    it("resolves inherited backgrounds without modifying the show", () => {
        const slides: SlideData[] = [{ id: "a", background: "image" }, { id: "b" }]
        const before = JSON.stringify({ show, slides })
        expect(getChurchPreview(1, slides, show, "show", "layout")).toEqual({
            slide: { id: "show", layout: "layout", index: 1 },
            background: show.media.image
        })
        expect(JSON.stringify({ show, slides })).toBe(before)
    })

    it("clears inherited backgrounds and honors slide backgrounds", () => {
        const slides: SlideData[] = [{ id: "a", background: "image" }, { id: "b", actions: { clearBackground: true } }, { id: "c" }]
        expect(getChurchPreview(1, slides, show, "show", "layout")?.background).toBeNull()
        expect(getChurchPreview(2, slides, show, "show", "layout")?.background).toEqual({ path: "slide.jpg" })
        expect(getChurchPreview(3, slides, show, "show", "layout")).toBeNull()
    })
})
