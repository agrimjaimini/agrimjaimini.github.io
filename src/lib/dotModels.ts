export const models = ['Ising model', 'Game of Life', 'Reaction–diffusion', 'Percolation'] as const;

export interface DotModel {
    step: () => void;
    paint: (index: number) => void;
    rate: number;
}

// All three experiments write to the same signed grid the Ising renderer uses.
export function makeModel(mode: number, grid: Int8Array, w: number, h: number): DotModel | null {
    if (!mode) return null;
    const n = grid.length;
    const at = (x: number, y: number) => ((y + h) % h) * w + (x + w) % w;
    const paint = (i: number) => { grid[i] = 1; };
    const next = new Int8Array(n);

    if (mode === 1) {
        const seed = () => {
            for (let i = 0; i < n; i++) grid[i] = Math.random() < .32 ? 1 : -1;
        };
        seed();
        let quiet = 0;
        return { rate: 6, paint, step() {
            let changed = 0;
            for (let i = 0; i < n; i++) {
                const x = i % w, y = Math.floor(i / w);
                let count = 0;
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        if ((dx || dy) && grid[at(x + dx, y + dy)] > 0) count++;
                    }
                }
                next[i] = count === 3 || (count === 2 && grid[i] > 0) ? 1 : -1;
                if (next[i] !== grid[i]) changed++;
            }
            grid.set(next);
            quiet = changed < n * .025 ? quiet + 1 : 0;
            if (quiet > 14) { seed(); quiet = 0; }
        }};
    }

    if (mode === 2) {
        // Gray–Scott reaction–diffusion with periodic boundaries.
        let a = new Float32Array(n).fill(1), b = new Float32Array(n);
        let aa = new Float32Array(n), bb = new Float32Array(n);
        const deposit = (i: number) => { a[i] = .5; b[i] = .5; paint(i); };
        grid.fill(-1);
        for (let x = 3; x < w; x += 19) {
            const y = Math.floor(Math.random() * h);
            for (let dy = -2; dy <= 2; dy++)
                for (let dx = -2; dx <= 2; dx++) deposit(at(x + dx, y + dy));
        }
        const step = () => {
            for (let i = 0; i < n; i++) {
                const x = i % w, y = Math.floor(i / w);
                const l = at(x-1,y), r = at(x+1,y), u = at(x,y-1), d = at(x,y+1);
                const reaction = a[i] * b[i] * b[i];
                aa[i] = a[i] + .16 * (a[l]+a[r]+a[u]+a[d]-4*a[i]) - reaction + .035*(1-a[i]);
                bb[i] = b[i] + .08 * (b[l]+b[r]+b[u]+b[d]-4*b[i]) + reaction - .095*b[i];
                grid[i] = bb[i] > .265 ? 1 : -1;
            }
            [a, aa] = [aa, a];
            [b, bb] = [bb, b];
        };
        for (let i = 0; i < 60; i++) step();
        return { rate: 52, paint: deposit, step };
    }

    // Flood open sites from the top, one connected layer at a time.
    const open = new Uint8Array(n);
    let idle = 0;
    function reset() {
        grid.fill(-1);
        for (let i = 0; i < n; i++) {
            open[i] = Number(Math.random() < .61);
            if (i < w && open[i]) paint(i);
        }
        idle = 0;
    }
    reset();
    return { rate: 9, paint(i) { paint(i); idle = 0; }, step() {
        next.set(grid);
        let spread = false;
        for (let i = 0; i < n; i++) {
            if (!open[i] || grid[i] > 0) continue;
            if (grid[i-w] > 0 || grid[i+w] > 0 || (i % w && grid[i-1] > 0) || (i % w !== w-1 && grid[i+1] > 0)) {
                next[i] = 1;
                spread = true;
            }
        }
        grid.set(next);
        if (!spread && ++idle > 10) reset();
    }};
}

// Mirror a five-by-five patch of the live field, preserving the static icon's proportions.
export function fieldIcon() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d')!;
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/png';
    link.sizes = '32x32';
    let last = -Infinity;
    return {
        remove: () => link.remove(),
        update(time: number, grid: Int8Array, w: number, h: number) {
            if (time - last < 1800 || document.hidden) return;
            last = time;
            ctx.fillStyle = '#0d0d0d';
            ctx.beginPath();
            ctx.roundRect(0, 0, 32, 32, 7.5);
            ctx.fill();
            const start = Math.floor((h-5)/2)*w + Math.floor((w-5)/2);
            for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
                const on = grid[start + j*w + i] > 0;
                ctx.fillStyle = on ? '#ededed' : '#404040';
                ctx.beginPath();
                ctx.arc(6+i*5, 6+j*5, on ? 2.1 : 1.5, 0, Math.PI*2);
                ctx.fill();
            }
            link.href = canvas.toDataURL();
            if (!link.isConnected) document.head.append(link);
        }
    };
}
