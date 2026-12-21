import Link from "next/link";
import Frame from "@/components/home/Frame";
import styles from "@/components/home/home.module.css";

export default function NotFound() {
  return (
    <Frame c={0.18}>
      <main>
        <header className={styles.header}><h1>404</h1></header>
        <div className={styles.intro}>
          <p>This page doesn’t exist.</p>
          <p>It’s stuck in the disordered phase.</p>
        </div>
        <section><Link href="/" className="link">Back home</Link></section>
      </main>
    </Frame>
  );
}
