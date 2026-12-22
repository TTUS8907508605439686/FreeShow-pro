import { describe, expect, it } from "vitest"
import { isStreamAddress } from "./streamStudio"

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
