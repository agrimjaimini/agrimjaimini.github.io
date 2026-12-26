"use client";
import { useState } from 'react';
import fold from './fold.module.css';
import styles from './home.module.css';

/** The name of the thing under the intro. What it is stays folded away until someone asks. */
export default function About() {
    const [open, setOpen] = useState(false);
    return (
        <div className={styles.about}>
            <button aria-expanded={open} aria-controls="ising" onClick={() => setOpen(!open)}>
                <span>Ising model</span>
                <span aria-hidden className={fold.mark} />
            </button>
            <div id="ising" className={styles.answer} data-open={open || undefined} inert={!open}>
                <p>
                    Each dot likes to agree with its neighbors, and chance keeps knocking some loose.
                    It’s from a lecture in CS 4850 that stuck with me. Drag across it to draw.
                </p>
            </div>
        </div>
    );
}
