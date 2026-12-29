# Context

Read this before changing the app or the plan, whether you are a person or an AI assistant.

## Who it is for

A data engineer with 2 to 3 years of experience who already uses SQL, PySpark and Databricks at work, is looking for a new role, and finds it hard to stay focused. Time available: 1 to 2 hours a day.

- **Target roles:** Data Engineer first, then Analytics Engineer, then AI Data Engineer.
- **Gaps the plan closes:** Spark internals, formal data modelling, Airflow, dbt, streaming (Kafka and Spark), AWS basics, CI/CD, governance, data quality, AI-ready data.
- **Courses:** the "AWS course" and "dbt course" named in the app are paid courses the owner already has. Every day also has free links, so the plan works without them.

## Why the plan looks like this

- **One task a day, one step at a time.** Too much on screen was the problem, so Today opens with a question and one button. Do not add more to that screen. The question stays visible in every step, and study days end by answering it.
- **Each day has a "finished when" line.** It gives a clear point to stop.
- **Every day has a 10-minute version.** Keeping the habit matters more than the hours.
- **Applications start in week 1.** Real interviews show what to study.
- **Sundays are for applications and review.** From week 9 it is mostly practice.
- **AI prompts are built from the day's text** by `promptFor()` in `app.js`, so editing `plan.js` updates them. They never include notes, applications or other personal data.
- **Two projects, public data only.** Project 1 is a tested Airflow and dbt pipeline. Project 2 is a question-to-SQL assistant on Project 1's tables, with measured accuracy.
- **If time runs short, cut in this order:** Iceberg, Docker and Terraform, Redshift. Keep SQL, Spark, streaming and Project 1.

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

## Code

| File | What it does |
|---|---|
| `plan.js` | All content: `RESOURCES`, `WEEKS`, `HOOKS` (opening questions) and `GAINS` (what the day gives you). Most edits belong here |
| `app.js` | Views, timer, saving, sync, backup |
| `style.css` | Styles, light and dark |
| `sw.js`, `manifest.webmanifest`, `icon.svg` | Offline use and install when hosted |
| `build.py` | Makes `dist/job-sprint.html` and `dist/job-sprint.zip`. Standard library only |

## Rules to keep

- No framework, server, tracking or outside scripts. It must open by double-clicking a file.
- Keep 12 weeks of 7 days. Day progress is saved by position (0 to 83), so reordering days moves old ticks to other tasks.
- Saved data is under the `localStorage` key `job-sprint-v1`. If its shape changes, update `clean()` in `app.js`.
- Sync (`merge()` in `app.js`) compares three versions: the last shared one, this device and GitHub. New saved fields must be added to `clean()` and `merge()`, or sync drops them. Never write to a public repository.
- Put user text through `esc()` before adding it to the page.
- Run `build.py` after every change, or the downloads go stale.
- Never commit personal details: resume, employer, salary, resignation plans or progress backups.

## Known limits

- Sync needs a GitHub token on each device. The browser keeps it in `localStorage`, which other pages on the same `github.io` address can also read.
- If two devices change the same field of one application, the device that syncs last wins. Notes and status history are combined.
- The timer sounds only while the page is open.
- Links were checked in December 2026. LinkedIn and Levels.fyi block automated checks, so open those by hand.
