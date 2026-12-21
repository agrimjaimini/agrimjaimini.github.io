"use client";
import React from 'react';
import Link from 'next/link';
import CopyEmail from '@/components/CopyEmail';
import Mentions from '@/components/Mentions';
import ThemeToggle from '@/components/ThemeToggle';
import { projectItems } from '@/components/Projects';
import { education, educationLines, now } from '@/data/portfolioData';
import { EMAIL } from '@/lib/contact';
import styles from './sections.module.css';

export const LEAD = 'I build machine learning systems and the infrastructure behind them.';
export const LATELY = 'Lately, I’ve been interested in reinforcement learning, efficient inference, and AI agents.';

const order = ['Trellis', 'Lore', 'Trace-Accel', 'EuclidRL', 'DPO Alignment Stack', 'OCaml-Git'];
export const featured = order.map((key) => projectItems.find((item) => item.key === key)!);
export const short = (key: string) => (key === 'DPO Alignment Stack' ? 'DPO' : key);
/** A project's address on the homepage: agrimjaimini.com/#trellis opens Trellis. */
export const slug = (key: string) => short(key).toLowerCase();

export function Education() {
    const school = education[0];
    return (
        <Mentions
            lines={educationLines}
            items={[{
                key: school.school,
                id: 'education-cornell',
                sub: 'B.A. Computer Science & Mathematics',
                meta: 'May 2028',
                note: `${school.gpa} GPA`,
                points: [],
                story: 'I’ve learned a lot at Cornell, from number theory to philosophy. My favorite class so far is CS 4850. One of the lectures inspired the Ising model on this page.',
            }]}
        />
    );
}

export function Currently() {
    return (
        <p>
            {now.items.map((item, i) => (
                <React.Fragment key={item.label}>
                    {i > 0 && (i === now.items.length - 1 ? ', and ' : ', ')}
                    {i ? item.label.toLowerCase() : item.label}{' '}
                    <a className="link" href={item.works[0].href} target="_blank" rel="noopener noreferrer">{item.works[0].title}</a>
                    {item.after && ` ${item.after}`}
                </React.Fragment>
            ))}
            . Articles I’ve liked go on my <Link className="link" href="/reading">reading list</Link>.
        </p>
    );
}

export function Contact() {
    return (
        <nav className={styles.contact} aria-label="Contact links">
            <CopyEmail email={EMAIL} />
            <a className="link" href="https://github.com/agrimjaimini" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a className="link" href="https://linkedin.com/in/agrimjaimini" target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a className="link" href="https://t.me/agrimjaimini" target="_blank" rel="noopener noreferrer">Telegram</a>
            <a className="link" href="https://cal.com/agrim-jaimini" target="_blank" rel="noopener noreferrer">Book a call</a>
        </nav>
    );
}

export function Foot() {
    return <footer className={styles.foot}><ThemeToggle /><a href="#">Back to top ↑</a></footer>;
}
