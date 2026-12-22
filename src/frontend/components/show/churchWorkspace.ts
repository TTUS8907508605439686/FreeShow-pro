import { writable } from "svelte/store"

export interface ChurchSelection {
    showId: string
    layout: string
    index: number
}

export const churchSelection = writable<ChurchSelection | null>(null)
export const churchTakeRequest = writable<ChurchSelection | null>(null)
export const churchPreviewMode = writable(true)
