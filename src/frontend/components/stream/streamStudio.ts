export function isStreamAddress(value: string): boolean {
    try {
        const url = new URL(value.trim())
        return (url.protocol === "rtmp:" || url.protocol === "rtmps:") && !!url.hostname && url.pathname.length > 1
    } catch {
        return false
    }
}
