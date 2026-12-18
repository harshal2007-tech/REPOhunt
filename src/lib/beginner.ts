/**
 * Plain-English explanations of programming languages and their usual prerequisites.
 * These are general facts about each language, not claims about a specific repository;
 * the UI always tells the reader to confirm exact requirements in the README.
 */

interface LanguageInfo {
  explain: string;
  prerequisites: string[];
}

const LANGS: Record<string, LanguageInfo> = {
  TypeScript: { explain: "JavaScript with added type checking. Runs in browsers and on Node.js after being compiled to JavaScript.", prerequisites: ["Node.js (with npm, pnpm, yarn or bun)"] },
  JavaScript: { explain: "The language of the web. Runs in every browser and on servers through Node.js.", prerequisites: ["Node.js (with npm, pnpm, yarn or bun) for local development"] },
  Python: { explain: "A readable general-purpose language, popular for automation, backends, data science and AI.", prerequisites: ["Python 3", "pip, uv or another Python package manager"] },
  Go: { explain: "A fast, compiled language from Google, popular for servers, CLIs and cloud tools.", prerequisites: ["The Go toolchain (to build from source); many Go tools also ship prebuilt binaries"] },
  Rust: { explain: "A fast, memory-safe compiled language used for performance-critical tools.", prerequisites: ["Rust and Cargo (to build from source); many Rust tools also ship prebuilt binaries"] },
  Java: { explain: "A mature compiled language that runs on the Java Virtual Machine (JVM), common in enterprise backends and Android.", prerequisites: ["A Java Development Kit (JDK)", "Maven or Gradle"] },
  Kotlin: { explain: "A modern JVM language, the main language for Android apps.", prerequisites: ["A JDK", "Gradle; Android Studio for Android projects"] },
  Swift: { explain: "Apple's language for iOS, macOS and other Apple platforms.", prerequisites: ["Xcode on a Mac (for Apple platform apps)"] },
  Dart: { explain: "Google's language used by the Flutter framework to build cross-platform apps.", prerequisites: ["The Dart SDK or Flutter SDK"] },
  "C#": { explain: "Microsoft's language for .NET applications, games (Unity) and Windows software.", prerequisites: ["The .NET SDK"] },
  "C++": { explain: "A high-performance compiled language used for systems, games and native libraries.", prerequisites: ["A C++ compiler and the build system named in the README (such as CMake)"] },
  C: { explain: "A low-level compiled language used for operating systems, embedded devices and core libraries.", prerequisites: ["A C compiler and the build tool named in the README (such as Make or CMake)"] },
  PHP: { explain: "A server-side web language that powers many websites and CMSs.", prerequisites: ["PHP", "Composer"] },
  Ruby: { explain: "An expressive language best known for the Ruby on Rails web framework.", prerequisites: ["Ruby", "Bundler"] },
  Shell: { explain: "Scripts that run in a terminal shell such as Bash or Zsh.", prerequisites: ["A Unix-like shell (macOS, Linux, or WSL/Git Bash on Windows)"] },
  Vue: { explain: "Single-file components for the Vue.js frontend framework.", prerequisites: ["Node.js (with npm, pnpm or yarn)"] },
  Svelte: { explain: "Components for the Svelte frontend framework, compiled to plain JavaScript.", prerequisites: ["Node.js (with npm, pnpm or yarn)"] },
  HTML: { explain: "The markup that structures web pages. Often a static site or template.", prerequisites: ["A web browser; some projects also need Node.js to build"] },
  CSS: { explain: "Styling for web pages.", prerequisites: ["A web browser; some projects also need Node.js to build"] },
  "Jupyter Notebook": { explain: "Interactive notebooks mixing code, results and notes, common in data science and AI.", prerequisites: ["Python 3", "Jupyter (or VS Code with the Jupyter extension)"] },
  Lua: { explain: "A small scripting language often embedded in other software, such as Neovim.", prerequisites: ["The host application named in the README (for example Neovim)"] },
  Elixir: { explain: "A functional language on the Erlang VM, known for reliable concurrent systems.", prerequisites: ["Elixir and Erlang/OTP"] },
  Zig: { explain: "A modern low-level compiled language aiming to be a simpler alternative to C.", prerequisites: ["The Zig compiler"] },
  MDX: { explain: "Markdown with embedded components, used for documentation and content sites.", prerequisites: ["Node.js (with npm, pnpm or yarn)"] },
  Astro: { explain: "Components for the Astro web framework, focused on fast content sites.", prerequisites: ["Node.js (with npm, pnpm or yarn)"] },
};

export function languageInfo(language: string | null): LanguageInfo | null {
  return language ? (LANGS[language] ?? null) : null;
}

/** Plain-English meanings for common GitHub terms shown on the detail page. */
export const GLOSSARY: Record<string, string> = {
  Stars: "How many GitHub users bookmarked the repository. A rough signal of popularity, not quality or safety.",
  Forks: "How many copies other people made to change or contribute to the code.",
  License: "The legal terms for using the code. Without a license, you have no permission to reuse it.",
  Archived: "The owners marked it read-only. It will not receive fixes or updates.",
  "Open issues": "Reported bugs and requests that are still open (GitHub also counts open pull requests here).",
};
