'use client';
import { useState, useSyncExternalStore } from 'react';
import { cityAt } from '@/lib/location';
import styles from './LocalTime.module.css';

const minute = () => Math.floor(Date.now() / 60000);
const serverTime = () => null;

function subscribe(update: () => void) {
    let timer: number;
    const refresh = () => {
        clearTimeout(timer);
        update();
        timer = window.setTimeout(refresh, 60000 - Date.now() % 60000);
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
        clearTimeout(timer);
        document.removeEventListener('visibilitychange', refresh);
    };
}

export default function LocalTime() {
    const now = useSyncExternalStore(subscribe, minute, serverTime);
    const [open, setOpen] = useState(false);
    const [hover, setHover] = useState(false);
    const active = open || hover;
    const close = () => { setOpen(false); setHover(false); };
    const date = (now ?? 0) * 60000;
    const city = cityAt(date);
    const time = new Intl.DateTimeFormat('en-US', {
        timeZone: city.zone, hour: 'numeric', minute: '2-digit', hour12: true, timeZoneName: 'short',
    }).format(date);
    const [hour, minutes] = time.split(':').map(part => parseInt(part, 10));

    return (
        <button type="button" className={`screen-only ${styles.clock}`}
            aria-label={now === null ? 'Local time' : `${city.label}, ${time}`}
            aria-expanded={active}
            onPointerEnter={e => e.pointerType === 'mouse' && setHover(true)}
            onPointerLeave={() => setHover(false)}
            onFocus={e => e.currentTarget.matches(':focus-visible') && setHover(true)}
            onClick={() => open ? close() : setOpen(true)}
            onBlur={close}
            onKeyDown={e => e.key === 'Escape' && close()}>
            {now !== null && (
                <span className={styles.labels} aria-hidden>
                    <span>{city.label}</span>
                    <span className={styles.time}>{time}</span>
                </span>
            )}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden>
                <circle cx="8" cy="8" r="7" />
                {now !== null && <>
                    <path d="M8 8V4.5" strokeWidth="1.35" transform={`rotate(${hour * 30 + minutes / 2} 8 8)`} />
                    <path d="M8 8V2.7" transform={`rotate(${minutes * 6} 8 8)`} />
                </>}
            </svg>
        </button>
    );
}
