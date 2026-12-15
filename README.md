# Interview Lab

Bilingual (English/Russian) senior frontend interview practice app built with standalone Angular components and a data-driven question bank.

## Features
- Category-based curriculum with Senior/Staff difficulty filters.
- English and Russian UI, prompts, follow-ups, evaluation rubrics and reference notes.
- Free-form answer workspace with a self-review mode.
- Responsive layout and keyboard-visible focus states.
- Extensible question schema with AI Tooling and AI-powered IDE tracks scaffolded.

## Run locally
```bash
npm install
npm start
```

## Add questions
Add an `InterviewQuestion` entry to `src/app/question-bank.ts`. Every question has a stable id, category, difficulty, estimated duration, tags and localized content for both locales.

Add categories to `CATEGORIES`; the UI groups engineering and AI tracks automatically. AI tracks intentionally show an empty state until their question sets are authored.

## Next milestones
Answer persistence, user accounts, spaced repetition, timed mock interviews, AI-assisted answer evaluation and an admin/content workflow.
