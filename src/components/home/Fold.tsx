"use client";
import { Fragment, useState, useSyncExternalStore } from 'react';
import { FocusContext } from '@/components/ProjectFigure';
import { projectSlots } from '@/components/Projects';
import { short, type featured } from './featured';
import styles from './fold.module.css';

const never = () => () => {};
/** False while the page is rendered ahead of time: the figures need a browser to draw. */
const useInBrowser = () => useSyncExternalStore(never, () => true, () => false);

/** A project's story. Its marked words light up their part of the figure. */
function Story({ text, onFocus }: { text: string; onFocus: (term: string | null) => void }) {
    return (
        <p>
            {text.split(/(\{\{\w+\}\}|\{[^}|]+\|[^}]+\})/g).map((part, i) => {
                const slot = part.match(/^\{\{(\w+)\}\}$/);
                if (slot) return <Fragment key={i}>{projectSlots[slot[1]]}</Fragment>;
                const term = part.match(/^\{([^}|]+)\|([^}]+)\}$/);
                if (!term) return part;
                return <span key={i} className={styles.term} onPointerEnter={() => onFocus(term[2])} onPointerLeave={() => onFocus(null)}>{term[1]}</span>;
            })}
        </p>
    );
}

interface FoldProps {
    item: (typeof featured)[number];
    /** Open when the page loads. */
    start: boolean;
    /** The line that opens it. */
    children: React.ReactNode;
    row: string;
    body: string;
}

/** A project is one line; opening it shows what it does and a small figure. The first
    starts open, so it’s plain that the others do too. */
export default function Fold({ item, start, children, row, body }: FoldProps) {
    const [phase, setPhase] = useState<'open' | 'closing' | 'closed'>(start ? 'open' : 'closed');
    const [touched, setTouched] = useState(false);
    const [focus, setFocus] = useState<string | null>(null);
    const inBrowser = useInBrowser();
    const id = short(item.key).toLowerCase();
    const open = phase === 'open';
    const toggle = () => {
        setTouched(true);
        // With motion reduced nothing glides, so there is no end of a glide to wait for
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        setPhase(!open ? 'open' : still ? 'closed' : 'closing');
    };
    const line = (
        <button className={`${styles.line} ${row}`} aria-expanded={open} aria-controls={id} onClick={toggle}>
            {children}
            <span aria-hidden className={styles.mark} />
        </button>
    );
    return (
        <li>
            {line}
            <div
                id={id}
                hidden={phase === 'closed'}
                className={styles.more}
                data-phase={phase}
                data-touched={touched || undefined}
                onTransitionEnd={(e) => {
                    if (phase === 'closing' && e.target === e.currentTarget && e.propertyName === 'grid-template-rows') setPhase('closed');
                }}
            >
                <div className={styles.clip}>
                    {phase !== 'closed' && (
                        <div className={body}>
                            <Story text={item.story ?? ''} onFocus={setFocus} />
                            <div className={styles.figure} data-start={start || undefined}>{inBrowser && <FocusContext value={focus}>{item.figure}</FocusContext>}</div>
                            {item.link && <p className={styles.code}><a href={item.link.href} target="_blank" rel="noopener noreferrer">View the code</a></p>}
                        </div>
                    )}
                </div>
            </div>
        </li>
    );
}
