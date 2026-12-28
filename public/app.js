const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

  const MOON_ICON = '<svg class="status-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#93876e" stroke-width="1.6"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>';
  const SUN_ICON = '<svg class="status-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#d9bd7c" stroke-width="1.6"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8l1.8-1.8M18 6l1.8-1.8"/></svg>';

  let me = null;
  let permissions = [];
  let canViewAllHours = false;
  let canManageClockins = false;
  let canDoReports = false;
  let canEditMotd = false;
  let canManageAffairs = false;
  let entries = [];
  let personnel = [];
  let iconDefs = {};

  // Renamed people: stored name -> displayName. Everything is stored under
  // the old name; these helpers only change what is shown.
  let displayNames = {};
  let dnPattern = null;
  let dnPatternKey = "";
  function dn(name) { return (name && displayNames[name]) || name; }
  // For free text that may contain a stored name (Activity Log lines).
  function dnText(text) {
    if (!text) return text;
    const keys = Object.keys(displayNames);
    if (!keys.length) return text;
    const key = keys.join("\u0000");
    if (key !== dnPatternKey) {
      const alts = keys.sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      dnPattern = new RegExp("(?<![\\p{L}\\p{N}])(" + alts.join("|") + ")(?![\\p{L}\\p{N}])", "gu");
      dnPatternKey = key;
    }
    return String(text).replace(dnPattern, (m) => displayNames[m] || m);
  }
  let dividers = [];
  let currentWeekKey = null;
  let viewingWeekKey = null;
  let hoursTimer = null;
  let clockPollTimer = null;
  let reports = [];
  let showArchived = false;
  let detailReportId = null;
  let unreadReports = [];
  let editingReportId = null;
  let editingNoteId = null;
  let notices = [];
  let showArchivedNotices = false;
  let detailNoticeId = null;
  let editingNoticeId = null;
  let editingNoticeNoteId = null;

  const whoami = document.getElementById("whoami");
  const clockBtn = document.getElementById("clock-btn");
  const rows = document.getElementById("clock-rows");
  const emptyNote = document.getElementById("clock-empty");
  const personnelList = document.getElementById("personnel-list");
  const personnelEmpty = document.getElementById("personnel-empty");
  const hoursRows = document.getElementById("hours-rows");
  const weekLabel = document.getElementById("week-label");
  const weekPrev = document.getElementById("week-prev");
  const weekNext = document.getElementById("week-next");
  const hoursScope = document.getElementById("hours-scope");
  const maintenanceSection = document.getElementById("maintenance-section");
  const recalcBtn = document.getElementById("recalc-btn");
  const addHoursName = document.getElementById("add-hours-name");
  const addHoursDay = document.getElementById("add-hours-day");
  const addHoursValue = document.getElementById("add-hours-value");
  const addHoursBtn = document.getElementById("add-hours-btn");
  const addHoursNote = document.getElementById("add-hours-note");
  const recalcNote = document.getElementById("recalc-note");
  const reportsNavBtn = document.getElementById("reports-nav-btn");
  const homeHeading = document.getElementById("home-heading");
  const motdEditBtn = document.getElementById("motd-edit-btn");
  const motdMeta = document.getElementById("motd-meta");
  const motdOverlay = document.getElementById("motd-overlay");
  const motdInput = document.getElementById("motd-input");
  const motdError = document.getElementById("motd-error");
  const motdSaveBtn = document.getElementById("motd-save");
  const reportList = document.getElementById("report-list");
  const unreadReportsHeading = document.getElementById("unread-reports-heading");
  const unreadReportsList = document.getElementById("unread-reports-list");
  const affairsGrid = document.getElementById("affairs-grid");
  const affairsEmpty = document.getElementById("affairs-empty");
  const newAffairBtn = document.getElementById("new-affair-btn");
  const showAffairsArchiveToggle = document.getElementById("show-affairs-archive-toggle");
  const affairFormOverlay = document.getElementById("affair-form-overlay");
  const affairFormTitle = document.getElementById("affair-form-title");
  const affairForm = document.getElementById("affair-form");
  const affairFormError = document.getElementById("affair-form-error");
  const affairFormSubmit = document.getElementById("affair-form-submit");
  const afTitle = document.getElementById("af-title");
  const afDescription = document.getElementById("af-description");
  const affairDetailOverlay = document.getElementById("affair-detail-overlay");
  const affairDetailTitle = document.getElementById("affair-detail-title");
  const affairFinishedBadge = document.getElementById("affair-finished-badge");
  const affairDetailEditedNote = document.getElementById("affair-detail-edited-note");
  const affairDetailOpener = document.getElementById("affair-detail-opener");
  const affairDetailTimerLabel = document.getElementById("affair-detail-timer-label");
  const affairDetailTimer = document.getElementById("affair-detail-timer");
  const affairDetailDescription = document.getElementById("affair-detail-description");
  const affairParticipantList = document.getElementById("affair-participant-list");
  const affairNoParticipants = document.getElementById("affair-no-participants");
  const affairDetailEditBtn = document.getElementById("affair-detail-edit-btn");
  const affairDetailFinishBtn = document.getElementById("affair-detail-finish-btn");
  const affairDetailJoinBtn = document.getElementById("affair-detail-join-btn");
  const reportListEmpty = document.getElementById("report-list-empty");
  const showArchivedToggle = document.getElementById("show-archived-toggle");
  const newReportBtn = document.getElementById("new-report-btn");
  const reportFormOverlay = document.getElementById("report-form-overlay");
  const reportFormTitle = document.getElementById("report-form-title");
  const reportForm = document.getElementById("report-form");
  const reportFormError = document.getElementById("report-form-error");
  const reportFormSubmit = document.getElementById("report-form-submit");
  const rfTitle = document.getElementById("rf-title");
  const rfType = document.getElementById("rf-type");
  const rfTypeOtherRow = document.getElementById("rf-type-other-row");
  const rfTypeOther = document.getElementById("rf-type-other");
  const rfDate = document.getElementById("rf-date");
  const rfLocation = document.getElementById("rf-location");
  const rfSector = document.getElementById("rf-sector");
  const rfSeverity = document.getElementById("rf-severity");
  const rfClearance = document.getElementById("rf-clearance");
  const reportSearchForm = document.getElementById("report-search-form");
  const reportSearchInput = document.getElementById("report-search-input");
  const reportSearchClear = document.getElementById("report-search-clear");
  const reportSearchStatus = document.getElementById("report-search-status");
  let reportSearchResults = null; // null = not searching
  let clearanceLevels = [];
  let allClearanceLevels = [];
  const rfVictim = document.getElementById("rf-victim");
  const rfPerpetrator = document.getElementById("rf-perpetrator");
  const rfDescription = document.getElementById("rf-description");
  const rfActions = document.getElementById("rf-actions");
  const detailOverlay = document.getElementById("detail-overlay");
  const detailTitle = document.getElementById("detail-title");
  const detailEditedNote = document.getElementById("detail-edited-note");
  const detailBody = document.getElementById("detail-body");
  const detailArchivedBadge = document.getElementById("detail-archived-badge");
  const detailArchiveBtn = document.getElementById("detail-archive-btn");
  const detailEditBtn = document.getElementById("detail-edit-btn");
  const detailDeleteBtn = document.getElementById("detail-delete-btn");
  const noteList = document.getElementById("note-list");
  const noNotes = document.getElementById("no-notes");
  const noteInput = document.getElementById("note-input");
  const noticesNavBtn = document.getElementById("notices-nav-btn");
  const noticeList = document.getElementById("notice-list");
  const noticeListEmpty = document.getElementById("notice-list-empty");
  const showArchivedNoticesToggle = document.getElementById("show-archived-notices-toggle");
  const newNoticeBtn = document.getElementById("new-notice-btn");
  const noticeFormOverlay = document.getElementById("notice-form-overlay");
  const noticeFormTitle = document.getElementById("notice-form-title");
  const noticeForm = document.getElementById("notice-form");
  const noticeFormError = document.getElementById("notice-form-error");
  const noticeFormSubmit = document.getElementById("notice-form-submit");
  const nfTitle = document.getElementById("nf-title");
  const nfBody = document.getElementById("nf-body");
  const noticeDetailOverlay = document.getElementById("notice-detail-overlay");
  const noticeDetailTitle = document.getElementById("notice-detail-title");
  const noticeDetailArchivedBadge = document.getElementById("notice-detail-archived-badge");
  const noticeDetailEditedNote = document.getElementById("notice-detail-edited-note");
  const noticeDetailPoster = document.getElementById("notice-detail-poster");
  const noticeDetailDate = document.getElementById("notice-detail-date");
  const noticeDetailBody = document.getElementById("notice-detail-body");
  const noticeNoteList = document.getElementById("notice-note-list");
  const noticeNoNotes = document.getElementById("notice-no-notes");
  const noticeNoteInput = document.getElementById("notice-note-input");
  const noticeAddNoteBtn = document.getElementById("notice-add-note-btn");
  const noticeDetailEditBtn = document.getElementById("notice-detail-edit-btn");
  const noticeDetailArchiveBtn = document.getElementById("notice-detail-archive-btn");
  const addNoteBtn = document.getElementById("add-note-btn");
  const activityNavBtn = document.getElementById("activity-nav-btn");
  const activityLogList = document.getElementById("activity-log-list");
  const activityLogEmpty = document.getElementById("activity-log-empty");
  const guardbookNavBtn = document.getElementById("guardbook-nav-btn");
  // The Home link just clicks the real nav button, so it goes through the
  // exact same tab-switching logic instead of duplicating it.
  document.getElementById("home-guidebook-link").addEventListener("click", () => guardbookNavBtn.click());
  const detailExportBtn = document.getElementById("detail-export-btn");
  const detailCopyBtn = document.getElementById("detail-copy-btn");

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("view-" + btn.dataset.view).classList.add("active");
      if (btn.dataset.view === "hours") {
        loadHours(viewingWeekKey);
        scheduleHoursPoll();
      } else {
        stopHoursPoll();
      }
      if (btn.dataset.view === "reports") {
        loadReports();
      }
      if (btn.dataset.view === "notices") {
        loadNotices();
      }
      if (btn.dataset.view === "affairs") {
        loadAffairs();
      }
      if (btn.dataset.view === "patrols") {
        loadPatrolRoster();
      }
      if (btn.dataset.view === "activity") {
        loadActivityLog();
      }
    });
  });

  fetch("/api/me")
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((data) => {
      me = data.user;
      displayNames = data.displayNames || {};
      permissions = data.permissions || [];
      canViewAllHours = permissions.includes("viewAllHours");
      canManageClockins = permissions.includes("manageClockins");
      canDoReports = permissions.includes("canDoReports");
      canEditMotd = Boolean(data.canEditMotd);
      canManageAffairs = Boolean(data.canManageAffairs);
      reportSearchForm.hidden = !permissions.includes("searchReports");
      clearanceLevels = data.clearanceLevels || [];
      allClearanceLevels = data.allClearanceLevels || [];
      // Without viewArchives the server already strips archived items; this
      // just hides the checkboxes that would otherwise do nothing.
      if (!permissions.includes("viewArchives")) {
        for (const toggle of [showArchivedToggle, showArchivedNoticesToggle, showAffairsArchiveToggle]) {
          const label = toggle.closest("label");
          if (label) label.style.display = "none";
        }
      }
      whoami.innerHTML = "Signed in as <strong>" + escapeHtml(data.displayName || me) + "</strong>" +
        "<span class=\"tag\">" + escapeHtml(data.rankLabel) + "</span>";
      maintenanceSection.hidden = !canManageClockins;
      reportsNavBtn.hidden = !canDoReports;
      noticesNavBtn.hidden = !canDoReports;
      if (canDoReports) loadUnreadReports();
      motdEditBtn.hidden = !canEditMotd;
      newAffairBtn.hidden = !canManageAffairs;
      activityNavBtn.hidden = !data.canViewActivityLog;
      renderClock();
      loadMotd();
    })
    .catch(() => { location.assign("/login.html"); });

  function loadMotd() {
    return fetch("/api/motd")
      .then((r) => (r.ok ? r.json() : { text: "", updatedBy: null, updatedAt: null }))
      .then((data) => {
        const hasCustom = Boolean(data.text && data.text.trim());
        homeHeading.textContent = hasCustom ? data.text : "Evening watch.";
        if (hasCustom && data.updatedBy) {
          motdMeta.hidden = false;
          motdMeta.textContent = "Set by " + dn(data.updatedBy) +
            (data.updatedAt ? " \u00b7 " + new Date(data.updatedAt).toLocaleString() : "");
        } else {
          motdMeta.hidden = true;
        }
      })
      .catch(() => {});
  }

  motdEditBtn.addEventListener("click", () => {
    motdError.textContent = "";
    motdInput.value = homeHeading.textContent === "Evening watch." ? "" : homeHeading.textContent;
    motdOverlay.hidden = false;
    motdInput.focus();
  });

  function closeMotdModal() {
    motdOverlay.hidden = true;
  }
  document.getElementById("motd-close").addEventListener("click", closeMotdModal);
  document.getElementById("motd-cancel").addEventListener("click", closeMotdModal);
  closeOnBackdropClick(motdOverlay, closeMotdModal);

  motdSaveBtn.addEventListener("click", async () => {
    motdError.textContent = "";
    motdSaveBtn.disabled = true;
    try {
      const response = await fetch("/api/motd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: motdInput.value.trim() })
      });
      const data = await response.json();
      if (response.ok) {
        closeMotdModal();
        loadMotd();
      } else {
        motdError.textContent = data.error || "Couldn't save the message.";
      }
    } catch {
      motdError.textContent = "Couldn't reach the server.";
    }
    motdSaveBtn.disabled = false;
  });

  loadPersonnel();

  function loadPersonnel() {
    return fetch("/api/personnel")
      .then((r) => (r.ok ? r.json() : { people: [] }))
      .then((data) => {
        personnel = data.people || [];
        iconDefs = data.iconDefs || {};
        for (const person of personnel) {
          if (person.displayName && person.displayName !== person.name) displayNames[person.name] = person.displayName;
        }
        dividers = Array.isArray(data.dividers) ? data.dividers : [];
        renderPersonnel();
        const previousValue = addHoursName.value;
        addHoursName.innerHTML = "";
        for (const person of personnel) {
          const opt = document.createElement("option");
          opt.value = person.name;
          opt.textContent = dn(person.name);
          addHoursName.appendChild(opt);
        }
        if (previousValue && personnel.some((p) => p.name === previousValue)) {
          addHoursName.value = previousValue;
        }
      })
      .catch(() => {});
  }

  document.getElementById("signout").addEventListener("click", async () => {
    await fetch("/api/logout", { method: "POST" }).catch(() => {});
    location.assign("/login.html");
  });

  recalcBtn.addEventListener("click", async () => {
    if (!confirm("Recalculate all-time totals from every stored week of history? This rebuilds the numbers everyone sees on Home.")) return;
    recalcBtn.disabled = true;
    recalcNote.textContent = "Working\u2026";
    try {
      const response = await fetch("/api/hours/recalculate-alltime", { method: "POST" });
      const data = await response.json();
      if (response.ok) {
        recalcNote.textContent = "Done \u2014 recalculated from " + data.weeksProcessed + " stored week(s).";
        loadPersonnel();
      } else {
        recalcNote.textContent = data.error || "Something went wrong.";
      }
    } catch {
      recalcNote.textContent = "Couldn't reach the server.";
    }
    recalcBtn.disabled = false;
  });

  addHoursBtn.addEventListener("click", async () => {
    const name = addHoursName.value;
    const day = addHoursDay.value;
    const hours = Number(addHoursValue.value);
    if (!name) { addHoursNote.textContent = "No one to add hours for."; return; }
    if (!Number.isFinite(hours) || hours <= 0) { addHoursNote.textContent = "Enter a positive number of hours."; return; }
    if (!viewingWeekKey) { addHoursNote.textContent = "No week is currently selected."; return; }

    addHoursBtn.disabled = true;
    addHoursNote.textContent = "Working\u2026";
    try {
      const response = await fetch("/api/hours/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ week: viewingWeekKey, name, day, hours })
      });
      const data = await response.json();
      if (response.ok) {
        addHoursNote.textContent = "Added " + hours + "h to " + name + "'s " + day + ".";
        addHoursValue.value = "";
        loadHours(viewingWeekKey);
        loadPersonnel();
      } else {
        addHoursNote.textContent = data.error || "Couldn't add hours.";
      }
    } catch {
      addHoursNote.textContent = "Couldn't reach the server.";
    }
    addHoursBtn.disabled = false;
  });

  // Shared stale-response guard for everything that reads or writes
  // clock/patrol/affairs state — the periodic poll and every click
  // handler below all write these same variables, so a late-arriving
  // response can otherwise silently overwrite a more recent one if it
  // resolves out of order. One counter covers all three now that they
  // travel together over /api/live.
  let liveRequestSeq = 0;

  clockBtn.addEventListener("click", async () => {
    clockBtn.disabled = true;
    const seq = ++liveRequestSeq;
    try {
      const response = await fetch("/api/clock", { method: "POST" });
      const data = await response.json();
      if (response.ok && seq === liveRequestSeq) {
        entries = data.entries;
        renderClock();
        loadPersonnel();
      }
    } catch {}
    clockBtn.disabled = false;
  });

  async function forceClockOut(name) {
    if (!confirm("Clock out " + dn(name) + "? Their current session won't be added to today's hours.")) return;
    const seq = ++liveRequestSeq;
    try {
      const response = await fetch("/api/clock/force-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name })
      });
      const data = await response.json();
      if (response.ok) {
        if (seq === liveRequestSeq) { entries = data.entries; renderClock(); }
      }
      else alert(data.error || "Couldn't clock them out.");
    } catch {
      alert("Couldn't reach the server.");
    }
  }

  /**
   * Single combined fetch for clock-in, patrol, and affairs state —
   * replaces what used to be three separate polled endpoints. All three
   * live in the same Durable Object server-side, so this is one
   * round-trip instead of three, for every place that used to poll them
   * independently.
   */
  function loadLiveState() {
    const seq = ++liveRequestSeq;
    return fetch("/api/live")
      .then((r) => (r.ok ? r.json() : { entries: [], assignments: {}, affairs: [] }))
      .then((data) => {
        if (seq !== liveRequestSeq) return; // superseded by a newer request
        entries = data.entries || [];
        patrolAssignments = data.assignments || {};
        affairs = data.affairs || [];
        renderClock();
        renderPatrolRoster();
        renderAffairsList();
        if (affairDetailId) {
          const still = affairs.find((a) => a.id === affairDetailId);
          if (still) renderAffairDetail(still); else closeAffairDetail();
        }
      })
      .catch(() => {});
  }

  async function refreshClock() {
    await loadLiveState();
    scheduleClockPoll();
  }

  function scheduleClockPoll() {
    clearTimeout(clockPollTimer);
    const delay = entries.length > 0 ? 8000 : 45000;
    clockPollTimer = setTimeout(refreshClock, delay);
  }

  function stopClockPoll() {
    clearTimeout(clockPollTimer);
    clockPollTimer = null;
  }

  function renderClock() {
    const mine = entries.find((e) => e.name === me);
    clockBtn.disabled = false;
    clockBtn.textContent = mine ? "Clock out" : "Clock in";
    clockBtn.classList.toggle("on", Boolean(mine));

    renderDutyTable();
    renderPersonnel();
  }

  function renderDutyTable() {
    rows.innerHTML = "";
    if (entries.length === 0) {
      emptyNote.hidden = false;
      return;
    }
    emptyNote.hidden = true;
    for (const entry of entries) {
      const tr = document.createElement("tr");

      const nameTd = document.createElement("td");
      nameTd.innerHTML = escapeHtml(dn(entry.name)) + "<span class=\"tag\">" + escapeHtml(entry.rankLabel) + "</span>";

      const timeTd = document.createElement("td");
      timeTd.className = "elapsed";
      timeTd.dataset.since = entry.since;
      timeTd.textContent = formatElapsed(Date.now() - entry.since);

      const actionTd = document.createElement("td");
      actionTd.className = "force-out";
      if (canManageClockins) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "force-btn";
        btn.textContent = "\u00d7";
        btn.title = "Force clock out " + dn(entry.name);
        btn.setAttribute("aria-label", "Force clock out " + dn(entry.name));
        btn.addEventListener("click", () => forceClockOut(entry.name));
        actionTd.appendChild(btn);
      }

      tr.append(nameTd, timeTd, actionTd);
      rows.appendChild(tr);
    }
  }

  function makeDividerLi(label) {
    const li = document.createElement("li");
    li.className = "personnel-divider";
    const leadingLine = document.createElement("span");
    leadingLine.className = "divider-line leading";
    const diamondLeft = document.createElement("span");
    diamondLeft.className = "diamond";
    const labelEl = document.createElement("span");
    labelEl.className = "divider-label";
    labelEl.textContent = label;
    const diamondRight = document.createElement("span");
    diamondRight.className = "diamond";
    const trailingLine = document.createElement("span");
    trailingLine.className = "divider-line";
    li.append(leadingLine, diamondLeft, labelEl, diamondRight, trailingLine);
    return li;
  }

  // Row of small silver badge icons (cuffs, etc.) for one person. Returns
  // null when they have none, so callers can skip it.
  function makeIconRow(person) {
    const keys = (person.icons || []).filter((k) => iconDefs[k]);
    if (!keys.length) return null;
    const row = document.createElement("span");
    row.className = "person-icons";
    for (const key of keys) {
      const def = iconDefs[key];
      const badge = document.createElement("span");
      badge.className = "person-icon";
      badge.dataset.tip = def.label;
      badge.tabIndex = 0;
      badge.setAttribute("aria-label", def.label);
      badge.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + def.svg + "</svg>";
      row.appendChild(badge);
    }
    return row;
  }

  function buildPersonRow(person, onDuty) {
    const active = onDuty.get(person.name);

    const li = document.createElement("li");

    const who = document.createElement("span");
    who.className = "who";
    const light = document.createElement("span");
    light.className = "status-light" + (active ? " on" : "");
    who.appendChild(light);
    who.appendChild(document.createTextNode(dn(person.name)));
    const iconRow = makeIconRow(person);
    if (iconRow) who.appendChild(iconRow);
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = person.rankLabel;
    who.appendChild(tag);

    const patrolRoute = patrolAssignments[person.name];
    if (patrolRoute) {
      const routeBtn = document.querySelector('.route-btn[data-route="' + patrolRoute + '"]');
      const patrolTag = document.createElement("span");
      patrolTag.className = "tag status-tag-patrol";
      patrolTag.textContent = routeBtn ? routeBtn.textContent : "On Patrol";
      who.appendChild(patrolTag);
    }
    const onCase = affairs.some((a) => !a.finished && Array.isArray(a.participants) && a.participants.includes(person.name));
    if (onCase) {
      const caseTag = document.createElement("span");
      caseTag.className = "tag status-tag-affairs";
      caseTag.textContent = "On Case";
      who.appendChild(caseTag);
    }

    li.appendChild(who);

    const right = document.createElement("span");
    right.className = "right";

    const topLine = document.createElement("span");
    topLine.className = "top-line";
    if (active) {
      topLine.innerHTML += SUN_ICON;
      const since = document.createElement("span");
      since.className = "since elapsed";
      since.dataset.since = active.since;
      since.textContent = formatElapsed(Date.now() - active.since);
      topLine.appendChild(since);
    } else {
      topLine.innerHTML += MOON_ICON;
      const off = document.createElement("span");
      off.className = "off-note";
      off.textContent = "Off duty";
      topLine.appendChild(off);
    }
    const alltime = document.createElement("span");
    alltime.className = "alltime";
    alltime.textContent = formatHours(person.allTimeHours || 0) + " all-time";
    topLine.appendChild(alltime);
    right.appendChild(topLine);

    const memberLine = document.createElement("span");
    memberLine.className = "member-since";
    memberLine.textContent = "Member since: " + formatMemberDays(person.memberDays);
    right.appendChild(memberLine);

    li.appendChild(right);
    return li;
  }

  function renderPersonnel() {
    if (!personnel.length) {
      personnelEmpty.hidden = false;
      return;
    }
    personnelEmpty.hidden = true;

    const onDuty = new Map(entries.map((e) => [e.name, e]));

    personnelList.innerHTML = "";

    // Dividers and membership come from lib/users.js (DIVIDERS + each
    // user's `group`); the server sends them already ordered, and people
    // already sorted by rank level within each group.
    // Dividers sharing a `row` (lib/users.js) are drawn together as columns, at
    // the spot of the first one. Dividers sharing a `col` inside that row stack
    // in one column. The grid collapses to a single column when space runs out.
    const drawSection = (container, d, members) => {
      container.appendChild(makeDividerLi(d.label));
      for (const person of members) container.appendChild(buildPersonRow(person, onDuty));
    };
    const drawnRows = new Set();
    for (const divider of dividers) {
      if (divider.row) {
        if (drawnRows.has(divider.row)) continue;
        drawnRows.add(divider.row);
        const sections = dividers
          .filter((d) => d.row === divider.row)
          .map((d) => ({ d, col: d.col ?? d.key, members: personnel.filter((p) => p.group === d.key) }))
          .filter((s) => s.members.length);
        const colKeys = [...new Set(sections.map((s) => s.col))];
        if (colKeys.length > 1) {
          const wrap = document.createElement("li");
          wrap.className = "divider-pair";
          const grid = document.createElement("div");
          grid.className = "divider-pair-grid";
          for (const ck of colKeys) {
            const colUl = document.createElement("ul");
            colUl.className = "divider-col";
            for (const s of sections.filter((x) => x.col === ck)) drawSection(colUl, s.d, s.members);
            grid.appendChild(colUl);
          }
          wrap.appendChild(grid);
          personnelList.appendChild(wrap);
        } else {
          // Everyone in this row lands in a single column: just draw them normally.
          for (const s of sections) drawSection(personnelList, s.d, s.members);
        }
        continue;
      }
      const members = personnel.filter((p) => p.group === divider.key);
      if (!members.length) continue;
      drawSection(personnelList, divider, members);
    }
  }

  function formatMemberDays(days) {
    if (days === null || days === undefined) return "\u2014";
    return days + (days === 1 ? " day" : " days");
  }

  function tickClock() {
    document.querySelectorAll(".elapsed").forEach((el) => {
      const since = Number(el.dataset.since);
      if (!since) return;
      el.textContent = formatElapsed(Date.now() - since);
    });
  }

  /** Close a popup when the dark backdrop is clicked -- but only if the
   * mouse was also PRESSED on the backdrop. Without that check, highlighting
   * text inside a popup and releasing the mouse past its edge makes the
   * browser deliver the click to the backdrop, which dismissed the popup
   * (and anything typed into it). */
  function closeOnBackdropClick(overlay, closeFn) {
    let pressStartedOnBackdrop = false;
    overlay.addEventListener("mousedown", (e) => {
      pressStartedOnBackdrop = e.target === overlay;
    });
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay && pressStartedOnBackdrop) closeFn();
      pressStartedOnBackdrop = false;
    });
  }

  function escapeHtml(text) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /** Renders a small, safe subset of Discord-style formatting: **bold**,
   * *italic*, strikethrough, and inline code. Everything is HTML-escaped
   * BEFORE any substitution runs, so raw user text can never become
   * actual markup -- only these fixed, hardcoded tags can ever appear
   * in the output. Underscore-italics (_like this_) is deliberately not
   * supported: standalone underscores are common in ordinary text
   * (usernames, file names, snake_case), and two unrelated ones can
   * pair up across a whole message and italicize a huge unintended
   * span. Line breaks are preserved by the .detail-value /
   * .notice-card-body white-space:pre-wrap CSS, not by this function. */
  function renderNoticeMarkdown(text) {
    let html = escapeHtml(text);
    html = html.replace(/`([^`\n]+)`/g, "<code>$1</code>");
    html = html.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/~~([^~\n]+)~~/g, "<del>$1</del>");
    html = html.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
    return html;
  }

  function severityClass(severity) {
    switch (severity) {
      case "Low": return "severity-low";
      case "Medium": return "severity-medium";
      case "High": return "severity-high";
      case "Critical": return "severity-critical";
      default: return "";
    }
  }

  function formatElapsed(ms) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return h > 0
      ? h + "h " + String(m).padStart(2, "0") + "m " + String(s).padStart(2, "0") + "s"
      : m + "m " + String(s).padStart(2, "0") + "s";
  }

  let paidMap = {};
  let paidWeek = null;
  let hoursPollCount = 0;

  async function loadHours(weekKey, opts) {
    try {
      // Polls skip the Paid lookup (saves a KV read); it's refreshed every
      // 5th poll, on week changes, and after any click.
      const skipPaid = Boolean(opts && opts.poll) && (++hoursPollCount % 5 !== 0) && paidWeek === (weekKey || viewingWeekKey);
      const params = [];
      if (weekKey) params.push("week=" + encodeURIComponent(weekKey));
      if (skipPaid) params.push("paid=0");
      const response = await fetch("/api/hours" + (params.length ? "?" + params.join("&") : ""));
      if (!response.ok) return;
      const data = await response.json();
      if (!currentWeekKey) currentWeekKey = data.weekKey;
      viewingWeekKey = data.weekKey;
      if (data.paid) { paidMap = data.paid; paidWeek = data.weekKey; }
      else if (paidWeek !== data.weekKey) { paidMap = {}; }
      renderHours(data);
    } catch {}
  }

  async function setPaid(name, paid, btn) {
    btn.disabled = true;
    try {
      const response = await fetch("/api/hours/paid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ week: viewingWeekKey, name, paid })
      });
      const data = await response.json();
      if (response.ok) {
        if (paid) paidMap[name] = data.paid; else delete paidMap[name];
        paidWeek = viewingWeekKey;
        loadHours(viewingWeekKey);
      } else {
        alert(data.error || "Couldn't update that.");
        btn.disabled = false;
      }
    } catch {
      alert("Couldn't reach the server.");
      btn.disabled = false;
    }
  }

  async function clearDay(name, day) {
    if (!confirm("Clear " + dn(name) + "'s " + day + " hours for the week of " + viewingWeekKey + "? This also removes it from their all-time total.")) return;
    try {
      const response = await fetch("/api/hours/clear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ week: viewingWeekKey, name, day })
      });
      const data = await response.json();
      if (response.ok) {
        loadHours(viewingWeekKey);
        loadPersonnel();
      } else {
        alert(data.error || "Couldn't clear that day.");
      }
    } catch {
      alert("Couldn't reach the server.");
    }
  }

  function scheduleHoursPoll() {
    stopHoursPoll();
    if (!canViewAllHours) return;
    const delay = entries.length > 0 ? 8000 : 45000;
    hoursTimer = setTimeout(() => {
      loadHours(viewingWeekKey, { poll: true });
      scheduleHoursPoll();
    }, delay);
  }

  function stopHoursPoll() {
    clearTimeout(hoursTimer);
    hoursTimer = null;
  }

  function renderHours(data) {
    weekLabel.textContent = "Week of " + data.weekKey;
    weekNext.disabled = data.weekKey === currentWeekKey;

    const canManage = Boolean(data.canManageHours);
    const canMarkPaid = Boolean(data.canMarkPaid);

    hoursRows.innerHTML = "";
    for (const person of data.people) {
      const tr = document.createElement("tr");
      const nameTd = document.createElement("td");
      nameTd.innerHTML = escapeHtml(dn(person.name)) + "<span class=\"tag\">" + escapeHtml(person.rankLabel) + "</span>";
      tr.appendChild(nameTd);

      for (const day of DAYS) {
        const td = document.createElement("td");
        td.className = "hours";

        const cell = document.createElement("div");
        cell.className = "hours-cell";

        const value = document.createElement("span");
        value.textContent = formatHours(person.days[day] || 0);
        cell.appendChild(value);

        if (canManage) {
          const clearBtn = document.createElement("button");
          clearBtn.type = "button";
          clearBtn.className = "clear-day-btn";
          clearBtn.textContent = "\u00d7";
          clearBtn.title = "Clear " + dn(person.name) + "'s " + day + " hours";
          clearBtn.setAttribute("aria-label", "Clear " + dn(person.name) + "'s " + day + " hours");
          clearBtn.addEventListener("click", () => clearDay(person.name, day));
          cell.appendChild(clearBtn);
        }

        td.appendChild(cell);
        tr.appendChild(td);
      }

      const weekTd = document.createElement("td");
      weekTd.className = "week-total";
      weekTd.textContent = formatHours(person.week);
      tr.appendChild(weekTd);

      const paidTd = document.createElement("td");
      paidTd.className = "paid-cell";
      const paidInfo = paidMap[person.name];
      const paidTip = paidInfo
        ? "Marked paid by " + dn(paidInfo.by) + " on " + new Date(paidInfo.at).toLocaleDateString()
        : "";
      if (canMarkPaid) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "paid-btn" + (paidInfo ? " on" : "");
        btn.setAttribute("aria-pressed", paidInfo ? "true" : "false");
        btn.textContent = paidInfo ? "\u2713 Paid" : "Mark paid";
        if (paidTip) btn.title = paidTip;
        btn.addEventListener("click", () => setPaid(person.name, !paidInfo, btn));
        paidTd.appendChild(btn);
      } else {
        const badge = document.createElement("span");
        badge.className = "paid-badge" + (paidInfo ? " on" : "");
        badge.textContent = paidInfo ? "\u2713 Paid" : "\u2014";
        if (paidTip) badge.title = paidTip;
        paidTd.appendChild(badge);
      }
      tr.appendChild(paidTd);

      hoursRows.appendChild(tr);
    }

    hoursScope.textContent = data.canViewAll
      ? ""
      : "You can only see your own hours.";
  }

  function formatHours(h) {
    const totalMinutes = Math.round(h * 60);
    const hh = Math.floor(totalMinutes / 60);
    const mm = totalMinutes % 60;
    return hh + "h " + String(mm).padStart(2, "0") + "m";
  }

  function shiftWeekKey(weekKey, deltaWeeks) {
    const [y, m, d] = weekKey.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() + deltaWeeks * 7);
    return dt.getUTCFullYear() + "-" + String(dt.getUTCMonth() + 1).padStart(2, "0") +
      "-" + String(dt.getUTCDate()).padStart(2, "0");
  }

  weekPrev.addEventListener("click", () => loadHours(shiftWeekKey(viewingWeekKey, -1)));
  weekNext.addEventListener("click", () => {
    if (viewingWeekKey !== currentWeekKey) loadHours(shiftWeekKey(viewingWeekKey, 1));
  });

  async function loadReports() {
    try {
      const response = await fetch("/api/reports");
      const data = await response.json();
      if (response.ok) {
        reports = data.reports || [];
        renderReportList();
        if (detailReportId) {
          const still = reports.find((r) => r.id === detailReportId);
          if (still) renderDetail(still); else closeDetail();
        }
      }
    } catch {}
  }

  reportSearchForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = reportSearchInput.value.trim();
    if (q.length < 2) return;
    try {
      const response = await fetch("/api/reports/search?q=" + encodeURIComponent(q));
      const data = await response.json();
      if (!response.ok) { alert(data.error || "Search failed."); return; }
      reportSearchResults = data.reports || [];
      // Make sure results can be opened even if they weren't in the loaded list.
      for (const r of reportSearchResults) {
        if (!reports.some((x) => x.id === r.id)) reports.push(r);
      }
      reportSearchStatus.hidden = false;
      reportSearchStatus.textContent = reportSearchResults.length +
        (reportSearchResults.length === 1 ? " report" : " reports") + " matching \u201c" + data.query + "\u201d (archived included).";
      reportSearchClear.hidden = false;
      renderReportList();
    } catch {
      alert("Couldn't reach the server.");
    }
  });

  function clearReportSearch() {
    reportSearchResults = null;
    reportSearchInput.value = "";
    reportSearchStatus.hidden = true;
    reportSearchClear.hidden = true;
    renderReportList();
  }
  reportSearchClear.addEventListener("click", clearReportSearch);

  function renderReportList() {
    const visible = reportSearchResults
      ? reportSearchResults
      : reports.filter((r) => showArchived || !r.archived);
    reportList.innerHTML = "";
    if (!visible.length) {
      reportListEmpty.hidden = false;
      return;
    }
    reportListEmpty.hidden = true;

    for (const report of visible) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "report-item" + (report.archived ? " archived" : "") +
        (severityClass(report.severity) ? " " + severityClass(report.severity) : "");
      btn.addEventListener("click", () => openDetail(report.id));

      const mainBlock = document.createElement("div");
      mainBlock.className = "report-main";

      const typeTag = document.createElement("span");
      typeTag.className = "report-type";
      typeTag.textContent = report.type === "Other" && report.typeOther ? report.typeOther : report.type;
      mainBlock.appendChild(typeTag);

      const summary = document.createElement("span");
      summary.className = "report-summary";
      summary.textContent = report.title && report.title.trim()
        ? report.title
        : report.location + (report.victim ? " \u2014 " + report.victim : "");
      mainBlock.appendChild(summary);

      if (report.title && report.title.trim()) {
        const locationLine = document.createElement("span");
        locationLine.className = "report-meta";
        locationLine.textContent = report.location + (report.victim ? " \u2014 " + report.victim : "");
        mainBlock.appendChild(locationLine);
      }

      const meta = document.createElement("span");
      meta.className = "report-meta";
      const noteCount = Array.isArray(report.notes) ? report.notes.length : 0;
      const reportLevel = Number.isInteger(report.clearance) ? report.clearance : lowestClearance();
      meta.textContent = "Filed by " + dn(report.reportingGuard) +
        (reportLevel > lowestClearance() ? " \u00b7 Clearance: " + clearanceLabel(reportLevel) : "") +
        (noteCount ? " \u00b7 " + noteCount + (noteCount === 1 ? " note" : " notes") : "");
      mainBlock.appendChild(meta);

      btn.appendChild(mainBlock);

      const dateSpan = document.createElement("span");
      dateSpan.className = "report-date";
      dateSpan.textContent = report.date;
      btn.appendChild(dateSpan);

      li.appendChild(btn);
      reportList.appendChild(li);
    }
  }

  showArchivedToggle.addEventListener("change", () => {
    showArchived = showArchivedToggle.checked;
    renderReportList();
  });

  function openNewReportModal() {
    editingReportId = null;
    reportFormTitle.textContent = "New Report";
    reportFormSubmit.textContent = "File report";
    reportForm.reset();
    rfTypeOtherRow.hidden = true;
    rfDate.value = new Date().toISOString().slice(0, 10);
    fillClearance(null);
    reportFormError.textContent = "";
    reportFormOverlay.hidden = false;
    rfTitle.focus();
  }

  function lowestClearance() {
    return allClearanceLevels.length ? allClearanceLevels[0].level : 1;
  }

  function clearanceLabel(level) {
    const lvl = Number.isInteger(level) ? level : lowestClearance();
    const found = allClearanceLevels.find((c) => c.level === lvl);
    return found ? found.label : "Level " + lvl;
  }

  function fillClearance(selected) {
    rfClearance.innerHTML = "";
    for (const c of clearanceLevels) {
      const opt = document.createElement("option");
      opt.value = String(c.level);
      opt.textContent = c.label;
      rfClearance.appendChild(opt);
    }
    const want = Number.isInteger(selected) ? selected : lowestClearance();
    rfClearance.value = String(want);
  }

  function openEditReportModal(report) {
    editingReportId = report.id;
    reportFormTitle.textContent = "Edit Report";
    reportFormSubmit.textContent = "Save changes";
    reportFormError.textContent = "";

    rfTitle.value = report.title || "";
    rfType.value = report.type;
    rfTypeOtherRow.hidden = report.type !== "Other";
    rfTypeOther.value = report.typeOther || "";
    rfDate.value = report.date;
    rfLocation.value = report.location;
    rfSector.value = report.sector || "";
    rfSeverity.value = report.severity || "Low";
    fillClearance(report.clearance);
    rfVictim.value = report.victim || "";
    rfPerpetrator.value = report.perpetrator || "";
    rfDescription.value = report.description;
    rfActions.value = report.actions || "";

    reportFormOverlay.hidden = false;
  }

  function closeReportForm() {
    reportFormOverlay.hidden = true;
    editingReportId = null;
  }

  newReportBtn.addEventListener("click", openNewReportModal);
  document.getElementById("report-form-close").addEventListener("click", closeReportForm);
  document.getElementById("report-form-cancel").addEventListener("click", closeReportForm);
  // No click-outside-to-close on this form on purpose: a stray click, or a
  // drag-select that ended over the dark backdrop, used to dismiss it and
  // wipe everything typed. Close it with the X or Cancel.

  rfType.addEventListener("change", () => {
    rfTypeOtherRow.hidden = rfType.value !== "Other";
  });

  reportForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    reportFormError.textContent = "";

    const payload = {
      title: rfTitle.value.trim(),
      type: rfType.value,
      typeOther: rfTypeOther.value.trim(),
      date: rfDate.value,
      location: rfLocation.value.trim(),
      sector: rfSector.value,
      severity: rfSeverity.value,
      clearance: Number(rfClearance.value),
      victim: rfVictim.value.trim(),
      perpetrator: rfPerpetrator.value.trim(),
      description: rfDescription.value.trim(),
      actions: rfActions.value.trim(),
    };

    const isEdit = Boolean(editingReportId);
    if (isEdit) payload.id = editingReportId;

    reportFormSubmit.disabled = true;
    try {
      const response = await fetch(isEdit ? "/api/reports/edit" : "/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (response.ok) {
        reports = data.reports || reports;
        renderReportList();
        closeReportForm();
        if (isEdit) {
          const updated = reports.find((r) => r.id === payload.id);
          if (updated) openDetail(updated.id);
        }
      } else {
        reportFormError.textContent = data.error || "Couldn't save the report.";
      }
    } catch {
      reportFormError.textContent = "Couldn't reach the server.";
    }
    reportFormSubmit.disabled = false;
  });

  function loadUnreadReports() {
    return fetch("/api/reports/recent-unread")
      .then((r) => (r.ok ? r.json() : { reports: [] }))
      .then((data) => {
        unreadReports = data.reports || [];
        renderUnreadReports();
      })
      .catch(() => {});
  }

  function renderUnreadReports() {
    const hasAny = unreadReports.length > 0;
    unreadReportsHeading.hidden = !hasAny;
    unreadReportsList.innerHTML = "";
    if (!hasAny) return;

    for (const report of unreadReports) {
      const li = document.createElement("li");
      if (severityClass(report.severity)) li.classList.add(severityClass(report.severity));

      const title = document.createElement("span");
      title.className = "unread-report-title";
      title.textContent = report.title;
      li.appendChild(title);

      const meta = document.createElement("span");
      meta.className = "unread-report-meta";
      meta.textContent = dn(report.reportingGuard) + " \u00b7 " + formatElapsed(Date.now() - report.createdAt) + " ago";
      li.appendChild(meta);

      li.addEventListener("click", () => {
        document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
        reportsNavBtn.classList.add("active");
        document.getElementById("view-reports").classList.add("active");
        loadReports().then(() => openDetail(report.id));
      });

      unreadReportsList.appendChild(li);
    }
  }

  /** Marks a report read for the current guard only -- fire-and-forget
   * on the server, but removed from the local unread list immediately
   * so the Home widget updates without waiting on the network. */
  function markReportRead(id) {
    if (!unreadReports.some((r) => r.id === id)) return; // wasn't unread, nothing to do
    unreadReports = unreadReports.filter((r) => r.id !== id);
    renderUnreadReports();
    fetch("/api/reports/mark-read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id })
    }).catch(() => {});
  }

  function loadActivityLog() {
    return fetch("/api/activity-log")
      .then((r) => (r.ok ? r.json() : { events: [] }))
      .then((data) => renderActivityLog(data.events || []))
      .catch(() => {});
  }

  function renderActivityLog(events) {
    activityLogList.innerHTML = "";
    if (!events.length) {
      activityLogEmpty.hidden = false;
      return;
    }
    activityLogEmpty.hidden = true;

    for (const event of events) {
      const li = document.createElement("li");

      let displaySubject = event.subject;
      if (event.kind === "patrol" && event.subject) {
        const routeBtn = document.querySelector('.route-btn[data-route="' + event.subject + '"]');
        displaySubject = routeBtn ? routeBtn.textContent : "Patrol " + event.subject;
      }

      const left = document.createElement("span");
      const actor = document.createElement("span");
      actor.className = "activity-actor";
      actor.textContent = dnText(event.actor);
      left.appendChild(actor);
      left.appendChild(document.createTextNode(" " + dnText(event.action) + " "));
      if (displaySubject) {
        const subject = document.createElement("span");
        subject.className = "activity-subject";
        subject.textContent = dnText(displaySubject);
        left.appendChild(subject);
      }
      li.appendChild(left);

      const time = document.createElement("span");
      time.className = "activity-time";
      time.textContent = formatElapsed(Date.now() - event.timestamp) + " ago";
      li.appendChild(time);

      activityLogList.appendChild(li);
    }
  }

  function openDetail(id) {
    const report = reports.find((r) => r.id === id);
    if (!report) return;
    detailReportId = id;
    editingNoteId = null;
    renderDetail(report);
    detailOverlay.hidden = false;
    markReportRead(id);
  }

  function renderDetail(report) {
    const typeLabel = report.type === "Other" && report.typeOther ? report.typeOther : report.type;
    detailTitle.textContent = report.title && report.title.trim()
      ? report.title
      : typeLabel + " \u2014 " + report.location;
    detailArchivedBadge.hidden = !report.archived;

    if (report.editedAt) {
      detailEditedNote.hidden = false;
      detailEditedNote.textContent = "Edited " +
        (report.editedBy && report.editedBy !== report.reportingGuard ? "by " + dn(report.editedBy) + " " : "") +
        new Date(report.editedAt).toLocaleString();
    } else {
      detailEditedNote.hidden = true;
    }

    const fields = [
      ["Reporting guard", dn(report.reportingGuard) + " (" + report.reportingRankLabel + ")"],
      ["Date", report.date],
      ["Location of event", report.location],
      ["Sector", report.sector || "\u2014"],
      ["Severity", report.severity || "\u2014"],
      ["Clearance", clearanceLabel(report.clearance)],
      ["Victim", report.victim || "\u2014"],
      ["Perpetrator", report.perpetrator || "\u2014"],
      ["Description", report.description],
      ["Actions taken", report.actions || "\u2014"],
    ];

    detailBody.innerHTML = "";
    for (const [label, value] of fields) {
      const wrap = document.createElement("div");
      wrap.className = "detail-field";
      const labelEl = document.createElement("div");
      labelEl.className = "detail-label";
      labelEl.textContent = label;
      const valueEl = document.createElement("div");
      valueEl.className = "detail-value";
      valueEl.textContent = value;
      wrap.append(labelEl, valueEl);
      detailBody.appendChild(wrap);
    }

    detailArchiveBtn.textContent = report.archived ? "Unarchive" : "Archive";
    const isGlobalAdmin = permissions.includes("globalAdmin");
    detailEditBtn.hidden = report.reportingGuard !== me && !isGlobalAdmin;
    detailDeleteBtn.hidden = !permissions.includes("deleteReports");

    renderNotes(report);
  }

  function renderNotes(report) {
    const notes = Array.isArray(report.notes) ? report.notes : [];
    noteList.innerHTML = "";
    if (!notes.length) {
      noNotes.hidden = false;
    } else {
      noNotes.hidden = true;
      for (const note of notes) {
        const li = document.createElement("li");
        li.className = "note-item";

        if (editingNoteId === note.id) {
          li.appendChild(buildNoteEditForm(report.id, note));
          noteList.appendChild(li);
          continue;
        }

        const top = document.createElement("div");
        top.className = "note-top";

        const meta = document.createElement("div");
        meta.className = "note-meta";
        let metaText = dn(note.author) + " (" + note.authorRankLabel + ") \u00b7 " +
          new Date(note.createdAt).toLocaleString();
        meta.textContent = metaText;
        if (note.editedAt) {
          const editedSpan = document.createElement("span");
          editedSpan.className = "note-edited";
          editedSpan.textContent = " (edited)";
          meta.appendChild(editedSpan);
        }
        top.appendChild(meta);

        if (note.author === me) {
          const actions = document.createElement("span");
          actions.className = "note-actions";

          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "note-action-btn";
          editBtn.textContent = "Edit";
          editBtn.addEventListener("click", () => {
            editingNoteId = note.id;
            const current = reports.find((r) => r.id === detailReportId);
            if (current) renderNotes(current);
          });

          const deleteBtn = document.createElement("button");
          deleteBtn.type = "button";
          deleteBtn.className = "note-action-btn delete";
          deleteBtn.textContent = "Delete";
          deleteBtn.addEventListener("click", () => deleteNote(report.id, note.id));

          actions.append(editBtn, deleteBtn);
          top.appendChild(actions);
        }

        const text = document.createElement("div");
        text.className = "note-text";
        text.textContent = note.text;

        li.append(top, text);
        noteList.appendChild(li);
      }
    }
    noteInput.value = "";
  }

  function buildNoteEditForm(reportId, note) {
    const wrap = document.createElement("div");
    wrap.className = "note-edit-row";

    const textarea = document.createElement("textarea");
    textarea.maxLength = 2000;
    textarea.value = note.text;
    wrap.appendChild(textarea);

    const actionCol = document.createElement("div");
    actionCol.className = "note-edit-actions";

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "note-action-btn";
    saveBtn.textContent = "Save";
    saveBtn.addEventListener("click", async () => {
      const text = textarea.value.trim();
      if (!text) return;
      saveBtn.disabled = true;
      try {
        const response = await fetch("/api/reports/notes/edit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reportId, noteId: note.id, text })
        });
        const data = await response.json();
        if (response.ok) {
          reports = data.reports || reports;
          editingNoteId = null;
          const updated = reports.find((r) => r.id === reportId);
          if (updated) renderNotes(updated);
        } else {
          alert(data.error || "Couldn't save the note.");
        }
      } catch {
        alert("Couldn't reach the server.");
      }
      saveBtn.disabled = false;
    });

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "note-action-btn";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", () => {
      editingNoteId = null;
      const current = reports.find((r) => r.id === reportId);
      if (current) renderNotes(current);
    });

    actionCol.append(saveBtn, cancelBtn);
    wrap.appendChild(actionCol);
    return wrap;
  }

  async function deleteNote(reportId, noteId) {
    if (!confirm("Delete this note? This can't be undone.")) return;
    try {
      const response = await fetch("/api/reports/notes/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, noteId })
      });
      const data = await response.json();
      if (response.ok) {
        reports = data.reports || reports;
        renderReportList();
        const updated = reports.find((r) => r.id === reportId);
        if (updated) renderNotes(updated);
      } else {
        alert(data.error || "Couldn't delete the note.");
      }
    } catch {
      alert("Couldn't reach the server.");
    }
  }

  function closeDetail() {
    detailOverlay.hidden = true;
    detailReportId = null;
    editingNoteId = null;
  }

  document.getElementById("detail-close").addEventListener("click", closeDetail);
  document.getElementById("detail-close-btn").addEventListener("click", closeDetail);
  closeOnBackdropClick(detailOverlay, closeDetail);

  detailEditBtn.addEventListener("click", () => {
    const report = reports.find((r) => r.id === detailReportId);
    if (!report) return;
    closeDetail();
    openEditReportModal(report);
  });

  function formatReportAsText(report) {
    const title = report.title && report.title.trim() ? report.title : report.type + " \u2014 " + report.location;
    const lines = [
      title,
      "=".repeat(title.length),
      "",
      "Type: " + (report.type === "Other" && report.typeOther ? report.typeOther : report.type),
      "Date: " + report.date,
      "Location: " + report.location,
      "Sector: " + (report.sector || "\u2014"),
      "Severity: " + (report.severity || "\u2014"),
      "Clearance: " + clearanceLabel(report.clearance),
      "Filed by: " + dn(report.reportingGuard) + " (" + report.reportingRankLabel + ")",
      report.victim ? "Victim: " + report.victim : null,
      report.perpetrator ? "Perpetrator: " + report.perpetrator : null,
      "",
      "Description:",
      report.description,
      "",
      report.actions ? "Actions Taken:\n" + report.actions + "\n" : null,
      report.notes && report.notes.length ? "Notes:" : null,
      ...(report.notes || []).map((n) =>
        "  - " + dn(n.author) + " (" + n.authorRankLabel + "): " + n.text
      ),
    ].filter((line) => line !== null);
    return { title, text: lines.join("\n") };
  }

  detailExportBtn.addEventListener("click", () => {
    const report = reports.find((r) => r.id === detailReportId);
    if (!report) return;
    const { title, text } = formatReportAsText(report);

    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = title.replace(/[^\w\- ]/g, "").trim() + ".txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  detailCopyBtn.addEventListener("click", async () => {
    const report = reports.find((r) => r.id === detailReportId);
    if (!report) return;
    const { text } = formatReportAsText(report);

    try {
      await navigator.clipboard.writeText(text);
      const original = detailCopyBtn.textContent;
      detailCopyBtn.textContent = "Copied!";
      setTimeout(() => { detailCopyBtn.textContent = original; }, 1500);
    } catch {
      alert("Couldn't copy to clipboard \u2014 your browser may be blocking it. Use Export instead.");
    }
  });

  detailDeleteBtn.addEventListener("click", async () => {
    if (!detailReportId) return;
    const report = reports.find((r) => r.id === detailReportId);
    if (!report) return;
    const label = report.title && report.title.trim() ? report.title : report.type + " \u2014 " + report.location;
    if (!confirm("Permanently delete \"" + label + "\" filed by " + dn(report.reportingGuard) + "? This can't be undone.")) return;

    detailDeleteBtn.disabled = true;
    try {
      const response = await fetch("/api/reports/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: detailReportId })
      });
      const data = await response.json();
      if (response.ok) {
        reports = data.reports || reports;
        if (reportSearchResults) reportSearchResults = reportSearchResults.filter((r) => reports.some((x) => x.id === r.id));
        renderReportList();
        loadUnreadReports();
        closeDetail();
      } else {
        alert(data.error || "Couldn't delete the report.");
      }
    } catch {
      alert("Couldn't reach the server.");
    }
    detailDeleteBtn.disabled = false;
  });

  detailArchiveBtn.addEventListener("click", async () => {
    if (!detailReportId) return;
    const report = reports.find((r) => r.id === detailReportId);
    if (!report) return;
    const nextArchived = !report.archived;

    detailArchiveBtn.disabled = true;
    try {
      const response = await fetch("/api/reports/archive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: detailReportId, archived: nextArchived })
      });
      const data = await response.json();
      if (response.ok) {
        reports = data.reports || reports;
        renderReportList();
        loadUnreadReports();
        closeDetail();
      } else {
        alert(data.error || "Couldn't update the report.");
      }
    } catch {
      alert("Couldn't reach the server.");
    }
    detailArchiveBtn.disabled = false;
  });

  addNoteBtn.addEventListener("click", async () => {
    if (!detailReportId) return;
    const text = noteInput.value.trim();
    if (!text) return;

    addNoteBtn.disabled = true;
    try {
      const response = await fetch("/api/reports/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: detailReportId, text })
      });
      const data = await response.json();
      if (response.ok) {
        reports = data.reports || reports;
        renderReportList();
        const updated = reports.find((r) => r.id === detailReportId);
        if (updated) renderDetail(updated);
      } else {
        alert(data.error || "Couldn't add the note.");
      }
    } catch {
      alert("Couldn't reach the server.");
    }
    addNoteBtn.disabled = false;
  });

  /* ---------- militia notice board ---------- */

  async function loadNotices() {
    try {
      const response = await fetch("/api/notices");
      const data = await response.json();
      if (response.ok) {
        notices = data.notices || [];
        renderNoticeList();
        if (detailNoticeId) {
          const still = notices.find((n) => n.id === detailNoticeId);
          if (still) renderNoticeDetail(still); else closeNoticeDetail();
        }
      }
    } catch {}
  }

  function renderNoticeList() {
    const visible = notices.filter((n) => showArchivedNotices || !n.archived);
    noticeList.innerHTML = "";
    if (!visible.length) {
      noticeListEmpty.hidden = false;
      return;
    }
    noticeListEmpty.hidden = true;

    for (const notice of visible) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "notice-card" + (notice.archived ? " archived" : "");
      card.addEventListener("click", () => openNoticeDetail(notice.id));

      const title = document.createElement("span");
      title.className = "notice-card-title";
      title.textContent = notice.title;
      card.appendChild(title);

      const body = document.createElement("span");
      body.className = "notice-card-body";
      body.innerHTML = renderNoticeMarkdown(notice.body);
      card.appendChild(body);

      const footer = document.createElement("span");
      footer.className = "notice-card-footer";

      const meta = document.createElement("span");
      meta.className = "notice-card-meta";
      const noteCount = Array.isArray(notice.notes) ? notice.notes.length : 0;
      meta.textContent = "Posted by " + dn(notice.postedBy) +
        (noteCount ? " \u00b7 " + noteCount + (noteCount === 1 ? " note" : " notes") : "");
      footer.appendChild(meta);

      const time = document.createElement("span");
      time.className = "notice-card-timer";
      time.textContent = new Date(notice.createdAt).toLocaleDateString();
      footer.appendChild(time);

      card.appendChild(footer);
      noticeList.appendChild(card);
    }
  }

  showArchivedNoticesToggle.addEventListener("change", () => {
    showArchivedNotices = showArchivedNoticesToggle.checked;
    renderNoticeList();
  });

  function openNewNoticeModal() {
    editingNoticeId = null;
    noticeFormTitle.textContent = "New Notice";
    noticeFormSubmit.textContent = "Post notice";
    noticeForm.reset();
    noticeFormError.textContent = "";
    noticeFormOverlay.hidden = false;
    nfTitle.focus();
  }

  function openEditNoticeModal(notice) {
    editingNoticeId = notice.id;
    noticeFormTitle.textContent = "Edit Notice";
    noticeFormSubmit.textContent = "Save changes";
    noticeFormError.textContent = "";
    nfTitle.value = notice.title;
    nfBody.value = notice.body;
    noticeFormOverlay.hidden = false;
  }

  function closeNoticeForm() {
    noticeFormOverlay.hidden = true;
    editingNoticeId = null;
  }

  newNoticeBtn.addEventListener("click", openNewNoticeModal);
  document.getElementById("notice-form-close").addEventListener("click", closeNoticeForm);
  document.getElementById("notice-form-cancel").addEventListener("click", closeNoticeForm);
  // No click-outside-to-close on this form on purpose: a stray click, or a
  // drag-select that ended over the dark backdrop, used to dismiss it and
  // wipe everything typed. Close it with the X or Cancel.

  noticeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    noticeFormError.textContent = "";

    const payload = { title: nfTitle.value.trim(), body: nfBody.value.trim() };
    const isEdit = Boolean(editingNoticeId);
    if (isEdit) payload.id = editingNoticeId;

    noticeFormSubmit.disabled = true;
    try {
      const response = await fetch(isEdit ? "/api/notices/edit" : "/api/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (response.ok) {
        notices = data.notices || notices;
        renderNoticeList();
        closeNoticeForm();
        if (isEdit) {
          const updated = notices.find((n) => n.id === payload.id);
          if (updated) openNoticeDetail(updated.id);
        }
      } else {
        noticeFormError.textContent = data.error || "Couldn't save the notice.";
      }
    } catch {
      noticeFormError.textContent = "Couldn't reach the server.";
    }
    noticeFormSubmit.disabled = false;
  });

  function openNoticeDetail(id) {
    const notice = notices.find((n) => n.id === id);
    if (!notice) return;
    detailNoticeId = id;
    editingNoticeNoteId = null;
    renderNoticeDetail(notice);
    noticeDetailOverlay.hidden = false;
  }

  function renderNoticeDetail(notice) {
    noticeDetailTitle.textContent = notice.title;
    noticeDetailArchivedBadge.hidden = !notice.archived;

    if (notice.editedAt) {
      noticeDetailEditedNote.hidden = false;
      noticeDetailEditedNote.textContent = "Edited " + new Date(notice.editedAt).toLocaleString();
    } else {
      noticeDetailEditedNote.hidden = true;
    }

    noticeDetailPoster.textContent = dn(notice.postedBy) + " (" + notice.postedByRankLabel + ")";
    noticeDetailDate.textContent = new Date(notice.createdAt).toLocaleDateString();
    noticeDetailBody.innerHTML = renderNoticeMarkdown(notice.body);

    noticeDetailArchiveBtn.textContent = notice.archived ? "Unarchive" : "Archive";
    noticeDetailEditBtn.hidden = notice.postedBy !== me;

    renderNoticeNotes(notice);
  }

  function renderNoticeNotes(notice) {
    const noteItems = Array.isArray(notice.notes) ? notice.notes : [];
    noticeNoteList.innerHTML = "";
    if (!noteItems.length) {
      noticeNoNotes.hidden = false;
    } else {
      noticeNoNotes.hidden = true;
      for (const note of noteItems) {
        const li = document.createElement("li");
        li.className = "note-item";

        if (editingNoticeNoteId === note.id) {
          li.appendChild(buildNoticeNoteEditForm(notice.id, note));
          noticeNoteList.appendChild(li);
          continue;
        }

        const top = document.createElement("div");
        top.className = "note-top";

        const meta = document.createElement("div");
        meta.className = "note-meta";
        meta.textContent = dn(note.author) + " (" + note.authorRankLabel + ") \u00b7 " +
          new Date(note.createdAt).toLocaleString();
        if (note.editedAt) {
          const editedSpan = document.createElement("span");
          editedSpan.className = "note-edited";
          editedSpan.textContent = " (edited)";
          meta.appendChild(editedSpan);
        }
        top.appendChild(meta);

        if (note.author === me) {
          const actions = document.createElement("span");
          actions.className = "note-actions";

          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "note-action-btn";
          editBtn.textContent = "Edit";
          editBtn.addEventListener("click", () => {
            editingNoticeNoteId = note.id;
            const current = notices.find((n) => n.id === detailNoticeId);
            if (current) renderNoticeNotes(current);
          });

          const deleteBtn = document.createElement("button");
          deleteBtn.type = "button";
          deleteBtn.className = "note-action-btn delete";
          deleteBtn.textContent = "Delete";
          deleteBtn.addEventListener("click", () => deleteNoticeNote(notice.id, note.id));

          actions.append(editBtn, deleteBtn);
          top.appendChild(actions);
        }

        const text = document.createElement("div");
        text.className = "note-text";
        text.textContent = note.text;

        li.append(top, text);
        noticeNoteList.appendChild(li);
      }
    }
    noticeNoteInput.value = "";
  }

  function buildNoticeNoteEditForm(noticeId, note) {
    const wrap = document.createElement("div");
    wrap.className = "note-edit-row";

    const textarea = document.createElement("textarea");
    textarea.maxLength = 2000;
    textarea.value = note.text;
    wrap.appendChild(textarea);

    const actionCol = document.createElement("div");
    actionCol.className = "note-edit-actions";

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "note-action-btn";
    saveBtn.textContent = "Save";
    saveBtn.addEventListener("click", async () => {
      const text = textarea.value.trim();
      if (!text) return;
      saveBtn.disabled = true;
      try {
        const response = await fetch("/api/notices/notes/edit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ noticeId, noteId: note.id, text })
        });
        const data = await response.json();
        if (response.ok) {
          notices = data.notices || notices;
          editingNoticeNoteId = null;
          const updated = notices.find((n) => n.id === noticeId);
          if (updated) renderNoticeNotes(updated);
        } else {
          alert(data.error || "Couldn't save the note.");
        }
      } catch {
        alert("Couldn't reach the server.");
      }
      saveBtn.disabled = false;
    });

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "note-action-btn";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", () => {
      editingNoticeNoteId = null;
      const current = notices.find((n) => n.id === noticeId);
      if (current) renderNoticeNotes(current);
    });

    actionCol.append(saveBtn, cancelBtn);
    wrap.appendChild(actionCol);
    return wrap;
  }

  async function deleteNoticeNote(noticeId, noteId) {
    if (!confirm("Delete this note? This can't be undone.")) return;
    try {
      const response = await fetch("/api/notices/notes/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noticeId, noteId })
      });
      const data = await response.json();
      if (response.ok) {
        notices = data.notices || notices;
        renderNoticeList();
        const updated = notices.find((n) => n.id === noticeId);
        if (updated) renderNoticeNotes(updated);
      } else {
        alert(data.error || "Couldn't delete the note.");
      }
    } catch {
      alert("Couldn't reach the server.");
    }
  }

  function closeNoticeDetail() {
    noticeDetailOverlay.hidden = true;
    detailNoticeId = null;
  }

  document.getElementById("notice-detail-close").addEventListener("click", closeNoticeDetail);
  document.getElementById("notice-detail-close-btn").addEventListener("click", closeNoticeDetail);
  closeOnBackdropClick(noticeDetailOverlay, closeNoticeDetail);

  noticeDetailEditBtn.addEventListener("click", () => {
    const notice = notices.find((n) => n.id === detailNoticeId);
    if (!notice) return;
    closeNoticeDetail();
    openEditNoticeModal(notice);
  });

  noticeDetailArchiveBtn.addEventListener("click", async () => {
    if (!detailNoticeId) return;
    const notice = notices.find((n) => n.id === detailNoticeId);
    if (!notice) return;
    const nextArchived = !notice.archived;

    noticeDetailArchiveBtn.disabled = true;
    try {
      const response = await fetch("/api/notices/archive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: detailNoticeId, archived: nextArchived })
      });
      const data = await response.json();
      if (response.ok) {
        notices = data.notices || notices;
        renderNoticeList();
        closeNoticeDetail();
      } else {
        alert(data.error || "Couldn't update the notice.");
      }
    } catch {
      alert("Couldn't reach the server.");
    }
    noticeDetailArchiveBtn.disabled = false;
  });

  noticeAddNoteBtn.addEventListener("click", async () => {
    if (!detailNoticeId) return;
    const text = noticeNoteInput.value.trim();
    if (!text) return;

    noticeAddNoteBtn.disabled = true;
    try {
      const response = await fetch("/api/notices/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: detailNoticeId, text })
      });
      const data = await response.json();
      if (response.ok) {
        notices = data.notices || notices;
        renderNoticeList();
        const updated = notices.find((n) => n.id === detailNoticeId);
        if (updated) renderNoticeDetail(updated);
      } else {
        alert(data.error || "Couldn't add the note.");
      }
    } catch {
      alert("Couldn't reach the server.");
    }
    noticeAddNoteBtn.disabled = false;
  });

  /* ---------- external/internal affairs ---------- */

  let affairs = [];
  let showAffairsArchive = false;
  let affairDetailId = null;
  let editingAffairId = null;

  function loadAffairs() {
    return loadLiveState();
  }

  function renderAffairsList() {
    const visible = affairs.filter((a) => showAffairsArchive || !a.finished);
    affairsGrid.innerHTML = "";
    if (!visible.length) {
      affairsEmpty.hidden = false;
      return;
    }
    affairsEmpty.hidden = true;

    for (const affair of visible) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "affair-card" + (affair.finished ? " finished" : "");
      card.addEventListener("click", () => openAffairDetail(affair.id));

      const title = document.createElement("span");
      title.className = "affair-card-title";
      title.textContent = affair.title;
      card.appendChild(title);

      const description = document.createElement("span");
      description.className = "affair-card-description";
      description.textContent = affair.description;
      card.appendChild(description);

      const participants = Array.isArray(affair.participants) ? affair.participants : [];
      if (participants.length) {
        const participantsRow = document.createElement("span");
        participantsRow.className = "affair-card-participants";
        for (const name of participants) {
          const pill = document.createElement("span");
          pill.className = "tag";
          pill.textContent = dn(name);
          participantsRow.appendChild(pill);
        }
        card.appendChild(participantsRow);
      }

      const footer = document.createElement("span");
      footer.className = "affair-card-footer";

      const meta = document.createElement("span");
      meta.className = "affair-card-meta";
      meta.textContent = "Opened by " + dn(affair.createdBy);
      footer.appendChild(meta);

      const timer = document.createElement("span");
      if (affair.finished) {
        timer.className = "affair-card-timer";
        timer.textContent = "Finished \u00b7 " + formatElapsed((affair.finishedAt || affair.createdAt) - affair.createdAt) + " active";
      } else {
        timer.className = "affair-card-timer elapsed";
        timer.dataset.since = affair.createdAt;
        timer.textContent = formatElapsed(Date.now() - affair.createdAt);
      }
      footer.appendChild(timer);

      card.appendChild(footer);
      affairsGrid.appendChild(card);
    }
  }

  function openNewAffairModal() {
    editingAffairId = null;
    affairFormTitle.textContent = "New Case";
    affairFormSubmit.textContent = "Save";
    affairForm.reset();
    affairFormError.textContent = "";
    affairFormOverlay.hidden = false;
    afTitle.focus();
  }

  function openEditAffairModal(affair) {
    editingAffairId = affair.id;
    affairFormTitle.textContent = "Edit Case";
    affairFormSubmit.textContent = "Save changes";
    affairFormError.textContent = "";
    afTitle.value = affair.title;
    afDescription.value = affair.description;
    affairFormOverlay.hidden = false;
  }

  function closeAffairForm() {
    affairFormOverlay.hidden = true;
    editingAffairId = null;
  }

  newAffairBtn.addEventListener("click", openNewAffairModal);
  document.getElementById("affair-form-close").addEventListener("click", closeAffairForm);
  document.getElementById("affair-form-cancel").addEventListener("click", closeAffairForm);
  // No click-outside-to-close on this form on purpose: a stray click, or a
  // drag-select that ended over the dark backdrop, used to dismiss it and
  // wipe everything typed. Close it with the X or Cancel.

  affairForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    affairFormError.textContent = "";
    const payload = { title: afTitle.value.trim(), description: afDescription.value.trim() };
    const isEdit = Boolean(editingAffairId);
    if (isEdit) payload.id = editingAffairId;

    affairFormSubmit.disabled = true;
    try {
      const response = await fetch(isEdit ? "/api/affairs/edit" : "/api/affairs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (response.ok) {
        affairs = data.affairs || affairs;
        renderAffairsList();
        closeAffairForm();
        if (isEdit) {
          const updated = affairs.find((a) => a.id === payload.id);
          if (updated) openAffairDetail(updated.id);
        }
      } else {
        affairFormError.textContent = data.error || "Couldn't save the case.";
      }
    } catch {
      affairFormError.textContent = "Couldn't reach the server.";
    }
    affairFormSubmit.disabled = false;
  });

  function openAffairDetail(id) {
    const affair = affairs.find((a) => a.id === id);
    if (!affair) return;
    affairDetailId = id;
    renderAffairDetail(affair);
    affairDetailOverlay.hidden = false;
  }

  function renderAffairDetail(affair) {
    affairDetailTitle.textContent = affair.title;
    affairFinishedBadge.hidden = !affair.finished;

    if (affair.editedAt) {
      affairDetailEditedNote.hidden = false;
      affairDetailEditedNote.textContent = "Edited " + new Date(affair.editedAt).toLocaleString();
    } else {
      affairDetailEditedNote.hidden = true;
    }

    affairDetailOpener.textContent = dn(affair.createdBy) + " (" + affair.createdByRankLabel + ")";
    affairDetailDescription.textContent = affair.description;

    if (affair.finished) {
      affairDetailTimerLabel.textContent = "Active for";
      affairDetailTimer.className = "detail-value";
      affairDetailTimer.removeAttribute("data-since");
      affairDetailTimer.textContent = formatElapsed((affair.finishedAt || affair.createdAt) - affair.createdAt) +
        " \u2014 finished " + new Date(affair.finishedAt).toLocaleString();
    } else {
      affairDetailTimerLabel.textContent = "Active for";
      affairDetailTimer.className = "detail-value elapsed";
      affairDetailTimer.dataset.since = affair.createdAt;
      affairDetailTimer.textContent = formatElapsed(Date.now() - affair.createdAt);
    }

    const participants = Array.isArray(affair.participants) ? affair.participants : [];
    affairParticipantList.innerHTML = "";
    if (!participants.length) {
      affairNoParticipants.hidden = false;
    } else {
      affairNoParticipants.hidden = true;
      for (const name of participants) {
        const li = document.createElement("li");
        li.className = "note-item";
        const info = personnel.find((p) => p.name === name);
        li.textContent = info ? dn(name) + " (" + info.rankLabel + ")" : dn(name);
        affairParticipantList.appendChild(li);
      }
    }

    const isCreator = affair.createdBy === me;
    affairDetailEditBtn.hidden = !isCreator;
    affairDetailFinishBtn.hidden = !isCreator || affair.finished;

    const amParticipant = participants.includes(me);
    affairDetailJoinBtn.textContent = amParticipant ? "Leave" : "Join";
    affairDetailJoinBtn.hidden = affair.finished;
  }

  function closeAffairDetail() {
    affairDetailOverlay.hidden = true;
    affairDetailId = null;
  }

  document.getElementById("affair-detail-close").addEventListener("click", closeAffairDetail);
  document.getElementById("affair-detail-close-btn").addEventListener("click", closeAffairDetail);
  closeOnBackdropClick(affairDetailOverlay, closeAffairDetail);

  affairDetailEditBtn.addEventListener("click", () => {
    const affair = affairs.find((a) => a.id === affairDetailId);
    if (!affair) return;
    closeAffairDetail();
    openEditAffairModal(affair);
  });

  affairDetailFinishBtn.addEventListener("click", async () => {
    if (!affairDetailId) return;
    if (!confirm("Mark this case as finished? It will move to the archive.")) return;
    affairDetailFinishBtn.disabled = true;
    try {
      const response = await fetch("/api/affairs/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: affairDetailId })
      });
      const data = await response.json();
      if (response.ok) {
        affairs = data.affairs || affairs;
        renderAffairsList();
        closeAffairDetail();
      } else {
        alert(data.error || "Couldn't finish the case.");
      }
    } catch {
      alert("Couldn't reach the server.");
    }
    affairDetailFinishBtn.disabled = false;
  });

  affairDetailJoinBtn.addEventListener("click", async () => {
    if (!affairDetailId) return;
    affairDetailJoinBtn.disabled = true;
    try {
      const response = await fetch("/api/affairs/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: affairDetailId })
      });
      const data = await response.json();
      if (response.ok) {
        affairs = data.affairs || affairs;
        renderAffairsList();
        const updated = affairs.find((a) => a.id === affairDetailId);
        if (updated) renderAffairDetail(updated);
      } else {
        alert(data.error || "Couldn't update your status on this case.");
      }
    } catch {
      alert("Couldn't reach the server.");
    }
    affairDetailJoinBtn.disabled = false;
  });

  showAffairsArchiveToggle.addEventListener("change", () => {
    showAffairsArchive = showAffairsArchiveToggle.checked;
    renderAffairsList();
  });

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  // Route buttons — independent toggles, same pattern as sector buttons.
  document.querySelectorAll(".route-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nowActive = !btn.classList.contains("active");
      btn.classList.toggle("active", nowActive);
      document.querySelectorAll('.route-path[data-route="' + btn.dataset.route + '"]')
        .forEach((p) => p.classList.toggle("active", nowActive));
    });
  });

  // Patrol roster — separate from the map-overlay toggle above. Lets a
  // guard claim the patrol they're currently walking; everyone else sees
  // who's on what via a light poll while the Patrols tab is open.
  let patrolAssignments = {};

  function loadPatrolRoster() {
    return loadLiveState();
  }

  function renderPatrolRoster() {
    const byPatrol = {};
    for (const [guard, patrol] of Object.entries(patrolAssignments)) {
      (byPatrol[patrol] ||= []).push(guard);
    }
    document.querySelectorAll(".route-join-btn").forEach((btn) => {
      const isMine = patrolAssignments[me] === btn.dataset.route;
      btn.textContent = isMine ? "Leave" : "Join";
      btn.classList.toggle("joined", isMine);
      const amClockedIn = entries.some((e) => e.name === me);
      btn.disabled = !isMine && !amClockedIn;
      btn.title = btn.disabled ? "Clock in to join a patrol" : "";
    });

    // Grouped-by-patrol list below the map, styled like the Personnel
    // list's dividers on Home. Route order/names come straight from the
    // route buttons already in the DOM, so this never drifts out of sync
    // with them.
    const list = document.getElementById("patrol-roster-list");
    if (!list) return;
    list.innerHTML = "";
    document.querySelectorAll(".route-btn").forEach((routeBtn) => {
      list.appendChild(makeDividerLi(routeBtn.textContent));
      const guards = byPatrol[routeBtn.dataset.route] || [];
      if (!guards.length) {
        const li = document.createElement("li");
        li.className = "roster-row";
        const empty = document.createElement("span");
        empty.className = "roster-empty";
        empty.textContent = "No one currently on patrol";
        li.appendChild(empty);
        list.appendChild(li);
        return;
      }
      guards.forEach((name) => {
        const li = document.createElement("li");
        li.className = "roster-row";
        li.appendChild(document.createTextNode(dn(name)));
        const info = personnel.find((p) => p.name === name);
        if (info) {
          const iconRow = makeIconRow(info);
          if (iconRow) li.appendChild(iconRow);
          const tag = document.createElement("span");
          tag.className = "tag";
          tag.textContent = info.rankLabel;
          li.appendChild(tag);
        }
        list.appendChild(li);
      });
    });
  }

  document.querySelectorAll(".route-join-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const isMine = patrolAssignments[me] === btn.dataset.route;
      btn.disabled = true;
      const seq = ++liveRequestSeq;
      try {
        const response = await fetch("/api/patrol-assignments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ patrol: isMine ? null : btn.dataset.route })
        });
        const data = await response.json();
        if (response.ok) {
          if (seq === liveRequestSeq) {
            patrolAssignments = data.assignments || {};
          }
        } else {
          alert(data.error || "Couldn't update your patrol assignment.");
        }
      } catch {
        alert("Couldn't reach the server.");
      }
      // Always re-render from whatever's now the latest known state,
      // rather than blindly re-enabling the button — this both fixes the
      // disabled/label state properly and self-heals if this response
      // turned out to be the stale one.
      renderPatrolRoster();
    });
  });

  // Territory and route paths are no longer hardcoded in this file --
  // they're loaded from patrol-map-data.json and built into both SVG
  // containers here. Hover/tooltip listeners have to wait until the
  // fetch resolves and the <path> elements actually exist; the sector
  // and route button click handlers below don't have that problem,
  // since they only look up paths at click time, not at page load.
  const SVG_NS = "http://www.w3.org/2000/svg";
  const territoryTooltip = document.getElementById("territory-tooltip");

  fetch("/assets/patrol-map-data.json")
    .then((r) => r.json())
    .then((entries) => {
      const inlineSvg = document.getElementById("territory-svg-inline");
      const lightboxSvg = document.getElementById("territory-svg-lightbox");

      entries.forEach((entry) => {
        const path = document.createElementNS(SVG_NS, "path");
        if (entry.kind === "territory") {
          path.setAttribute("class", "territory-path");
          path.setAttribute("data-territory", entry.key);
          path.setAttribute("data-label", entry.label);
          path.setAttribute("style", "--territory-color:" + entry.color);
        } else {
          path.setAttribute("class", "route-path");
          path.setAttribute("id", "route-path-inline-" + entry.key);
          path.setAttribute("data-route", entry.key);
          path.setAttribute("style", "--route-color:" + entry.color);
        }
        path.setAttribute("d", entry.d);
        inlineSvg.appendChild(path);

        const clone = path.cloneNode(true);
        if (entry.kind === "route") clone.id = "route-path-lightbox-" + entry.key;
        lightboxSvg.appendChild(clone);
      });

      document.querySelectorAll(".territory-path").forEach((path) => {
        path.addEventListener("mouseenter", () => {
          territoryTooltip.textContent = path.dataset.label;
          territoryTooltip.hidden = false;
        });
        path.addEventListener("mousemove", (e) => {
          territoryTooltip.style.left = e.clientX + "px";
          territoryTooltip.style.top = e.clientY + "px";
        });
        path.addEventListener("mouseleave", () => {
          territoryTooltip.hidden = true;
        });
      });
    })
    .catch(() => {}); // map still works without borders if this fails to load

  // Sector buttons — independent toggles, any combination can be active
  // at once. Each toggles the traced SVG fill's "visible" class directly.
  document.querySelectorAll(".sector-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nowActive = !btn.classList.contains("active");
      btn.classList.toggle("active", nowActive);
      document.querySelectorAll('.territory-path[data-territory="' + btn.dataset.territory + '"]')
        .forEach((path) => path.classList.toggle("visible", nowActive));
    });
  });

  // Map lightbox — click (or Enter/Space) the inline map to pop it out
  // larger. The lightbox mirrors the inline map's state automatically,
  // since inline and lightbox paths share classes/attributes and are
  // toggled together everywhere else in this script.
  const mapLightboxOverlay = document.getElementById("map-lightbox-overlay");
  const patrolMapWrap = document.getElementById("patrol-map-wrap");
  const mapViewport = document.getElementById("map-lightbox-viewport");
  const mapStackLightbox = document.getElementById("map-stack-lightbox");

  const MAP_ZOOM_MIN = 1;
  const MAP_ZOOM_MAX = 5;
  let mapZoom = 1, mapPanX = 0, mapPanY = 0;
  let isDraggingMap = false, dragOrigin = { x: 0, y: 0 }, panOrigin = { x: 0, y: 0 };
  let pinchStartDist = 0, pinchStartZoom = 1, pinchStartPan = { x: 0, y: 0 }, pinchMid = { x: 0, y: 0 };

  // Keeps the point under (cursorX, cursorY) visually fixed while zooming.
  function zoomToward(cursorX, cursorY, factor) {
    const newZoom = Math.min(MAP_ZOOM_MAX, Math.max(MAP_ZOOM_MIN, mapZoom * factor));
    const ratio = newZoom / mapZoom;
    mapPanX = cursorX - (cursorX - mapPanX) * ratio;
    mapPanY = cursorY - (cursorY - mapPanY) * ratio;
    mapZoom = newZoom;
    clampMapPan();
    applyMapTransform();
  }

  // Stops panning past the image's edge — at zoom 1 this always forces
  // pan back to (0,0), which is what keeps the map fully visible and
  // undraggable until the user actually zooms in.
  function clampMapPan() {
    const viewportW = mapViewport.clientWidth;
    const viewportH = mapViewport.clientHeight;
    const naturalW = mapStackLightbox.offsetWidth;
    const naturalH = mapStackLightbox.offsetHeight;
    const scaledW = naturalW * mapZoom;
    const scaledH = naturalH * mapZoom;
    const minX = Math.min(0, viewportW - scaledW);
    const minY = Math.min(0, viewportH - scaledH);
    mapPanX = Math.min(0, Math.max(minX, mapPanX));
    mapPanY = Math.min(0, Math.max(minY, mapPanY));
  }

  function applyMapTransform() {
    mapStackLightbox.style.transform = "translate(" + mapPanX + "px, " + mapPanY + "px) scale(" + mapZoom + ")";
  }

  function resetMapZoom() {
    mapZoom = 1; mapPanX = 0; mapPanY = 0;
    applyMapTransform();
  }

  function openMapLightbox() {
    resetMapZoom();
    mapLightboxOverlay.hidden = false;
  }
  function closeMapLightbox() {
    mapLightboxOverlay.hidden = true;
    resetMapZoom(); // fresh, unzoomed view next time it's opened
  }

  patrolMapWrap.addEventListener("click", openMapLightbox);
  patrolMapWrap.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openMapLightbox();
    }
  });
  document.getElementById("map-lightbox-close").addEventListener("click", closeMapLightbox);
  mapLightboxOverlay.addEventListener("click", (e) => {
    if (e.target === mapLightboxOverlay) closeMapLightbox();
  });

  // Scroll wheel to zoom, centered on the cursor.
  mapViewport.addEventListener("wheel", (e) => {
    e.preventDefault();
    const rect = mapViewport.getBoundingClientRect();
    const cursorX = e.clientX - rect.left;
    const cursorY = e.clientY - rect.top;
    zoomToward(cursorX, cursorY, e.deltaY < 0 ? 1.2 : 1 / 1.2);
  }, { passive: false });

  // Click-and-drag to pan once zoomed in.
  mapViewport.addEventListener("mousedown", (e) => {
    if (mapZoom <= MAP_ZOOM_MIN) return;
    isDraggingMap = true;
    mapViewport.classList.add("dragging");
    dragOrigin = { x: e.clientX, y: e.clientY };
    panOrigin = { x: mapPanX, y: mapPanY };
  });
  window.addEventListener("mousemove", (e) => {
    if (!isDraggingMap) return;
    mapPanX = panOrigin.x + (e.clientX - dragOrigin.x);
    mapPanY = panOrigin.y + (e.clientY - dragOrigin.y);
    clampMapPan();
    applyMapTransform();
  });
  window.addEventListener("mouseup", () => {
    isDraggingMap = false;
    mapViewport.classList.remove("dragging");
  });

  // Double-click to reset.
  mapViewport.addEventListener("dblclick", () => resetMapZoom());

  // Touch: one finger pans, two fingers pinch-zoom (toward the midpoint
  // between the two touches).
  function touchDist(t1, t2) {
    return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
  }
  mapViewport.addEventListener("touchstart", (e) => {
    const rect = mapViewport.getBoundingClientRect();
    if (e.touches.length === 1 && mapZoom > MAP_ZOOM_MIN) {
      isDraggingMap = true;
      dragOrigin = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      panOrigin = { x: mapPanX, y: mapPanY };
    } else if (e.touches.length === 2) {
      isDraggingMap = false;
      pinchStartDist = touchDist(e.touches[0], e.touches[1]);
      pinchStartZoom = mapZoom;
      pinchStartPan = { x: mapPanX, y: mapPanY };
      pinchMid = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top,
      };
    }
  }, { passive: false });
  mapViewport.addEventListener("touchmove", (e) => {
    e.preventDefault();
    if (e.touches.length === 1 && isDraggingMap) {
      mapPanX = panOrigin.x + (e.touches[0].clientX - dragOrigin.x);
      mapPanY = panOrigin.y + (e.touches[0].clientY - dragOrigin.y);
      clampMapPan();
      applyMapTransform();
    } else if (e.touches.length === 2 && pinchStartDist > 0) {
      const newDist = touchDist(e.touches[0], e.touches[1]);
      const factor = newDist / pinchStartDist;
      mapZoom = pinchStartZoom; // baseline before applying this gesture's factor
      mapPanX = pinchStartPan.x; mapPanY = pinchStartPan.y;
      zoomToward(pinchMid.x, pinchMid.y, factor);
    }
  }, { passive: false });
  mapViewport.addEventListener("touchend", () => {
    isDraggingMap = false;
    pinchStartDist = 0;
  });

  // +/−/reset buttons, for anyone without a wheel or touchscreen.
  document.getElementById("map-zoom-in").addEventListener("click", () => {
    zoomToward(mapViewport.clientWidth / 2, mapViewport.clientHeight / 2, 1.4);
  });
  document.getElementById("map-zoom-out").addEventListener("click", () => {
    zoomToward(mapViewport.clientWidth / 2, mapViewport.clientHeight / 2, 1 / 1.4);
  });
  document.getElementById("map-zoom-reset").addEventListener("click", resetMapZoom);

  // A background tab was polling exactly as aggressively as an active
  // one — this was likely the single largest source of unnecessary
  // request volume, since a guild tool like this plausibly gets left
  // open in a background tab for long stretches. Pausing here, then
  // refreshing immediately on return, keeps things accurate without
  // spending requests on a tab nobody's looking at.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopClockPoll();
      stopHoursPoll();
    } else {
      refreshClock(); // also reschedules its own next poll internally
      const activeNav = document.querySelector(".nav-btn.active");
      if (activeNav && activeNav.dataset.view === "hours") {
        loadHours(viewingWeekKey);
        scheduleHoursPoll();
      }
    }
  });

  refreshClock();
  setInterval(tickClock, 1000);