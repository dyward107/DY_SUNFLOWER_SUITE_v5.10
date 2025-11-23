# Dy's Sunflower Suite v5.10

Legal Case Management System built with Electron, React, TypeScript, and SQLite.

## Tech Stack

- **Electron 27** - Desktop application framework
- **React 18** - UI library
- **TypeScript 5** - Type safety
- **Vite 5** - Build tool and dev server
- **Tailwind CSS 3** - Styling
- **sql.js** - In-memory SQLite database
- **uuid** - Unique ID generation
- **lucide-react** - Icons
- **date-fns** - Date utilities

## Project Structure

```
├── src/
│   ├── main/           # Electron main process
│   ├── preload/        # Preload scripts (IPC bridge)
│   ├── renderer/       # React frontend
│   │   ├── components/
│   │   │   ├── Global/      # Navigation, dashboards
│   │   │   ├── CaseDetail/  # Case-specific tabs
│   │   │   └── Forms/       # Modal forms
│   │   ├── pages/
│   │   └── styles/
│   └── database/
│       ├── schema.ts    # Database schema definitions
│       └── migrations/
├── public/             # Static assets
├── data/               # Case-specific files
│   └── cases/
└── dist/               # Build output
```

## Database Schema

The application uses an in-memory SQLite database with the following tables:

- `cases` - Case information
- `contacts` - Global contact directory
- `case_persons` - Links contacts to cases with roles
- `tasks` - Task management with time tracking
- `calendar_events` - Calendar and deadline tracking
- `correspondence_log` - Communication log
- `discovery_documents` - Document management
- `subpoena_targets` - Subpoena tracking
- `case_facts` - Chronology/timeline
- `research_notes` - Issues/research hub
- `deposition_outlines` - Deposition preparation

## Development

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
npm install
```

### Development Mode

```bash
npm run electron:dev
```

This will:
1. Start the Vite dev server on http://localhost:5173
2. Launch Electron when the server is ready

### Build

```bash
npm run build
```

### Production Build

```bash
npm run electron:build
```

## Status

✅ Project structure initialized
✅ Database schema defined
✅ Electron/React/Vite boilerplate configured
✅ Ready for React component development

