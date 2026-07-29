# ⚡ FORGED | Technological Brutalism Productivity Suite

> A high-performance, single-user personal productivity environment built with Next.js, PGlite, Drizzle ORM, and Web Audio API feedback.

---

## 🌟 Key Features

- 🎯 **Mission Matrix (Today View)**: Category-grouped task execution with subtask tree decomposition.
- 📊 **Bento Analytics**: Dark-mode dashboard with performance progress rings, streak leaderboards, and completion velocity.
- 📋 **Kanban Boards & Monthly Plan**: Agile task boards with drag-and-drop workflow status tracking.
- ⚡ **Command Menu (`Cmd + K`)**: Instant keyboard-first task capture and quick navigation.
- 🔊 **Sonic Feedback System**: Custom Web Audio synthesis for task completion, focus state changes, and achievement streaks.
- 🗄️ **Local-First PGlite DB**: Zero-configuration embedded PostgreSQL running in WebAssembly / Node with Drizzle ORM typing.

---

## 🛠️ Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router, Turbopack)
- **Database**: [PGlite](https://pglite.dev/) (In-memory / Local File PostgreSQL WASM)
- **ORM**: [Drizzle ORM](https://orm.drizzle.team/)
- **Styling**: Tailwind CSS & Technological Brutalism Custom Tokens
- **Icons**: Lucide React
- **Audio**: Custom Web Audio Synthesizer Engine

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18.x or higher
- npm 9.x or higher

### Installation

```bash
# 1. Clone the repository
git clone git@github.com:ParthK0/Forged.git
cd Forged

# 2. Install dependencies
npm install

# 3. Initialize the PGlite database
npm run db:push

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to explore Forged.

---

## 📄 License

MIT © [Parth Khowal](https://github.com/ParthK0)
