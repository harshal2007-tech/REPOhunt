/**
 * RepoHunt category catalogue.
 *
 * Every subcategory carries one or more GitHub search queries. The collector adds
 * shared qualifiers (fork:false, archived:false, minimum stars, recent activity)
 * at run time, so dates are never hard-coded here.
 *
 * `summary` and `whenToUse` are educational text about the *category*, never
 * claims about a specific repository.
 */

export type CategoryGroup =
  | "Development"
  | "Infrastructure"
  | "AI Development"
  | "Developer Utilities"
  | "Open Source";

export const CATEGORY_GROUPS: CategoryGroup[] = [
  "Development",
  "Infrastructure",
  "AI Development",
  "Developer Utilities",
  "Open Source",
];

export interface Subcategory {
  slug: string;
  name: string;
  queries: string[];
}

export interface Category {
  slug: string;
  name: string;
  group: CategoryGroup;
  icon: string;
  accent: string;
  summary: string;
  whenToUse: string;
  /** Minimum stars for collection; niche categories use a lower bar. */
  minStars?: number;
  subcategories: Subcategory[];
}

const sub = (slug: string, name: string, ...queries: string[]): Subcategory => ({ slug, name, queries });

export const CATEGORIES: Category[] = [
  // ───────────────────────── Development
  {
    slug: "frontend",
    name: "Frontend",
    group: "Development",
    icon: "layout",
    accent: "#0ea5e9",
    summary: "Frameworks and libraries for building the part of a website or app that people see and click.",
    whenToUse: "Use these when you are building user interfaces: pages, forms, dashboards or interactive web apps.",
    subcategories: [
      sub("react", "React", "topic:react"),
      sub("nextjs", "Next.js", "topic:nextjs"),
      sub("vue", "Vue", "topic:vue", "topic:vuejs"),
      sub("angular", "Angular", "topic:angular"),
      sub("svelte", "Svelte", "topic:svelte", "topic:sveltekit"),
      sub("css-frameworks", "CSS frameworks", "topic:css-framework", "topic:tailwindcss"),
      sub("component-libraries", "Component libraries", "topic:component-library"),
      sub("animation", "Animation libraries", "topic:animation-library", "topic:animation language:TypeScript"),
    ],
  },
  {
    slug: "backend",
    name: "Backend",
    group: "Development",
    icon: "server",
    accent: "#22c55e",
    summary: "Frameworks for the server side: handling requests, business logic, APIs and talking to databases.",
    whenToUse: "Use these when your app needs a server, an API, user data storage or work that must not run in the browser.",
    subcategories: [
      sub("nodejs", "Node.js", "topic:nodejs-framework", "topic:nodejs topic:framework"),
      sub("express", "Express", "topic:express", "topic:expressjs"),
      sub("fastapi", "FastAPI", "topic:fastapi"),
      sub("django", "Django", "topic:django"),
      sub("spring-boot", "Spring Boot", "topic:spring-boot"),
      sub("go", "Go frameworks", "topic:go-framework", "topic:web-framework language:Go"),
      sub("rust", "Rust frameworks", "topic:web-framework language:Rust"),
      sub("general", "General backend", "topic:backend"),
    ],
  },
  {
    slug: "full-stack",
    name: "Full Stack",
    group: "Development",
    icon: "layers",
    accent: "#14b8a6",
    summary: "Projects and frameworks that cover both the frontend and the backend in one place.",
    whenToUse: "Use these when you want one toolkit for an entire web app, which is handy for hackathons and solo projects.",
    subcategories: [
      sub("frameworks", "Full-stack frameworks", "topic:fullstack-framework", "topic:full-stack-framework"),
      sub("mern", "MERN stack", "topic:mern", "topic:mern-stack"),
      sub("t3", "T3 stack", "topic:t3-stack", "topic:create-t3-app"),
      sub("general", "Full-stack projects", "topic:fullstack", "topic:full-stack"),
    ],
  },
  {
    slug: "mobile",
    name: "Mobile Development",
    group: "Development",
    icon: "smartphone",
    accent: "#f97316",
    summary: "Tools for building apps that run on Android and iOS phones and tablets.",
    whenToUse: "Use these when you want to ship an app to the App Store or Google Play, or share code across phones.",
    subcategories: [
      sub("react-native", "React Native", "topic:react-native"),
      sub("expo", "Expo", "topic:expo"),
      sub("flutter", "Flutter", "topic:flutter"),
      sub("android", "Android", "topic:android language:Kotlin"),
      sub("ios", "iOS", "topic:ios language:Swift"),
    ],
  },
  {
    slug: "desktop",
    name: "Desktop Development",
    group: "Development",
    icon: "monitor",
    accent: "#c084fc",
    summary: "Tools for building apps that run on Windows, macOS and Linux computers.",
    whenToUse: "Use these when your project should be an installable desktop application rather than a website.",
    subcategories: [
      sub("electron", "Electron", "topic:electron"),
      sub("tauri", "Tauri", "topic:tauri"),
      sub("wails", "Wails", "topic:wails"),
      sub("general", "Desktop apps", "topic:desktop-app"),
    ],
  },
  {
    slug: "ui-components",
    name: "UI Components & Libraries",
    group: "Development",
    icon: "component",
    accent: "#ec4899",
    summary: "Ready-made buttons, menus, dialogs, icons and design systems you can drop into your interface.",
    whenToUse: "Use these to save time and keep your UI consistent instead of designing every element from scratch.",
    subcategories: [
      sub("react-components", "React components", "topic:react-components", "topic:ui-components"),
      sub("tailwind", "Tailwind components", "topic:tailwind-components", "topic:tailwindcss-components"),
      sub("design-systems", "Design systems", "topic:design-system"),
      sub("icons", "Icon sets", "topic:icons topic:svg"),
    ],
  },
  {
    slug: "website-templates",
    name: "Website Templates",
    group: "Development",
    icon: "layout-template",
    accent: "#a855f7",
    minStars: 30,
    summary: "Complete, editable website designs such as landing pages, portfolios and blogs.",
    whenToUse: "Use these when you need a good-looking site quickly and prefer to customise rather than start blank.",
    subcategories: [
      sub("landing-pages", "Landing pages", "topic:landing-page"),
      sub("portfolios", "Portfolios", "topic:portfolio-template", "topic:portfolio-website"),
      sub("blogs", "Blog templates", "topic:blog-template"),
      sub("general", "Website templates", "topic:website-template", "topic:nextjs-template"),
    ],
  },

  // ───────────────────────── Infrastructure
  {
    slug: "database",
    name: "Database",
    group: "Infrastructure",
    icon: "database",
    accent: "#3b82f6",
    summary: "Databases store your app's data. This includes the databases themselves plus tools and ORMs to use them.",
    whenToUse: "Use these whenever your app must remember information: users, posts, orders, settings or embeddings.",
    subcategories: [
      sub("postgresql", "PostgreSQL", "topic:postgresql"),
      sub("mongodb", "MongoDB", "topic:mongodb"),
      sub("mysql", "MySQL", "topic:mysql"),
      sub("redis", "Redis", "topic:redis"),
      sub("sqlite", "SQLite", "topic:sqlite"),
      sub("vector", "Vector databases", "topic:vector-database"),
      sub("orm", "ORMs & query builders", "topic:orm"),
    ],
  },
  {
    slug: "authentication",
    name: "Authentication",
    group: "Infrastructure",
    icon: "key-round",
    accent: "#eab308",
    summary: "Tools that let people sign in safely: login libraries, OAuth, single sign-on and passkeys.",
    whenToUse: "Use these instead of writing your own login system, because hand-made authentication is easy to get wrong.",
    subcategories: [
      sub("libraries", "Auth libraries", "topic:authentication", "topic:auth"),
      sub("oauth", "OAuth & OpenID Connect", "topic:oauth2", "topic:oidc"),
      sub("identity", "Identity providers & SSO", "topic:identity-provider", "topic:sso"),
      sub("passkeys", "Passkeys & WebAuthn", "topic:passkeys", "topic:webauthn"),
    ],
  },
  {
    slug: "api-tools",
    name: "API Tools",
    group: "Infrastructure",
    icon: "plug",
    accent: "#06b6d4",
    summary: "Tools for building, calling, documenting and testing APIs, which are how programs talk to each other.",
    whenToUse: "Use these when you consume third-party APIs or expose your own API to a frontend or other services.",
    subcategories: [
      sub("clients", "HTTP & API clients", "topic:http-client", "topic:api-client"),
      sub("graphql", "GraphQL", "topic:graphql"),
      sub("openapi", "OpenAPI & API docs", "topic:openapi"),
      sub("gateways", "API gateways", "topic:api-gateway"),
      sub("mocking", "API mocking", "topic:mock-server", "topic:api-mocking"),
    ],
  },
  {
    slug: "deployment",
    name: "Deployment",
    group: "Infrastructure",
    icon: "rocket",
    accent: "#ef4444",
    summary: "Tools that put your app on the internet: self-hosted platforms, serverless frameworks and deploy automation.",
    whenToUse: "Use these when your project works locally and you want other people to be able to use it online.",
    subcategories: [
      sub("paas", "Self-hosted platforms (PaaS)", "topic:paas", "topic:self-hosted topic:deployment"),
      sub("serverless", "Serverless", "topic:serverless"),
      sub("automation", "Deployment automation", "topic:deployment", "topic:deployment-automation"),
    ],
  },
  {
    slug: "devops",
    name: "DevOps",
    group: "Infrastructure",
    icon: "infinity",
    accent: "#8b5cf6",
    summary: "Tools for containers, CI/CD pipelines and infrastructure-as-code that keep software building and running reliably.",
    whenToUse: "Use these when you want automatic builds and tests, reproducible environments or to manage servers with code.",
    subcategories: [
      sub("docker", "Docker & containers", "topic:docker"),
      sub("kubernetes", "Kubernetes", "topic:kubernetes"),
      sub("ci-cd", "CI/CD", "topic:ci-cd", "topic:continuous-integration"),
      sub("iac", "Infrastructure as code", "topic:infrastructure-as-code", "topic:terraform"),
      sub("gitops", "GitOps", "topic:gitops"),
    ],
  },
  {
    slug: "cloud-tools",
    name: "Cloud Tools",
    group: "Infrastructure",
    icon: "cloud",
    accent: "#0284c7",
    summary: "SDKs, CLIs and utilities for working with cloud providers such as AWS, Google Cloud, Azure and Cloudflare.",
    whenToUse: "Use these when your project runs on, or stores data in, a cloud provider.",
    subcategories: [
      sub("aws", "AWS", "topic:aws"),
      sub("gcp", "Google Cloud", "topic:google-cloud", "topic:gcp"),
      sub("azure", "Azure", "topic:azure"),
      sub("cloudflare", "Cloudflare", "topic:cloudflare", "topic:cloudflare-workers"),
      sub("cloud-native", "Cloud native", "topic:cloud-native"),
    ],
  },
  {
    slug: "monitoring",
    name: "Monitoring",
    group: "Infrastructure",
    icon: "activity",
    accent: "#10b981",
    summary: "Tools that tell you whether your app is healthy: logs, metrics, uptime checks, tracing and error tracking.",
    whenToUse: "Use these once real people use your app, so you notice problems before they report them.",
    subcategories: [
      sub("observability", "Observability", "topic:observability", "topic:opentelemetry"),
      sub("logging", "Logging", "topic:logging"),
      sub("metrics", "Metrics & dashboards", "topic:metrics", "topic:prometheus"),
      sub("uptime", "Uptime & status pages", "topic:uptime-monitor", "topic:status-page"),
      sub("errors", "Error tracking", "topic:error-monitoring", "topic:error-tracking"),
    ],
  },

  // ───────────────────────── AI Development
  {
    slug: "ai-tools",
    name: "AI Tools",
    group: "AI Development",
    icon: "sparkles",
    accent: "#f43f5e",
    summary: "Ready-to-use AI applications: local model runners, chat interfaces, image and speech tools.",
    whenToUse: "Use these when you want to use or self-host AI capabilities without building a model yourself.",
    subcategories: [
      sub("local-llm", "Run models locally", "topic:local-llm", "topic:ollama"),
      sub("generative", "Generative AI apps", "topic:generative-ai", "topic:ai-tools"),
      sub("image", "Image generation", "topic:stable-diffusion", "topic:image-generation"),
      sub("speech", "Speech & audio", "topic:speech-recognition", "topic:text-to-speech"),
    ],
  },
  {
    slug: "ai-frameworks",
    name: "AI Frameworks",
    group: "AI Development",
    icon: "brain",
    accent: "#e11d48",
    summary: "Libraries for building AI features: LLM application frameworks and machine-learning toolkits.",
    whenToUse: "Use these when you are writing code that calls, trains or orchestrates AI models.",
    subcategories: [
      sub("llm-frameworks", "LLM app frameworks", "topic:llm-framework", "topic:langchain"),
      sub("deep-learning", "Deep learning", "topic:deep-learning", "topic:pytorch"),
      sub("machine-learning", "Machine learning", "topic:machine-learning"),
      sub("transformers", "Transformers & NLP", "topic:transformers", "topic:nlp"),
    ],
  },
  {
    slug: "ai-agents",
    name: "AI Agents",
    group: "AI Development",
    icon: "bot",
    accent: "#db2777",
    summary: "Frameworks and apps where an AI model plans steps and uses tools to complete a task on its own.",
    whenToUse: "Use these when a task needs several steps, tool calls or multiple cooperating AI workers.",
    subcategories: [
      sub("frameworks", "Agent frameworks", "topic:ai-agents", "topic:agent-framework"),
      sub("multi-agent", "Multi-agent systems", "topic:multi-agent", "topic:multi-agent-systems"),
      sub("autonomous", "Autonomous agents", "topic:autonomous-agents"),
      sub("browser", "Browser agents", "topic:browser-use", "topic:browser-automation topic:ai"),
    ],
  },
  {
    slug: "ai-coding-harnesses",
    name: "AI Coding Harnesses",
    group: "AI Development",
    icon: "square-code",
    accent: "#f59e0b",
    minStars: 50,
    summary: "Coding agents that read your project, edit files and run commands for you, in a terminal or an editor.",
    whenToUse: "Use these when you want an AI pair-programmer that can make multi-file changes inside your own codebase.",
    subcategories: [
      sub("opencode", "OpenCode", "repo:sst/opencode", "repo:anomalyco/opencode", "opencode in:name topic:ai"),
      sub("claude-code", "Claude Code", "repo:anthropics/claude-code", "claude-code in:name topic:claude-code"),
      sub("codex", "Codex", "repo:openai/codex"),
      sub(
        "other",
        "Other coding agents",
        "repo:google-gemini/gemini-cli repo:cline/cline repo:Aider-AI/aider repo:continuedev/continue repo:block/goose repo:charmbracelet/crush",
        "repo:RooCodeInc/Roo-Code repo:All-Hands-AI/OpenHands repo:Kilo-Org/kilocode",
        "topic:coding-agent",
        "topic:ai-coding",
        "topic:coding-assistant",
      ),
    ],
  },
  {
    slug: "mcp-servers",
    name: "MCP Servers",
    group: "AI Development",
    icon: "cable",
    accent: "#84cc16",
    minStars: 30,
    summary: "Model Context Protocol (MCP) servers give AI assistants safe, structured access to tools like browsers, GitHub or databases.",
    whenToUse: "Use these when you want an AI assistant or coding agent to interact with an outside system.",
    subcategories: [
      sub("official", "Reference servers", "repo:modelcontextprotocol/servers", "topic:model-context-protocol"),
      sub("browser", "Browser MCP", "repo:microsoft/playwright-mcp", "topic:mcp-server topic:browser-automation", "topic:mcp-server topic:playwright"),
      sub("github", "GitHub MCP", "repo:github/github-mcp-server", "github in:name topic:mcp-server"),
      sub("database", "Database MCP", "topic:mcp-server topic:database", "topic:mcp-server topic:postgresql"),
      sub("filesystem", "Filesystem MCP", "filesystem in:name,description topic:mcp-server"),
      sub("developer", "Developer MCP", "topic:mcp-server topic:developer-tools", "topic:mcp-server"),
    ],
  },
  {
    slug: "agent-skills",
    name: "Agent Skills",
    group: "AI Development",
    icon: "wand-sparkles",
    accent: "#c026d3",
    minStars: 20,
    summary: "Reusable instruction packs that teach AI agents how to do a specific job well.",
    whenToUse: "Use these to give a coding agent expert, repeatable know-how for tasks like testing, design or documents.",
    subcategories: [
      sub("skills", "Skill collections", "repo:anthropics/skills", "topic:agent-skills", "topic:claude-skills"),
    ],
  },
  {
    slug: "subagents",
    name: "Subagents",
    group: "AI Development",
    icon: "network",
    accent: "#7c3aed",
    minStars: 20,
    summary: "Specialised helper agents that a main coding agent can hand parts of a task to.",
    whenToUse: "Use these when you want a coding agent to split work across focused reviewers, testers or researchers.",
    subcategories: [
      sub("collections", "Subagent collections", "topic:subagents", "topic:claude-code-subagents", "subagents in:name,description topic:claude-code"),
    ],
  },
  {
    slug: "ai-cli-tools",
    name: "AI CLI Tools",
    group: "AI Development",
    icon: "square-terminal",
    accent: "#ea580c",
    minStars: 50,
    summary: "Command-line programs that bring AI models into your terminal for chat, shell help and scripting.",
    whenToUse: "Use these when you live in the terminal and want AI help without opening a browser.",
    subcategories: [
      sub("terminal-ai", "AI in the terminal", "topic:ai-cli", "topic:llm topic:cli", "topic:terminal topic:llm"),
    ],
  },
  {
    slug: "rag-tools",
    name: "RAG Tools",
    group: "AI Development",
    icon: "file-search",
    accent: "#0891b2",
    summary: "Retrieval-Augmented Generation (RAG) lets AI answer using your own documents by searching them first.",
    whenToUse: "Use these when you want a chatbot or assistant that answers from your files, docs or knowledge base.",
    subcategories: [
      sub("frameworks", "RAG frameworks", "topic:rag", "topic:retrieval-augmented-generation"),
      sub("embeddings", "Embeddings & vector search", "topic:embeddings", "topic:vector-search"),
      sub("document-parsing", "Document parsing", "topic:document-parser", "topic:pdf-parser"),
    ],
  },
  {
    slug: "llm-utilities",
    name: "LLM Utilities",
    group: "AI Development",
    icon: "wrench",
    accent: "#be123c",
    summary: "Helper tools for working with large language models: serving, evaluation, prompts and cost tracking.",
    whenToUse: "Use these when you are putting an LLM feature into production and need it fast, measurable and reliable.",
    subcategories: [
      sub("inference", "Inference & serving", "topic:llm-inference", "topic:llm-serving"),
      sub("evaluation", "Evaluation", "topic:llm-evaluation", "topic:evals"),
      sub("prompts", "Prompt engineering", "topic:prompt-engineering"),
      sub("llmops", "LLMOps", "topic:llmops", "topic:llm-observability"),
    ],
  },

  // ───────────────────────── Developer Utilities
  {
    slug: "cli-tools",
    name: "CLI Tools",
    group: "Developer Utilities",
    icon: "terminal",
    accent: "#22d3ee",
    summary: "Command-line programs that make everyday developer work in the terminal faster.",
    whenToUse: "Use these to speed up searching files, navigating folders, viewing data or managing your shell.",
    subcategories: [
      sub("general", "Command-line tools", "topic:cli", "topic:command-line-tool"),
      sub("tui", "Terminal UIs", "topic:tui"),
      sub("shell", "Shell & prompt", "topic:shell", "topic:zsh"),
    ],
  },
  {
    slug: "ide-extensions",
    name: "IDE Extensions",
    group: "Developer Utilities",
    icon: "puzzle",
    accent: "#2563eb",
    summary: "Plugins that add features to code editors like VS Code, Neovim and JetBrains IDEs.",
    whenToUse: "Use these to add language support, themes, linters or productivity features to your editor.",
    subcategories: [
      sub("vscode", "VS Code", "topic:vscode-extension"),
      sub("neovim", "Neovim", "topic:neovim-plugin"),
      sub("jetbrains", "JetBrains", "topic:jetbrains-plugin", "topic:intellij-plugin"),
    ],
  },
  {
    slug: "git-tools",
    name: "Git & GitHub Tools",
    group: "Developer Utilities",
    icon: "git-branch",
    accent: "#f05133",
    summary: "Tools that make version control with Git and collaboration on GitHub easier.",
    whenToUse: "Use these for friendlier Git interfaces, automated GitHub workflows or repository housekeeping.",
    subcategories: [
      sub("clients", "Git clients", "topic:git-client", "topic:git topic:tui"),
      sub("actions", "GitHub Actions", "topic:github-actions"),
      sub("general", "Git utilities", "topic:git", "topic:git-tools"),
    ],
  },
  {
    slug: "automation",
    name: "Automation",
    group: "Developer Utilities",
    icon: "workflow",
    accent: "#16a34a",
    summary: "Tools that do repetitive work for you: workflow builders, browser automation and web scraping.",
    whenToUse: "Use these when you repeat the same steps often, or need to collect data from websites automatically.",
    subcategories: [
      sub("workflow", "Workflow automation", "topic:workflow-automation", "topic:automation"),
      sub("browser", "Browser automation", "topic:browser-automation"),
      sub("scraping", "Web scraping", "topic:web-scraping", "topic:scraper"),
    ],
  },
  {
    slug: "security",
    name: "Security",
    group: "Developer Utilities",
    icon: "shield-check",
    accent: "#dc2626",
    summary: "Tools that help you find and fix security problems in code, dependencies and running systems.",
    whenToUse: "Use these before you ship, to catch vulnerable packages, leaked secrets and risky code early.",
    subcategories: [
      sub("vulnerability-scanners", "Vulnerability scanners", "topic:vulnerability-scanner", "topic:vulnerability-scanners"),
      sub("dependency-scanning", "Dependency scanning", "topic:dependency-scanning", "topic:sca", "topic:sbom"),
      sub("code-security", "Code security (SAST)", "topic:sast", "topic:static-analysis topic:security"),
      sub("secrets", "Secret scanning", "topic:secret-scanning", "topic:secrets-detection"),
      sub("auditing", "Security auditing", "topic:security-audit", "topic:security-tools"),
    ],
  },
  {
    slug: "testing",
    name: "Testing",
    group: "Developer Utilities",
    icon: "flask-conical",
    accent: "#9333ea",
    summary: "Frameworks that automatically check your code works, from small unit tests to full browser tests.",
    whenToUse: "Use these so you can change code with confidence and catch bugs before your users do.",
    subcategories: [
      sub("playwright", "Playwright", "topic:playwright"),
      sub("jest", "Jest", "topic:jest"),
      sub("vitest", "Vitest", "topic:vitest"),
      sub("cypress", "Cypress", "topic:cypress"),
      sub("api-testing", "API testing", "topic:api-testing"),
      sub("load-testing", "Load testing", "topic:load-testing"),
    ],
  },
  {
    slug: "documentation",
    name: "Documentation",
    group: "Developer Utilities",
    icon: "book-open",
    accent: "#0d9488",
    summary: "Tools for writing and publishing documentation sites, API references and project guides.",
    whenToUse: "Use these when your project needs a docs website or generated reference pages.",
    subcategories: [
      sub("sites", "Docs site generators", "topic:documentation-tool", "topic:static-site-generator"),
      sub("generators", "Doc generators", "topic:documentation-generator"),
      sub("api-docs", "API documentation", "topic:api-documentation"),
    ],
  },
  {
    slug: "package-managers",
    name: "Package Managers",
    group: "Developer Utilities",
    icon: "package",
    accent: "#ca8a04",
    summary: "Tools that install and update the libraries your project depends on, and manage language versions.",
    whenToUse: "Use these to install dependencies quickly and keep tool versions consistent across machines.",
    subcategories: [
      sub("general", "Package managers", "topic:package-manager"),
      sub("version-managers", "Version managers", "topic:version-manager"),
      sub("monorepo", "Monorepo tools", "topic:monorepo"),
    ],
  },

  // ───────────────────────── Open Source
  {
    slug: "open-source-apps",
    name: "Complete Open-Source Applications",
    group: "Open Source",
    icon: "app-window",
    accent: "#4f46e5",
    summary: "Finished, self-hostable applications you can run yourself or study to learn how real products are built.",
    whenToUse: "Use these as free alternatives to paid software, or as real-world codebases to learn from.",
    subcategories: [
      sub("self-hosted", "Self-hosted apps", "topic:self-hosted"),
      sub("cms", "CMS", "topic:cms", "topic:headless-cms"),
      sub("notes", "Notes & knowledge", "topic:note-taking"),
      sub("analytics", "Analytics", "topic:web-analytics"),
      sub("ecommerce", "E-commerce", "topic:ecommerce"),
    ],
  },
  {
    slug: "saas-templates",
    name: "SaaS Templates",
    group: "Open Source",
    icon: "briefcase",
    accent: "#059669",
    minStars: 30,
    summary: "Starting points for software-as-a-service products, often with billing, dashboards and email already wired up.",
    whenToUse: "Use these when you want to launch a SaaS idea and skip weeks of setup work.",
    subcategories: [
      sub("boilerplates", "SaaS boilerplates", "topic:saas-boilerplate", "topic:saas-starter", "topic:saas-template", "topic:saas-starter-kit"),
    ],
  },
  {
    slug: "starter-kits",
    name: "Starter Kits",
    group: "Open Source",
    icon: "boxes",
    accent: "#d97706",
    summary: "Pre-configured project skeletons with sensible tooling so you can start coding immediately.",
    whenToUse: "Use these at the start of a project, hackathon or college assignment to avoid setup headaches.",
    subcategories: [
      sub("starters", "Starter templates", "topic:starter-kit", "topic:starter-template"),
      sub("boilerplates", "Boilerplates", "topic:boilerplate"),
    ],
  },
  {
    slug: "developer-utilities",
    name: "Developer Utilities",
    group: "Open Source",
    icon: "hammer",
    accent: "#fb923c",
    summary: "Handy open-source tools for day-to-day development: converters, inspectors, local dev helpers and more.",
    whenToUse: "Use these to remove small but frequent annoyances from your workflow.",
    subcategories: [
      sub("devtools", "Developer tools", "topic:developer-tools", "topic:devtools"),
      sub("productivity", "Developer productivity", "topic:productivity topic:developer-tools"),
    ],
  },
  {
    slug: "useful-projects",
    name: "Useful Open-Source Projects",
    group: "Open Source",
    icon: "gem",
    accent: "#e11d48",
    summary: "Curated lists, learning paths and reference collections maintained by the community.",
    whenToUse: "Use these to discover more tools, learn a new topic step by step or prepare for interviews.",
    subcategories: [
      sub("awesome-lists", "Awesome lists", "topic:awesome-list"),
      sub("learning", "Learning resources", "topic:learning-resources", "topic:roadmap"),
      sub("public-apis", "Free APIs & resources", "topic:public-apis", "topic:free-for-dev"),
    ],
  },
];

/** The 12 categories featured on the dashboard. */
export const QUICK_CATEGORY_SLUGS = [
  "frontend",
  "backend",
  "database",
  "authentication",
  "security",
  "testing",
  "deployment",
  "ai-tools",
  "cli-tools",
  "ai-coding-harnesses",
  "mcp-servers",
  "developer-utilities",
] as const;

const bySlug = new Map(CATEGORIES.map((c) => [c.slug, c]));

export function getCategory(slug: string): Category | undefined {
  return bySlug.get(slug);
}

export function getSubcategory(categorySlug: string, subSlug: string): Subcategory | undefined {
  return bySlug.get(categorySlug)?.subcategories.find((s) => s.slug === subSlug);
}

export function categoriesByGroup(): { group: CategoryGroup; categories: Category[] }[] {
  return CATEGORY_GROUPS.map((group) => ({ group, categories: CATEGORIES.filter((c) => c.group === group) }));
}

/** Category slugs whose name matches a free-text search term. */
export function matchCategorySlugs(term: string): string[] {
  const t = term.toLowerCase();
  const out = new Set<string>();
  for (const c of CATEGORIES) {
    if (c.name.toLowerCase().includes(t) || c.slug.includes(t)) out.add(c.slug);
    for (const s of c.subcategories) if (s.name.toLowerCase().includes(t)) out.add(c.slug);
  }
  return [...out];
}
