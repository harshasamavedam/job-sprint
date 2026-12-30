# Context

Read this before changing the app or the plan, whether you are a person or an AI assistant.

## Who it is for

A data engineer with 2 to 3 years of experience who already uses SQL, PySpark and Databricks at work, is looking for a new role, and finds it hard to stay focused. Time available: 1 to 2 hours a day.

- **Target roles:** Data Engineer first, then Analytics Engineer, then AI Data Engineer.
- **Gaps the plan closes:** Spark internals, formal data modelling, Airflow, dbt, streaming (Kafka and Spark), AWS basics, CI/CD, governance, data quality, AI-ready data.
- **Courses:** the "AWS course" (`COURSE` in `plan.js`, matched to days from its public class list in December 2026) and the "dbt course" are paid courses the owner already has. Every day also has free links, so the plan works without them. Store only class numbers and topic names, never course material.

## Why the plan looks like this

- **One task a day, one step at a time.** Too much on screen was the problem, so Today opens with a question and one button. Do not add more to that screen. The question stays visible in every step, and study days end by answering it.
- **Each day has a "finished when" line.** It gives a clear point to stop.
- **Every day has a 10-minute version.** Keeping the habit matters more than the hours.
- **Applications start in week 1.** Real interviews show what to study.
- **Sundays are for applications and review.** From week 9 it is mostly practice.
- **AI prompts are built from the day's text** by `promptFor()` in `app.js`, so editing `plan.js` updates them. They never include notes, applications or other personal data.
- **One project, public data only.** It uses the Olist dataset and grows weekly: tested Python loader, Airflow, Kafka, architecture, dbt and CI/CD, cloud, then an AI layer with measured accuracy.
- **If time runs short, cut in this order:** Iceberg, Terraform, Redshift, data mesh. Keep SQL, Spark, production Python, streaming and the project.

## Market check, 28 December 2026

The plan was adjusted after reading live India job posts from public company career feeds: 53 collected, 35 kept (19 companies) after removing old and unrelated roles. Counts show how many of the 35 mention a term, not how many require it.

| Term | Posts | Term | Posts |
|---|---|---|---|
| SQL | 82% | Airflow | 48% |
| Python | 77% | Databricks | 42% |
| Governance or lineage | 71% | Semantic layer | 42% |
| Data modelling | 68% | Spark | 37% |
| Data quality | 65% | Snowflake | 37% |
| CI/CD | 60% | dbt | 28% |
| AWS | 54% | Kafka | 28% |
| Generative AI or agents | 54% | RAG or vector search | 14% |

What changed: Project 2 moved from review search (RAG) to question-to-SQL with a semantic layer. CI/CD, governance, data quality and monitoring were added. Applications moved to week 1.

Limits: small sample, only companies with open job feeds, and one company supplied several posts. Treat it as a direction, not a statistic.

**Rule for changing the plan:** not because of news or a new tool. Real interview questions count. Otherwise, check 5 new job posts in week 7, and change something only if the same missing skill appears in 3 of them.

## Deeper Airflow and streaming, 29 December 2026

Streaming questions are common in interviews, so streaming became a full week and moved from week 8 to week 5. Airflow went from 4 days to 6: scheduling, backfills and failure handling were added. To make room, some practice days were merged. Real interview questions outrank the job post counts above.

## Restructured as a full syllabus, 29 December 2026

The first plan was a list of daily tasks, so topics were missed. It now starts from skill areas (`SYLLABUS`), and each topic points to the day that teaches it. Added: production Python (structure, logging, pytest, APIs, safe reruns), data architecture, and two weeks of AI for data engineers. A keyword count of 39 recent India data job posts from 24 companies, many of them senior, found: performance tuning 84%, scalable or reliable pipelines 82%, architecture 66%, software engineering practices 56%, testing 51%, algorithms 5%.

## Code

| File | What it does |
|---|---|
| `plan.js` | All content: `RESOURCES`, `WEEKS`, `HOOKS` (opening questions), `GAINS` (what the day gives you), `SYLLABUS`, `PROJECT`, `TESTS` (weekly) and `TOPIC_TESTS` (easy, medium, hard for each topic) and `TOPIC_LINKS` (one question that joins the topic to earlier days). Most edits belong here |
| `app.js` | Views, timer, saving, sync, backup |
| `style.css` | Styles, light and dark |
| `sw.js`, `manifest.webmanifest`, `icon.svg` | Offline use and install when hosted |
| `build.py` | Makes `dist/job-sprint.html` and `dist/job-sprint.zip`. Standard library only |

## Rules to keep

- No framework, server, tracking or outside scripts. It must open by double-clicking a file.
- Keep 12 weeks of 7 days. Day progress is saved by position (0 to 83), so reordering days moves old ticks to other tasks.
- Saved data is under the `localStorage` key `job-sprint-v1`. If its shape changes, update `clean()` in `app.js`.
- Sync (`merge()` in `app.js`) compares three versions: the last shared one, this device and GitHub. New saved fields must be added to `clean()` and `merge()`, or sync drops them. In a public repository `shared()` removes day notes and application notes before upload. Keep it that way: they can name people. Applications are included by the owner's choice. `applications.json` is a readable copy that the app writes and never reads.
- Do not change topic ids in `SYLLABUS` or the order of `PROJECT`: saved progress depends on them. The `data` branch holds the owner's progress, scores, doubts and applications, public by the owner's choice. Keep them off `main`.
- Put user text through `esc()` before adding it to the page.
- Run `build.py` after every change, or the downloads go stale.
- Never commit personal details: resume, employer, salary, resignation plans or progress backups.

## Known limits

- Sync needs a GitHub token on each device. The browser keeps it in `localStorage`, which other pages on the same `github.io` address can also read.
- If two devices change the same field of one application, the device that syncs last wins. Notes and status history are combined.
- The timer sounds only while the page is open.
- Links were checked in December 2026. LinkedIn and Levels.fyi block automated checks, so open those by hand.
