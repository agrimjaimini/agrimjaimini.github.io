"use client";
import React, { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import LocalTime from '@/components/LocalTime';
import Mentions from '@/components/Mentions';
import ProjectMark from '@/components/ProjectMark';
import { FigureSlider } from '@/components/ProjectFigure';
import { experienceItems } from '@/components/Experience';
import { projectSlots } from '@/components/Projects';
import { experienceLines } from '@/data/portfolioData';
import { HARDWARE, MAX_LOG_BATCH, setRoofline, useRoofline } from '@/lib/roofline';
import { Contact, Currently, Education, Foot, LATELY, LEAD, featured, short, slug } from './sections';
import { useField } from './Frame';
import type { Target } from './Stage';
import { FILES, LOGOS, MAX_EDITS, type Knobs } from './scenes';
import styles from './home.module.css';

type Own = Omit<Knobs, 'chip' | 'logBatch'>;

/** Point the page's address at an open project, or at nothing, without moving or adding to the history. */
const address = (name: string | null) => {
    if (!name && !featured.some((item) => location.hash === `#${slug(item.key)}`)) return;
    history.replaceState(null, '', location.pathname + location.search + (name ? `#${name}` : ''));
};

/** A project's story. Its marked words light up their part of the field. */
function Story({ text, onFocus }: { text: string; onFocus: (term: string | null) => void }) {
    return (
        <p className={styles.story}>
            {text.split(/(\{\{\w+\}\}|\{[^}|]+\|[^}]+\})/g).map((part, i) => {
                const slot = part.match(/^\{\{(\w+)\}\}$/);
                if (slot) return <React.Fragment key={i}>{projectSlots[slot[1]]}</React.Fragment>;
                const term = part.match(/^\{([^}|]+)\|([^}]+)\}$/);
                if (!term) return part;
                return <span key={i} className={styles.term} onPointerEnter={() => onFocus(term[2])} onPointerLeave={() => onFocus(null)}>{term[1]}</span>;
            })}
        </p>
    );
}

/** The homepage's words on screen. What is open in them shows on the frame's field. */
export default function Home() {
    const { chip, logBatch } = useRoofline();
    const [own, setOwn] = useState<Own>({ halfLife: 30, proved: 3, judged: false, beta: 0.1, edits: [] });
    const [open, setOpen] = useState<string | null>(null);
    const [company, setCompany] = useState<string | null>(null);
    const [hover, setHover] = useState<string | null>(null);
    const [focus, setFocus] = useState<string | null>(null);
    const knobs = useMemo<Knobs>(() => ({ ...own, chip, logBatch }), [own, chip, logBatch]);
    const tune = (next: Partial<Own>) => setOwn((prev) => ({ ...prev, ...next }));

    // Symbols form only over the resting field: opening an entry moves the page, and
    // whatever row slides under a still pointer must not take over from it
    const pointed = open || company ? null : hover;
    const key = pointed ?? open ?? company;
    const live = !pointed && open !== null;
    const target = useMemo<Target>(() => ({ key, live }), [key, live]);
    useField(target, knobs, focus);

    // Opening a company or Cornell fills the field with its emblem (Texas Instruments stays plain).
    // Mentions keeps its own state, so follow it from its markup
    const jobs = useRef<HTMLElement>(null);
    const school = useRef<HTMLElement>(null);
    useEffect(() => {
        const roots = [jobs.current, school.current].filter((root) => root !== null);
        const shown = '[role="button"][aria-expanded="true"]';
        const watch = new MutationObserver((changes) => {
            // The one just opened, or whichever is still open once another closes
            const opened = changes.map((change) => change.target as Element).find((el) => el.matches(shown));
            const name = opened ?? roots.map((root) => root.querySelector(shown)).find((el) => el !== null);
            const text = name?.textContent ?? '';
            const logo = text in LOGOS ? text : null;
            if (opened) {
                setOpen(null);
                setHover(null);
                address(null);
            }
            setCompany(logo);
        });
        for (const root of roots) watch.observe(root, { subtree: true, attributeFilter: ['aria-expanded'] });
        return () => watch.disconnect();
    }, []);

    // Two figures act out their point on opening by moving their own controls
    const intro = useRef(0);
    const stopIntro = () => cancelAnimationFrame(intro.current);
    useEffect(() => () => cancelAnimationFrame(intro.current), []);
    const play = (name: string) => {
        stopIntro();
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (name === 'EuclidRL') tune({ judged: false });
        if (name === 'Trace-Accel') setRoofline({ logBatch: still ? 9 : 0 });
        if (name === 'OCaml-Git') tune({ edits: still ? [1] : [] });
        if (still || (name !== 'Trace-Accel' && name !== 'OCaml-Git')) return;
        let start: number | undefined;
        const frame = (now: number) => {
            start ??= now;
            const t = (now - start) / 1000;
            if (name === 'OCaml-Git') {
                if (t > 2.2) return tune({ edits: [1] });
            } else {
                const p = Math.min(1, Math.max(0, (t - 1.2) / 2));
                setRoofline({ logBatch: Math.round((p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2) * 9) });
                if (p === 1) return;
            }
            intro.current = requestAnimationFrame(frame);
        };
        intro.current = requestAnimationFrame(frame);
    };

    // A symbol forms only once the pointer rests on a row, not as it passes over
    const resting = useRef(0);
    useEffect(() => () => clearTimeout(resting.current), []);
    const point = (name: string | null) => {
        clearTimeout(resting.current);
        resting.current = window.setTimeout(() => {
            setHover(name);
        }, name ? 220 : 120);
    };

    // Hold the clicked row still while an entry above it folds away
    const hold = useRef(0);
    useEffect(() => () => cancelAnimationFrame(hold.current), []);
    const toggle = (name: string, row: HTMLElement) => {
        const box = row.getBoundingClientRect();
        setFocus(null);
        point(null);
        setHover(null);
        const next = open === name ? null : name;
        setOpen(next);
        // The address follows what is open, so copying it links straight here
        address(next && slug(next));
        if (next) play(next);
        else stopIntro();
        cancelAnimationFrame(hold.current);
        const names = featured.map((item) => item.key);
        if (!open || names.indexOf(open) >= names.indexOf(name)) return;
        let start: number | undefined;
        const keep = (now: number) => {
            start ??= now;
            const drift = row.getBoundingClientRect().top - box.top;
            if (Math.abs(drift) >= 0.5) scrollBy({ top: drift, behavior: 'instant' });
            if (now - start < 420) hold.current = requestAnimationFrame(keep);
        };
        hold.current = requestAnimationFrame(keep);
    };
    // An address such as /#trellis arrives with that project open and running
    const arrive = useEffectEvent(() => {
        const name = decodeURIComponent(location.hash.slice(1)).toLowerCase();
        const item = featured.find((each) => slug(each.key) === name);
        if (!item || open === item.key) return;
        setHover(null);
        setOpen(item.key);
        play(item.key);
    });
    useEffect(() => {
        const handle = () => arrive();
        handle();
        addEventListener('hashchange', handle);
        return () => removeEventListener('hashchange', handle);
    }, []);

    const controls: Record<string, React.ReactNode> = {
        Lore: <FigureSlider id="m2-half-life" label="half-life" min={5} max={90} step={1} value={own.halfLife} onChange={(halfLife) => tune({ halfLife })} display={`${own.halfLife}d`} valueText={`${own.halfLife} days`} />,
        'Trace-Accel': <>
            <FigureSlider id="m2-batch" label="batch" min={0} max={MAX_LOG_BATCH} step={1} value={logBatch} onChange={(v) => { stopIntro(); setRoofline({ logBatch: v }); }} display={String(2 ** logBatch)} valueText={`Decode batch of ${2 ** logBatch}`} />
            <div className={styles.options} role="group" aria-label="Hardware">
                {HARDWARE.map((hw, i) => <button key={hw.name} aria-pressed={i === chip} onClick={() => setRoofline({ chip: i })}>{hw.name}</button>)}
            </div>
        </>,
        EuclidRL: <FigureSlider id="m2-proved" label="proved" min={0} max={32} step={1} value={own.proved} onChange={(proved) => tune({ proved, judged: true })} display={`${own.proved}/32`} valueText={`${own.proved} of 32 proofs verify`} />,
        'DPO Alignment Stack': <FigureSlider id="m2-beta" label="β" min={0.02} max={0.5} step={0.01} value={own.beta} onChange={(beta) => tune({ beta })} display={own.beta.toFixed(2)} />,
        'OCaml-Git': (
            <div className={styles.options} role="group" aria-label="Edit a file and commit">
                <em>edit</em>
                {FILES.map((file, i) => <button key={file} disabled={own.edits.length === MAX_EDITS} onClick={() => { stopIntro(); tune({ edits: [...own.edits, i] }); }}>{file}</button>)}
                {own.edits.length > 0 && <button onClick={() => { stopIntro(); tune({ edits: [] }); }}>reset</button>}
            </div>
        ),
    };

    return (
        <main className="screen-only">
            <header className={styles.header}><h1>Agrim Jaimini</h1><LocalTime /></header>
            <div className={styles.intro}><p>{LEAD}</p><p>{LATELY}</p></div>
            <section ref={jobs}><h2>Experience</h2><Mentions lines={experienceLines} items={experienceItems} /></section>
            <section>
                <h2>Projects</h2>
                <div className={styles.list} onPointerLeave={() => point(null)}>
                    {featured.map((item, i) => {
                        const isOpen = open === item.key;
                        return (
                            <div key={item.key} id={slug(item.key)} className={styles.project} data-open={isOpen || undefined}>
                                <h3>
                                    <button
                                        aria-expanded={isOpen}
                                        aria-controls={`m2-${i}`}
                                        onClick={(e) => toggle(item.key, e.currentTarget)}
                                        onPointerEnter={(e) => e.pointerType === 'mouse' && point(item.key)}
                                        onFocus={(e) => e.currentTarget.matches(':focus-visible') && point(item.key)}
                                        onBlur={() => point(null)}
                                    >
                                        <ProjectMark name={item.key} />
                                        <span className={styles.name}>{short(item.key)}</span>
                                        <span className={styles.teaser}>{item.summary}</span>
                                    </button>
                                </h3>
                                <div id={`m2-${i}`} className={styles.panel} inert={!isOpen} onPointerEnter={() => setHover(null)}>
                                    <div><div className={styles.entry}>
                                        <Story text={item.story ?? ''} onFocus={setFocus} />
                                        {controls[item.key]}
                                        <p className={styles.made}>
                                            <span>{[item.meta, item.note].filter(Boolean).join(' · ').split(' · ').map((word, n, all) => <React.Fragment key={word}><span className={styles.word}>{word}{n < all.length - 1 && ' ·'}</span> </React.Fragment>)}</span>
                                            {item.link && <a className="link" href={item.link.href} target="_blank" rel="noopener noreferrer">{item.link.label}</a>}
                                        </p>
                                    </div></div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>
            <section ref={school}><h2>Education</h2><Education /></section>
            <section><h2>Currently</h2><Currently /></section>
            <section><h2>Contact</h2><Contact /></section>
            <Foot />
        </main>
    );
}
