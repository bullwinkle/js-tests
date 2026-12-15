# Interview Lab

Bilingual (English/Russian) senior frontend interview practice app built with standalone Angular 22 components and a data-driven question bank.

## Features
- Category-based curriculum with Senior/Staff difficulty filters.
- English and Russian UI, prompts, follow-ups, evaluation rubrics and reference notes.
- Free-form answer workspace with autosaved drafts per question.\n- Local progress dashboard: answered/reviewed counts and average self-assessment score.\n- Self-review rubric with per-criterion checkmarks and a 1–5 score.\n- Automatic persistence in browser localStorage; resume after reload on the same browser/device.
- Responsive layout and keyboard-visible focus states.
- Extensible question schema with AI Tooling and AI-powered IDE tracks scaffolded.

## Run locally

Requires Node.js `^22.22.3` or `^24.15.0` and npm.

```bash
npm install
npm start
```

## Deployment

Every push to `main` builds the Angular 22 app and deploys it to GitHub Pages via GitHub Actions. The production build uses `/js-tests/` as its base path. On first setup, open repository Settings → Pages and set Build and deployment → Source to GitHub Actions. User progress is stored locally in the browser and is not synced between devices.

Live site: https://bullwinkle.github.io/js-tests/

## Add questions
Add an `InterviewQuestion` entry to `src/app/question-bank.ts`. Every question has a stable id, category, difficulty, estimated duration, tags and localized content for both locales.

Add categories to `CATEGORIES`; the UI groups engineering and AI tracks automatically. AI tracks intentionally show an empty state until their question sets are authored.

## Next milestones
Cloud sync/user accounts, spaced repetition, timed mock interviews, AI-assisted answer evaluation and an admin/content workflow.


## Content reference
The initial topic map is informed by the [ITVDN JavaScript interview question collection](https://itvdn.com/ru/blog/article/300-js) (published in 2021). Prompts in this project are curated, rewritten and modernized for senior-level frontend practice rather than reproduced as a verbatim copy. The source is broad and includes topics outside the current frontend-focused track.
