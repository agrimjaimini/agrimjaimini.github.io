import Link from "next/link";
import IsingField from "@/components/IsingField";
import styles from "@/components/home/home.module.css";

export default function NotFound() {
  return (
    <main className={styles.page}>
      <header>
        <h1>404</h1>
        <p><span className={styles.lead}>This page doesn’t exist.</span> It’s stuck in the disordered phase.</p>
      </header>
      {/* Hot enough that the dots never settle */}
      <div className={styles.field}><IsingField fixedC={0.18} caption={false} /></div>
      <section><Link href="/" className="link">Back home</Link></section>
    </main>
  );
}
