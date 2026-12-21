"use client";
import { useEffect, useRef } from 'react';
import { createTicker } from '@/components/Ticker';
import { step } from '@/lib/ising';
import { LOGOS, MARKS, scenes, type Knobs, type Pen, type Scene } from './scenes';
import styles from './home.module.css';

/** What the field is showing: nothing, a company's logo, a project's mark, or its running figure. */
export interface Target {
    key: string | null;
    live: boolean;
}

interface Api {
    aim: (target: Target) => void;
    tune: (knobs: Knobs | null, focus: string | null) => void;
}

const COLD = 0.395; // the resting field's inverse temperature, a little short of the critical point
const BLEND = 3.5; // resting dots over which the field gives way to its caption
const LEAVE = 0.45; // seconds for a figure to shrink away
const FORM = 0.8; // seconds for one to grow in
const QUIET = 0.7; // seconds for the field to dim around a figure, or to come back
const DIM = 0.3; // how far the field dims behind a figure; right beside one it goes fully quiet
const MARGIN = 4; // resting dots from a figure's edge to where the field is back
const SPREAD = 0.45; // how much later the outermost dots go than the middle, in units of one dot's own growth
const WALL = 0.08; // half the thickness of a domain wall, as a share of the stage's shorter side
const GROW = 1.7; // seconds for a domain to cover a figure, when figures come in as domains
const SHRINK = 0.8; // seconds for it to close again
// A logo is an ordered domain of the same model, one spin to a fine dot. The pointer heats it past
// the critical point, so patches flip and wander as the field's do; as it cools they close up again
const WARM = 0.39; // inverse temperature under the pointer, just short of critical
const FROZEN = 0.6; // and where nothing has touched the logo
const HOLD = 0.22; // the field that draws a cold logo back into line
const LOOSE = -0.012; // and the slight one against it where it is hot, so patches open
const HEAT = 24; // how far the pointer's heat reaches, in fine dots
const COOL = 1.1; // how fast the heat leaves, per second
const SWEEPS = 60; // times a second each warm spin is tried
const CHASE = 0.12; // seconds for one dot to split under a part that is moving
const FINE = 2; // each resting dot splits into FINE × FINE; at 3 a figure stops looking like dots

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/**
 * The Ising model as a display, in two layers. The resting field is a coarse
 * lattice drifting near the critical point, and it never stops; it only dims
 * a little while a figure is up, and clears a margin around it. A figure is drawn on finer dots, and one number, its
 * order, says how far they have grown. They all grow and shrink together, the
 * middle a touch ahead, and one figure leaves before the next comes in.
 *
 * With `domain`, a figure comes in as an ordered domain instead: a seed at its
 * middle spreads behind one soft wall, and closes the same way. The wall follows
 * the mean-field Ising model (each dot holds the average of its spin, not a
 * random draw), so it moves like a real one without the noise. From one figure
 * to another there is no gap: the new domain spreads straight over the old figure.
 * The page opens the same way, with the resting field washing out from the middle.
 */
export default function Stage({ target, knobs, focus, domain = false, quiet = false, c = COLD }: { target: Target; knobs: Knobs | null; focus: string | null; domain?: boolean; quiet?: boolean; c?: number }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const titleRef = useRef<HTMLSpanElement>(null);
    const readoutRef = useRef<HTMLSpanElement>(null);
    const captionRef = useRef<HTMLParagraphElement>(null);
    const stageRef = useRef<HTMLElement>(null);
    const api = useRef<Api>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx || !titleRef.current || !readoutRef.current || !captionRef.current) return;
        const caption = captionRef.current;
        const title = titleRef.current;
        const ticker = createTicker(readoutRef.current);
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

        let width = 0, height = 0, gap = 10, cols = 0, rows = 0, left = 0, top = 0;
        // The resting field: spins, their fade toward up or down
        let x = new Int8Array(0);
        let shown = new Float32Array(0);
        // The fine layer over it
        const fine = FINE;
        let wide = 0, tall = 0;
        let glow = new Float32Array(0); // each fine dot's brightness, eased
        let after = new Float32Array(0); // the brightness the figure asks of it
        let need = new Uint8Array(0); // 1 for the resting dots the figure touches
        let split = new Float32Array(0); // need, eased, for parts that move
        let late = new Float32Array(0); // each resting dot's distance from the middle, 0 to 1
        let order = 0; // 0 only the field, 1 only the figure
        let near = new Float32Array(0); // 1 on the figure, falling to 0 a margin away
        let veil = new Float32Array(0); // near, eased
        let room = new Float32Array(0); // 0 under the caption, rising to 1 a little way off
        let given = new Float32Array(0); // room, eased
        // The logo's own spins, how far each shows as up (eased), and how warm it is
        let spin = new Int8Array(0), up = new Float32Array(0), heat = new Float32Array(0);
        let melting = false;
        const tip = { x: 0, y: 0, on: false };
        let hushed = 0; // how far the field has dimmed for a figure
        // The domain a figure comes in as: how ordered each resting dot is, how readily
        // a wall moves through it, the circle it may fill, and half its wall's thickness
        let phase = new Float32Array(0);
        let spare = new Float32Array(0), start = new Float32Array(0);
        let grain = new Float32Array(0);
        let far = new Float32Array(0); // each resting dot's distance from the circle's middle
        let circle = { x: 0, y: 0, r: 1 };
        let span = 0; // the farthest dot from there
        let wall = 1;
        let filled = 0; // the circle's radius once the domain has filled it and come to rest
        let reach = 0; // how far the figure itself goes from the middle
        // What the last frame showed of figures, and the same held still from the moment one took over
        const pose = () => ({ ink: new Float32Array(0), glow: new Float32Array(0), cover: new Float32Array(0), clear: new Float32Array(0) });
        const drawn = pose(), held = pose();
        // 'under': the held pose shows wherever the new domain has not reached. 'closing': only it is left
        let hold: 'none' | 'under' | 'closing' = 'none';
        let on: Target = { key: null, live: false }; // the figure drawn, until it has gone
        let inks = { ink: '#000', dim: '#666', gain: 1, font: '11px monospace' };
        let aim: Target = { key: null, live: false };
        let settings: Knobs | null = null;
        let focused: string | null = null;
        let scene: Scene | null = null;
        let sceneAt = 0;
        let sceneDrawnAt = 0;
        let labels: { x: number; y: number; text: string; align: CanvasTextAlign; strong: boolean }[] = [];
        let gone = { labels, level: 0 }; // the last figure's labels, on their way out
        let raf = 0, last = 0, debt = 0, frame = 0, seen = true;
        let opening: { at: number; rest: Int8Array; met: Uint8Array; rough: Float32Array } | null = null;
        const pointer = { x: -1e4, y: -1e4, inside: false, down: false };

        const sheet = document.createElement('canvas');
        const pen = sheet.getContext('2d', { willReadFrequently: true })!;
        const gray = (lum: number) => `rgb(${Math.round(Math.min(1, lum) * 255)} 0 0)`;
        // Figures are laid out in resting dots; the fine layer only sharpens them
        const snap = (v: number) => (Math.round((v + 0.5) * fine - 0.5) + 0.5) / fine;
        const api2d: Pen = {
            cols: 0,
            rows: 0,
            small: false,
            line(points, lum, { width: w = 1.2, dash = [] } = {}) {
                pen.strokeStyle = gray(lum);
                pen.lineWidth = w * 0.6;
                // A dash is one fine dot, centred on it
                pen.setLineDash(dash.map((v) => v / fine));
                pen.lineDashOffset = 0.5 / fine;
                pen.beginPath();
                points.forEach(([px, py]) => pen.lineTo(snap(px), snap(py)));
                pen.stroke();
            },
            disc(px, py, r, lum) {
                pen.fillStyle = gray(lum);
                pen.beginPath();
                pen.arc(snap(px), snap(py), r * 0.8, 0, Math.PI * 2);
                pen.fill();
            },
            arc(px, py, r, from, to, lum) {
                pen.strokeStyle = gray(lum);
                pen.lineWidth = 0.66;
                pen.setLineDash([]);
                pen.beginPath();
                pen.arc(snap(px), snap(py), r, (from - 0.25) * Math.PI * 2, (to - 0.25) * Math.PI * 2);
                pen.stroke();
            },
            cell(px, py, lum) {
                pen.fillStyle = gray(lum);
                pen.fillRect(Math.round(px), Math.round(py), 1, 1);
            },
            label(px, py, text, align = 'left', strong = false) {
                labels.push({ x: px, y: py, text, align, strong });
            },
        };
        /** Read the sheet back as brightness, and note which resting dots it touches. */
        const readSheet = () => {
            const { data } = pen.getImageData(0, 0, wide, tall);
            need.fill(0);
            for (let i = 0; i < after.length; i++) {
                const cover = data[i * 4 + 3];
                // A soft edge becomes a dimmer dot
                after[i] = cover > 100 ? Math.max(0.12, (data[i * 4] / 255) * Math.min(1, (cover - 40) / 150)) : 0;
                if (after[i]) need[(((i / wide / fine) | 0) * cols) + (((i % wide) / fine) | 0)] = 1;
            }
            for (let j = 0; j < need.length; j++) {
                if (need[j]) reach = Math.max(reach, Math.hypot((j % cols) - circle.x, ((j / cols) | 0) - circle.y));
            }
            circle.r = Math.max(circle.r, reach + MARGIN + wall * 3);
            // Distance from the figure, in two sweeps
            near.set(need);
            const spread = (j: number, from: number) => { near[j] = Math.max(near[j], near[from] - 1 / MARGIN); };
            for (let j = 0; j < near.length; j++) {
                if (j % cols) spread(j, j - 1);
                if (j >= cols) spread(j, j - cols);
            }
            for (let j = near.length - 1; j >= 0; j--) {
                if (j % cols < cols - 1) spread(j, j + 1);
                if (j < near.length - cols) spread(j, j + cols);
            }
        };
        const clearSheet = () => {
            pen.setTransform(1, 0, 0, 1, 0, 0);
            pen.clearRect(0, 0, wide, tall);
            pen.scale(fine, fine);
            labels = [];
        };

        const drawMark = (key: string) => {
            clearSheet();
            const logo = LOGOS[key];
            if (logo?.dots && api2d.small) {
                pen.setTransform(1, 0, 0, 1, Math.floor(wide / 2), Math.floor(tall / 2));
                for (const [px, py, lum] of logo.dots) {
                    pen.fillStyle = gray(lum);
                    pen.fillRect(px, py, 1, 1);
                }
                return readSheet();
            }
            if (logo) {
                const size = Math.min((cols * logo.fill) / logo.w, (rows * (api2d.small ? Math.max(0.84, logo.fill) : logo.fill)) / logo.h);
                pen.translate(cols * (api2d.small ? 0.5 : 0.53) - (logo.w / 2) * size, rows / 2 - (logo.h / 2) * size);
                pen.scale(size, size);
                pen.fillStyle = gray(0.9);
                pen.fill(new Path2D(logo.path));
                return readSheet();
            }
            const [path, dots] = MARKS[key];
            const scale = Math.min((cols * 0.74) / 32, (rows * 0.8) / 24);
            pen.translate(cols * (api2d.small ? 0.5 : 0.53) - 16 * scale, rows / 2 - 12 * scale);
            pen.scale(scale, scale);
            pen.setLineDash([]);
            pen.strokeStyle = gray(0.85);
            pen.fillStyle = gray(1);
            pen.lineWidth = 0.8 / scale;
            pen.stroke(new Path2D(path));
            for (const [px, py] of dots) {
                pen.beginPath();
                pen.arc(px, py, Math.min(1.7, 2.6 / scale), 0, Math.PI * 2);
                pen.fill();
            }
            readSheet();
        };
        const drawScene = (now: number) => {
            if (!scene || !settings) return;
            clearSheet();
            const dt = still ? 10 : Math.min(0.1, now - sceneDrawnAt);
            sceneDrawnAt = now;
            const readout = scene.draw(api2d, {
                t: still ? 6 : Math.max(0, now - sceneAt),
                dt,
                knobs: settings,
                pointer: pointer.inside ? { x: (pointer.x - left) / gap, y: (pointer.y - top) / gap } : null,
                lum: (base, ...terms) => (!focused ? base : terms.includes(focused) ? Math.max(0.95, base) : base * 0.3),
            });
            readSheet();
            if (still || frame % 6 === 0) ticker.set(readout);
        };
        const running = () => on.live && scene !== null;
        const leaving = () => on.key !== aim.key || on.live !== aim.live;
        const redraw = (now: number) => {
            if (running()) drawScene(now);
            else if (on.key) drawMark(on.key);
            else {
                labels = [];
                after.fill(0);
                need.fill(0);
            }
        };
        /** Put the figure's dots where they belong at once; only for when none of it shows. */
        const snapTo = () => {
            glow.set(after);
            split.set(need);
        };
        /** Let the domain grow or close for a moment of time. */
        const evolve = (dt: number, growing: boolean) => {
            const pace = circle.r / (0.4 * wall * (growing ? GROW : SHRINK));
            const pull = (pace * wall * wall) / 2;
            const steps = Math.max(1, Math.ceil(dt * (5 * pull + pace)));
            const h = dt / steps;
            start.set(phase);
            const seed = wall * wall * 3.2;
            const edge = reach - wall;
            for (let n = 0; n < steps; n++) {
                const next = spare;
                for (let j = 0; j < phase.length; j++) {
                    const col = j % cols, row = (j / cols) | 0, u = phase[j];
                    const around = phase[col ? j - 1 : j] + phase[col < cols - 1 ? j + 1 : j] + phase[row ? j - cols : j] + phase[row < rows - 1 ? j + cols : j];
                    const d = far[j];
                    // Below a half order wins and the wall moves out; above it the wall moves in
                    const bar = growing && d < circle.r ? 0.1 + grain[j] : 0.9;
                    let gain = pull * (around - 4 * u) + pace * u * (1 - u) * (u - bar);
                    if (growing) {
                        if (d < wall * 6) gain += 12 * Math.exp(-d * d / seed) * (1 - u);
                    }
                    // Closing starts at the figure's own edge, not out where the wall came to rest
                    else if (d > edge) gain -= 14 * u * Math.min(1, (d - edge) / wall);
                    next[j] = Math.min(1, Math.max(0, u + gain * h));
                }
                spare = phase;
                phase = next;
            }
            let most = 0, sum = 0, count = 0, moving = 0;
            for (let j = 0; j < phase.length; j++) {
                most = Math.max(most, phase[j]);
                moving = Math.max(moving, Math.abs(phase[j] - start[j]) / dt);
                if (need[j] || (hold === 'under' && held.cover[j] > 0.01)) {
                    sum += phase[j];
                    count++;
                }
            }
            order = count ? sum / count : 0;
            filled = growing && order > 0.99 && moving < 0.02 ? circle.r : 0;
            if (filled) hold = 'none';
            return most;
        };
        /** The wall runs a little faster through domains that are already up, so its edge is not quite a circle. */
        const roughen = () => {
            let soft = Float32Array.from(x);
            for (let pass = 0; pass < 8; pass++) {
                soft = soft.map((v, j) => {
                    const col = j % cols, row = (j / cols) | 0;
                    return (v + soft[col ? j - 1 : j] + soft[col < cols - 1 ? j + 1 : j] + soft[row ? j - cols : j] + soft[row < rows - 1 ? j + cols : j]) / 5;
                });
            }
            grain = soft.map((v) => Math.min(0.04, Math.max(-0.04, -v * 0.08)));
        };
        /** How far a figure's labels are in: they come last and leave first. */
        const readiness = () => ease(domain ? (order - 0.85) / 0.14 : (order - 0.6) / 0.4);
        /** Hold what is on screen exactly as it is, partway through a change or not. */
        const freeze = (as: typeof hold) => {
            held.ink.set(drawn.ink);
            held.glow.set(drawn.glow);
            held.cover.set(drawn.cover);
            held.clear.set(drawn.clear);
            if (labels.length) gone = { labels, level: readiness() };
            labels = [];
            hold = as;
        };
        /** Show the figure being aimed at, once the last one has gone. */
        const swap = (now: number) => {
            on = aim;
            scene = null;
            if (on.live && on.key) {
                scene = scenes[on.key].open();
                sceneDrawnAt = now;
                sceneAt = now + FORM * 0.6;
            }
            // A figure still showing has to be covered as well
            if (hold !== 'under') reach = 0;
            circle = { x: cols * (api2d.small ? 0.5 : 0.53), y: rows / 2, r: 1 };
            redraw(now);
            snapTo();
            if (domain) {
                veil.set(near);
                phase.fill(0);
                filled = 0;
                roughen();
            }
        };

        const colors = () => {
            const root = getComputedStyle(document.documentElement);
            inks = {
                ink: root.getPropertyValue('--text-primary').trim(),
                dim: root.getPropertyValue('--text-secondary').trim(),
                gain: Number(root.getPropertyValue('--spin-gain')) || 1,
                font: `${api2d.small ? 10 : 11.5}px ${root.getPropertyValue('--font-geist-mono') || 'monospace'}`,
            };
        };

        /** The page's end draws every spin into line, as the footer row does. */
        const ending = () => {
            const room = document.documentElement.scrollHeight - innerHeight;
            return room < 400 ? 0 : Math.min(1, Math.max(0, 1 - (room - scrollY) / 260));
        };

        const flip = (spins: Int8Array, i: number, w: number, tallness: number, c: number, h: number) => {
            const col = i % w, row = (i / w) | 0;
            const sum = spins[row * w + (col + 1) % w] + spins[row * w + (col - 1 + w) % w]
                + spins[((row + 1) % tallness) * w + col] + spins[((row - 1 + tallness) % tallness) * w + col];
            const ratio = Math.exp(-2 * spins[i] * (c * sum + h));
            if (ratio >= 1 || Math.random() < ratio) spins[i] = -spins[i];
        };
        const drift = (count: number) => {
            const end = ending();
            for (let k = 0; k < count; k++) {
                const i = (Math.random() * x.length) | 0;
                let local = c + end * 0.12;
                if (pointer.inside) {
                    const near = Math.max(0, 1 - Math.hypot(left + (i % cols) * gap - pointer.x, top + ((i / cols) | 0) * gap - pointer.y) / 90);
                    local = Math.max(0.02, local - near * near * 0.32);
                }
                flip(x, i, cols, rows, local, end * 0.22);
            }
        };
        /** Warm the logo around a place, most at its middle. */
        const warmAt = (px: number, py: number, reach: number, act?: (i: number, near: number) => void) => {
            if (api2d.small) reach *= 0.7;
            for (let b = Math.max(0, Math.ceil(py - reach)); b <= Math.min(tall - 1, py + reach); b++) {
                for (let a = Math.max(0, Math.ceil(px - reach)); a <= Math.min(wide - 1, px + reach); a++) {
                    const i = b * wide + a, near = 1 - Math.hypot(a - px, b - py) / reach;
                    heat[i] = Math.max(heat[i], ease(near * 1.6));
                    act?.(i, near);
                }
            }
            melting = true;
        };
        /** Where the pointer is, in fine dots. */
        const under = () => ({ x: ((pointer.x - left) / gap + 0.5) * fine - 0.5, y: ((pointer.y - top) / gap + 0.5) * fine - 0.5 });
        /** Run the logo's own spins for a moment of time, wherever it is warm. */
        const melt = (dt: number) => {
            // Live figures use the pointer themselves
            const touching = pointer.inside && on.key !== null && !on.live;
            if (!dt || (!touching && !melting)) {
                tip.on = false;
                return;
            }
            if (touching) {
                // Along the pointer's path, so a quick sweep warms all of it
                const to = under();
                const from = tip.on ? { x: tip.x, y: tip.y } : to;
                const steps = Math.min(40, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 3)) || 1;
                for (let n = 1; n <= steps; n++) warmAt(from.x + ((to.x - from.x) * n) / steps, from.y + ((to.y - from.y) * n) / steps, HEAT);
                Object.assign(tip, to);
            }
            tip.on = touching;
            const warm: number[] = [];
            const cool = Math.exp(-COOL * dt);
            let busy = false;
            for (let i = 0; i < spin.length; i++) {
                heat[i] = heat[i] < 0.02 ? 0 : heat[i] * cool;
                if (heat[i] || spin[i] < 0) warm.push(i);
                if (heat[i] || up[i] < 0.995) busy = true;
            }
            for (let k = Math.round(warm.length * SWEEPS * dt); k > 0; k--) {
                const i = warm[(Math.random() * warm.length) | 0];
                const t = ease(heat[i] * 1.5);
                flip(spin, i, wide, tall, FROZEN + (WARM - FROZEN) * t, HOLD + (LOOSE - HOLD) * t);
            }
            // Each dot shows the average of itself and its neighbours, so a patch has a soft edge and no lone specks
            const toward = 1 - Math.exp(-dt * 9);
            for (let i = 0; i < spin.length; i++) {
                const a = i % wide;
                const sum = 2 * spin[i] + spin[a ? i - 1 : i] + spin[a < wide - 1 ? i + 1 : i] + spin[i >= wide ? i - wide : i] + spin[i + wide < spin.length ? i + wide : i];
                up[i] += (ease(sum / 9 + 0.5) - up[i]) * toward;
            }
            melting = busy || warm.length > 0;
            if (!melting) up.fill(1);
        };
        const write = (list: typeof labels, level: number) => {
            if (!list.length || !level) return;
            ctx.font = inks.font;
            ctx.textBaseline = 'middle';
            for (const label of list) {
                const w = ctx.measureText(label.text).width;
                let px = left + label.x * gap - (label.align === 'right' ? w : label.align === 'center' ? w / 2 : 0);
                px = Math.min(width - w - 10, Math.max(8, px));
                const py = top + label.y * gap;
                // Clear the dots behind it only as far as it has come in
                ctx.globalCompositeOperation = 'destination-out';
                ctx.globalAlpha = level;
                ctx.fillRect(px - 5, py - 8, w + 10, 16);
                ctx.globalCompositeOperation = 'source-over';
                ctx.fillStyle = label.strong ? inks.ink : inks.dim;
                ctx.fillText(label.text, px, py + 0.5);
            }
        };
        const draw = (dt: number, now: number) => {
            const rate = (speed: number) => (still ? 1 : 1 - Math.exp(-dt * speed));
            const calm = rate(5), soft = rate(6), warm = rate(9), flash = rate(30);
            const intro = opening ? Math.min(1, (now - opening.at) / 0.35) : 1;
            // How far the page's opening has washed out from the middle, as a figure's domain does
            const lit = opening ? Math.min(1, Math.max(0, (now - opening.at - 0.15) / GROW)) : 1;
            const dawn = opening && domain ? ((lit + ease(lit)) / 2) * (span + wall * 5) - wall * 2 : null;
            const small = gap / fine;
            const mid = (fine - 1) / 2;
            const hush = ease(hushed);
            const stride = still ? 1 : dt / CHASE;
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = inks.ink;
            for (let j = 0; j < x.length; j++) {
                const v = (shown[j] += ((x[j] > 0 ? 1 : 0) - shown[j]) * calm);
                const col = j % cols, row = (j / cols) | 0;
                const px = left + col * gap, py = top + row * gap;
                const open = (given[j] += (room[j] - given[j]) * soft);
                split[j] += Math.max(-stride, Math.min(stride, need[j] - split[j]));
                // The resting dot, giving way where the figure's finer ones grow
                const taken = !on.key ? 0 : domain ? ease(phase[j]) : ease(order * (1 + SPREAD) - late[j] * SPREAD);
                const own = ease(split[j]);
                /** Blend what is held with the figure's own value, by how far the domain has come here. */
                const mix = (was: number, now: number) => (hold === 'none' ? now * taken : hold === 'under' ? was * (1 - taken) + now * taken : was * taken);
                const mine = drawn.cover[j] = mix(held.cover[j], own);
                veil[j] += (near[j] - veil[j]) * soft;
                const clear = ease(veil[j]);
                let seen = v * (1 - hush * (DIM + (1 - DIM) * clear));
                if (domain) {
                    drawn.clear[j] = mix(held.clear[j], clear);
                    seen = v * (1 - hush * DIM) * (1 - drawn.clear[j]);
                }
                if (opening && dawn !== null) seen *= ease(1 / (1 + Math.exp((far[j] * (1 - opening.rough[j] * 2.5) - dawn) / wall)));
                if (mine < 0.999) {
                    ctx.globalAlpha = Math.min(1, (0.085 + seen * 0.36) * inks.gain) * intro * (1 - mine) * open;
                    ctx.beginPath();
                    ctx.arc(px, py, gap * (0.1 + seen * 0.044), 0, Math.PI * 2);
                    ctx.fill();
                }
                if (!on.key) continue;
                for (let k = 0; k < fine * fine; k++) {
                    const a = k % fine, b = (k / fine) | 0;
                    const i = (row * fine + b) * wide + col * fine + a;
                    glow[i] += (after[i] - glow[i]) * (after[i] > glow[i] ? flash : warm);
                    const upright = melting ? up[i] : 1;
                    const ink = (drawn.ink[i] = mix(held.ink[i], Math.min(1, glow[i] * 0.95 * inks.gain) * own)) * (0.3 + 0.7 * upright);
                    const body = drawn.glow[i] = hold === 'under' ? held.glow[i] * (1 - taken) + glow[i] * taken : hold === 'closing' ? held.glow[i] : glow[i];
                    if (ink * open < 0.012) continue;
                    ctx.globalAlpha = ink * open;
                    ctx.beginPath();
                    ctx.arc(px + (a - mid) * small, py + (b - mid) * small, small * (0.24 + body * 0.1) * (0.45 + 0.55 * upright) * (domain ? 0.8 + 0.2 * mine : 0.35 + 0.65 * mine), 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            gone.level = Math.max(0, gone.level - dt / 0.25);
            if (gone.level) write(gone.labels, ease(gone.level));
            write(labels, readiness());
            ctx.globalAlpha = 1;
        };
        /** Move the order toward where it is going; at the bottom, change figures. */
        const advance = (dt: number, now: number) => {
            hushed = Math.min(1, Math.max(0, hushed + (aim.key ? dt : -dt) / QUIET));
            if (domain) {
                if (aim.key && (leaving() || hold === 'closing')) {
                    // Straight over whatever is there; from the bare field, there is nothing to cover
                    if (on.key) freeze('under');
                    swap(now);
                    order = 0;
                } else if (leaving()) {
                    // Closed partway through a change: what shows closes as one figure
                    if (hold === 'under') {
                        freeze('closing');
                        phase.fill(1);
                    }
                    if (!on.key || (dt > 0 && evolve(dt, false) < 0.04)) {
                        hold = 'none';
                        swap(now);
                        order = 0;
                    }
                } else if (on.key && filled !== circle.r && dt > 0) evolve(dt, true);
                return;
            }
            if (leaving()) {
                order = Math.max(0, order - dt / LEAVE);
                if (order === 0) swap(now);
            } else if (on.key) order = Math.min(1, order + dt / FORM);
        };

        /** The first flip and the front that spreads from it, as on the homepage. */
        const open = (now: number) => {
            if (!opening) return;
            if (domain) {
                if (now - opening.at > 0.15 + GROW) opening = null;
                return;
            }
            const p = (now - opening.at - 0.5) / 1.15;
            if (p >= 1.1) {
                opening = null;
                return;
            }
            const reach = Math.hypot(cols, rows) / 2 + 3;
            const q = Math.min(1.1, p);
            const front = p <= 0 ? 0 : (q < 0.5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 3 / 2) * reach;
            for (let i = 0; i < x.length; i++) {
                const dx = (i % cols) - cols / 2, dy = ((i / cols) | 0) - rows / 2;
                const angle = Math.atan2(dy, dx);
                const d = Math.hypot(dx, dy) / (1 + 0.06 * Math.sin(3 * angle + 1) + 0.04 * Math.sin(5 * angle));
                if (d < 0.8 && p <= 0) x[i] = 1;
                else if (d > front + 0.7) x[i] = -1;
                else if (d > front - 0.7) x[i] = 1;
                else if (!opening.met[i]) {
                    x[i] = opening.rest[i];
                    opening.met[i] = 1;
                }
            }
        };

        /** Reduced motion: change figures with no transition. */
        const settle = (now: number) => {
            swap(now);
            order = hushed = on.key ? 1 : 0;
            phase.fill(order);
            draw(0, 1e9);
        };

        /** The field gives way around its caption, rather than being cut by a box. */
        const clearCaption = () => {
            const box = canvas.getBoundingClientRect(), text = caption.getBoundingClientRect();
            const x0 = text.left - box.left, x1 = text.right - box.left, y0 = text.top - box.top, y1 = text.bottom - box.top;
            room = Float32Array.from({ length: cols * rows }, (_, j) => {
                const px = left + (j % cols) * gap, py = top + ((j / cols) | 0) * gap;
                return ease(Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(y0 - py, 0, py - y1)) / (BLEND * gap));
            });
        };

        const layout = () => {
            const box = canvas.getBoundingClientRect();
            const dpr = Math.min(devicePixelRatio || 1, 2);
            width = box.width;
            height = box.height;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const small = height < 320;
            gap = small ? 6 : 10;
            cols = Math.max(8, Math.floor(width / gap));
            rows = Math.max(8, Math.floor(height / gap));
            left = (width - (cols - 1) * gap) / 2;
            top = (height - (rows - 1) * gap) / 2;
            wide = cols * fine;
            tall = rows * fine;
            sheet.width = wide;
            sheet.height = tall;
            Object.assign(api2d, { cols, rows, small });
            const n = cols * rows, m = wide * tall;
            x = Int8Array.from({ length: n }, () => (Math.random() < 0.5 ? 1 : -1));
            for (let k = 0; k < n * 60; k++) step(x, cols, rows, c);
            shown = Float32Array.from(x, (s) => (s > 0 ? 1 : 0));
            need = new Uint8Array(n);
            split = new Float32Array(n);
            near = new Float32Array(n);
            veil = new Float32Array(n);
            spin = new Int8Array(m).fill(1);
            up = new Float32Array(m).fill(1);
            heat = new Float32Array(m);
            melting = false;
            clearCaption();
            given = room.slice();
            phase = new Float32Array(n).fill(on.key ? 1 : 0);
            for (const p of [drawn, held]) Object.assign(p, { ink: new Float32Array(m), glow: new Float32Array(m), cover: new Float32Array(n), clear: new Float32Array(n) });
            hold = 'none';
            reach = 0;
            spare = new Float32Array(n);
            start = new Float32Array(n);
            grain = new Float32Array(n);
            circle = { x: cols * (small ? 0.5 : 0.53), y: rows / 2, r: 1 };
            far = Float32Array.from({ length: n }, (_, j) => Math.hypot((j % cols) - circle.x, ((j / cols) | 0) - circle.y));
            span = far.reduce((most, d) => Math.max(most, d), 0);
            wall = Math.max(1.6, Math.min(cols, rows) * WALL);
            filled = 0;
            late = Float32Array.from({ length: n }, (_, j) => Math.hypot((j % cols) - cols / 2, ((j / cols) | 0) - rows / 2) / (Math.hypot(cols, rows) / 2));
            glow = new Float32Array(m);
            after = new Float32Array(m);
            colors();
        };

        const loop = (ms: number) => {
            const now = ms / 1000;
            const dt = Math.min(0.05, last ? now - last : 0);
            last = now;
            frame++;
            // A figure on its way out holds its last pose
            if (running() && !leaving() && frame % 2 === 0) drawScene(now);
            debt += dt * 4.5 * x.length;
            drift(Math.floor(debt));
            debt %= 1;
            advance(dt, now);
            melt(dt);
            open(now);
            draw(dt, now);
            raf = requestAnimationFrame(loop);
        };

        api.current = {
            aim(next) {
                if (next.key === aim.key && next.live === aim.live) return;
                aim = next;
                const figure = next.key ? scenes[next.key] : undefined;
                title.textContent = figure && next.live ? `Fig. ${figure.n}  ${figure.title}` : next.key ? (next.key === 'DPO Alignment Stack' ? 'DPO' : next.key) : 'Fig. 1  Ising model';
                ticker.set('');
                if (still) settle(performance.now() / 1000);
                else title.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
            },
            tune(nextKnobs, nextFocus) {
                settings = nextKnobs;
                focused = nextFocus;
                if (still && running()) {
                    redraw(0);
                    draw(0, 1e9);
                }
            },
        };

        const locate = (e: PointerEvent) => {
            const box = canvas.getBoundingClientRect();
            pointer.x = e.clientX - box.left;
            pointer.y = e.clientY - box.top;
            pointer.inside = e.pointerType === 'mouse' || pointer.down;
        };
        const paint = () => {
            if (on.key || !pointer.down) return;
            for (let i = 0; i < x.length; i++) {
                if (Math.hypot(left + (i % cols) * gap - pointer.x, top + ((i / cols) | 0) * gap - pointer.y) < gap * 1.7) x[i] = 1;
            }
        };
        const onMove = (e: PointerEvent) => { locate(e); paint(); };
        const onDown = (e: PointerEvent) => {
            pointer.down = true;
            locate(e);
            paint();
            if (on.key && !on.live && !still) {
                const at = under();
                // A press scrambles the spins there at once, and they sort themselves back out
                warmAt(at.x, at.y, HEAT * 1.2, (i, near) => { if (near > 0.2 && Math.random() < 0.5) spin[i] = -1; });
            }
            if (running()) scene?.click?.((pointer.x - left) / gap, (pointer.y - top) / gap);
        };
        const onUp = (e: PointerEvent) => {
            pointer.down = false;
            if (e.pointerType !== 'mouse') pointer.inside = false;
        };
        const onLeave = () => Object.assign(pointer, { x: -1e4, y: -1e4, inside: false, down: false });

        layout();
        if (still) draw(0, 1e9);
        else {
            roughen();
            opening = { at: performance.now() / 1000, rest: x.slice(), met: new Uint8Array(x.length), rough: grain };
            if (!domain) {
                x.fill(-1);
                shown.fill(0);
            }
        }
        const sized = new ResizeObserver(() => {
            const box = canvas.getBoundingClientRect();
            if (Math.abs(box.width - width) < 1 && Math.abs(box.height - height) < 1) return;
            layout();
            opening = null;
            redraw(performance.now() / 1000);
            snapTo();
            if (still) draw(0, 1e9);
        });
        sized.observe(canvas);
        const worded = new ResizeObserver(() => {
            clearCaption();
            if (still) draw(0, 1e9);
        });
        worded.observe(caption);
        const recolor = () => { colors(); draw(0, performance.now() / 1000); };
        const themed = new MutationObserver(recolor);
        themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        const scheme = matchMedia('(prefers-color-scheme: dark)');
        scheme.addEventListener('change', recolor);
        const watch = new IntersectionObserver(([entry]) => {
            seen = entry.isIntersecting;
            cancelAnimationFrame(raf);
            last = 0;
            if (seen && !still) raf = requestAnimationFrame(loop);
        });
        watch.observe(canvas);
        canvas.addEventListener('pointermove', onMove);
        canvas.addEventListener('pointerdown', onDown);
        canvas.addEventListener('pointerup', onUp);
        canvas.addEventListener('pointercancel', onLeave);
        canvas.addEventListener('pointerleave', onLeave);
        return () => {
            cancelAnimationFrame(raf);
            sized.disconnect();
            worded.disconnect();
            themed.disconnect();
            watch.disconnect();
            scheme.removeEventListener('change', recolor);
            canvas.removeEventListener('pointermove', onMove);
            canvas.removeEventListener('pointerdown', onDown);
            canvas.removeEventListener('pointerup', onUp);
            canvas.removeEventListener('pointercancel', onLeave);
            canvas.removeEventListener('pointerleave', onLeave);
        };
    }, [domain, c]);

    useEffect(() => api.current?.tune(knobs, focus), [knobs, focus]);
    useEffect(() => api.current?.aim(target), [target]);

    // On a phone the field scrolls away with the page, and comes back to the top of the
    // screen while something is open. Pinning never moves the page: its place is kept
    const busy = target.key !== null;
    useEffect(() => {
        const stage = stageRef.current;
        if (!stage || !busy) return;
        const slide = (from: string, to: string) => stage.animate([{ transform: from }, { transform: to }], {
            duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380,
            easing: 'cubic-bezier(.22, .74, .25, 1)',
        });
        const away = () => {
            const box = stage.getBoundingClientRect();
            return box.bottom < box.height / 2;
        };
        stage.getAnimations().forEach((each) => each.id === 'leave' && each.cancel());
        const hidden = !stage.dataset.pinned && away();
        stage.dataset.pinned = '';
        // A row opened near the top of a phone's screen would end up under the field: move it clear
        if (matchMedia('(max-width: 1023px)').matches) {
            const field = stage.getBoundingClientRect();
            const under = [...document.querySelectorAll('main section [aria-expanded="true"]')]
                .map((row) => row.getBoundingClientRect())
                .find((row) => row.bottom > field.top && row.top < field.bottom + 8);
            if (under) scrollBy({ top: under.top - field.bottom - 20, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        }
        if (hidden) slide('translateY(-100%)', 'none');
        return () => {
            delete stage.dataset.pinned;
            if (!away()) return;
            // Its own place is off screen: slide out before going back there
            stage.dataset.pinned = '';
            const leave = slide('none', 'translateY(-115%)');
            leave.id = 'leave';
            leave.onfinish = () => { delete stage.dataset.pinned; };
        };
    }, [busy]);

    return (
        <aside ref={stageRef} className={`screen-only ${styles.stage}`} data-quiet={quiet || undefined}>
            <div className={styles.window}><canvas ref={canvasRef} aria-hidden /></div>
            <p ref={captionRef} className={styles.caption} aria-hidden>
                <span ref={titleRef}>Fig. 1&nbsp; Ising model</span>
                <span ref={readoutRef} />
            </p>
        </aside>
    );
}
