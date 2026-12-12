function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function link(label, address) {
  const node = element("a", label);
  const url = new URL(address);
  if (url.protocol === "https:") node.href = url.href;
  return node;
}
function card(project) {
  const node = element("article", "", "project-card");
  node.dataset.tags = JSON.stringify(project.tags);
  const title = element("h2");
  title.append(project.url ? link(project.title, project.url) : project.title);
  const tags = element("div", "", "card-tags");
  tags.append(...project.tags.map(t => element("span", "#"+t, "card-tag")));
  node.append(title, element("p", project.description), tags);
  if (!project.url) return node;
  node.append(element("h3","Latest change"), element("p",project.latest));
  const details = element("details");
  details.append(element("summary","Evidence and industry examples"));
  for (const url of project.evidence) {
    const row = element("p");
    row.append(link(decodeURI(new URL(url).pathname.split("/").pop()), url));
    details.append(row);
  }
  for (const entry of project.industry) {
    const row = element("p");
    row.append(link(entry.company,entry.url), " ? "+entry.use);
    details.append(row);
  }
  node.append(details);
  return node;
}
function applyFilters() {
  const activeTags = [
    ...document.querySelectorAll(".tag-btn.active"), // The 3 dots expand ".tag-btn.active" elements to a normal array
  ].map((b) => b.dataset.tag);

  const searchText = document
    .getElementById("heroSearch")
    .value.trim()
    .toLowerCase();

  const cards = document.querySelectorAll("#projectsGrid .project-card");
  let visibleCount = 0;

  cards.forEach((card) => {
    const cardTags = JSON.parse(card.dataset.tags);
    const title = card.querySelector("h2").textContent.toLowerCase();
    const desc = card.querySelector("p").textContent.toLowerCase();

    const tagMatch =
      activeTags.length === 0 ||
      activeTags.every((tag) => cardTags.includes(tag));

    const textMatch =
      searchText === "" ||
      title.includes(searchText) ||
      desc.includes(searchText);

    const visible = tagMatch && textMatch;
    card.style.display = visible ? "" : "none";
    if (visible) visibleCount++;
  });

  document.getElementById("noResults").hidden = visibleCount > 0;
}

// ── Mode Switch ───────────────────────────────────────────────
function initModeSwitch() {
  const btn = document.getElementById("modeSwitch");
  const searchSection = document.getElementById("searchMode");
  const timelineSection = document.getElementById("timelineMode");
  const searchLabel = document.getElementById("searchLabel");
  const timelineLabel = document.getElementById("timelineLabel");

  btn.addEventListener("click", () => {
    const isSearch = btn.getAttribute("aria-pressed") === "false";

    if (isSearch) {
      // Switch to Timeline
      btn.setAttribute("aria-pressed", "true");
      searchSection.classList.remove("active");
      timelineSection.classList.add("active");
      searchLabel.classList.remove("active");
      timelineLabel.classList.add("active");
    } else {
      // Switch to Search
      btn.setAttribute("aria-pressed", "false");
      timelineSection.classList.remove("active");
      searchSection.classList.add("active");
      timelineLabel.classList.remove("active");
      searchLabel.classList.add("active");
    }
  });
}

// ── Tag Button Clicks ─────────────────────────────────────────
function initTagButtons() {
  document.querySelectorAll(".tag-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      btn.classList.toggle("active");
      applyFilters();
    });
  });

  document.getElementById("clearFilters").addEventListener("click", () => {
    document.querySelectorAll(".tag-btn.active").forEach((b) =>
      b.classList.remove("active")
    );
    document.getElementById("heroSearch").value = "";
    applyFilters();
  });
}

// ── Live Search ───────────────────────────────────────────────
function initSearch() {
  document
    .getElementById("heroSearch")
    .addEventListener("input", applyFilters);
}

// ── Init ──────────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", async () => {
  initModeSwitch();
  const status = document.getElementById("projectStatus");
  try {
    let response = await fetch("data/projects.json");
    const starter = response.status === 404;
    if (starter) response = await fetch("data/starter.json");
    if (!response.ok) throw Error("Snapshot unavailable");
    const payload = await response.json();
    const {projects, version} = starter ? {projects:payload, version:1} : payload;
    if (version !== 1 || !Array.isArray(projects)) throw Error("Unknown snapshot");
    if (payload.monitorUrl) {
      document.querySelector("header nav").append(link("Project Monitor", payload.monitorUrl));
    }
    const tags = [...new Set(projects.flatMap(p => p.tags))].sort();
    document.querySelector(".tag-list").replaceChildren(...tags.map(tag => {
      const button = element("button", "#"+tag, "tag-btn");
      button.dataset.tag = tag;
      return button;
    }));
    document.getElementById("projectsGrid").replaceChildren(...projects.map(card));
    document.getElementById("projectTimeline").replaceChildren(...projects.map(p => {
      const item = element("div", "", "timeline-item");
      item.append(card(p), element("div", starter ? p.date : new Date(p.date).toLocaleDateString(), "item-date"));
      return item;
    }));
    status.textContent = projects.length ? "" : "No active projects have been published yet.";
    initTagButtons();
    initSearch();
  } catch {
    status.textContent = "Project data is unavailable. Please try again later.";
  }
});
