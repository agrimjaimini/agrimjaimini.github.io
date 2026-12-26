import Disclosure from './Disclosure';
import Experience from './Experience';
import PrintStamp from './PrintStamp';
import Projects from './Projects';
import { education } from '@/data/portfolioData';
import { EMAIL } from '@/lib/contact';
import styles from './Resume.module.css';

const LEAD = 'I build machine learning systems and the infrastructure behind them.';
const LATELY = 'Lately, I’ve been interested in reinforcement learning, efficient inference, and AI agents.';

const links = [
    { label: 'GitHub', href: 'https://github.com/agrimjaimini', print: 'github.com/agrimjaimini' },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/agrimjaimini', print: 'linkedin.com/in/agrimjaimini' },
    { label: 'Email', href: `mailto:${EMAIL}`, print: EMAIL },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section data-section={title.toLowerCase()} className={`cell ${styles.section}`}>
            <h2 className={styles.heading}>{title}</h2>
            {children}
        </section>
    );
}

/** What the homepage prints as: a two-page résumé, in rows and bullets. Never on screen. */
export default function Resume() {
    const school = education[0];
    return (
        <div className="frame print-only">
            <header className={`cell ${styles.header}`}>
                <h1 className={styles.name}>Agrim Jaimini</h1>
                <PrintStamp className={styles.stamp} />
            </header>
            <div className={`cell ${styles.intro}`}>
                <p className={styles.lead}>{LEAD}</p>
                <p>{LATELY}</p>
                <nav className={styles.links} aria-label="Elsewhere">
                    {links.map((l) => <a key={l.label} href={l.href} className="link" data-print={l.print}>{l.label}</a>)}
                </nav>
            </div>
            <Section title="Experience"><Experience anchors={false} /></Section>
            <Section title="Projects"><Projects /></Section>
            <Section title="Education">
                <Disclosure
                    items={[{
                        key: school.school,
                        title: school.school,
                        // "BA, Computer Science" → "B.A. Computer Science"
                        sub: school.degree.replace(/^(B)(A|S), /, '$1.$2. '),
                        meta: school.duration.slice(-4),
                        points: school.coursework?.flatMap((g) => g.courses) ?? [],
                        columns: true,
                        note: [school.gpa && `${school.gpa} GPA`, school.duration].filter(Boolean).join(' · '),
                    }]}
                />
            </Section>
        </div>
    );
}
