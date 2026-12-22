import { describe, expect, it } from "vitest"
import { getQualitySettings, isStreamAddress } from "./streamStudio"

describe("stream quality presets", () => {
    it("provides settings for each guided preset", () => {
        expect(getQualitySettings("720-30")).toEqual({ height: 720, fps: 30, bitrate: 3500 })
        expect(getQualitySettings("1080-30")).toEqual({ height: 1080, fps: 30, bitrate: 6000 })
        expect(getQualitySettings("1080-60")).toEqual({ height: 1080, fps: 60, bitrate: 9000 })
    })
})

describe("stream address", () => {
    it("accepts RTMP ingest addresses", () => {
        expect(isStreamAddress("rtmp://example.com/live")).toBe(true)
        expect(isStreamAddress(" rtmps://example.com/live ")).toBe(true)
    })
    it("rejects incomplete or unrelated addresses", () => {
        expect(isStreamAddress("")).toBe(false)
        expect(isStreamAddress("https://example.com/live")).toBe(false)
        expect(isStreamAddress("rtmp://example.com")).toBe(false)
    })
})
