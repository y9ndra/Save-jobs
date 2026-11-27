# Job board starter

A small job board for an insiderOne work sample. It is made up: the jobs and companies are not real.

## Run it

You need Node 20 or newer. There are no packages to install.

```
npm start      # then open http://localhost:3000
npm test       # runs the tests in test/
```

## What is here

- `server.js`: the web server. `GET /api/jobs?q=` lists jobs, `GET /` serves the page.
- `lib/jobs.js`: reading and searching the jobs. Pure functions.
- `jobs.json`: the jobs.
- `public/`: the page and its script.
- `test/`: tests, using Node's built-in test runner.

## Your task

See the work sample brief on insiderOne: add saved jobs (save, list, remove), with tests, and add a short section to this README about what you built.

A small job board with fictional jobs and companies. Search the jobs, save jobs to a list, and remove them when they are no longer needed. Saved jobs remain available after a page reload or server restart.

## Run and test

Node 20 or newer is required. There are no packages to install.

```sh
npm start
```

Open http://localhost:3000. To run the tests, use:

```sh
npm test
```

## Saved jobs

The API supports `POST /api/saved` with a JSON body such as `{"jobId":"j1"}`, `GET /api/saved`, and `DELETE/api/saved/:jobId`. Saving a job more than once keeps one copy; an unknown job ID returns an error.

The server stores saved job IDs in `saved.json` and looks up their details in
`jobs.json`. This keeps the saved file small and avoids duplicating job details.
The list is shared by everyone using the server. Next, I would add accounts and
a database so each student can have a private saved list.

## What I built

A job board where students can search fictional jobs, save jobs, and remove them from a saved list. Saved jobs remain available after a page reload or server restart. Saving a job twice keeps one copy, and an unknown job ID returns an error.

The API provides `POST /api/saved` with a JSON body such as `{"jobId":"j1"}`, `GET /api/saved`, and `DELETE /api/saved/:jobId`.

## How to run it and the tests

Node 20 or newer is required. There are no packages to install.

Start the app:

```sh
npm start
```

Open http://localhost:3000. To run the tests, use:

```sh
npm test
```

## One decision I made and why

The server stores saved job IDs in `saved.json` and looks up their details in `jobs.json`. This keeps the saved file small and avoids duplicating job details.

## What I would do next

The saved list is currently shared by everyone using the server. I would add accounts and a database so each student can have a private saved list.

## Tool used

I used Codex to implement the saved-jobs API and page, add tests, and draft the README. I requested changes to the button alignment and README format.
