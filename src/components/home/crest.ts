type Dot = [x: number, y: number, lum: number];

/**
 * Cornell's seal for a phone's stage, placed dot by dot. The full seal's lettering
 * is finer than one dot there, so this keeps what can be read: the two rings, the
 * shield with its two arms, and the open book. Dots are counted from the middle.
 */
const draw = (): Dot[] => {
    const dots = new Map<string, Dot>();
    const put = (x: number, y: number, lum = 0.9) => dots.set(`${x},${y}`, [x, y, lum]);
    const across = (x0: number, x1: number, y: number, lum?: number) => { for (let x = x0; x <= x1; x++) put(x, y, lum); };
    const down = (x: number, y0: number, y1: number, lum?: number) => { for (let y = y0; y <= y1; y++) put(x, y, lum); };

    for (const [r, lum] of [[31, 0.95], [27, 0.6]]) {
        // One dot per step along the ring's flatter direction, mirrored into all eight parts
        for (let x = 0; x <= Math.round(r * Math.SQRT1_2); x++) {
            const y = Math.round(Math.sqrt(r * r - x * x));
            for (const [a, b] of [[x, y], [y, x]]) for (const sx of [1, -1]) for (const sy of [1, -1]) put(a * sx, b * sy, lum);
        }
    }

    // The shield: straight sides, then two arcs down to a point
    const half = 16, brow = -17, bend = 3, tip = 23;
    const side = (y: number) => (y <= bend ? half : Math.round(half * (1 - ((y - bend) / (tip - bend)) ** 2.1)));
    across(-half, half, brow);
    for (let y = brow; y <= tip; y++) {
        // Fill the steps between rows, so the outline has no gaps
        const outer = y > brow ? Math.max(side(y), side(y - 1) - 1) : side(y);
        for (let x = side(y); x <= outer; x++) { put(x, y); put(-x, y); }
    }
    across(-half, half, -4);

    // Its arms: stripes on the left, a peak on the right
    const arm = (x: number) => { across(x - 4, x + 4, -14, 0.8); for (const s of [-4, 4]) down(x + s, -14, -9, 0.8); };
    arm(-8);
    across(-12, -4, -13, 0.8);
    for (const x of [-10, -8, -6]) down(x, -12, x === -8 ? -7 : -8, 0.8);
    arm(8);
    for (const [x, y] of [[5, -8], [6, -7], [10, -7], [11, -8], [7, -6], [8, -6], [9, -6]]) put(x, y, 0.8);
    for (const [x, y] of [[8, -11], [7, -10], [9, -10], [6, -9], [10, -9]]) put(x, y, 0.8);

    // The book, open across the spine that runs to the point
    down(0, -4, tip);
    across(-10, 10, 0);
    across(-10, 10, 12);
    for (const x of [-10, 10]) down(x, 0, 12);
    for (const y of [3, 6, 9]) { across(-8, -2, y, 0.55); across(2, 8, y, 0.55); }
    return [...dots.values()];
};

export const CREST = draw();
