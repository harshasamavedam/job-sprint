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
- **Syllabus:** every topic, marked not started, learning or confident, your doubts, a 4-question test for each topic (easy, medium, hard, and one that connects it to earlier topics), a 5-question test for each week, and an AI prompt that tests you on everything learned so far.
- **Project:** one project that grows every week, from a tested script to a data platform with AI.
- **Jobs:** each job's link, status, history, notes and follow-up date.
- **Settings:** move the plan after missed days, sync your devices, and back up or restore progress.

## The 12 weeks

| Week | Focus |
|---|---|
| 1 | Spark performance and resume |
| 2 | Data modelling and SQL |
| 3 | Production Python |
| 4 | Docker and Airflow |
| 5 | Streaming: Kafka and Spark |
| 6 | Data architecture |
| 7 | dbt, data quality and CI/CD |
| 8 | AWS and Databricks |
| 9 | Pipeline design and publishing |
| 10 | AI for data engineers |
| 11 | AI you can trust |
| 12 | Interviews and offers |

## Your data

Progress is stored in the browser you use. It is not sent anywhere unless you turn on sync. Clearing site data deletes it, so download a backup now and then. Do not commit backup files: they contain your notes and applications.

### Sync between phone and laptop

Settings → Sync between devices. It keeps one file in a GitHub repository that you own. A **private** repository syncs everything. A **public** one syncs everything except notes, to a branch named `data`, and anyone can read it, including your job applications. Notes then stay on each device. Your applications are also written to `applications.json`, in a form that is easy to read.

1. Create a private repository, for example `job-sprint-data`, or add a `data` branch to a public one.
2. Create a fine-grained token for that repository only, with Contents: Read and write.
3. Enter both in Settings on each device.

The app syncs when you open it, a few seconds after a change, and when you leave it. Changes made offline on both devices are combined. The token stays in that browser and is not in backups. Turn sync off, or delete the token on GitHub, if you lose a device.

## Change the plan

Edit `plan.js`, then rebuild the downloads:

```
python build.py
```

See [CONTEXT.md](CONTEXT.md) for how the plan was designed and how the code is laid out.
