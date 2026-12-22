export function isStreamAddress(value: string): boolean {
    try {
        const url = new URL(value.trim())
        return (url.protocol === "rtmp:" || url.protocol === "rtmps:") && !!url.hostname && url.pathname.length > 1
    } catch {
        return false
    }
}

export function getQualitySettings(preset: string) {
    if (preset === "720-30") return { height: 720, fps: 30, bitrate: 3500 }
    if (preset === "1080-60") return { height: 1080, fps: 60, bitrate: 9000 }
    return { height: 1080, fps: 30, bitrate: 6000 }
}
