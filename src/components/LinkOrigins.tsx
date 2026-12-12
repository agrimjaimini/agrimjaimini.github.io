'use client';
import { useEffect } from 'react';

export default function LinkOrigins() {
    useEffect(() => {
        const setOrigin = (event: PointerEvent) => {
            if (!(event.target instanceof Element)) return;
            const link = event.target.closest<HTMLElement>('.link, [role="button"]');
            if (!link || (event.relatedTarget instanceof Node && link.contains(event.relatedTarget))) return;
            const rect = (link.querySelector('[data-underline]') ?? link).getBoundingClientRect();
            const origin = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
            link.style.setProperty('--origin', `${100 * origin}%`);
        };
        document.addEventListener('pointerover', setOrigin);
        return () => document.removeEventListener('pointerover', setOrigin);
    }, []);
    return null;
}
