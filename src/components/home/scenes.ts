import { CREST } from './crest';
import { SEAL } from './seal';
import { HARDWARE, attainable } from '@/lib/roofline';

/** What the left column sets and the field draws. */
export interface Knobs {
    chip: number;
    logBatch: number;
    halfLife: number;
    proved: number;
    /** Whether the proof slider has been used, which skips the opening check. */
    judged: boolean;
    beta: number;
    /** Files edited so far in the Git store, one per commit after the first. */
    edits: number[];
}

type Point = [number, number];

/** A pen that draws on the lattice: one unit is one resting dot, brightness is 0 to 1. */
export interface Pen {
    cols: number;
    rows: number;
    /** A short, wide stage (a phone's), where there's room for few labels. */
    small: boolean;
    line: (points: Point[], lum: number, options?: { width?: number; dash?: number[] }) => void;
    disc: (x: number, y: number, r: number, lum: number) => void;
    arc: (x: number, y: number, r: number, from: number, to: number, lum: number) => void;
    cell: (x: number, y: number, lum: number) => void;
    label: (x: number, y: number, text: string, align?: CanvasTextAlign, strong?: boolean) => void;
}

export interface Env {
    t: number; // seconds since the project opened
    dt: number;
    knobs: Knobs;
    pointer: { x: number; y: number } | null;
    /** Brightness of a part, given the terms that name it in the story. */
    lum: (base: number, ...terms: string[]) => number;
}

export interface Scene {
    /** Draws the current state and returns the caption's readout. */
    draw: (pen: Pen, env: Env) => string;
    click?: (x: number, y: number) => void;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const ramp = (t: number, start: number, length: number) => ease(clamp((t - start) / length));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const follow = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);

const mulberry32 = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** The plot's box: the middle of a tall stage, or all of a phone's short one. */
function frame({ cols, rows, small }: Pen, ratio = 0.8) {
    const x0 = Math.round(cols * (small ? 0.07 : 0.14));
    const x1 = Math.round(cols * (small ? 0.93 : 0.92));
    const h = small ? rows - 11 : Math.min(rows * 0.7, (x1 - x0) * ratio);
    const y0 = small ? 3 : Math.round((rows - h) / 2);
    return { x0, x1, y0, y1: Math.round(y0 + h), w: x1 - x0, h: Math.round(h) };
}

/** Trace-Accel: the roof is min(peak, bandwidth × intensity), as in Roofline. */
function roofline(): Scene {
    let at = 0;
    let tops: number | null = null;
    let slant = 0;
    return {
        draw(pen, { knobs, dt, lum }) {
            const b = frame(pen, 0.72);
            const hw = HARDWARE[knobs.chip];
            // The chip's two limits glide, so changing hardware moves the roof
            if (tops === null) {
                tops = Math.log(hw.tflops);
                slant = Math.log(hw.tbps);
                at = knobs.logBatch;
            }
            const k = follow(dt, 9);
            tops += (Math.log(hw.tflops) - tops) * k;
            slant += (Math.log(hw.tbps) - slant) * k;
            at += (knobs.logBatch - at) * follow(dt, 12);
            const peak = tops;
            const reach = (i: number) => Math.min(peak, slant + Math.log(i));
            const X = (i: number) => b.x0 + (Math.log(i / 0.5) / Math.log(8192 / 0.5)) * b.w;
            const Y = (logP: number) => b.y1 - ((logP - Math.log(0.25)) / Math.log(2000 / 0.25)) * b.h;
            const ridge = Math.exp(peak - slant);
            const batch = 2 ** at;
            const dot: Point = [X(batch), Y(reach(batch))];
            const bound = 2 ** knobs.logBatch < hw.tflops / hw.tbps ? 'memory-bound' : 'compute-bound';

            pen.line([[b.x0, b.y1], [b.x1, b.y1]], lum(0.3), { width: 1 });
            pen.line([[X(ridge), Y(peak) + 3], [X(ridge), b.y1]], lum(0.4, 'ridge'), { dash: [1, 2] });
            pen.line([[b.x0, Y(reach(0.5))], [X(ridge), Y(peak)]], lum(0.45, 'bandwidth', 'ridge'));
            pen.line([[X(ridge), Y(peak)], [b.x1, Y(peak)]], lum(0.45, 'compute', 'ridge'));
            // The stretch of roof the batch has climbed
            const climbed: Point[] = [[b.x0, Y(reach(0.5))]];
            if (batch > ridge) climbed.push([X(ridge), Y(peak)]);
            climbed.push(dot);
            pen.line(climbed, lum(0.95, 'decode', batch < ridge ? 'bandwidth' : 'compute'), { width: 1.5 });
            pen.disc(X(2048), Y(peak), pen.small ? 1.3 : 1.8, lum(0.9, 'prefill', 'compute'));
            pen.disc(...dot, pen.small ? 1.9 : 3, lum(1, 'decode', batch < ridge ? 'bandwidth' : 'compute'));

            if (at < 5.5) pen.label(dot[0] + 5, dot[1] + 3, `decode, ${bound}`, 'left', true);
            else pen.label(dot[0] - 4, dot[1] - 4, `decode, ${bound}`, 'right', true);
            if (!pen.small) {
                pen.label(X(2048), Y(peak) - 4, 'prefill', 'center');
                pen.label(X(ridge), b.y1 + 3, `ridge ${(hw.tflops / hw.tbps).toFixed(0)}`, 'center');
                pen.label(b.x0, b.y1 + 3, '0.5', 'left');
                pen.label(b.x1, b.y1 + 3, '8192 FLOP/B', 'right');
            }
            return `${attainable(knobs.chip, 2 ** knobs.logBatch).toFixed(0).padStart(4)} TFLOP/s`;
        },
    };
}

/** EuclidRL: 32 proofs checked a step at a time, then moved by their advantage, as in ProofCheck. */
const STEPS = 6;
const PROOFS = (() => {
    const rand = mulberry32(11);
    const proofs = Array.from({ length: 32 }, () => {
        const steps = 3 + Math.floor(rand() * (STEPS - 2));
        return { steps, failAt: Math.floor(rand() * steps), rank: 0, key: rand() };
    });
    [...proofs].sort((a, b) => a.key - b.key).forEach((p, i) => (p.rank = i));
    return proofs;
})();
function advantages(k: number) {
    if (k === 0 || k === 32) return { pass: 0, fail: 0 };
    const mean = k / 32;
    const std = Math.sqrt((k * (32 - k)) / (32 * 31));
    return { pass: (1 - mean) / std, fail: -mean / std };
}
const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ' '}${Math.abs(v).toFixed(2)}`;

function proofs(): Scene {
    const lift = new Float32Array(32);
    return {
        draw(pen, { t, dt, knobs, lum }) {
            const b = frame(pen, 0.95);
            // Two rows of sixteen, so every proof has room on any stage
            const tier = (b.h + (pen.small ? 3 : 0)) / 2;
            const pitch = pen.small ? 1 : 2;
            const scan = knobs.judged ? STEPS + 1 : clamp((t - 0.9) / 2.4) * STEPS;
            const moved = knobs.judged || t > 3.7;
            const a = advantages(knobs.proved);
            const unit = (tier - STEPS * pitch) / 6.4;
            const base = (row: number) => Math.round(b.y0 + row * tier + 5.6 * unit);
            for (const row of [0, 1]) {
                pen.line([[b.x0, base(row)], [b.x1, base(row)]], lum(0.25, 'advantage'), { dash: [1, 2], width: 1 });
            }
            PROOFS.forEach((proof, i) => {
                const passes = proof.rank < knobs.proved;
                const goal = moved ? (passes ? a.pass : a.fail) * unit : 0;
                lift[i] += (goal - lift[i]) * follow(dt, 5);
                const x = Math.round(b.x0 + (((i % 16) + 0.5) / 16) * b.w);
                const y = Math.round(base(i < 16 ? 0 : 1) - lift[i]);
                for (let s = 0; s < proof.steps; s++) {
                    const checked = s < scan;
                    const broken = !passes && scan > proof.failAt;
                    if (broken && s > proof.failAt) continue; // Lean stops here, so the rest melts
                    const level = passes ? (checked ? 1 : 0.35) : broken ? 0.5 : checked ? 0.8 : 0.35;
                    const on = lum(level, 'group', 'reward', 'advantage');
                    pen.cell(x, y + s * pitch, on);
                    // A proof that closes every goal fills in solid
                    if (pitch > 1 && passes && checked && s < proof.steps - 1) pen.cell(x, y + s * pitch + 1, on);
                }
            });
            if (!pen.small) pen.label(b.x0, b.y0 - 4, '32 proofs of one theorem', 'left');
            if (!moved) return 'checking';
            return `pass ${knobs.proved ? signed(a.pass) : '    –'}  fail ${knobs.proved < 32 ? signed(a.fail) : '    –'}`;
        },
    };
}

/** Trellis: TaskGraph's schedule. Three workers, one review that sends a task back. */
const TASKS = [
    { id: 'a', deps: [] as string[], work: 2.2, rejects: 0, layer: 1, row: 0.05 },
    { id: 'b', deps: [] as string[], work: 1.5, rejects: 0, layer: 1, row: 0.5 },
    { id: 'c', deps: [] as string[], work: 2.9, rejects: 0, layer: 1, row: 0.95 },
    { id: 'd', deps: ['a', 'b'], work: 1.7, rejects: 1, layer: 2, row: 0.25 },
    { id: 'e', deps: ['c'], work: 1.3, rejects: 0, layer: 2, row: 0.8 },
    { id: 'f', deps: ['d', 'e'], work: 1.6, rejects: 0, layer: 3, row: 0.5 },
];
const SPEC = 0.8;
const REVIEW = 0.8;
const PLAN = (() => {
    const spans: Record<string, { review: boolean; start: number; end: number }[]> = {};
    const merged: Record<string, number> = {};
    const free = [SPEC, SPEC, SPEC];
    const pending = [...TASKS];
    while (pending.length) {
        const next = pending
            .filter((task) => task.deps.every((d) => d in merged))
            .map((task) => ({ task, at: Math.max(SPEC, ...task.deps.map((d) => merged[d])) }))
            .sort((p, q) => p.at - q.at)[0];
        const w = free.indexOf(Math.min(...free));
        let at = Math.max(next.at, free[w]);
        spans[next.task.id] = [];
        for (let pass = 0; pass <= next.task.rejects; pass++) {
            const work = pass ? next.task.work / 2 : next.task.work;
            spans[next.task.id].push({ review: false, start: at, end: at + work }, { review: true, start: at + work, end: at + work + REVIEW });
            at += work + REVIEW;
        }
        merged[next.task.id] = free[w] = at;
        pending.splice(pending.indexOf(next.task), 1);
    }
    return { spans, merged, order: Object.keys(merged).sort((p, q) => merged[p] - merged[q]), end: Math.max(...Object.values(merged)) };
})();

function tasks(): Scene {
    return {
        draw(pen, { t: open, lum }) {
            const b = frame(pen, 0.85);
            const t = Math.max(0, open - 0.5) % (PLAN.end + 3);
            const trunk = b.y1;
            const depth = b.h * (pen.small ? 0.62 : 0.68);
            const r = pen.small ? 1.4 : 2.4;
            const at = (layer: number, row: number): Point => [b.x0 + 2 + layer * (b.w - 6) * 0.32, b.y0 + 3 + row * depth];
            const spec = at(0, 0.5);
            const place = Object.fromEntries(TASKS.map((task) => [task.id, at(task.layer, task.row)]));
            const commit = (i: number): Point => [b.x0 + b.w * (0.12 + i * 0.16), trunk];
            let running = 0;
            let merged = 0;

            for (const task of TASKS) {
                for (const dep of task.deps.length ? task.deps : ['spec']) {
                    const from = dep === 'spec' ? spec : place[dep];
                    const to = place[task.id];
                    const since = t - (dep === 'spec' ? SPEC * 0.4 : PLAN.merged[dep]);
                    const terms = dep === 'spec' ? 'spec' : 'tasks';
                    pen.line([from, to], lum(0.24, terms), { width: 1 });
                    // Finished work runs down the edge to whatever was waiting on it
                    const p = clamp(since / 0.45);
                    if (p > 0) pen.line([from, [mix(from[0], to[0], p), mix(from[1], to[1], p)]], lum(0.7, terms), { width: 1 });
                }
            }
            pen.line([[b.x0, trunk], [b.x1, trunk]], lum(0.3, 'main'), { width: 1 });
            pen.disc(...spec, r + 0.4, lum(1, 'spec'));
            for (const task of TASKS) {
                const [x, y] = place[task.id];
                const done = t - PLAN.merged[task.id];
                const span = PLAN.spans[task.id].find((s) => t >= s.start && t < s.end);
                if (done >= 0) {
                    merged++;
                    const [mx, my] = commit(PLAN.order.indexOf(task.id));
                    const p = ease(clamp(done / 0.6));
                    if (done < 0.9) pen.line([[mix(x, mx, Math.max(0, p - 0.3)), mix(y, my, Math.max(0, p - 0.3))], [mix(x, mx, p), mix(y, my, p)]], lum(0.8, 'main'));
                    if (p > 0.9) pen.disc(mx, my, r, lum(1, 'main'));
                    pen.disc(x, y, r, lum(1, 'tasks'));
                } else {
                    pen.disc(x, y, span ? r * 0.7 : 0.9, lum(span ? 0.85 : 0.45, 'tasks'));
                }
                if (span) {
                    running++;
                    const p = (t - span.start) / (span.end - span.start);
                    if (span.review) pen.arc(x, y, r + 2.4, 0, 1, lum(0.4, 'review', 'tasks'));
                    else pen.arc(x, y, r + 2.4, 0, p, lum(0.9, 'tasks'));
                }
            }
            if (!pen.small) {
                pen.label(spec[0], spec[1] + 6, 'spec', 'center');
                pen.label(b.x0, trunk + 4, 'main', 'left');
            }
            return `running ${running}  merged ${merged}/6`;
        },
    };
}

/** Lore: similarity × freshness × quality, against a threshold, as in CacheScore. */
const SIGMA = 0.16;
const THRESHOLD = 0.5;
function cache(): Scene {
    const rand = mulberry32(7);
    let memories = [
        { x: 0.18, y: 0.35, age: 4 },
        { x: 0.42, y: 0.7, age: 40 },
        { x: 0.62, y: 0.3, age: 12 },
        { x: 0.84, y: 0.62, age: 75 },
    ].flatMap((topic) =>
        Array.from({ length: 7 }, () => {
            const angle = rand() * Math.PI * 2;
            const r = Math.sqrt(rand()) * 0.13;
            return {
                x: clamp(topic.x + Math.cos(angle) * r * 0.95, 0.03, 0.97),
                y: clamp(topic.y + Math.sin(angle) * r * 1.2, 0.05, 0.95),
                born: -topic.age * (0.6 + rand() * 0.8),
                quality: 0.55 + rand() * 0.45,
            };
        }),
    );
    let query = { x: 0.2, y: 0.4 };
    let touched = false;
    let researched = false;
    let best = 0;
    let today = 0;
    let box = { x0: 0, y0: 0, w: 1, h: 1 };
    const research = () => {
        if (best >= THRESHOLD) return;
        memories = [...memories, { ...query, born: today, quality: 0.7 + ((memories.length * 0.618) % 1) * 0.3 }].slice(-40);
    };
    return {
        draw(pen, { t, dt, knobs, pointer, lum }) {
            const b = frame(pen, 0.78);
            box = b;
            today += dt;
            if (pointer) {
                touched = true;
                query = { x: clamp((pointer.x - b.x0) / b.w), y: clamp((pointer.y - b.y0) / b.h) };
            } else if (!touched) {
                const p = ramp(t, 1, 1.3);
                query = { x: mix(0.2, 0.82, p), y: mix(0.4, 0.6, p) };
            }
            const aspect = b.w / b.h;
            let top = memories[0];
            best = -1;
            for (const m of memories) {
                const d2 = ((m.x - query.x) * aspect) ** 2 + (m.y - query.y) ** 2;
                const score = Math.exp(-d2 / (2 * SIGMA * SIGMA)) * 0.5 ** ((today - m.born) / knobs.halfLife) * m.quality;
                if (score > best) [best, top] = [score, m];
            }
            const hit = best >= THRESHOLD;
            if (!touched && !researched && t > 3) {
                research();
                researched = true;
            }
            const X = (v: number) => b.x0 + v * b.w;
            const Y = (v: number) => b.y0 + v * b.h;
            const reach = SIGMA * Math.sqrt(2 * Math.log(1 / THRESHOLD)) * b.h;
            pen.arc(X(query.x), Y(query.y), reach, 0, 1, lum(0.26, 'similarity'));
            if (hit) pen.line([[X(query.x), Y(query.y)], [X(top.x), Y(top.y)]], lum(0.8, 'similarity'), { width: 1 });
            for (const m of memories) {
                const fresh = 0.5 ** ((today - m.born) / knobs.halfLife);
                pen.disc(X(m.x), Y(m.y), (pen.small ? 0.5 : 0.8) + m.quality * (pen.small ? 0.6 : 1), lum(0.22 + 0.78 * fresh, 'freshness', 'quality'));
            }
            pen.arc(X(top.x), Y(top.y), pen.small ? 2.6 : 4.2, 0, 1, lum(hit ? 1 : 0.4, 'threshold'));
            pen.cell(X(query.x), Y(query.y), 1);
            if (!pen.small) pen.label(X(top.x) + (top.x > 0.85 ? -7 : 7), Y(top.y), `${Math.round(today - top.born)}d old`, top.x > 0.85 ? 'right' : 'left', hit);
            return `${hit ? 'hit ' : 'miss'}  score ${best.toFixed(2)}`;
        },
        click(x, y) {
            touched = true;
            query = { x: clamp((x - box.x0) / box.w), y: clamp((y - box.y0) / box.h) };
            research();
        },
    };
}

/** DPO: loss = −log σ(β·Δ), as in DpoLoss. */
const softplusNeg = (z: number) => (z > 0 ? Math.log1p(Math.exp(-z)) : -z + Math.log1p(Math.exp(z)));
function dpo(): Scene {
    let held: number | null = null;
    let beta: number | null = null;
    return {
        draw(pen, { t, dt, knobs, pointer, lum }) {
            const b = frame(pen, 0.72);
            beta = beta === null ? knobs.beta : beta + (knobs.beta - beta) * follow(dt, 10);
            const bend = beta;
            if (pointer) held = Math.round((clamp((pointer.x - b.x0) / b.w) * 2 - 1) * 60) / 2;
            // Unprompted, a pair goes from badly wrong to clearly right
            const d = held ?? Math.round(mix(-30, 30, ramp(t, 0.9, 2.6)) * 2) / 2;
            const X = (v: number) => b.x0 + ((v + 30) / 60) * b.w;
            const Y = (l: number) => b.y1 - (Math.min(l, 4) / 4) * b.h;
            const loss = (v: number) => softplusNeg(bend * v);
            pen.line([[b.x0, b.y1], [b.x1, b.y1]], lum(0.3), { width: 1 });
            pen.line([[X(0), b.y0], [X(0), b.y1]], lum(0.3, 'margin'), { width: 1, dash: [1, 2] });
            pen.line(Array.from({ length: 61 }, (_, i): Point => [X(i - 30), Y(loss(i - 30))]), lum(0.6, 'loss'));
            // How far the pair still has to fall
            pen.line([[X(d), Y(loss(d))], [X(d), b.y1]], lum(0.9, 'loss'), { width: 1 });
            pen.disc(X(d), Y(loss(d)), pen.small ? 1.9 : 3, lum(1, 'loss', 'margin'));
            if (!pen.small) {
                pen.label(b.x0, b.y0 - 3, 'loss 4', 'left');
                pen.label(X(-15), b.y1 + 3, 'prefers the rejected reply', 'center');
                pen.label(X(15), b.y1 + 3, 'prefers the chosen one', 'center');
            }
            return `Δ ${d.toFixed(1).padStart(5)}  loss ${softplusNeg(knobs.beta * d).toFixed(2)}`;
        },
    };
}

/** OCaml-Git: each edit adds a blob, a tree, and a commit; the rest is shared, as in ObjectStore. */
export const FILES = ['vcs.ml', 'obj.ml', 'dune'];
export const MAX_EDITS = 3;
const digest = (content: string) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < content.length; i++) h = Math.imul(h ^ content.charCodeAt(i), 0x01000193);
    return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7);
};
function history(edits: number[]) {
    const blobs = FILES.map((file, i) => ({ hash: digest(`blob ${file} 0`), file: i }));
    const commits: { hash: string; blobs: number[] }[] = [];
    const add = (list: number[]) => {
        const tree = digest(`tree ${list.map((i) => blobs[i].hash).join(' ')}`);
        commits.push({ hash: digest(`commit ${tree} ${commits.at(-1)?.hash ?? ''}`), blobs: list });
    };
    add([0, 1, 2]);
    for (const file of edits) {
        const version = blobs.filter((blob) => blob.file === file).length;
        blobs.push({ hash: digest(`blob ${FILES[file]} ${version}`), file });
        add(commits[commits.length - 1].blobs.map((blob, i) => (i === file ? blobs.length - 1 : blob)));
    }
    return { blobs, commits };
}
function store(): Scene {
    const grown = [0, 0, 0, 0];
    return {
        draw(pen, { dt, knobs, lum }) {
            const b = frame(pen, 0.72);
            const { blobs, commits } = history(knobs.edits);
            const cx = (k: number) => b.x0 + ((k + 0.5) / (MAX_EDITS + 1)) * b.w;
            const bx = (i: number) => b.x0 + ((i + 0.5) / (FILES.length + MAX_EDITS)) * b.w;
            const top = b.y0 + 2;
            const mid = Math.round(b.y0 + b.h * 0.48);
            const low = b.y1 - 1;
            const r = pen.small ? 1.4 : 2.4;
            const head = commits.length - 1;
            for (let k = 0; k < grown.length; k++) grown[k] = k <= head ? Math.min(1, grown[k] + dt / 1.1) : 0;
            // Older commits first, so HEAD's bright edges land on top
            commits.forEach((commit, k) => {
                const isHead = k === head;
                const g = grown[k];
                const dim = isHead ? 0.8 : 0.24;
                const down = clamp(g * 3);
                const fan = ease(clamp(g * 3 - 1));
                if (k) pen.line([[cx(k), top], [mix(cx(k), cx(k - 1), down), top]], lum(dim, 'commits'), { width: 1 });
                pen.line([[cx(k), top], [cx(k), mix(top, mid, down)]], lum(dim, 'commits'), { width: 1 });
                if (fan) for (const i of commit.blobs) pen.line([[cx(k), mid], [mix(cx(k), bx(i), fan), mix(mid, low, fan)]], lum(dim, 'trees'), { width: 1 });
                pen.disc(cx(k), top, r + 0.5, lum(isHead ? 1 : 0.4, 'commits'));
                if (down === 1) pen.disc(cx(k), mid, r * 0.85, lum(isHead ? 1 : 0.4, 'trees'));
                if (!pen.small) pen.label(cx(k), top - 5, commit.hash, 'center', isHead);
            });
            blobs.forEach((blob, i) => {
                const maker = i < FILES.length ? 0 : i - FILES.length + 1;
                if (grown[maker] < 0.6) return;
                const live = commits[head].blobs.includes(i);
                pen.disc(bx(i), low, r, lum(live ? 1 : 0.35, 'blobs'));
                if (!pen.small) pen.label(bx(i), low + 5, FILES[blob.file], 'center');
            });
            return `objects ${String(blobs.length + commits.length * 2).padStart(2)}  reused ${head ? 2 : 0}`;
        },
    };
}

export const scenes: Record<string, { n: number; title: string; open: () => Scene }> = {
    Trellis: { n: 2, title: 'Task graph', open: tasks },
    Lore: { n: 3, title: 'Cache score', open: cache },
    'Trace-Accel': { n: 4, title: 'Roofline', open: roofline },
    EuclidRL: { n: 5, title: 'Proof check', open: proofs },
    'DPO Alignment Stack': { n: 6, title: 'DPO loss', open: dpo },
    'OCaml-Git': { n: 7, title: 'Object store', open: store },
};

/** The marks beside each project's name (as in ProjectMark), as dot shapes. */
export const MARKS: Record<string, [string, Point[]]> = {
    Trellis: ['M3 12L12 4H20L29 12L20 20H12Z M3 12H29', [[3, 12], [12, 4], [16, 12], [20, 20], [29, 12]]],
    Lore: ['M5 7L16 2L27 7V17L16 22L5 17Z M5 7L16 12L27 7 M16 12V22', [[5, 7], [27, 7], [16, 12], [16, 22]]],
    'Trace-Accel': ['M3 21L16 4H30 M3 21L22 11H30 M3 21H30', [[16, 4], [22, 11], [3, 21]]],
    EuclidRL: ['M16 21V13H8V4 M16 13H24V4 M3 4H13 M19 4H29', [[3, 4], [13, 4], [19, 4], [29, 4], [8, 13], [24, 13], [16, 21]]],
    'DPO Alignment Stack': ['M1 20C7 20 6 4 11 4S15 20 26 20 M6 20C17 20 16 8 21 8S25 20 31 20', [[11, 4], [21, 8]]],
    'OCaml-Git': ['M3 17H29 M3 17C10 17 7 6 14 6H19C26 6 22 17 29 17', [[3, 17], [14, 6], [19, 6], [16, 17], [29, 17]]],
};

/** Logos, filled in with up spins when their entry opens: outline, width, height, and share of the stage. */
export const LOGOS: Record<string, { path: string; w: number; h: number; fill: number; dots?: typeof CREST }> = {
    Cornell: { w: 1090, h: 1090, fill: 0.86, path: SEAL, dots: CREST },
    Stripe: { w: 395, h: 395, fill: 0.58, path: 'M0 85L395 0V311L0 395z' },
    Ramp: { w: 69.5, h: 59, fill: 0.68, path: 'M69.5 58.7v.3H31.6v-.3c5.5-3.1 9.2-6.2 12.6-9.5h15.6zM60.2 9.4L50.6 0h-.3s.2 17.5-16 33.5C18.5 49.1 0 49.2 0 49.2v.3L9.8 59s18.3.2 34.4-15.7c16.1-15.7 16-33.9 16-33.9' },
    Coinbase: { w: 24, h: 24, fill: 0.78, path: 'M12.151 6.721c-2.925 0-4.943 2.246-4.944 5.296c0 3.016 2.051 5.262 4.977 5.262c2.119 0 3.8-1.341 4.406-3.285h4.238C20.054 18.184 16.557 21 12.185 21c-5.178 0-9.046-3.821-9.046-8.983S7.107 3 12.185 3c4.472 0 7.902 2.816 8.676 6.972H16.59c-.639-1.944-2.32-3.251-4.439-3.251' },
};
