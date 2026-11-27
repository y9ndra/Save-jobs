// A small job board: a JSON API and one page. Run with `npm start`.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { findJob, loadJobs, searchJobs } from "./lib/jobs.js";

const PORT = Number(process.env.PORT ?? 3000);

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

export function createApp({ savedPath = new URL("./saved.json", import.meta.url) } = {}) {
  // Keep file operations in order so simultaneous saves do not overwrite each other.
  let pending = Promise.resolve();
  function withSavedJobs(action) {
    const result = pending.then(async () => {
      let ids;
      try {
        ids = JSON.parse(await readFile(savedPath, "utf8"));
      } catch (err) {
        if (err.code !== "ENOENT") throw err;
        ids = [];
      }
      return action(ids);
    });
    pending = result.catch(() => {});
    return result;
  }

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "GET" && url.pathname === "/api/jobs") {
        const jobs = await loadJobs();
        return sendJson(res, 200, searchJobs(jobs, url.searchParams.get("q")));
      }
      if (req.method === "GET" && url.pathname === "/api/saved") {
        const jobs = await loadJobs();
        const saved = await withSavedJobs((ids) => ids.map((id) => findJob(jobs, id)).filter(Boolean));
        return sendJson(res, 200, saved);
      }
      if (req.method === "POST" && url.pathname === "/api/saved") {
        let raw = "";
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 4096) return sendJson(res, 413, { error: "Request body is too large" });
        }
        let body;
        try {
          body = JSON.parse(raw);
        } catch {
          return sendJson(res, 400, { error: "Request body must be valid JSON" });
        }
        if (!body || typeof body.jobId !== "string" || !body.jobId.trim()) {
          return sendJson(res, 400, { error: "A jobId is required" });
        }
        const job = findJob(await loadJobs(), body.jobId);
        if (!job) return sendJson(res, 404, { error: "Job not found" });
        await withSavedJobs(async (ids) => {
          if (!ids.includes(job.id)) {
            ids.push(job.id);
            await writeFile(savedPath, JSON.stringify(ids, null, 2) + "\n");
          }
        });
        return sendJson(res, 200, job);
      }
      if (req.method === "DELETE" && url.pathname.startsWith("/api/saved/")) {
        let id;
        try {
          id = decodeURIComponent(url.pathname.slice("/api/saved/".length));
        } catch {
          return sendJson(res, 400, { error: "Invalid job ID" });
        }
        if (!findJob(await loadJobs(), id)) return sendJson(res, 404, { error: "Job not found" });
        await withSavedJobs(async (ids) => {
          const remaining = ids.filter((savedId) => savedId !== id);
          if (remaining.length !== ids.length) {
            await writeFile(savedPath, JSON.stringify(remaining, null, 2) + "\n");
          }
        });
        return sendJson(res, 200, { ok: true });
      }
      if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/app.js")) {
        const file = url.pathname === "/" ? "index.html" : "app.js";
        const type = file.endsWith(".html") ? "text/html" : "text/javascript";
        const body = await readFile(new URL(`./public/${file}`, import.meta.url));
        res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
        return res.end(body);
      }
      sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { error: "Something went wrong" });
    }
  });
}

// Started directly (npm start), not imported by a test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(PORT, () => console.log(`Job board on http://localhost:${PORT}`));
}
