import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import styles from './home.module.css';

/** A page that is one list, set in the homepage's column. */
export default function ListPage({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
    return (
        <main className={styles.page}>
            <header>
                <div className={styles.title}>
                    <h1>{title}</h1>
                    <Link href="/"><span aria-hidden>←</span> Agrim Jaimini</Link>
                </div>
                <p>{lead}</p>
            </header>
            <section>{children}</section>
            <footer><ThemeToggle /></footer>
        </main>
    );
}
