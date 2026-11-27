const list = document.getElementById("jobs");
const savedList = document.getElementById("saved-jobs");
const search = document.getElementById("search");
const message = document.getElementById("message");
let jobs = [];
let savedJobs = [];
let searchRequest = 0;
let changingSaved = false;

async function request(url, options) {
  const res = await fetch(url, options);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Request failed");
  return body;
}

function render() {
  const savedIds = new Set(savedJobs.map((job) => job.id));
  function renderList(element, items, saved) {
    element.replaceChildren();
    if (items.length === 0) {
      const li = document.createElement("li");
      li.textContent = saved ? "No saved jobs yet." : "No jobs found.";
      element.append(li);
    }
    for (const job of items) {
      const li = document.createElement("li");
      const description = document.createElement("span");
      description.textContent = `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month.`;
      const button = document.createElement("button");
      button.textContent = saved ? "Remove" : savedIds.has(job.id) ? "Saved" : "Save";
      button.disabled = changingSaved || (!saved && savedIds.has(job.id));
      button.setAttribute("aria-label", `${saved ? "Remove" : "Save"} ${job.title} at ${job.company}`);
      button.addEventListener("click", () => changeSaved(job.id, saved));
      li.append(description, button);
      element.append(li);
    }
  }
  renderList(list, jobs, false);
  renderList(savedList, savedJobs, true);
}

async function show(query = "") {
  const current = ++searchRequest;
  try {
    const result = await request(`/api/jobs?q=${encodeURIComponent(query)}`);
    if (current !== searchRequest) return;
    jobs = result;
    render();
  } catch (err) {
    if (current === searchRequest) message.textContent = `Could not load jobs: ${err.message}`;
  }
}

async function changeSaved(id, remove) {
  changingSaved = true;
  message.textContent = "";
  render();
  try {
    await request(remove ? `/api/saved/${encodeURIComponent(id)}` : "/api/saved", remove
      ? { method: "DELETE" }
      : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId: id }) });
    savedJobs = await request("/api/saved");
  } catch (err) {
    message.textContent = `Could not update saved jobs: ${err.message}`;
  } finally {
    changingSaved = false;
    render();
  }
}

search.addEventListener("input", () => show(search.value));
try {
  savedJobs = await request("/api/saved");
} catch (err) {
  message.textContent = `Could not load saved jobs: ${err.message}`;
}
show();
