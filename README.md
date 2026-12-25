# 2027 Vision Planner

A personal roadmap workspace for goals, planning, habits, finances and reflections. Built with React, TypeScript and Vite.

## Getting started

Install Node.js 22.12 or newer, then open this folder in VS Code.

```powershell
npm install
npm run dev
```

Open the local address printed by Vite. Use the same browser and address each time to see your saved planner data.

## Using the planner

- **Dashboard** shows your vision, goals, habits and daily priorities.
- **My Vision Board** supports text, quotes and images. Select Save to store board changes.
- **My 2027 Goals** and **Life Categories** organise your goals.
- **Monthly, Weekly and Daily Planner** hold plans, priorities and reviews.
- **Habit Tracker**, **Financial Goals**, **My Bucket List** and **Reflection Journal** track personal records.
- **Yearly Progress** summarises saved records by year.
- **Settings & Backup** changes the theme and exports or restores a planner backup.

## Backups and storage

The planner stores data in your browser on this device. Vision-board images use browser database storage. Clearing browser data or switching browser or address can make saved data unavailable.

Download a backup from Settings & Backup and keep it in a private location. Backup files are unencrypted and can contain financial records, journal entries and images. Restoring a backup replaces the current planner data. Review the preview and download a current backup first if you want to keep it. Close other planner tabs before restoring.

## Project checks

```powershell
npm test
npm run lint
npm run build
```

The production build is written to `dist`. To preview it locally, run `npm run preview`. The preview address may use separate browser storage from the development address.


## Free local AI Coach

The floating **AI Coach** uses a local Ollama model. It has no per-message API fee. Your computer needs space and processing power for the model. The coach does not edit planner records.

1. Install and open [Ollama for Windows](https://ollama.com/download/windows).
2. In the VS Code terminal, run
   `ollama pull qwen3:4b`
3. Open the planner, select **AI Coach**, and choose **Check connection** after the download finishes.

The model download is about 2.5 GB, and Ollama itself needs additional disk space. The speed depends on your computer. The coach connects to Ollama on this computer at localhost:11434. It works with the local planner address. The optional goal-sharing checkbox includes goal titles and progress in requests. Financial records and journal entries are excluded. Chats stay in the current page session and are not included in planner backups.


