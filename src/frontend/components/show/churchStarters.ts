import { uid } from "uid"
import type { Slide, SlideData } from "../../../types/Show"
import { ShowObj } from "../../classes/Show"

export const churchStarters = {
    worship: { name: "Worship lyrics", groups: ["Verse 1", "Chorus", "Verse 2", "Bridge", "Chorus"], lowerThird: false },
    sermon: { name: "Sermon outline", groups: ["Message title", "Scripture", "Point 1", "Point 2", "Closing"], lowerThird: false },
    announcements: { name: "Church announcements", groups: ["Welcome", "Announcement", "Next steps"], lowerThird: false },
    speaker: { name: "Speaker introduction", groups: ["Speaker name"], lowerThird: true }
} as const

export type ChurchStarter = keyof typeof churchStarters

// Each starter creates ordinary FreeShow slides, so operators can edit and reuse them.
export function createChurchStarter(kind: ChurchStarter) {
    const preset = churchStarters[kind]
    const layoutId = uid()
    const show = new ShowObj(false, null, layoutId, Date.now(), false)
    show.name = preset.name
    const layout: SlideData[] = []
    preset.groups.forEach((group) => {
        const id = uid()
        const lowerThird = preset.lowerThird
        const title = lowerThird ? "Speaker name" : group
        const items: Slide["items"] = lowerThird
            ? [
                  { type: "text", style: "left: 80px;top: 790px;width: 1100px;height: 210px;background: #182a43;", lines: [] },
                  { type: "text", style: "left: 125px;top: 805px;width: 1000px;height: 100px;", lines: [{ align: "text-align: left;", text: [{ value: title, style: "font-size: 72px;font-weight: bold;color: #ffffff;" }] }] },
                  { type: "text", style: "left: 125px;top: 900px;width: 1000px;height: 75px;", lines: [{ align: "text-align: left;", text: [{ value: "Role or ministry", style: "font-size: 42px;color: #a8caff;" }] }] }
              ]
            : [
                  { type: "text", style: "left: 0;top: 0;width: 1920px;height: 1080px;background: radial-gradient(circle, #203653 0%, #101827 100%);", lines: [] },
                  { type: "text", style: "left: 120px;top: 180px;width: 1680px;height: 720px;", lines: [{ align: "text-align: center;", text: [{ value: title, style: "font-size: 96px;font-weight: bold;color: #ffffff;" }] }] }
              ]
        show.slides[id] = { group, color: null, settings: {}, notes: "", items } as Slide
        layout.push({ id })
    })
    show.layouts[layoutId].slides = layout
    return show
}
