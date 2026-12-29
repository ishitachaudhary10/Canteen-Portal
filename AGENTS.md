# AGENTS.md — Canteen Portal Rules

This file captures the mandatory rules from sections 1, 3, and 7 of the project specification. Follow them in every phase.

## 1. How to work

1. Before writing code, produce an implementation plan and task list, then wait for approval.
2. Build one phase at a time. After each phase:
   - Run the tests.
   - Check the UI with the browser agent at **360px** and **desktop** widths.
   - Show a walkthrough with screenshots.
   - Commit to Git.
   - **Stop until approved.**
3. Save and follow the rules in this file throughout the project.
4. Do not add features, libraries, or services that are not listed in the specification without asking.
5. Use the latest stable versions and follow their current official setup steps. Use **JavaScript (ES modules)**, not TypeScript.
6. Keep code simple and readable. Comment the *reason* behind non-obvious decisions.
7. Never claim something works unless you have run it. If a check fails, fix it before moving on.

## 3. Tech stack & structure

| Layer | Choice |
| --- | --- |
| Frontend | React with Vite, React Router, Axios |
| State | Context API (auth and cart only) |
| Styling | Tailwind CSS |
| Backend | Node.js (current LTS), Express |
| Database | MongoDB with Mongoose |
| Auth | JWT in an httpOnly cookie, bcrypt |
| Validation | Zod |
| Tests | Jest, Supertest, mongodb-memory-server |
| Deployment | Docker Compose, Nginx for the client |

The browser reaches data only through the API: **React app <-> Express API <-> MongoDB**.

```
canteen-portal/
  client/src/
    api/  components/  context/  pages/consumer/  pages/vendor/
  server/src/
    config/  models/  routes/  controllers/  middleware/  validators/
    app.js  server.js
  server/tests/
  server/seed/
  docs/
  docker-compose.yml
  .env.example
  AGENTS.md
  README.md
```

## 7. Security

- Hash passwords with `bcrypt`. Require at least 8 characters.
- Check both **role** and **ownership** on every protected route.
- Set the auth cookie to `httpOnly` and `SameSite=Lax`, with an expiry. Control the `Secure` flag with `COOKIE_SECURE`: `false` for local HTTP, `true` in production.
- Rate limit login and registration.
- Validate every body, parameter, and query with Zod.
- Allow only the frontend origin in CORS. Use Helmet.
- Keep secrets in `.env`, commit only `.env.example`, and add `.env` to `.gitignore`.
