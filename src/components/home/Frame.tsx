"use client";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Stage, { type Target } from './Stage';
import type { Knobs } from './scenes';
import styles from './home.module.css';

interface Shown {
    target: Target;
    knobs: Knobs | null;
    focus: string | null;
}

const NOTHING: Shown = { target: { key: null, live: false }, knobs: null, focus: null };
const ShowContext = createContext<(shown: Shown) => void>(() => {});

/** Put something on the field for as long as the calling page is up. */
export function useField(target: Target, knobs: Knobs, focus: string | null) {
    const show = useContext(ShowContext);
    useEffect(() => show({ target, knobs, focus }), [show, target, knobs, focus]);
    useEffect(() => () => show(NOTHING), [show]);
}

/**
 * The page's words beside the one live field. The field outlives the page: moving
 * between the homepage and the lists keeps it running, and only the edge it shows
 * from slides, so it narrows to a strip without a dot being redrawn elsewhere.
 */
export default function Frame({ children, domain = true, c }: { children: React.ReactNode; domain?: boolean; c?: number }) {
    const [shown, show] = useState<Shown>(NOTHING);
    const path = usePathname();
    const [first] = useState(path);
    const [moved, setMoved] = useState(false);
    if (!moved && path !== first) setMoved(true);
    const quiet = path === '/reading' || path === '/writing';
    // A link to another page starts it at its top. The router leaves the scroll alone when the
    // new page is already partly in view, which under the field it always is. Back and
    // forward keep the place they return to
    const at = useRef(path);
    const returning = useRef(false);
    useEffect(() => {
        const note = () => { returning.current = true; };
        addEventListener('popstate', note);
        return () => removeEventListener('popstate', note);
    }, []);
    useLayoutEffect(() => {
        if (at.current === path) return;
        at.current = path;
        if (!returning.current && !location.hash) scrollTo({ top: 0, behavior: 'instant' });
        returning.current = false;
    }, [path]);

    return (
        <div className={styles.page} data-quiet={quiet || undefined} data-moved={moved || undefined}>
            <ShowContext value={show}><div className={styles.text}>{children}</div></ShowContext>
            <Stage target={shown.target} knobs={shown.knobs} focus={shown.focus} domain={domain} c={c} quiet={quiet} />
        </div>
    );
}
