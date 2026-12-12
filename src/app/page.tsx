import React from "react";
import Link from "next/link";
import Experience, { experienceItems } from "@/components/Experience";
import Projects, { projectItems, projectSlots } from "@/components/Projects";
import PostList from "@/components/PostList";
import IsingField from "@/components/IsingField";
import ThemeToggle from "@/components/ThemeToggle";
import Disclosure from "@/components/Disclosure";
import Mentions from "@/components/Mentions";
import PrintLink from "@/components/PrintLink";
import PrintStamp from "@/components/PrintStamp";
import LocalTime from "@/components/LocalTime";
import CopyEmail from "@/components/CopyEmail";
import { EMAIL } from "@/lib/contact";
import { education, educationLines, experienceLines, now, projectLines } from "@/data/portfolioData";
import { getAllPosts } from "@/lib/writing";
import styles from "./page.module.css";

// `print` is what the printed résumé shows after each link
const links = [
  { label: "GitHub", href: "https://github.com/agrimjaimini", print: "github.com/agrimjaimini" },
  { label: "LinkedIn", href: "https://linkedin.com/in/agrimjaimini", print: "linkedin.com/in/agrimjaimini" },
  { label: "Email", href: `mailto:${EMAIL}`, print: EMAIL },
];

const hrefOf = (label: string) => links.find((l) => l.label === label)?.href;

// Structured data so search results can show who this is
const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Agrim Jaimini",
  url: "https://agrimjaimini.com",
  description: "Builds machine learning systems and the infrastructure behind them. CS & Math at Cornell.",
  affiliation: { "@type": "CollegeOrUniversity", name: "Cornell University" },
  sameAs: links.filter((l) => l.href.startsWith("http")).map((l) => l.href),
};

const SHOW_WRITING = false;

const delay = (i: number) => ({ "--i": i }) as React.CSSProperties;

function Section({
  title,
  index,
  list,
  screenOnly,
  meta,
  children,
}: {
  title: string;
  index: number;
  /** A date set at the heading's right edge, like a list row's meta. */
  meta?: string;
  list?: boolean;
  /** Leave this section out of the printed résumé. */
  screenOnly?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      data-section={title.toLowerCase()}
      className={`cell ${styles.section} ${list ? styles.listSection : ""} ${screenOnly ? "screen-only" : ""} enter`}
      style={delay(index + 2)}
    >
      <h2 className={styles.heading}>
        {title}
        {meta && <span className="mono">{meta}</span>}
      </h2>
      {children}
    </section>
  );
}

export default function Home() {
  const posts = getAllPosts().slice(0, 5);
  const school = education[0];
  // "BA, Computer Science & Mathematics" → "B.A. Computer Science & Mathematics"
  const degree = school.degree.replace(/^(B)(A|S), /, "$1.$2. ");

  return (
    <main className="frame">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }}
      />

      <header className={`cell ${styles.header} enter`}>
        <h1 className={styles.name}>Agrim Jaimini</h1>
        <LocalTime />
        <PrintStamp className={styles.stamp} />
      </header>

      <div id="intro" className={`cell ${styles.intro} enter`} style={delay(1)}>
        <p className={styles.lead}>I build machine learning systems and the infrastructure behind them.</p>
        <p>
          I study computer science and mathematics at Cornell. Previously at{" "}
          <a className="link" href="#experience-coinbase">Coinbase</a>. Joining{" "}
          <a className="link" href="#experience-stripe">Stripe</a> and{" "}
          <a className="link" href="#experience-ramp">Ramp</a> in 2027.
        </p>
        <nav className={styles.links} aria-label="Elsewhere">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              className="link"
              data-print={l.print}
              {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {l.label}
            </a>
          ))}
        </nav>
      </div>

      {/* The figure sits in the text column, after the introduction */}
      <div className={`cell screen-only ${styles.visual} enter`} style={delay(2)}>
        <IsingField
          signatureId="field-signature"
          nucleate
          range={[0.36, 0.45]}
          caption={"From CS\u00a04850, one of my favorite classes."}
        />
      </div>

      {/* On screen these two are a few short sentences whose names open their entries; the printed
          résumé keeps the rows and their bullets */}
      <Section title="Experience" index={1}>
        <div className="screen-only">
          <Mentions lines={experienceLines} items={experienceItems} />
        </div>
        <div className="print-only">
          <Experience anchors={false} />
        </div>
      </Section>

      <Section title="Projects" index={2} list>
        <div className="screen-only">
          <Mentions lines={projectLines} items={projectItems} slots={projectSlots} />
        </div>
        <div className="print-only">
          <Projects />
        </div>
      </Section>

      <Section title="Education" index={3}>
        <div className="screen-only">
          <Mentions
            lines={educationLines}
            items={[
              {
                key: school.school,
                id: "education-cornell",
                sub: degree,
                meta: school.duration.replace("Expected ", ""),
                points: [],
                groups: school.coursework?.map((g) => ({ label: g.area, points: g.courses })),
                columns: true,
                note: school.gpa && `${school.gpa} GPA`,
              },
            ]}
          />
        </div>
        <div className="print-only">
          <Disclosure
            items={[
              {
                key: school.school,
                title: school.school,
                sub: degree,
                meta: school.duration.replace("Expected ", "").slice(-4),
                points: school.coursework?.flatMap((g) => g.courses) ?? [],
                columns: true,
                note: [school.gpa && `${school.gpa} GPA`, school.duration].filter(Boolean).join(" · "),
              },
            ]}
          />
        </div>
      </Section>

      {/* Hidden until there's more than one post; flip to bring the list back */}
      {SHOW_WRITING && posts.length > 0 && (
        <Section title="Writing" index={4} list screenOnly>
          <PostList posts={posts} />
        </Section>
      )}

      <Section title="Currently" index={SHOW_WRITING ? 5 : 4} screenOnly meta={now.updated}>
        <p>
          {now.items.map((item, i) => (
            <React.Fragment key={i}>
              {i > 0 && (i === now.items.length - 1 ? ", and " : ", ")}
              {i > 0 ? item.label.toLowerCase() : item.label}{" "}
              {item.works.map((work, j) => {
                const title = work.song ? `“${work.title}”` : work.title;
                return (
                  <React.Fragment key={work.title}>
                    {j > 0 && " and "}
                    {work.href ? (
                      <a
                        href={work.href}
                        className="link"
                        target="_blank"
                        rel="noopener noreferrer"
                        title={work.by ? `${work.title}, ${work.by}` : undefined}
                      >
                        {title}
                      </a>
                    ) : (
                      <span className={styles.nowTitle}>{title}</span>
                    )}
                  </React.Fragment>
                );
              })}
              {item.after && ` ${item.after}`}
            </React.Fragment>
          ))}
          . Articles I’ve liked go on my{" "}
          <Link href="/reading" className="link">reading list</Link>.
        </p>
      </Section>

      <Section title="Contact" index={6} screenOnly>
        <nav className={styles.social} aria-label="Contact links">
          <CopyEmail email={EMAIL} />
          <a href={hrefOf("GitHub")} className="link" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href={hrefOf("LinkedIn")} className="link" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="https://t.me/agrimjaimini" className="link" target="_blank" rel="noopener noreferrer">Telegram</a>
          <a href="https://cal.com/agrim-jaimini" className="link" target="_blank" rel="noopener noreferrer">Book a call</a>
          <PrintLink className="link" />
        </nav>
      </Section>

      <footer className={`cell screen-only ${styles.footer}`}>
        <canvas id="field-signature" className={styles.signature} aria-hidden />
        <span className={styles.footerLinks}>
          <ThemeToggle className={styles.footerLink} />
          <a href="#" className={styles.footerLink}>
            Back to top <span className={styles.upArrow}>↑</span>
          </a>
        </span>
      </footer>
    </main>
  );
}
