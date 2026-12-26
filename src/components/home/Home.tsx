"use client";
import Link from 'next/link';
import IsingField from '@/components/IsingField';
import Lattice from '@/components/Lattice';
import LocalTime from '@/components/LocalTime';
import ProjectMark from '@/components/ProjectMark';
import ThemeToggle from '@/components/ThemeToggle';
import { education, experience, now } from '@/data/portfolioData';
import { EMAIL } from '@/lib/contact';
import About from './About';
import { featured, short } from './featured';
import Fold from './Fold';
import styles from './home.module.css';

const contact = [
    ['Email', EMAIL, `mailto:${EMAIL}`],
    ['GitHub', 'agrimjaimini', 'https://github.com/agrimjaimini'],
    ['LinkedIn', 'agrimjaimini', 'https://linkedin.com/in/agrimjaimini'],
];

/** The homepage on screen: one column in one font, ink and one gray, with the Ising model
    under the name. On paper, Resume takes its place. */
export default function Home() {
    return (
        <main className="screen-only">
            <div className={styles.page}>
                <header>
                    <h1>Agrim Jaimini</h1>
                    <p><span className={styles.lead}>I study computer science and math at Cornell, and I like learning how things work by building them.</span> Lately that’s been AI agents, reinforcement learning, and efficient inference.</p>
                </header>

                <div className={styles.field}>
                    <IsingField nucleate range={[0.36, 0.45]} caption={false} />
                    <About />
                </div>

                <section>
                    <h2>Experience</h2>
                    <ul>
                        {experience.map((job) => (
                            <li key={job.company} className={styles.row}>
                                <span>{job.company}</span>
                                <div>
                                    <p>{job.duration.startsWith('Incoming') && 'Incoming '}{job.title}, <span className={styles.city}>{job.location?.split(',')[0]}</span></p>
                                    {job.story && <p className={styles.did}>{job.story}</p>}
                                </div>
                                <span>{job.duration.slice(-4)}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section>
                    <h2>Education</h2>
                    <ul>
                        <li className={styles.row}>
                            <span>Cornell</span>
                            <div>
                                <p>BA in Computer Science and Mathematics, {education[0].gpa} GPA</p>
                                <p className={styles.did}>Systems programming, databases, algorithms, and large-scale machine learning.</p>
                            </div>
                            <span>{education[0].duration.slice(-4)}</span>
                        </li>
                    </ul>
                </section>

                <section>
                    <h2>Projects</h2>
                    <ul>
                        {featured.map((item, i) => (
                            <Fold key={item.key} item={item} start={i === 0} row={styles.row} body={styles.body}>
                                <span className={styles.name}><ProjectMark name={item.key} />{short(item.key)}</span>
                                <span>{item.summary}</span>
                            </Fold>
                        ))}
                    </ul>
                </section>

                <section>
                    <h2>Lately</h2>
                    <ul className={styles.facts}>
                        {now.items.map(({ label, works: [work], after }) => (
                            <li key={label} className={styles.row}>
                                <span>{label}</span>
                                <span><a href={work.href} target="_blank" rel="noopener noreferrer">{work.title}</a>{work.by && ` by ${work.by}`}{after && ` ${after}`}</span>
                            </li>
                        ))}
                        <li className={styles.row}>
                            <span>Rereading</span>
                            <span><Link href="/reading">A few favorite articles</Link></span>
                        </li>
                    </ul>
                </section>

                <section>
                    <h2>Contact</h2>
                    <ul className={styles.facts}>
                        {contact.map(([label, text, href]) => (
                            <li key={label} className={styles.row}>
                                <span>{label}</span>
                                <span><a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">{text}</a></span>
                            </li>
                        ))}
                    </ul>
                </section>

                <footer>
                    <Lattice seed="footer" cols={69} rows={1} gap={10} radius={1.4} settle className={styles.rule} />
                    <div className={styles.foot}><ThemeToggle /><LocalTime /></div>
                </footer>
            </div>
        </main>
    );
}
