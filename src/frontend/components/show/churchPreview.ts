import type { OutData } from "../../../types/Output"
import type { Show, SlideData } from "../../../types/Show"

// Previewing never executes slide actions or changes an output.
export function getChurchPreview(index: number, slides: SlideData[], show: Show, id: string, layout: string): OutData | null {
    if (!slides[index]) return null
    let backgroundId = ""
    for (let i = 0; i <= index; i++) {
        const slide = slides[i]
        if (slide.disabled) continue
        if (slide.actions?.slideActions?.some((action) => action.triggers?.includes("clear_background"))) backgroundId = ""
        else if (slide.actions?.clearBackground) backgroundId = ""
        else if (slide.background) backgroundId = slide.background
    }
    const slideBackground = show.slides[slides[index].id]?.settings?.backgroundImage
    const background = slideBackground ? { path: slideBackground } : show.media[backgroundId] || null
    return { slide: { id, layout, index }, background }
}
