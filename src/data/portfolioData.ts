export interface Education {
    school: string;
    degree: string;
    duration: string;
    gpa?: string;
    /** Grouped by subject, in the order they should read. */
    coursework?: { area: string; courses: string[] }[];
}

export const education: Education[] = [
    {
        school: "Cornell University",
        degree: "BA, Computer Science & Mathematics",
        duration: "Expected May 2028",
        gpa: "4.03",
        coursework: [
            {
                area: "Computer Science",
                courses: [
                    "Data Structures and Object-Oriented Programming (Java)",
                    "Functional Programming and Advanced Data Structure (OCaml)",
                    "Analysis of Algorithms",
                    "Systems Programming",
                    "Computer Architecture",
                    "Database Systems",
                    "Backend Development",
                    "Blockchain Technology",
                ],
            },
            {
                area: "Machine Learning",
                courses: ["Machine Learning", "Principles of Large-Scale Machine Learning"],
            },
            {
                area: "Mathematics",
                courses: ["Discrete Math", "Linear Algebra", "Number Theory", "Probability, Vectors, and Matrices in Computing"],
            },
            {
                area: "Humanities",
                courses: ["Anthropology", "German", "Philosophy"],
            },
        ]
    }
];

export interface Experience {
    company: string;
    title: string;
    duration: string;
    /** What opens under the name on screen: a few plain sentences, in the
        same voice as the line that names it. `points` are the printed résumé's. */
    story?: string;
    points: string[];
    location?: string;
}

export const experience: Experience[] = [
    {
        // Team and work aren’t known yet, so the printed row has no bullets
        company: "Stripe",
        story: "More here once I’ve started.",
        title: "Software Engineer Intern",
        duration: "Incoming 2027",
        location: "San Francisco, CA",
        points: []
    },
    {
        company: "Coinbase",
        story: "I designed and built a GitHub API proxy in Go that gives AI agents and internal tools one high-concurrency way into GitHub. A Redis cache on ETags and conditional requests keeps agent traffic under GitHub’s rate limits, keyed by a hash of each caller’s token so no one is served another’s cache. I worked with the teams moving onto it so the switch took little rework, and gave it Datadog metrics, dashboards, and alerts.",
        title: "Software Engineer Intern",
        duration: "May 2026 – Aug 2026",
        location: "San Francisco, CA",
        points: [
            "Owned the design, implementation, and feedback-driven iteration of a generalized GitHub API proxy in Go, giving AI agents and internal tooling one scalable, high-concurrency internal API to GitHub",
            "Coordinated with consuming teams so their existing systems could roll over to the proxy with minimal rework",
            "Engineered a Redis cache on ETags and conditional requests to keep high-concurrency agent traffic under GitHub’s rate limits, securing it with a keyed hash of each caller’s token in the cache key to block unauthorized cache hits",
            "Added Datadog metrics, dashboards, and error-rate alerting for observability into proxy health and per-agent traffic"
        ]
    },
    {
        company: "Ripple",
        story: "Through the XRPL Builder Residency I built BountyX end to end: payouts on the XRP Ledger for open-source contributions, across more than 100 bounties. FastAPI services on PostgreSQL create bounties, check claims, and settle them, and nothing pays out until the GitHub API confirms the pull request merged. It ran on EC2 in Docker, with CI/CD, tests, and logs that trace every payout.",
        title: "Software Engineer Intern",
        duration: "Jul 2025 – Aug 2025",
        location: "New York City, NY",
        points: [
            "Delivered end-to-end solution for BountyX funding platform built on XRP Ledger through XRPL Builder Residency, enabling secure on-chain payouts for open source contributions and 100+ bounty transactions",
            "Architected REST microservices with FastAPI, PostgreSQL, and xrpl-py for bounty creation, claim validation, and automated settlement; integrated GitHub API to verify merged PRs and prevent fraudulent claims",
            "Deployed on AWS EC2 with Docker, implementing CI/CD pipelines, comprehensive unit tests, and structured logging to ensure payout traceability and audit compliance for enterprise-grade financial operations"
        ]
    },
    {
        company: "Texas Instruments",
        story: "With a team of ML interns I trained a PointNet point-cloud classifier to 93% accuracy over more than ten model versions, with every config and artifact tracked in PostgreSQL. I built the event-driven Lambda pipeline that fed it over a million live data points, and served it as a containerized Flask API on EC2 with versioned releases and latency monitoring.",
        title: "Machine Learning Engineer Intern",
        duration: "May 2025 – Jul 2025",
        location: "Dallas, TX",
        points: [
            "Worked closely with a team of ML interns to train a PointNet point-cloud classifier to 93% accuracy, iterating through 10+ model versions with training configs and model artifact paths tracked in PostgreSQL",
            "Built an event-driven AWS Lambda pipeline that ingested 1M+ live data points for real-time inference",
            "Deployed the classifier as a containerized Flask inference API on EC2, using CI/CD for versioned releases and latency monitoring to track response times in production"
        ]
    },
    {
        company: "Artemis Analytics",
        story: "I built a dashboard for exploring Ethereum wallet networks and following funds across more than a million transactions a day. Isolation Forest flagged suspicious wallets and Louvain community detection grouped related addresses, which cut the manual work in fraud investigations.",
        title: "Software Engineer Intern",
        duration: "Oct 2024 – Jan 2025",
        location: "Remote",
        points: [
            "Built Ethereum transaction dashboard with NetworkX and PyVis processing 1M+ daily transactions for real-time wallet-network exploration, fund-flow visualization, and volume-based filtering to support fraud investigation workflows",
            "Integrated anomaly detection with Isolation Forest and Louvain community detection to identify suspicious wallets and cluster related addresses, improving fraud analysis precision and reducing manual investigation time"
        ]
    }
];

export interface Project {
    title: string;
    /** What opens under the name on screen, in prose; `highlights` are the
        printed résumé's. `{words|term}` ties words to a part of the project's
        figure, and `{{key}}` places a live piece (see `projectSlots`). */
    story?: string;
    /** In highlights, `{words|term}` marks words that light up the part of the
        project's figure named `term` (`plain` in lib/format drops the marks). */
    summary: string;
    description: string;
    tech: string[];
    date?: string;
    github?: string;
    demo?: string;
    highlights?: string[];
}

export const projects: Project[] = [
    {
        title: "Trace-Accel",
        story: "A trace-driven Rust simulator that estimates {prefill|prefill} and {decode|decode} latency from {compute|compute} and {bandwidth|bandwidth} costs, and says which one {bounds the workload|ridge}. At a batch of {{batch}}, {{chip}} decodes at {{rate}} TFLOP/s.",
        summary: "Simulator for transformer inference",
        description: "Trace-driven Rust simulator modeling transformer inference (prefill/decode) on configurable hardware, estimating latency from compute and bandwidth costs to classify workloads as compute- or memory-bound.",
        highlights: [
            "Built a trace-driven Rust simulator modeling transformer inference ({prefill|prefill}/{decode|decode}) on configurable hardware, estimating latency from {compute|compute} and {bandwidth|bandwidth} costs to classify workloads as {compute- or memory-bound|ridge}",
            "Added parameter sweeps, plots, and CI regression tests to compare hardware configurations (compute throughput, memory bandwidth, interconnect) and quantify their impact on end-to-end inference latency"
        ],
        tech: ["Rust", "Python"],
        date: "2026"
    },
    {
        title: "Trellis",
        story: "A runtime that splits {software specs|spec} into {dependency-aware parallel tasks|tasks}, runs each coding agent in its own git worktree, and holds {every merge|main} for {automated review and human approval|review}. Agents learn across tasks from a graph-and-vector memory of past runs, decisions, and review outcomes, kept in SQLite.",
        summary: "Multi-agent orchestration runtime",
        description: "Runtime that splits software specs into dependency-aware parallel tasks, runs workers in git worktrees, and gates merges on automated and human review, with Claude Code and Codex as pluggable backends.",
        highlights: [
            "Built a runtime that splits {software specs|spec} into {dependency-aware parallel tasks|tasks}, runs AI coding agents in isolated git worktrees, and gates {every merge|main} behind {automated code review and human approval|review}",
            "Designed graph + vector memory so agents learn across tasks: past runs, decisions, and review outcomes are embedded and entity-linked in SQLite, then recalled via similarity search and multi-hop graph expansion"
        ],
        tech: ["Python", "TypeScript", "Next.js", "SQLite", "Docker", "MCP"],
        date: "2026"
    },
    {
        title: "Lore",
        story: "A shared research memory that AI agents pay to read, per query, through x402 micropayments, with 80% going to whoever did the research. Each query ranks cached results by {similarity|similarity}, {freshness|freshness}, and {an LLM judge’s grade|quality}, then {serves the best one or researches again|threshold}.",
        summary: "Shared memory market for AI agents",
        description: "Shared research-memory layer where AI agents cache and resell deep-research results, paying per retrieval via x402 machine-to-machine micropayments.",
        highlights: [
            "Built a shared research-memory platform where AI agents cache and resell deep-research results: pgvector {semantic search|similarity} ranks memories by similarity, {freshness decay|freshness}, and {LLM-judge quality|quality} to {serve a hit or trigger re-research|threshold}",
            "Built autonomous agents that pay per query via x402 micropayments and a settlement pipeline paying creators an 80% revenue share; traced the agent loop in Arize with LLM-judge evals for retrieval quality"
        ],
        tech: ["TypeScript", "Next.js", "Postgres (pgvector)", "Vercel AI SDK", "Arize"],
        date: "2026"
    },
    {
        title: "EuclidRL",
        story: "The model is Qwen2.5-Math-1.5B, trained on the recipe from DeepSeek-Prover-V1.5. After supervised fine-tuning, GRPO samples {32 proofs|group} of each theorem and {Lean checks every one|reward}: 1 if it verifies, 0 if not. Each proof is pushed by {how it scored against its group|advantage}, so no critic model is needed. A group that all passes or all fails teaches nothing.",
        summary: "RL theorem prover in Lean 4",
        description: "Cornell Data Science pipeline that fine-tunes Qwen2.5-Math-1.5B on Lean 4 proofs, then trains it with GRPO on binary rewards from the Lean verifier, following DeepSeek-Prover-V1.5.",
        highlights: [
            "Worked in a Cornell Data Science team on an SFT + RL pipeline that teaches Qwen2.5-Math-1.5B to write Lean 4 proofs, following DeepSeek-Prover-V1.5",
            "GRPO samples {32 candidate proofs|group} per theorem, scores each with {a binary reward from the Lean verifier|reward} through LeanDojo, and weights updates by {group-relative advantage|advantage} with a KL penalty, so no critic model is needed"
        ],
        tech: ["PyTorch", "Hugging Face TRL", "Lean 4", "LeanDojo"],
        date: "Dec 2025",
        github: "https://github.com/CornellDataScience/EuclidRL"
    },
    {
        title: "DPO Alignment Stack",
        story: "SFT and DPO trainers in PyTorch that preference-tune Mistral 7B on Anthropic’s HH data, with bfloat16 and gradient checkpointing for memory-efficient runs on an A100. The {DPO loss|loss} pushes hardest on the pairs the model gets wrong, and the evals track preference accuracy, {reward margin|margin}, and perplexity.",
        summary: "Preference-tuning Mistral 7B (DPO)",
        description: "Built Direct Preference Optimization training stack on Anthropic HH preferences with SFT pretraining and DPO fine-tuning loops using custom PyTorch trainers. Added mixed-precision/bfloat16, gradient checkpointing, and tokenizer/model consistency guards for stable, memory-efficient Mistral 7B runs. Delivered Colab-ready configs with CLI overrides plus evaluation for preference accuracy, reward margin, perplexity, and qualitative generations in a YAML-driven A100 workflow.",
        highlights: [
            "Engineered preprocessing for prompt/chosen/rejected triples with preference dataloaders and {DPO loss computation|loss}",
            "Custom SFT + DPO PyTorch trainers with bfloat16, gradient checkpointing, and tokenizer/model consistency checks",
            "Colab-friendly configs and evaluation suite covering preference accuracy, {reward margin|margin}, perplexity, and sample generations"
        ],
        tech: ["PyTorch", "Hugging Face Transformers", "DPO", "Google Colab"],
        date: "Aug 2025",
        github: "https://github.com/agrimjaimini/dpo"
    },
    {
        title: "Cortex",
        summary: "Semantic knowledge workspace",
        description: "Semantic knowledge workspace with embedding search across 1k+ docs using sentence-transformers and k-means clustering. React + Express stack surfaces clustered topics and relevance; tuned via silhouette scores to reach 95% relevance.",
        highlights: [
            "Semantic search across 1k+ documents with sentence-transformers embeddings and k-means clustering (95% relevance)",
            "React + Express full stack with embedding-powered retrieval and topic grouping",
            "Iterated clustering via silhouette score tuning to accelerate knowledge discovery"
        ],
        tech: ["Python", "React", "Node.js", "MongoDB", "sentence-transformers"],
        date: "Jul 2025",
        github: "https://github.com/agrimjaimini/cortex"
    },
    {
        title: "OCaml-Git",
        story: "A Git-style version control system in OCaml, with staging, branching, and remote push and pull. Storage is content-addressed: {blobs|blobs}, {trees|trees}, and {commits|commits} are filed under the digest of their contents for O(1) lookups. Built test-first with OUnit.",
        summary: "Git-style version control in OCaml",
        description: "OCaml-built Git-style VCS with staging, branching, and remote push/pull. Content-addressable storage with digest hashing for O(1) lookups; hardened via TDD with OUnit.",
        highlights: [
            "Built OCaml Git-like VCS with staging, branching, and remote push/pull support",
            "Implemented content-addressable storage with digest hashing for O(1) lookups of {blobs|blobs}, {trees|trees}, and {commits|commits}",
            "Practiced TDD with OUnit and Agile workflows for reliability"
        ],
        tech: ["OCaml", "OUnit", "Unix"],
        date: "May 2025",
        github: "https://github.com/agrimjaimini/ocamlgit"
    },
    {
        title: "NBA Magic 8 Ball",
        summary: "Semantic search over NBA players",
        description: "NLP semantic search for NBA players powered by fine-tuned sentence-transformers on scraped social data. Flask API serves cosine-similarity results; React UI delivers real-time answers.",
        highlights: [
            "Fine-tuned HuggingFace sentence transformers on scraped NBA social data for semantic player search",
            "Served cosine-similarity results through Flask API backed by aggregated comment embeddings",
            "React frontend delivering real-time query responses with intuitive UX"
        ],
        tech: ["Python", "Flask", "React", "sentence-transformers"],
        date: "Mar 2025",
        github: "https://github.com/agrimjaimini/nba-magic-8ball"
    },
    {
        title: "WikiRacer",
        summary: "A* search across Wikipedia links",
        description: "A* solver that finds the shortest hyperlink path between Wikipedia pages. Streams live pages via Wikipedia API and applies heuristics to prioritize relevant links for faster traversal.",
        highlights: [
            "Solved WikiRacer shortest-path between Wikipedia pages using A* search",
            "Parsed live content via Wikipedia API with heuristics to prioritize relevant links",
            "Optimized traversal speed and accuracy with informed path scoring"
        ],
        tech: ["Python", "BeautifulSoup", "Wikipedia API"],
        date: "Feb 2024",
        github: "https://github.com/agrimjaimini/WikiRacer"
    }
];

/** A book, show, podcast, song, or person a Now item names. */
export interface NowWork {
    title: string;
    by?: string;
    href?: string;
    /** A song: set in quotes rather than italics. */
    song?: boolean;
}

export interface NowItem {
    /** The verb that leads the item, e.g. "Listening to" */
    label: string;
    /** One or two works, joined with "and". */
    works: NowWork[];
    /** Plain words after the works, outside the links and the italics. */
    after?: string;
}

/** The "Now" section. Edit freely, and bump `updated` when you do. */
export const now: { updated: string; items: NowItem[] } = {
    updated: "Oct 2026",
    items: [
        { label: "Reading", works: [{ title: "Dune", by: "Frank Herbert", href: "https://en.wikipedia.org/wiki/Dune_(novel)" }] },
        { label: "Watching", works: [{ title: "Slow Horses", href: "https://en.wikipedia.org/wiki/Slow_Horses_(TV_series)" }] },
        {
            label: "Listening to",
            works: [
                { title: "For All the Dogs", by: "Drake", href: "https://en.wikipedia.org/wiki/For_All_the_Dogs" },
                { title: "The Deep 3", href: "https://podcasts.apple.com/us/podcast/the-deep-3-podcast/id1657940794" },
            ],
        },
        {
            label: "Rewatching",
            works: [{ title: "Luka Dončić", href: "https://www.youtube.com/watch?v=fqSTGIgHabI" }],
            after: "make it look easy",
        },
    ],
};

/**
 * The screen version of Experience and Projects: a few sentences, each set on
 * its own line. `[Name]` (or `[Name|label]`) marks a name that opens its entry
 * above directly under its sentence; unmarked names are plain text. The
 * printed résumé still uses the full lists.
 */
export const experienceLines = [
    "I’m joining [Stripe] in 2027.",
    "In 2026 I was at [Coinbase], building a GitHub API proxy for CI systems and AI agents.",
    "In 2025 I built on-chain bounty payouts at [Ripple] and trained a point-cloud classifier at [Texas Instruments].",
    "Before that, I traced fraud on Ethereum at [Artemis Analytics].",
];

export const educationLines = [
    "Class of 2028 at [Cornell University|Cornell], taking coursework from machine learning to philosophy.",
];

export const projectLines = [
    "Lately I’ve been building [Trellis], a runtime for parallel coding agents, and [Lore], a memory market that AI agents pay to read.",
    "[Trace-Accel] simulates transformer inference on configurable hardware.",
    "In 2025 I worked on [EuclidRL] with Cornell Data Science, training a small model to prove theorems in Lean.",
    "Earlier, I preference-tuned Mistral 7B with [DPO Alignment Stack|DPO] and wrote a Git clone in [OCaml-Git|OCaml].",
];
