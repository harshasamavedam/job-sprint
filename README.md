# Job Sprint

One small task a day for 12 weeks of data engineering interview prep. The app opens with one question and one button, then shows one step at a time.

![Today screen: one question, one plain line and a Start button](docs/today.jpg)

## Use it

**Quickest:** download `dist/job-sprint.html` and open it in a browser. It is one file and works offline (the resource links need internet).

**As an installed app:** turn on GitHub Pages (Settings → Pages → Deploy from a branch → `main`, `/ (root)`), open the page, then choose *Install app* in Chrome or Edge, or *Add to Home Screen* on a phone. The page is public even if you never share the link, but your progress is not in it.

## What is inside

- **Today:** an opening question, then three steps with a timer: learn, do, check.
- **Learn it with AI:** a ready prompt for every day to paste into any AI chat. One teaches the topic, one quizzes you.
- **10-minute version** of every day, for bad days. It counts.
- **Plan:** all 84 days. Open any of them.
- **Applications:** each job's link, status, history, notes and follow-up date, plus interview questions you missed.
- **Settings:** move the plan after missed days, and back up or restore progress.

## The 12 weeks

| Week | Focus |
|---|---|
| 1 | Spark internals and resume |
| 2 | Data modelling and first applications |
| 3 | SQL and Airflow |
| 4 | Project 1: dbt and Airflow |
| 5 | Streaming: Kafka and Spark |
| 6 | AWS, CI/CD and publishing |
| 7 | Modern Databricks and trusted data |
| 8 | Project 2: ask your data |
| 9 | Pipeline design and mock interviews |
| 10 | Coding practice and work stories |
| 11 | Final rounds |
| 12 | Offers and next steps |

## Your data

Progress is stored only in the browser you use, and is never sent anywhere. Clearing site data deletes it, so download a backup now and then. Do not commit backup files: they contain your notes and applications.

## Change the plan

Edit `plan.js`, then rebuild the downloads:

```
python build.py
```

See [CONTEXT.md](CONTEXT.md) for how the plan was designed and how the code is laid out.
