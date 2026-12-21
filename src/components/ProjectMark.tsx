import styles from './Mentions.module.css';

type Mark = [path: string, dots: [number, number][]];

const marks: Record<string, Mark> = {
    Trellis: ['M3 12L12 4H20L29 12L20 20H12Z M3 12H29',
        [[3,12],[12,4],[16,12],[20,20],[29,12]]],
    Lore: ['M5 7L16 2L27 7V17L16 22L5 17Z M5 7L16 12L27 7 M16 12V22 M5 17L16 12',
        [[5,7],[27,7],[16,12],[16,22]]],
    'Trace-Accel': ['M3 21L16 4H30 M3 21L22 11H30 M3 21H30',
        [[16,4],[22,11],[3,21]]],
    EuclidRL: ['M16 21V13H8V4 M16 13H24V4 M3 4H13 M19 4H29',
        [[3,4],[13,4],[19,4],[29,4],[8,13],[24,13],[16,21]]],
    'DPO Alignment Stack': ['M1 20C7 20 6 4 11 4S15 20 26 20 M6 20C17 20 16 8 21 8S25 20 31 20',
        [[11,4],[21,8]]],
    'OCaml-Git': ['M3 17H29 M3 17C10 17 7 6 14 6H19C26 6 22 17 29 17',
        [[3,17],[14,6],[19,6],[16,17],[29,17]]],
};

export default function ProjectMark({ name }: { name: string }) {
    const mark = marks[name];
    if (!mark) return <span />;
    const [path, dots] = mark;
    return (
        <svg viewBox="0 0 32 24" width="28" height="21" className={styles.mark} data-mark
            fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round" aria-hidden>
            <path d={path} opacity=".65" />
            {dots.map(([x, y]) => (
                <circle key={x + '-' + y} cx={x} cy={y} r="1.85" fill="currentColor" stroke="none" />
            ))}
            <path d={path} pathLength="1" />
        </svg>
    );
}
