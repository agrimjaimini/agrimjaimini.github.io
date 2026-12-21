import Link from 'next/link';
import { Foot } from './sections';
import styles from './home.module.css';

/** A page that is one list, set where the homepage sets its name and introduction. */
export default function ListPage({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
    return (
        <main>
            <header className={styles.header}>
                <h1>{title}</h1>
                <Link href="/" className={styles.back}><span aria-hidden>←</span> Agrim Jaimini</Link>
            </header>
            <div className={styles.intro}><p>{lead}</p></div>
            <section>{children}</section>
            <Foot />
        </main>
    );
}
