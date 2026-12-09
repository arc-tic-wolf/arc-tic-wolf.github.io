(function () {
  const DATA_URL = "data/timeline.json";
  const DRAFT_KEY = "arc_timeline_draft_v1";

  // Fallback entries so local file:// previews or offline visits never break
  const FALLBACK_ENTRIES = [
    {
      title: "Judge at BRACU CSE471 project showcase",
      description: "I was cordially invited to be one of four judges with special recognition as a proud BRACU CSE Alumni",
      date: "2026-09-06"
    },
    {
      title: "Judge at AI Hackathon of Sciblitz 2.0 from IEEE CUET",
      description: "My first time experience as a remote judge to evaluate several promising projects.",
      date: "2026-07-09",
      link: "https://drive.google.com/file/d/1ECBEl19oK4FmWsLYnLKb4RZwgqTHXpv8/view?usp=drivesdk",
      linkLabel: "View Certificate of Appreciation"
    },
    {
      title: "Research Assistantship at BU Biotech Grid, BRAC University",
      description: "Conducted field research under Dr. Iftekhar Bin Naser on public knowledge, attitudes and behaviour surrounding COVID-19 vaccines in Bangladesh.",
      date: "2021-07-27",
      link: "https://drive.google.com/file/d/1dOUAxbaccCt5pibD1OlTRhwygj_yQ0cp/view?usp=drivesdk",
      linkLabel: "View Recommendation Letter"
    },
    {
      title: "CVIS Hands-on AR & VR Training Program",
      description: "Completed ten hands-on sessions on Virtual and Augmented Reality organized by the CVIS Research Lab at BRAC University in collaboration with Battery Low Interactive Ltd.",
      date: "2019-04-30",
      link: "https://drive.google.com/file/d/1i1JyIKdaDBuweYK-aK0Ufwrxkp66Qma8/view?usp=drivesdk",
      linkLabel: "View Certificate"
    },
    {
      title: "Programming Language Activity at Residential Campus, BRAC University",
      description: "Successfully completed the Programming Language activity during Summer 2018 (May 6 to August 4, 2018).",
      date: "2018-08-04",
      link: "https://drive.google.com/file/d/1EGT3-ZPj66H5vL7vNIZKjZeVhkiTV2KT/view?usp=drivesdk",
      linkLabel: "View Certificate of Attendance"
    }
  ];

  const dateFormatter = new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  function isValidEntry(entry) {
    return entry && typeof entry.title === "string" && entry.title.trim()
      && typeof entry.description === "string" && entry.description.trim()
      && typeof entry.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
      && !Number.isNaN(Date.parse(`${entry.date}T00:00:00`));
  }

  function cleanEntries(entries) {
    return (Array.isArray(entries) ? entries : [])
      .filter(isValidEntry)
      .map((entry) => {
        const cleaned = {
          title: entry.title.trim(),
          description: entry.description.trim(),
          date: entry.date
        };
        if (typeof entry.link === "string" && entry.link.trim()) {
          cleaned.link = entry.link.trim();
          cleaned.linkLabel = (typeof entry.linkLabel === "string" && entry.linkLabel.trim())
            ? entry.linkLabel.trim()
            : "View Credential";
        }
        return cleaned;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  function formatDate(date) {
    return dateFormatter.format(new Date(`${date}T00:00:00`));
  }

  function getDraft() {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? cleanEntries(parsed) : null;
    } catch (_) {
      return null;
    }
  }

  function saveDraft(entries) {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(cleanEntries(entries)));
      return true;
    } catch (_) {
      return false;
    }
  }

  function clearDraft() {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch (_) {
      // ignore storage errors
    }
  }

  async function loadPublishedEntries() {
    try {
      const response = await fetch(DATA_URL, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return cleanEntries(await response.json());
    } catch (_) {
      return cleanEntries(FALLBACK_ENTRIES);
    }
  }

  async function loadEntries(options) {
    const preferDraft = !options || options.useDraft !== false;
    if (preferDraft) {
      const draft = getDraft();
      if (draft) return { entries: draft, isDraft: true };
    }
    const published = await loadPublishedEntries();
    return { entries: published, isDraft: false };
  }

  function renderPublic(entries, targetSelector, maxItems) {
    const container = document.querySelector(targetSelector || "#timeline");
    if (!container) return;
    container.replaceChildren();

    const list = typeof maxItems === "number" ? entries.slice(0, maxItems) : entries;
    if (!list.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.innerHTML = "<h3>No timeline updates yet</h3><p>New updates will appear here as they are added.</p>";
      container.append(empty);
      return;
    }

    const timeline = document.createElement("div");
    timeline.className = "timeline";
    list.forEach((entry) => {
      const item = document.createElement("article");
      item.className = "timeline-entry";

      const dateEl = document.createElement("div");
      dateEl.className = "timeline-date";
      dateEl.textContent = formatDate(entry.date);

      const titleEl = document.createElement("h3");
      titleEl.textContent = entry.title;

      const descEl = document.createElement("p");
      descEl.textContent = entry.description;

      item.append(dateEl, titleEl, descEl);

      if (entry.link) {
        const anchor = document.createElement("a");
        anchor.className = "timeline-link";
        anchor.href = entry.link;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.textContent = `${entry.linkLabel || "View Credential"} ↗`;
        item.append(anchor);
      }

      timeline.append(item);
    });
    container.append(timeline);
  }

  function renderManager(entries, onEdit, onDelete) {
    const container = document.querySelector("#manager-list");
    if (!container) return;
    container.replaceChildren();
    if (!entries.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.innerHTML = "<p>No entries yet. Add your first timeline update above.</p>";
      container.append(empty);
      return;
    }

    const list = document.createElement("div");
    list.className = "manager-list";

    entries.forEach((entry, index) => {
      const item = document.createElement("article");
      item.className = "manager-entry";

      const content = document.createElement("div");
      const dateEl = document.createElement("div");
      dateEl.className = "timeline-date";
      dateEl.textContent = formatDate(entry.date);

      const titleEl = document.createElement("h3");
      titleEl.textContent = entry.title;

      const descEl = document.createElement("p");
      descEl.textContent = entry.description;

      content.append(dateEl, titleEl, descEl);
      if (entry.link) {
        const anchor = document.createElement("a");
        anchor.className = "timeline-link";
        anchor.href = entry.link;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.textContent = `${entry.linkLabel || "View Credential"} ↗`;
        content.append(anchor);
      }

      const actions = document.createElement("div");
      actions.className = "actions";
      const editBtn = document.createElement("button");
      editBtn.className = "btn btn-secondary";
      editBtn.type = "button";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => onEdit(index));

      const delBtn = document.createElement("button");
      delBtn.className = "btn btn-danger";
      delBtn.type = "button";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => onDelete(index));

      actions.append(editBtn, delBtn);
      item.append(content, actions);
      list.append(item);
    });
    container.append(list);
  }

  function showError(message) {
    const container = document.querySelector("#timeline");
    if (container) container.innerHTML = `<div class="empty-state"><h3>Timeline unavailable</h3><p>${message}</p></div>`;
  }

  window.timelineApp = {
    cleanEntries,
    formatDate,
    getDraft,
    saveDraft,
    clearDraft,
    loadPublishedEntries,
    loadEntries,
    renderPublic,
    renderManager,
    showError
  };
}());
