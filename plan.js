/* The whole plan lives in this file. Edit text here; the app picks it up on reload.
   Day row: [type, title, learn, do, doneWhen, extra, tenMinuteVersion, "resource keys"]
   type: study | build | jobs | mock   (12 weeks x 7 days = 84 rows, order = calendar order) */

const RESOURCES = {
  // SQL
  windows: ["PostgreSQL tutorial: window functions", "https://www.postgresql.org/docs/current/tutorial-window.html"],
  frames: ["PostgreSQL: window frames (ROWS vs RANGE)", "https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-WINDOW-FUNCTIONS"],
  cte: ["PostgreSQL: WITH queries and recursion", "https://www.postgresql.org/docs/current/queries-with.html"],
  dl: ["DataLemur: all SQL questions", "https://datalemur.com/questions"],
  dlTop: ["DataLemur: highest-grossing items (top N)", "https://datalemur.com/questions/sql-highest-grossing"],
  dlSal: ["DataLemur: top three salaries", "https://datalemur.com/questions/sql-top-three-salaries"],
  dlRoll: ["DataLemur: tweets' rolling averages", "https://datalemur.com/questions/rolling-average-tweets"],
  dlThird: ["DataLemur: user's third transaction", "https://datalemur.com/questions/sql-third-transaction"],
  dlYoy: ["DataLemur: year-on-year growth rate", "https://datalemur.com/questions/yoy-growth-rate"],
  dlRet: ["DataLemur: active user retention", "https://datalemur.com/questions/user-retention"],
  dlSpree: ["DataLemur: user shopping sprees (streaks)", "https://datalemur.com/questions/amazon-shopping-spree"],
  // Spark
  sparkCluster: ["Spark: cluster overview and glossary", "https://spark.apache.org/docs/latest/cluster-overview.html"],
  sparkRdd: ["Spark: RDD guide (shuffles, persistence)", "https://spark.apache.org/docs/latest/rdd-programming-guide.html"],
  sparkSqlTune: ["Spark: SQL performance tuning (joins, AQE, skew)", "https://spark.apache.org/docs/latest/sql-performance-tuning.html"],
  sparkTune: ["Spark: memory and tuning guide", "https://spark.apache.org/docs/latest/tuning.html"],
  sparkUi: ["Spark: web UI guide", "https://spark.apache.org/docs/latest/web-ui.html"],
  sparkStream: ["Spark: Structured Streaming guide", "https://spark.apache.org/docs/latest/streaming/index.html"],
  pyspark: ["PySpark: DataFrame quickstart", "https://spark.apache.org/docs/latest/api/python/getting_started/quickstart_df.html"],
  // Modelling, Delta, Iceberg
  kimball: ["Kimball: dimensional modelling techniques", "https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/dimensional-modeling-techniques/"],
  medallion: ["Databricks: medallion architecture", "https://docs.databricks.com/aws/en/lakehouse/medallion"],
  merge: ["Databricks: upsert with MERGE", "https://docs.databricks.com/aws/en/delta/merge"],
  deltaDocs: ["Delta Lake documentation", "https://docs.delta.io/index.html"],
  deltaOpt: ["Databricks: OPTIMIZE data file layout", "https://docs.databricks.com/aws/en/tables/operations/optimize"],
  cluster: ["Databricks: liquid clustering", "https://docs.databricks.com/aws/en/tables/clustering"],
  iceberg: ["Apache Iceberg: table spec", "https://iceberg.apache.org/spec/"],
  dbxFree: ["Databricks Free Edition", "https://docs.databricks.com/aws/en/getting-started/free-edition"],
  // Airflow, dbt
  afConcepts: ["Airflow: core concepts", "https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/index.html"],
  afDocker: ["Airflow: run it with Docker Compose", "https://airflow.apache.org/docs/apache-airflow/stable/howto/docker-compose/index.html"],
  afTutorial: ["Airflow: tutorials", "https://airflow.apache.org/docs/apache-airflow/stable/tutorial/index.html"],
  afBest: ["Airflow: best practices", "https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html"],
  dbtModels: ["dbt: SQL models", "https://docs.getdbt.com/docs/build/sql-models"],
  dbtSources: ["dbt: sources", "https://docs.getdbt.com/docs/build/sources"],
  dbtTests: ["dbt: data tests", "https://docs.getdbt.com/docs/build/data-tests"],
  dbtSnap: ["dbt: snapshots (SCD Type 2)", "https://docs.getdbt.com/docs/build/snapshots"],
  dbtInc: ["dbt: incremental models", "https://docs.getdbt.com/docs/build/incremental-models"],
  dbtDbx: ["dbt: Databricks setup", "https://docs.getdbt.com/docs/local/connect-data-platform/databricks-setup"],
  dbtStruct: ["dbt: how to structure a project", "https://docs.getdbt.com/best-practices/how-we-structure/1-guide-overview"],
  olist: ["Olist e-commerce dataset (Kaggle)", "https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce"],
  // AWS, streaming
  s3: ["AWS: what is S3", "https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html"],
  iam: ["AWS: IAM introduction", "https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html"],
  glue: ["AWS: what is Glue", "https://docs.aws.amazon.com/glue/latest/dg/what-is-glue.html"],
  athena: ["AWS: Athena performance tuning", "https://docs.aws.amazon.com/athena/latest/ug/performance-tuning.html"],
  kafka: ["Apache Kafka: introduction", "https://kafka.apache.org/intro"],
  // GenAI
  ragDbx: ["Databricks: RAG guide", "https://docs.databricks.com/aws/en/agents/retrieval-augmented-generation"],
  vecDbx: ["Databricks: vector search", "https://docs.databricks.com/aws/en/ai-search/ai-search"],
  sbert: ["Sentence Transformers: quickstart", "https://sbert.net/docs/quickstart.html"],
  sbertSearch: ["Sentence Transformers: semantic search", "https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html"],
  sbertRerank: ["Sentence Transformers: retrieve and re-rank", "https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html"],
  chunk: ["Pinecone: chunking strategies", "https://www.pinecone.io/learn/chunking-strategies/"],
  // Career
  readme: ["GitHub: about READMEs", "https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes"],
  mermaid: ["GitHub: diagrams in Markdown", "https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams"],
  star: ["STAR interview method", "https://en.wikipedia.org/wiki/Situation,_task,_action,_result"],
  naukri: ["Naukri", "https://www.naukri.com/"],
  linkedin: ["LinkedIn Jobs", "https://www.linkedin.com/jobs/"],
  levels: ["Levels.fyi: India salaries", "https://www.levels.fyi/t/software-engineer/locations/india"],
  mockSite: ["Aced (formerly Exponent): practice interviews", "https://www.aced.io/practice"],
  deBook: ["Data Engineering Wiki", "https://dataengineering.wiki/Index"]
};

const WEEKS = [
  { title: "Spark internals and resume", goal: "You can explain 5 fixes for a slow Spark job, and your resume is ready to send.", course: "AWS course, Module 5", days: [
    ["study", "How a Spark job runs", "Lazy evaluation, then jobs, stages and tasks. Notice that a shuffle starts a new stage.", "On paper, draw what happens for: read, filter, groupBy, write. Mark the shuffle.", "You can draw it again without notes.", "Solve one easy SQL question.", "Read only the glossary table and write what a stage is.", "sparkCluster sparkRdd dl"],
    ["study", "Broadcast join vs sort-merge join", "How each join moves data, and when Spark picks a broadcast join.", "Join a small and a large DataFrame. Run explain() with and without a broadcast hint.", "You can say when to use each join, in two sentences.", "Find the join in the Spark UI.", "Write one sentence each on broadcast and sort-merge.", "sparkSqlTune sparkUi"],
    ["study", "Data skew, salting and AQE", "Why one task can run far longer than the rest, and what adaptive execution fixes by itself.", "Create a skewed key, then write the salted version of the join.", "You can explain one skew fix aloud in a minute.", "Solve one easy SQL question.", "Read the skew join section and write one symptom of skew.", "sparkSqlTune dl"],
    ["jobs", "Resume: add your strongest project", "Read three job posts you like. Underline the skills all three repeat.", "Write 2 bullets for your strongest recent project: what you built, how, and the result. No confidential details.", "Two true bullets you can defend for 10 minutes.", "Shorten your summary to three lines.", "Write one rough bullet. Do not polish it.", "naukri linkedin"],
    ["study", "Memory errors, caching and partitions", "What causes out-of-memory errors. Repartition vs coalesce. When caching helps.", "Write a one-page note: 5 ways to fix a slow Spark job.", "You can list all 5 without looking.", "Solve one SQL question.", "Write the difference between repartition and coalesce.", "sparkTune sparkRdd dl"],
    ["jobs", "Finish the resume and list 20 companies", "Check every skill on the resume. Could you answer three questions on it?", "Fix or soften weak claims, export a PDF, then list 20 companies and anyone you know there.", "The PDF is saved and the list has 20 names.", "Ask one friend to read the resume.", "Write down 5 companies.", "linkedin naukri"],
    ["study", "Explain your main work project", "Read about Bronze, Silver and Gold layers and compare them with your own work.", "Record a 2-minute explanation on your phone. Listen once and note 3 fixes.", "You have a recording and 3 fixes.", "Rest. You earned it.", "Say it aloud once without recording.", "medallion"]
  ]},
  { title: "Data modelling and first applications", goal: "You have modelled e-commerce orders and sent your first 10 applications.", course: "AWS course, Module 8", days: [
    ["study", "Facts, dimensions and grain", "What a fact, a dimension and the grain are. Always choose the grain first.", "For an online store, write 2 facts and 5 dimensions, with the grain of each fact.", "You can define all three in plain words.", "Solve one SQL question.", "Define grain in one sentence with an example.", "kimball dl"],
    ["study", "Star schema for online orders", "Star vs snowflake, and why analysts prefer star schemas.", "Draw a star schema for orders: order lines, customer, product, date, store.", "The drawing fits on one page with keys marked.", "Add returns as a second fact table.", "Sketch only the fact table and its keys.", "kimball"],
    ["study", "SCD Type 2: keep history", "Type 1 overwrites. Type 2 adds a row with valid-from, valid-to and a current flag.", "Write the steps to track a product price change, with a before and after table.", "You can show the rows before and after a change.", "Write it as a MERGE.", "Write the columns an SCD Type 2 table needs.", "merge kimball"],
    ["jobs", "Update Naukri and LinkedIn", "Search your target role and note how recruiters word it.", "Match both profiles to your resume: headline, skills, projects. Check visibility settings before saving.", "Both profiles say the same as your resume.", "Message 2 people about referrals.", "Update just your headline.", "naukri linkedin"],
    ["study", "Window functions: top N and dedup", "ROW_NUMBER vs RANK vs DENSE_RANK.", "Solve both questions below without looking at the solution for 20 minutes.", "2 problems solved, or understood and redone.", "Rewrite one in PySpark.", "Write what each function does with ties.", "windows dlTop dlSal"],
    ["jobs", "Send your first 5 applications", "Pick jobs where you meet about 70% of the requirements.", "Apply to 5 jobs and log each one in the Jobs tab. Ask for 3 referrals.", "5 applications logged.", "Write a short referral message you can reuse.", "Send one application.", "linkedin naukri"],
    ["jobs", "5 more applications and a weekly review", "Look back: which days worked, and what got in the way?", "Apply to 5 more jobs. Then write one thing to change next week.", "10 applications in total and one change chosen.", "Rest.", "Write one line on how the week went.", "linkedin naukri"]
  ]},
  { title: "Timed SQL and Airflow basics", goal: "You can solve medium SQL questions under time, and you have one working DAG.", course: "AWS course, Modules 1 and 6", days: [
    ["study", "Running totals and window frames", "ROWS vs RANGE, and the default frame when you add ORDER BY.", "Solve the rolling average question in 20 minutes.", "You can explain why ROWS and RANGE differ on ties.", "Solve one more medium question.", "Write a running total query from memory.", "frames dlRoll"],
    ["study", "CTEs and recursive CTEs", "How a recursive CTE works: anchor, recursive part, stop.", "Write a recursive query that lists every date in a month.", "It runs and you can explain the stop condition.", "Solve the third transaction question.", "Rewrite one nested query as a CTE.", "cte dlThird"],
    ["study", "Streaks and growth questions", "The streak trick: date minus row number stays constant within a streak.", "Solve the shopping spree question, then year-on-year growth.", "You can explain the streak trick aloud.", "Try the retention question.", "Work through the streak trick on 5 dates by hand.", "dlSpree dlYoy dlRet"],
    ["study", "Airflow: the main ideas", "DAG, task, operator, scheduler, XCom, retries, backfill.", "Draw a daily sales pipeline as a DAG with 4 tasks and retries.", "You can explain what the scheduler does.", "Compare it with a scheduler you have used.", "Define DAG, task and operator.", "afConcepts"],
    ["build", "Run Airflow on your own computer", "Read the Docker Compose steps once before typing anything.", "Start Airflow with Docker, open the UI and run an example DAG.", "One example DAG shows success.", "Find the logs of one task.", "Download the compose file and read it.", "afDocker"],
    ["build", "Write your first DAG", "Skim the tutorial for how tasks are linked.", "Write a 3-task DAG: get a public file, check it is not empty, save it. Add 2 retries.", "Your DAG runs, and fails properly on an empty file.", "Run a backfill for 3 days.", "Write the DAG with empty tasks.", "afTutorial afBest olist"],
    ["jobs", "10 applications and a weekly review", "Check which applications got replies, and what they had in common.", "Send 10 applications, log them, and ask for 5 referrals.", "10 more logged and one change chosen.", "Rest.", "Send 2 applications.", "linkedin naukri"]
  ]},
  { title: "Project 1: dbt pipeline", goal: "A public e-commerce dataset flows from raw files to tested tables.", course: "dbt course", days: [
    ["build", "Set up dbt and load the data", "What dbt does and does not do. It transforms; it does not load.", "On Databricks Free Edition, load the Olist CSV files and connect dbt.", "dbt debug passes and raw tables exist.", "Write the project goal in your README.", "Download the dataset and look at 2 files.", "dbtDbx dbxFree olist"],
    ["build", "Staging models", "sources, ref(), and the staging, intermediate, marts layout.", "Build staging models for orders, items, customers and products.", "4 models build with clean names and types.", "Add descriptions in YAML.", "Build just the orders model.", "dbtModels dbtSources dbtStruct"],
    ["build", "Star schema and tests", "Built-in tests: unique, not_null, relationships, accepted_values.", "Build fct_order_items and 2 dimensions. Add at least 6 tests.", "dbt build passes.", "Break one row on purpose and watch the test fail.", "Add 2 tests to one model.", "dbtTests dbtModels"],
    ["build", "Snapshot for history", "How dbt snapshots create SCD Type 2 tables.", "Snapshot products, change a value, run again and check the history.", "One product shows 2 versions.", "Explain check vs timestamp strategy.", "Read the snapshot page and write its key columns.", "dbtSnap"],
    ["build", "Incremental model", "Why incremental models save time, and how they can go wrong with late data.", "Make the fact table incremental with a unique key.", "The second run processes fewer rows.", "Handle rows that arrive 3 days late.", "Write what is_incremental() does.", "dbtInc"],
    ["build", "Run it all from Airflow", "Read the best practices on idempotent tasks.", "Make a DAG: load, dbt run, dbt test. Use a BashOperator to keep it simple.", "One click runs the whole pipeline.", "Add a failure alert.", "Write the DAG outline.", "afBest afTutorial"],
    ["jobs", "10 applications and a weekly review", "Fewer than 3 recruiter calls after about 30 applications? Rework the top third of the resume.", "Send 10 applications, log them, and ask for 5 referrals.", "10 more logged and one change chosen.", "Rest.", "Send 2 applications.", "linkedin naukri"]
  ]},
  { title: "AWS basics and publishing", goal: "Project 1 is public and clear, and you have done one mock interview.", course: "AWS course, Module 12", days: [
    ["study", "S3 and IAM", "Buckets, prefixes, storage classes. Users vs roles vs policies.", "Write how a pipeline should get S3 access safely, and why a role beats access keys.", "You can explain roles vs users.", "Write a read-only policy for one prefix.", "Write what an IAM role is.", "s3 iam"],
    ["study", "Glue and Athena", "Data Catalog, crawlers, Glue jobs. Athena bills by data scanned.", "Write 4 ways to lower an Athena bill, and compare Glue with Databricks.", "You can explain partitioning and Parquet savings.", "Solve one SQL question.", "Write what the Glue Data Catalog stores.", "glue athena dl"],
    ["build", "Write the Project 1 README", "What a stranger needs: the problem, the design, how to run it, the result.", "Write the README and add an architecture diagram.", "Someone could understand it in 2 minutes.", "Add screenshots.", "Write only the problem and the result.", "readme mermaid"],
    ["build", "Publish Project 1", "Check for keys, tokens and private data before you push.", "Push to GitHub and test the setup steps from a fresh folder.", "The repo opens and the steps work.", "Replace a weak resume project with this one.", "Search the project for passwords and tokens.", "readme"],
    ["mock", "Your introduction and hard questions", "A good introduction: now, before, next. Sixty seconds.", "Write and rehearse your introduction, why you want to move, and why this role.", "All 3 answers feel natural aloud.", "Record yourself and fix one habit.", "Say your introduction twice.", "star"],
    ["mock", "Mock interview 1", "Agree the format first: 20 min SQL, 20 min Spark, 20 min project.", "Do it with a friend, a practice site, or alone with a timer. Write down every miss.", "Your misses are in the Questions list.", "Study the worst miss.", "Answer one question aloud.", "mockSite deBook"],
    ["jobs", "10 applications and a halfway decision", "Look at your numbers: applications, calls, interviews. Decide from these, not from mood.", "Send 10 applications. Write your next career decision and what evidence it needs.", "10 logged and the decision written privately.", "Rest.", "Check your numbers in the Jobs tab.", "linkedin naukri"]
  ]},
  { title: "Project 2: search over reviews", goal: "You can search public product reviews by meaning.", course: "AWS course, Module 7", days: [
    ["study", "How RAG works", "Documents, chunks, embeddings, search, answer. Tokens and context window.", "Draw the full flow and mark where each step can go wrong.", "You can explain it to someone non-technical.", "Compare RAG with fine-tuning.", "Write the 5 steps in order.", "ragDbx"],
    ["study", "Embeddings", "Text becomes numbers; similar meaning means close numbers.", "Embed 10 sentences and print the most similar pairs.", "The pairs make sense to you.", "Try one confusing pair.", "Write what cosine similarity measures.", "sbert"],
    ["study", "Chunking", "Chunk size, overlap, and why bad chunks give bad answers.", "Split one long page in 2 ways and compare the chunks.", "You can defend one chunk size for reviews.", "Solve one SQL question.", "Write one risk of tiny chunks and one of huge ones.", "chunk dl"],
    ["build", "Prepare the reviews", "Look at the review columns, languages and empty values.", "Clean the Olist reviews with PySpark and keep the product and order IDs.", "A clean table with a row count you can explain.", "Add 2 data checks.", "Count the empty reviews.", "olist pyspark"],
    ["build", "Create the embeddings", "Batching, and why you store the model name with the vectors.", "Embed a sample of 2,000 reviews and save them with their IDs. Use a multilingual model, as Olist is in Portuguese.", "Vectors are saved and reload correctly.", "Time it for the full dataset.", "Embed 50 reviews.", "sbert"],
    ["build", "Search by meaning", "Exact search is fine at a small size. Vector indexes help at a large one.", "Write search(question) that returns the 5 closest reviews.", "5 real questions return sensible reviews.", "Read how a managed vector index works.", "Run one search and judge it.", "sbertSearch vecDbx"],
    ["jobs", "10 applications and a weekly review", "Which resume version got more replies?", "Send 10 applications, log them, and ask for 5 referrals.", "10 more logged and one change chosen.", "Rest.", "Send 2 applications.", "linkedin naukri"]
  ]},
  { title: "Project 2: answers you can measure", goal: "Your assistant answers with sources, and you have numbers to prove quality.", course: "AWS course, Modules 7 and 10", days: [
    ["build", "Answers with sources", "Tell the model to use only the given reviews and to say when it does not know.", "Connect search to an LLM and show the review IDs behind each answer.", "Every answer shows its sources.", "Log the tokens and cost.", "Write the prompt.", "ragDbx"],
    ["build", "Write 30 test questions", "Good tests include easy, hard and unanswerable questions.", "Write 30 questions with the reviews that should be found.", "30 rows saved, including 5 with no answer.", "Ask a friend for 3 questions.", "Write 5 questions.", "ragDbx"],
    ["build", "Measure the search", "Hit rate: how often a right review is in the top 5.", "Score all 30 questions and save the result as your baseline.", "You have a hit rate and 3 failure examples.", "Score the unanswerable ones separately.", "Score 5 questions by hand.", "ragDbx sbertSearch"],
    ["build", "Improve one thing", "Reranking: search wide, then re-order the best few.", "Change one thing only, then measure again.", "You have before and after numbers, even if worse.", "Try a different chunk size.", "Pick the change and write why.", "sbertRerank"],
    ["build", "Write the Project 2 README", "Honest limits make a project more believable.", "Write the problem, design, results table and 3 limits.", "The results table is in the README.", "Add a diagram.", "Write the 3 limits.", "readme mermaid"],
    ["build", "Publish and update your profiles", "Check for API keys before you push.", "Push it. Add both projects to your resume, LinkedIn and Naukri.", "Links work when you are logged out.", "Write a short LinkedIn post.", "Search the project for API keys.", "readme linkedin"],
    ["jobs", "10 applications and a weekly review", "You can now apply for AI data roles too.", "Send 10 applications with the new resume. Include 3 AI data roles.", "10 more logged and one change chosen.", "Rest.", "Send 2 applications.", "linkedin naukri"]
  ]},
  { title: "Pipeline design and streaming", goal: "You can design one batch and one streaming pipeline on a whiteboard.", course: "AWS course, Modules 3 and 5", days: [
    ["study", "A method for design questions", "Ask first: users, volume, freshness, failure, cost. Then draw.", "Write your own one-page template: questions, sources, storage, transform, serve, monitor.", "The template fits on a page.", "Read one design article.", "Write 5 questions to ask first.", "deBook medallion"],
    ["study", "Reruns, late data and backfills", "Idempotent means running twice gives the same result.", "Explain how you would backfill 30 days without duplicates.", "You can give 2 safe ways to rerun a load.", "Relate it to a real failure you fixed.", "Define idempotent with an example.", "afBest merge"],
    ["study", "Kafka concepts", "Topics, partitions, offsets, consumer groups. Order holds only inside a partition.", "Draw 1 topic, 3 partitions and 2 consumer groups.", "You can explain what happens when a consumer dies.", "Learn at-least-once vs exactly-once.", "Write what an offset is.", "kafka"],
    ["study", "Streaming with Spark", "Micro-batches, checkpoints, watermarks and output modes.", "Write a 10-minute windowed count with a watermark.", "You can explain what a watermark drops.", "Run it on sample files.", "Write why checkpoints matter.", "sparkStream"],
    ["mock", "Design: daily sales pipeline", "Re-read your template. Nothing new today.", "In 35 minutes, design daily order reporting for 3 brands. Speak aloud as you draw.", "You covered failure, quality and cost.", "Redo the weakest part.", "Draw only the main boxes.", "deBook medallion"],
    ["mock", "Design: live website events", "Decide first whether the business truly needs seconds or just minutes.", "In 35 minutes, design a live events pipeline with late and duplicate events.", "You can defend streaming vs batch.", "Estimate the daily data volume.", "List 3 ways events can go wrong.", "kafka sparkStream"],
    ["jobs", "10 applications and a weekly review", "No calls: fix the resume. Calls but no offers: fix the interview skills.", "Send 10 applications and follow up on 5 old ones.", "10 logged, 5 followed up.", "Rest.", "Follow up on 2.", "linkedin naukri"]
  ]},
  { title: "Mock interviews", goal: "You have done two more mocks and closed your biggest gaps.", course: "Revision only. No new modules.", days: [
    ["mock", "Timed SQL set", "Read the question twice and say your plan before typing.", "3 medium questions in 60 minutes.", "3 attempted, misses written down.", "Redo one from scratch.", "Solve one easy question.", "dl"],
    ["mock", "PySpark from a blank file", "Review groupBy, window, join and explode syntax.", "Without help, code: top N per group, dedup by latest, and sessionise events.", "All 3 run.", "Add tests for one.", "Write dedup by latest from memory.", "pyspark"],
    ["mock", "Mock interview 2: technical", "Same format as the first one, so you can compare.", "60 minutes: SQL, Spark and one design question.", "Your misses are in the Questions list.", "Compare them with mock 1.", "Answer one missed question aloud.", "mockSite deBook"],
    ["study", "Fix your weakest topic", "Open the Questions list and choose the most repeated topic.", "Study only that. Then teach it aloud for 3 minutes.", "You can answer it without notes.", "Fix a second one.", "Fix one question.", "deBook sparkSqlTune"],
    ["mock", "Defend your projects", "Interviewers ask why, not what.", "Answer aloud for each project: why this tool, what broke, what you would change.", "6 clear answers.", "Ask a friend for hard questions.", "Answer one why question.", "star"],
    ["mock", "Mock interview 3: full round", "Dress and sit as if it is real.", "60 to 90 minutes: introduction, technical, project, your questions.", "You finished without stopping.", "Write 3 improvements.", "Rehearse your introduction.", "mockSite"],
    ["jobs", "10 applications and a weekly review", "Quality matters more now. Choose jobs that match closely.", "Send 10 applications and ask 5 people for referrals.", "10 more logged and one change chosen.", "Rest.", "Send 2 applications.", "linkedin naukri"]
  ]},
  { title: "Work stories and table formats", goal: "You have 5 strong work stories and a clear Delta vs Iceberg answer.", course: "AWS course, Modules 9 and 10", days: [
    ["mock", "Stories 1 and 2", "Use situation, task, action, result. Spend most time on action.", "Write a pipeline you improved and a hard bug you solved.", "Each takes under 2 minutes.", "Add one number to each.", "Write one story in 4 lines.", "star"],
    ["study", "Delta Lake internals", "Transaction log, time travel, OPTIMIZE and liquid clustering.", "Look at a table's history, then run OPTIMIZE and compare the file counts.", "You can explain how Delta gives ACID.", "Learn deletion vectors.", "Write what the transaction log stores.", "deltaDocs deltaOpt cluster"],
    ["study", "Delta vs Iceberg", "Iceberg uses metadata files, manifests and a catalog.", "Make a 5-row comparison table.", "You can answer in 90 seconds without taking sides.", "Compare copy-on-write and merge-on-read.", "Write 2 similarities.", "iceberg deltaDocs"],
    ["mock", "Stories 3 and 4", "Choose a time you cut cost and a time you disagreed with someone.", "Write both and say them aloud.", "Each takes under 2 minutes.", "Prepare for: what would you do differently?", "Write one story in 4 lines.", "star"],
    ["mock", "Mixed coding set", "Warm up with one easy question.", "2 SQL and 1 PySpark question in 60 minutes.", "3 attempted, misses written down.", "Redo one.", "Solve one easy question.", "dl pyspark"],
    ["mock", "Story 5 and a full rehearsal", "The last story: something that failed and what you learned.", "Write it, then rehearse all 5 in a row.", "5 stories in about 10 minutes.", "Record and listen once.", "Rehearse your best story.", "star"],
    ["jobs", "Applications and follow-ups", "Interviews come first now. Lower the application count if you are busy.", "Send 5 to 10 applications and follow up with every active recruiter.", "Everything active has a next step.", "Rest.", "Send one follow-up.", "linkedin naukri"]
  ]},
  { title: "Final rounds", goal: "You are ready for final rounds and know your numbers.", course: "Revision only. No new modules.", days: [
    ["mock", "Timed design question", "Re-read your one-page template.", "Design a customer 360 table in 40 minutes, speaking aloud.", "You covered quality, privacy and cost.", "Redo the weakest part.", "List the data sources.", "deBook"],
    ["jobs", "Research your active companies", "Read what they sell, how they earn, and their tech blog.", "Write half a page for each company you are talking to.", "Each has 3 facts and 2 questions.", "Find a current employee to speak to.", "Research one company.", "linkedin"],
    ["study", "Spark rapid revision", "Use your notes from week 1.", "Answer aloud: skew, joins, shuffles, memory, small files, AQE, caching.", "7 answers under a minute each.", "Solve one SQL question.", "Answer 2 of them.", "sparkSqlTune sparkTune"],
    ["mock", "Questions to ask them", "Good questions show how you think.", "Write 6: team, data stack, on-call, success, growth, why the role is open.", "6 questions saved.", "Practise closing an interview.", "Write 2 questions.", "star"],
    ["jobs", "Know your numbers", "Compare several sources. Self-reported pay varies a lot.", "Write your target, your acceptable number and your walk-away number. Keep them private.", "3 numbers written.", "List what matters besides pay.", "Check one salary source.", "levels"],
    ["mock", "Full practice day", "Plan two rounds with a break between them.", "Do one technical and one project round.", "Both finished.", "Rest properly.", "Rehearse your introduction.", "mockSite"],
    ["jobs", "Follow-ups and a weekly review", "Silence is normal. One polite follow-up is fine.", "Follow up on everything older than 5 days. Send 5 applications.", "Every process has a next step.", "Rest.", "Send one follow-up.", "linkedin naukri"]
  ]},
  { title: "Offers and next steps", goal: "You have accepted a written offer, or you have a clear plan from real feedback.", course: "Revision only. No new modules.", days: [
    ["mock", "Practise negotiating", "Be polite, specific and patient. Ask, then stop talking.", "Write and rehearse your answer to: what salary do you expect?", "You can say it calmly.", "Practise asking for time to decide.", "Say your answer twice.", "levels"],
    ["jobs", "Compare offers fairly", "Fixed pay, variable pay, stock, notice, location, role and manager.", "Make a comparison table, or a blank one ready to use.", "Fixed and variable pay are separate.", "Write your non-negotiables.", "List your top 3 priorities.", "levels"],
    ["jobs", "Notice period and paperwork", "Get the offer in writing before you act on it.", "List questions for HR: joining date, notice buyout, bonus terms, background check.", "The list is ready.", "Read your current contract's notice terms.", "Write 2 questions.", "linkedin"],
    ["study", "Clear your missed questions", "Open the Questions list and sort by what keeps repeating.", "Close 5 questions.", "5 fewer open questions.", "Close 3 more.", "Close one.", "deBook dl"],
    ["jobs", "Contact warm leads", "People you already spoke to are your best leads.", "Message 10 recruiters, referrers or interviewers.", "10 messages sent.", "Thank someone who helped you.", "Send 2 messages.", "linkedin"],
    ["mock", "Final mock, or a real rest", "If you have an interview soon, practise. If not, rest.", "One mock, or a full day off. Both count.", "You chose on purpose.", "Nothing extra today.", "Rest counts.", "mockSite"],
    ["jobs", "Look back and plan ahead", "Compare your numbers with week 2.", "Write what worked, what did not, and your plan for the next 4 weeks.", "One page written.", "Celebrate. 12 weeks is real work.", "Write 3 wins.", "deBook"]
  ]}
];
