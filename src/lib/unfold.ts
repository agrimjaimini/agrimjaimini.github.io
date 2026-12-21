/**
 * A project's mark is its figure, shrunk. When the entry opens, the mark's
 * strokes and dots travel down and stretch into the figure: each piece below
 * names the part it becomes, which the figure marks with `data-unfold`.
 * A part named more than once in the figure is reached by copies of one piece.
 */
interface Piece {
    to: string;
    /** It folds into a part another piece becomes, fading as it goes. */
    ghost?: boolean;
}
interface Stroke extends Piece {
    /** In the mark's 32 × 24 box, drawn in the direction its part is. */
    d: string;
}
interface Dot extends Piece {
    at: [number, number];
    /** The mark has a corner here but no dot, so one grows from nothing. */
    grows?: boolean;
}

const MARK_WIDTH = 32;
const MARK_DOT = 1.85;
const MARK_STROKE = 1.15;

const pieces: Record<string, { strokes: Stroke[]; dots: Dot[] }> = {
    // The spec at the left, three tasks, two, and the last one at the right
    Trellis: {
        strokes: [
            { to: 'spec-a', d: 'M3 12L12 4' },
            { to: 'spec-b', d: 'M3 12L16 12' },
            { to: 'spec-c', d: 'M3 12L12 20' },
            { to: 'a-d', d: 'M12 4L20 4' },
            { to: 'b-d', d: 'M16 12L29 12' },
            { to: 'c-e', d: 'M12 20L20 20' },
            { to: 'd-f', d: 'M20 4L29 12' },
            { to: 'e-f', d: 'M20 20L29 12' },
        ],
        dots: [
            { to: 'spec', at: [3, 12] },
            { to: 'a', at: [12, 4] },
            { to: 'b', at: [16, 12] },
            { to: 'c', at: [12, 20], grows: true },
            { to: 'd', at: [20, 4], grows: true },
            { to: 'e', at: [20, 20] },
            { to: 'f', at: [29, 12] },
        ],
    },
    // Each corner scatters into a topic's memories; the outline rounds into the query's reach
    Lore: {
        strokes: [
            { to: 'reach', d: 'M27 12V17L16 22L5 17V7L16 2L27 7Z' },
            { to: 'reach', d: 'M27 7L16 12L5 7', ghost: true },
            { to: 'reach', d: 'M16 12V22', ghost: true },
        ],
        dots: [
            { to: 'topic-0', at: [5, 7] },
            { to: 'topic-1', at: [16, 22] },
            { to: 'topic-2', at: [16, 12] },
            { to: 'topic-3', at: [27, 7] },
        ],
    },
    // Two roofs, one per chip, close into the chosen chip's
    'Trace-Accel': {
        strokes: [
            { to: 'slope', d: 'M3 21L16 4' },
            { to: 'peak', d: 'M16 4L30 4' },
            { to: 'slope', d: 'M3 21L22 11', ghost: true },
            { to: 'peak', d: 'M22 11L30 11', ghost: true },
            { to: 'floor', d: 'M3 21L30 21' },
        ],
        dots: [
            { to: 'decode', at: [3, 21] },
            { to: 'prefill', at: [16, 4] },
            { to: 'prefill', at: [22, 11], ghost: true },
        ],
    },
    // One proof's steps fan out into the group; its branches flatten into the mean
    EuclidRL: {
        strokes: [
            { to: 'mean', d: 'M3 4H8V13H16V21' },
            { to: 'mean', d: 'M16 21V13H24V4H29', ghost: true },
        ],
        dots: [
            { to: 'proof-0', at: [3, 4] },
            { to: 'proof-1', at: [8, 13] },
            { to: 'proof-2', at: [13, 4] },
            { to: 'proof-3', at: [16, 21] },
            { to: 'proof-4', at: [19, 4] },
            { to: 'proof-5', at: [24, 13] },
            { to: 'proof-6', at: [29, 4] },
        ],
    },
    // One bell pulls out into the loss, the other lies down as the axis
    'DPO Alignment Stack': {
        strokes: [
            { to: 'loss', d: 'M1 20C7 20 6 4 11 4S15 20 26 20' },
            { to: 'floor', d: 'M6 20C17 20 16 8 21 8S25 20 31 20' },
        ],
        dots: [
            { to: 'pair', at: [11, 4] },
            { to: 'pair', at: [21, 8], ghost: true },
        ],
    },
    // A branch off main becomes a commit, its tree, and the three files it lists
    'OCaml-Git': {
        strokes: [
            { to: 'commit-tree', d: 'M19 6H14' },
            { to: 'tree-0', d: 'M14 6C7 6 10 17 3 17' },
            { to: 'tree-1', d: 'M3 17H29' },
            { to: 'tree-2', d: 'M19 6C26 6 22 17 29 17' },
        ],
        dots: [
            { to: 'commit', at: [19, 6] },
            { to: 'tree', at: [14, 6] },
            { to: 'blob-0', at: [3, 17] },
            { to: 'blob-1', at: [16, 17] },
            { to: 'blob-2', at: [29, 17] },
        ],
    },
};

const FLIGHT = 820; // ms from mark to figure
// Shares of the flight, start to end
const LABELS = [0.5, 0.85]; // the rest of the figure fades in around the pieces
const HANDOVER = [0.86, 1]; // the pieces, in place, give way to the figure's own parts
const SCATTER = 0.12; // how far the farthest of one dot's copies trails the nearest
const SAMPLES = 48; // points along each stroke
const NS = 'http://www.w3.org/2000/svg';

/**
 * How far a chain of `order` followers has come, each easing after the one before:
 * it starts from rest and lands without a stop you can see. `rate` is how
 * much of the settling fits in the flight; what's left at the end is divided out.
 */
const follow = (order: number, rate: number) => {
    const left = (t: number) => {
        let term = 1;
        let sum = 1;
        for (let k = 1; k < order; k++) sum += term *= (rate * t) / k;
        return sum * Math.exp(-rate * t);
    };
    return (t: number) => (1 - left(t)) / (1 - left(1));
};

// One motion: the mark drops, and its shape opens a few followers behind, so it's
// still small and whole as it leaves the row
const drop = follow(2, 10);
const open = follow(4, 14);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * A piece's opacity over a part fading in beneath it, `shown` of the way to
 * `opacity`: about what keeps the two together at `opacity`, with no dip or
 * flash. The 0.75 is for their soft edges, which would thicken if it were exact.
 */
const over = (opacity: number, shown: number) => (opacity * (1 - shown)) / (1 - 0.75 * opacity * shown);

type Point = [number, number];

function sample(shape: SVGGeometryElement): Point[] {
    const length = shape.getTotalLength();
    return Array.from({ length: SAMPLES }, (_, i) => {
        const p = shape.getPointAtLength((length * i) / (SAMPLES - 1));
        return [p.x, p.y];
    });
}

/** The opacity a part is heading for, whatever its fade-in is at now. */
const restingOpacity = (el: SVGElement) => Number(el.style.opacity || getComputedStyle(el).opacity);

/**
 * Fly `name`'s pieces from `mark` to `figure`, drawn in `stage`, a layer over
 * both. The figure stays hidden (its owner's job) until `done`, except that
 * its labels fade in on the way and its parts as the pieces reach them. Returns a function that cancels it.
 */
export function unfold(name: string, mark: SVGSVGElement, panel: HTMLElement, stage: SVGSVGElement, done: () => void) {
    const set = pieces[name];
    let raf = 0;
    let waited = 0;
    let fades: Animation[] = [];

    const clear = () => {
        cancelAnimationFrame(raf);
        fades.forEach((fade) => fade.cancel());
        stage.replaceChildren();
    };

    const begin = () => {
        // A figure draws itself once it knows its width, a frame or two after it mounts
        const figure = panel.querySelector('[data-unfold]')?.closest('svg');
        if (!set || (!figure && waited++ > 20)) {
            done();
            return;
        }
        if (!figure) {
            raf = requestAnimationFrame(begin);
            return;
        }

        const parts = (key: string) => [...figure.querySelectorAll<SVGGeometryElement>(`[data-unfold="${key}"]`)];
        const ink = getComputedStyle(mark).color;
        // `now` is the share of the flight gone, `o` where the box's corner is on the way
        // down, and `shown` how far the figure's own parts have faded in
        const frames: Array<(now: number, o: { x: number; y: number }, scale: number, shown: number) => void> = [];
        const probe = document.createElementNS(NS, 'path');
        stage.append(probe);

        for (const { to, d, ghost } of set.strokes) {
            for (const part of parts(to)) {
                probe.setAttribute('d', d);
                const a = sample(probe);
                const b = sample(part);
                const { stroke, strokeWidth, strokeDasharray } = getComputedStyle(part);
                const opacity = restingOpacity(part);
                // A dashed part shows its gaps as the piece goes, so it can't hold to the end
                const dashed = strokeDasharray !== 'none';
                const path = document.createElementNS(NS, 'path');
                stage.append(path);
                frames.push((now, o, scale, shown) => {
                    const t = open(now);
                    const points = a.map(([x, y], i) => {
                        const px = o.x + mix(x * scale, b[i][0], t);
                        const py = o.y + mix(y * scale, b[i][1], t);
                        return `${px.toFixed(2)} ${py.toFixed(2)}`;
                    });
                    path.setAttribute('d', `M${points.join('L')}`);
                    path.style.stroke = `color-mix(in srgb, ${stroke} ${t * 100}%, ${ink})`;
                    path.style.strokeWidth = `${mix(MARK_STROKE * scale, parseFloat(strokeWidth), t)}`;
                    path.style.opacity = `${ghost ? 1 - t : mix(1, dashed ? opacity * (1 - shown) : over(opacity, shown), shown ? 1 : t)}`;
                });
            }
        }
        probe.remove();

        const box = figure.getBoundingClientRect();
        for (const { to, at: [x, y], ghost, grows } of set.dots) {
            // Measured on screen, since some dots sit inside moved groups
            const copies = parts(to).map((part) => ({ part, rect: part.getBoundingClientRect() }));
            const near = Math.min(...copies.map(({ rect }) => rect.x));
            const span = Math.max(...copies.map(({ rect }) => rect.x)) - near || 1;
            for (const { part, rect } of copies) {
                const end = { x: rect.x + rect.width / 2 - box.x, y: rect.y + rect.height / 2 - box.y, r: rect.width / 2 };
                const opacity = ghost ? 0 : restingOpacity(part);
                const { fill } = getComputedStyle(part);
                const dot = document.createElementNS(NS, 'circle');
                stage.append(dot);
                // Copies of one dot fan out from it, the nearest first
                const lag = (SCATTER * (rect.x - near)) / span;
                frames.push((now, o, scale, shown) => {
                    const t = open(Math.max(0, (now - lag) / (1 - lag)));
                    dot.setAttribute('cx', `${o.x + mix(x * scale, end.x, t)}`);
                    dot.setAttribute('cy', `${o.y + mix(y * scale, end.y, t)}`);
                    dot.setAttribute('r', `${mix(grows ? 0 : MARK_DOT * scale, end.r, t)}`);
                    dot.style.fill = `color-mix(in srgb, ${fill} ${t * 100}%, ${ink})`;
                    dot.style.opacity = `${shown ? over(opacity, shown) : mix(1, opacity, t)}`;
                });
            }
        }

        // Both ends are read each frame, so the pieces follow the page if it moves
        const local = (el: Element, origin: DOMRect) => {
            const r = el.getBoundingClientRect();
            return new DOMRect(r.x - origin.x, r.y - origin.y, r.width, r.height);
        };
        const fade = (el: Element, [from, to]: number[], easing: string, keyframes: Keyframe[]) => el.animate(keyframes, {
            delay: FLIGHT * from,
            duration: FLIGHT * (to - from),
            easing,
            fill: 'both',
        });
        fades = [
            fade(figure, LABELS, 'ease-in-out', [{ opacity: 0 }, { opacity: 1 }]),
            // Each to its own opacity. Hidden until then, or they'd show beside the pieces
            ...[...figure.querySelectorAll('[data-unfold]')].map((part) => fade(part, HANDOVER, 'linear', [{ opacity: 0 }, {}])),
        ];
        let start: number | null = null;
        const step = (now: number) => {
            start ??= now;
            const origin = stage.getBoundingClientRect();
            const from = local(mark, origin);
            const at = local(figure, origin);
            // A frame's timestamp can fall just before the start
            const t = Math.min(1, Math.max(0, (now - start) / FLIGHT));
            const down = drop(t);
            const corner = { x: mix(from.x, at.x, down), y: mix(from.y, at.y, down) };
            const shown = Math.max(0, (t - HANDOVER[0]) / (HANDOVER[1] - HANDOVER[0]));
            frames.forEach((frame) => frame(t, corner, from.width / MARK_WIDTH, shown));
            if (t < 1) {
                raf = requestAnimationFrame(step);
            } else {
                // The fades hold their last frame until the entry closes, so nothing blinks
                done();
                stage.replaceChildren();
            }
        };
        // Drawn at once, so there's no frame without them
        step(performance.now());
    };

    raf = requestAnimationFrame(begin);
    return clear;
}
