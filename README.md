# HireAI

[Open the portal](https://java-hireai-portal.vercel.app) · [Render fallback](https://hireai-portal-emc0.onrender.com) · [Health check](https://hireai-portal-emc0.onrender.com/actuator/health)

HireAI connects a React and TypeScript job board to a Spring Boot API and PostgreSQL. Render also serves a fallback copy of the UI. The free web service may take a few minutes to wake up.

## Try it

- Explore six fictional practice listings, filter by city, work mode or contract, and open a role to check your skills. Sample jobs do not accept applications. Choose **Hide samples** to show recruiter listings only.
- Open **Match lab**, enter a job description and résumé text, and compare technical keywords. Practice cards use the matched and missing terms. The optional MiniLM comparison downloads model files from Hugging Face and computes cosine similarity in the browser. The base comparison sends the supplied text to the Java API. Neither score predicts acceptance.
- Register a recruiter, add a company, then publish a role. New companies are unverified. Use **My listings** to edit, close or reopen jobs.
- In another browser session, register a candidate, save a job and submit an application. Only share information you intend that employer to see. PDF and DOCX résumés up to 10 MB are stored in PostgreSQL and parsed with Apache Tika. Use text-based documents for matching.
- Review candidates under **Applicants**. Advance an application through review and shortlisting, schedule a video interview with an HTTPS link and local date, then record an offer or rejection. Stage notes are visible to the candidate. Open the bell for updates. Withdrawing is final and revokes recruiter access to the attached file.

## Run locally

Install Docker with Compose. From the repository root, create a private .env file with unique values. Never commit it.

```sh
umask 077
test -e .env || printf 'POSTGRES_PASSWORD=%s\nJWT_SECRET=%s\n' "$(openssl rand -hex 24)" "$(openssl rand -hex 48)" > .env
docker compose up --build
```

Open http://localhost:8080. Compose keeps database files on the postgres_data volume. If reusing an older local database, keep its existing password. Prior MinIO or filesystem uploads require separate migration before they can be downloaded from PostgreSQL.

For development use Java 21, Maven 3.9, PostgreSQL 16 with pgvector, and Node 22. Set DATABASE_URL to a PostgreSQL JDBC URL and provide DATABASE_USERNAME, DATABASE_PASSWORD and JWT_SECRET in the Spring environment. Run mvn spring-boot:run in backend and npm install followed by npm run dev in frontend. Vite proxies /api to localhost:8080.

## Testing

Run mvn test from backend and npm run build from frontend. The root Docker build runs both TypeScript checks and Java tests. The smoke test in scripts/smoke.py is for a disposable local deployment. It creates temporary fictional users and a listing, then closes the listing. Use a clean test database.

## Hosting and retention

The optional legacy Render blueprint provisions a free web service and free private database in Singapore. Manual deploys use the root Dockerfile. For existing resources deploy to the current service rather than importing a second blueprint. Preserve the actual database name assigned by Render. Set SPRING_DATASOURCE_URL to jdbc:postgresql://HOST:5432/NAME if overriding the blueprint connection.

**Free PostgreSQL expires after 30 days.** Upgrading the existing database before expiry is the simplest way to preserve data and service continuity. No recurring backup runs in this project. Use a private, encrypted destination for manual exports. They contain accounts, password hashes, application records and uploaded documents.

1. Install PostgreSQL 16 or newer client tools. If working outside Render, temporarily allow only your individual public IP in database networking. Use the external host, database name, username and password from the private dashboard. Avoid putting secrets in scripts or terminal history.
2. Run bash scripts/backup.sh from an encrypted directory outside this repository (use the script's absolute path). It prompts for credentials and checks the archive catalogue. Remove temporary network access afterwards.
3. Before retiring the original instance, test pg_restore --no-owner --no-acl --exit-on-error --dbname=EMPTY_DATABASE ARCHIVE.dump on an empty, private database with pgvector available. Verify record counts and a sample document. Reconfigure the service and rotate secrets when migrating.

[Render backup documentation](https://render.com/docs/postgresql-backups) · [Free plan limits](https://render.com/docs/free)

## Scope

This is a portfolio deployment. Registration does not verify email addresses or company identities. There is no malware scanner, automated off-site backup, transactional email or paid uptime guarantee. Use synthetic profiles until those safeguards and an appropriate privacy and retention policy are in place.

## Split deployment and advanced tools

Vercel serves the Vite project from frontend. The production browser uses the Render API and the root Docker build retains a same-origin fallback. Only allow the actual production origin via FRONTEND_ORIGIN on Render. No database credentials belong in Vite. The API uses a direct TLS connection to Neon with a five-connection maximum and no minimum idle connections. PostgreSQL holds the original PDF and DOCX bytes alongside application records. Monitor storage use and keep independent backups.

- Use the scales on job cards to compare three roles, including pay, experience and skills. Select Skill match in the sort control and enter a comma-separated list to prioritise openings.
- Match lab offers timed interview practice, progress tracking and downloadable notes. Answers stay in the browser and reset when leaving the exercise.
- Applications and Applicants include interactive stage counts, filtering, CSV export and calendar downloads for video interviews. Calendar events default to one hour.
- For an existing v7 Render instance, the one-time import runs only with HIREAI_IMPORT_ENABLED=true and a fresh Neon target. The source DB_HOST, DATABASE_USERNAME and DATABASE_PASSWORD remain distinct from the target SPRING_DATASOURCE_URL, SPRING_DATASOURCE_USERNAME and SPRING_DATASOURCE_PASSWORD. Pause writes with HIREAI_MAINTENANCE=true on the source deployment before taking the snapshot. The target verifies all table copies before committing a portal_import marker. Disable import after verification. Fresh installations do not need these migration flags.

### Career copilot

Open **Ask HireAI** and choose the portal, an individual board or **All employers**. The portal uses published job fields. External roles come from the [Ashby public posting API](https://developers.ashbyhq.com/docs/public-job-posting-api) via an allowlist at `GET /api/v1/jobs/board/{board}`. Results are cached in server memory for 15 minutes per board. Only listed jobs with matching employer links are included. Applications for these jobs happen on the employer site. Dates, availability and terms should be verified there.

- Search uses BM25 scoring, field filters, follow-up references and plain-text evidence. Try “SQL jobs in India” or “Benefits for the first one”. Combined search runs employer requests concurrently, deduplicates employer links and identifies unavailable boards. Portal samples stay separate.
- **Create job brief** uses a bundled multinomial logistic regression model to select source passages. It learns five categories from 100 labeled synthetic snippets with a 25-item synthetic holdout. Rebuild using `python scripts/train-passages.py` with scikit-learn 1.8.0. No user data is used for training. Example-set accuracy does not measure real-world reliability. Review the listing before applying. The separate Match Lab semantic similarity feature can still download MiniLM.
- The Docker build runs the saved résumé integration check in an isolated pgvector stage. It uses the packaged Spring server and the React component in jsdom, tests two temporary accounts, uploads a synthetic PDF, reauthenticates, verifies denial for another account, selects the PDF, ranks sample roles and checks reset and deletion. No production credentials are needed.
- **Résumé & skills** uses pasted text or an explicitly chosen account document. The existing authenticated résumé endpoint verifies ownership. The browser extracts skill names from the active vocabulary, discards the text after successful matching and ranks by keyword overlap. Closing private mode clears matches. A percentage is not a prediction of hiring outcomes.
- Run `cd frontend && node --test retrieval.test.mjs` and `cd backend && mvn test` from the repository root in separate shells.
