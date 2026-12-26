// The progress line of a case clip: one segment, or one for each scene (data-start, in seconds).

export function segmentsIn(root: ParentNode) {
    return [...root.querySelectorAll<HTMLElement>('.clip-segment')];
}

/** Start and end of a segment; the last one runs to the end of the clip. */
export function segmentRange(segments: HTMLElement[], i: number, duration: number) {
    const start = Number(segments[i].dataset.start);
    const end = i + 1 < segments.length ? Number(segments[i + 1].dataset.start) : duration;
    return { start, end };
}

export function drawProgress(video: HTMLVideoElement, segments: HTMLElement[]) {
    segments.forEach((segment, i) => {
        const { start, end } = segmentRange(segments, i, video.duration);
        const done = end > start ? Math.min(1, Math.max(0, (video.currentTime - start) / (end - start))) : 0;
        segment.style.setProperty('--done', done.toFixed(4));
    });
}
