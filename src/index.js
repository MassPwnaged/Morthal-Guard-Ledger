import { USERS, DIVIDERS, CLEARANCE_LEVELS, UNASSIGNED_DIVIDER, findUser, rankInfo, normalizeRankKey, effectivePermissions, dividerFor, ICONS, iconsFor, hidesSpellBadges, displayNameFor, displayNameMap } from "../lib/users.js";
import { DurableObject } from "cloudflare:workers";
import {
  identify, createSession, verifySession,
  readCookie, sessionCookie, COOKIE_NAME, json
} from "../lib/auth.js";
import { splitByCstDay, currentWeekKey, emptyWeek, DAY_NAMES } from "../lib/time.js";

const PUBLIC_PATHS = new Set([
  "/login",
  "/login.html",
  "/api/login",
  "/favicon.ico",
  "/robots.txt",
]);

const TTL = 60 * 60 * 12;
const VALID_PATROL_KEYS = new Set(["1", "2", "3", "4", "5"]);
const MOTD_KEY = "motd:current";
const PAID_PREFIX = "paid:";
const WEEKLY_KEY_PATTERN = /^hours:\d{4}-\d{2}-\d{2}$/;
const REPORTS_KEY = "reports:list";
const NOTICES_KEY = "notices:list";
const REPORT_TYPES = new Set([
  "Altercation", "Theft", "Trespassing",
  "Rule Violation", "Suspicious Activity", "Other",
]);

const SEVERITIES = new Set(["Low", "Medium", "High", "Critical"]);

const SECTORS = new Set([
  "City of Morthal", "Territory of Hjaalmarsh", "March of Snowhawk",
  "Territory of Cold Rock", "Settlement of Stonehills", "Labyrinthian", "Other",
]);

/** All guards share one LiveState instance — this is guild-wide shared
 * state (who's clocked in, who's on what patrol, open affairs cases),
 * not per-user data, so every request routes to the same named object
 * rather than being split by user or session. */
function getLiveState(env) {
  const id = env.LIVE_STATE.idFromName("global");
  return env.LIVE_STATE.get(id);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname === "/api/login" && request.method === "POST") {
      return handleLogin(request, env);
    }
    if (pathname === "/api/logout" && request.method === "POST") {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { "Content-Type": "application/json", "Set-Cookie": sessionCookie("", 0) }
      });
    }

    const session = await verifySession(readCookie(request, COOKIE_NAME), env.SESSION_SECRET);
    const isPublic = PUBLIC_PATHS.has(pathname);

    if (!isPublic && !session) {
      if (pathname.startsWith("/api/")) return json({ error: "Not signed in" }, 401);
      const target = new URL("/login.html", url.origin);
      target.searchParams.set("next", pathname + url.search);
      return Response.redirect(target.toString(), 302);
    }

    if (pathname === "/api/me" && request.method === "GET") {
      return json({
        user: session.user,
        displayName: displayNameFor(session.user),
        displayNames: displayNameMap(),
        rank: session.rank,
        rankLabel: rankInfo(session.rank).label,
        permissions: permissionsForSession(session),
        canEditMotd: canEditMotdSession(session),
        canManageAffairs: canManageAffairsSession(session),
        canViewActivityLog: canViewActivityLogSession(session),
        clearanceLevels: allowedClearanceLevels(session),
        allClearanceLevels: CLEARANCE_LEVELS,
      });
    }
    if (pathname === "/api/motd" && request.method === "GET") {
      return handleGetMotd(env);
    }
    if (pathname === "/api/motd" && request.method === "POST") {
      return handleSetMotd(request, env, session);
    }
    if (pathname === "/api/personnel" && request.method === "GET") {
      return handlePersonnel(env, session);
    }
    if (pathname === "/api/clockins" && request.method === "GET") {
      return handleClockList(env);
    }
    if (pathname === "/api/live" && request.method === "GET") {
      return handleLiveSnapshot(env, session);
    }
    if (pathname === "/api/clock" && request.method === "POST") {
      return handleClockToggle(env, session.user);
    }
    if (pathname === "/api/patrol-assignments" && request.method === "GET") {
      return handlePatrolAssignmentsList(env);
    }
    if (pathname === "/api/patrol-assignments" && request.method === "POST") {
      return handlePatrolAssignmentSet(request, env, session.user);
    }
    if (pathname === "/api/clock/force-out" && request.method === "POST") {
      return handleForceClockOut(request, env, session);
    }
    if (pathname === "/api/hours" && request.method === "GET") {
      return handleHours(env, session, url.searchParams.get("week"), url.searchParams.get("paid") !== "0");
    }
    if (pathname === "/api/hours/paid" && request.method === "POST") {
      return handleSetPaid(request, env, session);
    }
    if (pathname === "/api/hours/clear" && request.method === "POST") {
      return handleClearHours(request, env, session);
    }
    if (pathname === "/api/hours/add" && request.method === "POST") {
      return handleAddHours(request, env, session);
    }
    if (pathname === "/api/hours/recalculate-alltime" && request.method === "POST") {
      return handleRecalculateAlltime(env, session);
    }
    if (pathname === "/api/reports/search" && request.method === "GET") {
      return handleSearchReports(env, session, url.searchParams.get("q"));
    }
    if (pathname === "/api/reports" && request.method === "GET") {
      return handleListReports(env, session);
    }
    if (pathname === "/api/reports/recent-unread" && request.method === "GET") {
      return handleRecentUnreadReports(env, session);
    }
    if (pathname === "/api/reports/mark-read" && request.method === "POST") {
      return handleMarkReportRead(request, env, session);
    }
    if (pathname === "/api/reports" && request.method === "POST") {
      return handleCreateReport(request, env, session);
    }
    if (pathname === "/api/reports/edit" && request.method === "POST") {
      return handleEditReport(request, env, session);
    }
    if (pathname === "/api/reports/notes" && request.method === "POST") {
      return handleAddNote(request, env, session);
    }
    if (pathname === "/api/reports/notes/edit" && request.method === "POST") {
      return handleEditNote(request, env, session);
    }
    if (pathname === "/api/reports/notes/delete" && request.method === "POST") {
      return handleDeleteNote(request, env, session);
    }
    if (pathname === "/api/reports/delete" && request.method === "POST") {
      return handleDeleteReport(request, env, session);
    }
    if (pathname === "/api/reports/archive" && request.method === "POST") {
      return handleArchiveReport(request, env, session);
    }
    if (pathname === "/api/notices" && request.method === "GET") {
      return handleListNotices(env, session);
    }
    if (pathname === "/api/notices" && request.method === "POST") {
      return handleCreateNotice(request, env, session);
    }
    if (pathname === "/api/notices/edit" && request.method === "POST") {
      return handleEditNotice(request, env, session);
    }
    if (pathname === "/api/notices/notes" && request.method === "POST") {
      return handleAddNoticeNote(request, env, session);
    }
    if (pathname === "/api/notices/notes/edit" && request.method === "POST") {
      return handleEditNoticeNote(request, env, session);
    }
    if (pathname === "/api/notices/notes/delete" && request.method === "POST") {
      return handleDeleteNoticeNote(request, env, session);
    }
    if (pathname === "/api/notices/archive" && request.method === "POST") {
      return handleArchiveNotice(request, env, session);
    }
    if (pathname === "/api/activity-log" && request.method === "GET") {
      return handleActivityLog(env, session);
    }

    if (pathname === "/api/affairs" && request.method === "GET") {
      return handleListAffairs(env, session);
    }
    if (pathname === "/api/affairs" && request.method === "POST") {
      return handleCreateAffair(request, env, session);
    }
    if (pathname === "/api/affairs/edit" && request.method === "POST") {
      return handleEditAffair(request, env, session);
    }
    if (pathname === "/api/affairs/finish" && request.method === "POST") {
      return handleFinishAffair(request, env, session);
    }
    if (pathname === "/api/affairs/join" && request.method === "POST") {
      return handleJoinAffair(request, env, session);
    }

    return env.ASSETS.fetch(request);
  }
};

async function handleLogin(request, env) {
  if (!env.SESSION_SECRET) return json({ error: "Server is not configured yet" }, 500);

  let passphrase = "", next = "/";
  try {
    const body = await request.json();
    passphrase = String(body.passphrase ?? "").trim();
    next = String(body.next ?? "/");
  } catch { return json({ error: "Could not read the request" }, 400); }

  if (!passphrase) return json({ error: "Enter your passphrase" }, 400);

  const user = identify(passphrase, USERS);
  if (!user) return json({ error: "That passphrase isn't recognized" }, 401);

  const record = findUser(user);
  const token = await createSession(user, record?.rank ?? null, env.SESSION_SECRET, TTL);
  return json({ user, next: safeRedirect(next) }, 200, { "Set-Cookie": sessionCookie(token, TTL) });
}

function safeRedirect(target) {
  if (!target.startsWith("/") || target.startsWith("//")) return "/";
  if (target.startsWith("/login")) return "/";
  return target;
}

/**
 * Days since a person's memberSince date, as a plain calendar-day count
 * (not tied to CST day boundaries — this is a membership counter, not a
 * duty-hours calculation). Returns null if memberSince is missing or
 * unparseable, so the frontend can show "—" instead of a wrong number.
 */
function daysSince(dateString) {
  if (!dateString) return null;
  const parsed = Date.parse(dateString + "T00:00:00Z");
  if (Number.isNaN(parsed)) return null;
  const diffMs = Date.now() - parsed;
  if (diffMs < 0) return 0;
  return Math.floor(diffMs / (24 * 60 * 60 * 1000));
}

/**
 * Every registered person, their rank, all-time clocked hours, and days
 * since they joined, for the Personnel list on Home. Never includes
 * passphrases. The base roster is static (no KV cost); all-time totals
 * cost one KV read.
 */
async function handlePersonnel(env, session) {
  // Trainees get no spell badges at all (filtered here, so they never reach the browser).
  const hideSpells = hidesSpellBadges(findUser(session.user));
  const shownIcons = (u) => (hideSpells ? iconsFor(u).filter((k) => !ICONS[k]?.spell) : iconsFor(u));
  const totals = await readAlltimeTotals(env);
  const people = USERS
    .map((u) => {
      const info = rankInfo(u.rank);
      return {
        name: u.name,
        displayName: displayNameFor(u.name),
        rankLabel: info.label,
        level: info.level,
        order: info.order ?? 0,
        group: dividerFor(u).key,
        icons: shownIcons(u),
        allTimeHours: totals[u.name] || 0,
        memberDays: daysSince(u.memberSince),
      };
    })
    .sort((a, b) => b.level - a.level || b.order - a.order || a.displayName.localeCompare(b.displayName));
  const used = new Set(people.map((p) => p.group));
  const dividers = [...DIVIDERS, UNASSIGNED_DIVIDER].filter(
    (d) => d !== UNASSIGNED_DIVIDER || used.has(d.key),
  );
  const iconDefs = {};
  for (const [key, def] of Object.entries(ICONS)) {
    if (hideSpells && def.spell) continue;
    iconDefs[key] = { label: def.label, svg: def.svg };
  }
  return json({ people, dividers, iconDefs });
}

/* ---------- message of the day, backed by a single KV key ---------- */

async function handleGetMotd(env) {
  const raw = await env.CLOCKINS.get(MOTD_KEY);
  if (!raw) return json({ text: "", updatedBy: null, updatedAt: null });
  try {
    return json(JSON.parse(raw));
  } catch {
    return json({ text: "", updatedBy: null, updatedAt: null });
  }
}

/**
 * Sets the message of the day. Gated by the editMotd permission flag. An empty message is allowed — it clears the custom MOTD and
 * the client falls back to its own default heading text.
 */
async function handleSetMotd(request, env, session) {
  if (!canEditMotdSession(session)) {
    return json({ error: "You don't have permission to change the message of the day" }, 403);
  }

  let text = "";
  try {
    const body = await request.json();
    text = String(body.text ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  if (text.length > 300) {
    return json({ error: "Message is too long (300 characters max)" }, 400);
  }

  const record = { text, updatedBy: session.user, updatedAt: Date.now() };
  await env.CLOCKINS.put(MOTD_KEY, JSON.stringify(record));
  return json(record);
}

/* ---------- clock in/out, backed by KV ---------- */

function toEntries(state) {
  return Object.entries(state)
    .map(([name, info]) => {
      const record = findUser(name);
      return { name, since: info.since, rankLabel: rankInfo(record?.rank).label };
    })
    .sort((a, b) => a.since - b.since);
}

async function handleClockList(env) {
  const state = await getLiveState(env).getClockEntries();
  return json({ entries: toEntries(state) });
}

/**
 * Combined read for everything the client used to poll as three separate
 * requests (clock-in, patrol assignments, affairs cases). All three
 * already live in the same Durable Object, so this is one round-trip to
 * it instead of three separate ones from the client.
 */
async function handleLiveSnapshot(env, session) {
  const live = getLiveState(env);
  const [clockState, assignments, affairs] = await Promise.all([
    live.getClockEntries(),
    live.getPatrolAssignments(),
    live.listAffairs(),
  ]);
  return json({ entries: toEntries(clockState), assignments, affairs: visibleTo(session, affairs, (a) => a.finished) });
}

async function handleClockToggle(env, user) {
  const { state, clockedOutSince } = await getLiveState(env).toggleClock(user);
  // Hours history stays on KV (it's an append-heavy log, not live status —
  // no reason to route it through the DO too), so this step still happens
  // in the Worker, using whatever since-time the DO reports back.
  if (clockedOutSince !== null) {
    await recordSession(env, user, clockedOutSince, Date.now());
  }
  return json({ entries: toEntries(state), self: state[user] ?? null });
}

/**
 * Force-clocks someone out without recording their current session's
 * elapsed time — the in-progress stint is discarded, not added to today's
 * hours or their all-time total. Any hours they already had recorded
 * earlier today are untouched. Requires the manageClockins permission.
 */
async function handleForceClockOut(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("manageClockins")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let target = "";
  try {
    const body = await request.json();
    target = String(body.name ?? "").trim();
  } catch { return json({ error: "Could not read the request" }, 400); }

  if (!target) return json({ error: "No name given" }, 400);

  const { state } = await getLiveState(env).forceClockOut(target, session.user);
  return json({ entries: toEntries(state) });
}

/* ---------- patrol assignments (who's on which patrol) ---------- */

async function handlePatrolAssignmentsList(env) {
  const assignments = await getLiveState(env).getPatrolAssignments();
  return json({ assignments });
}

/**
 * Sets or clears the calling guard's patrol assignment. One patrol per
 * guard at a time — assigning a new one silently replaces any previous
 * one for that same guard, same as the existing clock-in toggle model.
 * The clock-in requirement and the write both now happen inside the DO,
 * atomically, since both clock state and patrol state live in the same
 * object — no separate KV round-trip needed to check duty status.
 */
async function handlePatrolAssignmentSet(request, env, user) {
  let patrol = null;
  try {
    const body = await request.json();
    patrol = body.patrol === null ? null : String(body.patrol ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  if (patrol !== null && !VALID_PATROL_KEYS.has(patrol)) {
    return json({ error: "Invalid patrol" }, 400);
  }

  const result = await getLiveState(env).setPatrol(user, patrol);
  if (result.error) {
    return json({ error: result.error }, result.error.includes("clocked in") ? 403 : 400);
  }
  return json({ assignments: result.assignments });
}

/* ---------- weekly hours + all-time totals, backed by KV ---------- */

async function readAlltimeTotals(env) {
  return getLiveState(env).getAlltimeTotals();
}

async function adjustAlltimeTotal(env, user, deltaHours) {
  await getLiveState(env).adjustAlltimeTotal(user, deltaHours);
}

async function recordSession(env, user, startMs, endMs) {
  const segments = splitByCstDay(startMs, endMs);
  const byWeek = {};
  for (const seg of segments) (byWeek[seg.weekKey] ??= []).push(seg);

  for (const [weekKey, segs] of Object.entries(byWeek)) {
    const key = "hours:" + weekKey;
    const raw = await env.CLOCKINS.get(key);
    const data = raw ? JSON.parse(raw) : {};
    if (!data[user]) data[user] = emptyWeek();
    for (const seg of segs) data[user][seg.day] += seg.hours;
    await env.CLOCKINS.put(key, JSON.stringify(data));
  }

  const totalHours = (endMs - startMs) / (60 * 60 * 1000);
  await adjustAlltimeTotal(env, user, totalHours);
}

async function handleHours(env, session, requestedWeek, includePaid = true) {
  const weekKey = requestedWeek || currentWeekKey();
  const raw = await env.CLOCKINS.get("hours:" + weekKey);
  const stored = raw ? JSON.parse(raw) : {};

  // Fold in live partial-day hours for anyone still clocked in.
  const clockState = await getLiveState(env).getClockEntries();
  const now = Date.now();
  const live = JSON.parse(JSON.stringify(stored));
  for (const [name, info] of Object.entries(clockState)) {
    const segments = splitByCstDay(info.since, now).filter((s) => s.weekKey === weekKey);
    if (!segments.length) continue;
    if (!live[name]) live[name] = emptyWeek();
    for (const seg of segments) live[name][seg.day] += seg.hours;
  }

  const permissions = permissionsForSession(session);
  const canViewAll = permissions.includes("viewAllHours");
  const canManageHours = permissions.includes("manageClockins");

  const names = canViewAll ? Object.keys(live) : [session.user];
  if (!canViewAll && !live[session.user]) live[session.user] = emptyWeek();

  const people = names.map((name) => {
    const days = live[name] ?? emptyWeek();
    const record = findUser(name);
    const week = DAY_NAMES.reduce((sum, d) => sum + (days[d] || 0), 0);
    return { name, rankLabel: rankInfo(record?.rank).label, days, week };
  });

  const canMarkPaid = permissions.includes("markPaid");
  const result = { weekKey, people, canViewAll, canManageHours, canMarkPaid };
  if (includePaid) {
    // Paid ticks live in their own per-week key (resets naturally each week).
    // Polls skip this read (?paid=0) to keep KV usage down.
    const paidRaw = await env.CLOCKINS.get(PAID_PREFIX + weekKey);
    const paidAll = paidRaw ? JSON.parse(paidRaw) : {};
    result.paid = Object.fromEntries(names.filter((n) => paidAll[n]).map((n) => [n, paidAll[n]]));
  }
  return json(result);
}

/**
 * Ticks or un-ticks the "Paid" marker for one person for one week.
 * Requires the markPaid permission. Stored as { name: { by, at } } under
 * paid:<weekKey>; a new week has a new key, so everyone starts unpaid.
 */
async function handleSetPaid(request, env, session) {
  if (!permissionsForSession(session).includes("markPaid")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }
  let weekKey = "", target = "", paid = true;
  try {
    const body = await request.json();
    weekKey = String(body.week ?? "").trim();
    target = String(body.name ?? "").trim();
    paid = Boolean(body.paid);
  } catch { return json({ error: "Could not read the request" }, 400); }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekKey) || !findUser(target)) {
    return json({ error: "Missing or invalid week or name" }, 400);
  }

  const key = PAID_PREFIX + weekKey;
  const raw = await env.CLOCKINS.get(key);
  const data = raw ? JSON.parse(raw) : {};
  if (paid) data[target] = { by: session.user, at: Date.now() };
  else delete data[target];
  await env.CLOCKINS.put(key, JSON.stringify(data));
  return json({ ok: true, paid: paid ? data[target] : null });
}

/**
 * Zeroes one person's stored hours for one day of one week, and subtracts
 * that same amount from their all-time total so the two stay consistent.
 * Requires the manageClockins permission.
 *
 * Note: if the target is currently clocked in and the cleared day is part
 * of their active session, the number will show live time again on the
 * next refresh, since that time isn't written to storage until they clock
 * out. Force-clock them out first for a clean zero.
 */
async function handleClearHours(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("manageClockins")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let weekKey = "", target = "", day = "";
  try {
    const body = await request.json();
    weekKey = String(body.week ?? "").trim();
    target = String(body.name ?? "").trim();
    day = String(body.day ?? "").trim();
  } catch { return json({ error: "Could not read the request" }, 400); }

  if (!weekKey || !target || !DAY_NAMES.includes(day)) {
    return json({ error: "Missing or invalid week, name, or day" }, 400);
  }

  const key = "hours:" + weekKey;
  const raw = await env.CLOCKINS.get(key);
  const data = raw ? JSON.parse(raw) : {};
  if (!data[target]) data[target] = emptyWeek();

  const previousValue = data[target][day] || 0;
  data[target][day] = 0;
  await env.CLOCKINS.put(key, JSON.stringify(data));

  if (previousValue > 0) {
    await adjustAlltimeTotal(env, target, -previousValue);
    await getLiveState(env).appendActivityEvent({
      timestamp: Date.now(), actor: session.user,
      action: "cleared " + target + "'s " + day + " hours", subject: weekKey, kind: "hours",
    });
  }

  return json({ ok: true });
}

/**
 * Manually adds hours to a specific person's specific day, for
 * correcting mistakes (e.g. a clock-in system change that dropped an
 * in-progress session). Adds on top of whatever's already recorded for
 * that day rather than overwriting it, and adjusts their all-time total
 * by the same amount. Same permission as the rest of the Hours
 * maintenance actions (clear a day, recalculate all-time).
 */
async function handleAddHours(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("manageClockins")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let weekKey = "", target = "", day = "", hours = NaN;
  try {
    const body = await request.json();
    weekKey = String(body.week ?? "").trim();
    target = String(body.name ?? "").trim();
    day = String(body.day ?? "").trim();
    hours = Number(body.hours);
  } catch { return json({ error: "Could not read the request" }, 400); }

  if (!weekKey || !target || !DAY_NAMES.includes(day)) {
    return json({ error: "Missing or invalid week, name, or day" }, 400);
  }
  if (!Number.isFinite(hours) || hours <= 0) {
    return json({ error: "Hours must be a positive number" }, 400);
  }
  if (hours > 24) {
    return json({ error: "Can't add more than 24 hours to a single day at once" }, 400);
  }
  if (!findUser(target)) {
    return json({ error: "No such person" }, 400);
  }

  const key = "hours:" + weekKey;
  const raw = await env.CLOCKINS.get(key);
  const data = raw ? JSON.parse(raw) : {};
  if (!data[target]) data[target] = emptyWeek();

  data[target][day] = (data[target][day] || 0) + hours;
  await env.CLOCKINS.put(key, JSON.stringify(data));
  await adjustAlltimeTotal(env, target, hours);
  await getLiveState(env).appendActivityEvent({
    timestamp: Date.now(), actor: session.user,
    action: "added " + hours + "h to " + target + "'s " + day, subject: weekKey, kind: "hours",
  });

  return json({ ok: true });
}

/**
 * Rebuilds hours:alltime from scratch by walking every stored weekly
 * record and summing each person's hours across all of history. Safe to
 * run more than once — it's a full recompute, not an increment.
 * Requires the manageClockins permission.
 */
async function handleRecalculateAlltime(env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("manageClockins")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  const totals = {};
  let weeksProcessed = 0;
  let cursor;

  do {
    const page = await env.CLOCKINS.list({ prefix: "hours:", cursor });
    for (const key of page.keys) {
      if (!WEEKLY_KEY_PATTERN.test(key.name)) continue; // skip hours:alltime itself
      const raw = await env.CLOCKINS.get(key.name);
      if (!raw) continue;
      let data;
      try { data = JSON.parse(raw); } catch { continue; }
      for (const [name, days] of Object.entries(data)) {
        const weekTotal = DAY_NAMES.reduce((sum, d) => sum + (days[d] || 0), 0);
        totals[name] = (totals[name] || 0) + weekTotal;
      }
      weeksProcessed++;
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  const live = getLiveState(env);
  await live.setAlltimeTotals(totals);
  await live.appendActivityEvent({
    timestamp: Date.now(), actor: session.user,
    action: "recalculated all-time totals from " + weeksProcessed + " week(s) of history",
    subject: "", kind: "hours",
  });

  return json({ ok: true, weeksProcessed, totals });
}

/* ---------- Guard Reports, backed by a single KV list ---------- */

async function readReports(env) {
  const raw = await env.CLOCKINS.get(REPORTS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeReports(env, reports) {
  await env.CLOCKINS.put(REPORTS_KEY, JSON.stringify(reports));
}

function sortReports(reports) {
  return [...reports].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1; // newest date first
    return b.createdAt - a.createdAt; // tiebreak: newest filed first
  });
}

/* ---------- report clearance ---------- */

function isGlobalAdminSession(session) {
  return permissionsForSession(session).includes("globalAdmin");
}

/**
 * Keyword search across every report the person may read (clearance and
 * archive rules apply, archived reports included when they have
 * viewArchives). All words must match, in any field or note. Requires the
 * searchReports permission. One KV read per search.
 */
async function handleSearchReports(env, session, rawQuery) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports") || !permissions.includes("searchReports")) {
    return json({ error: "You don't have permission to search reports" }, 403);
  }
  const words = String(rawQuery ?? "").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
  if (!words.length || words.join("").length < 2) {
    return json({ error: "Enter at least 2 characters to search" }, 400);
  }
  if (words.some((w) => w.length > 60)) return json({ error: "Search words are too long" }, 400);

  const visible = reportsFor(session, await readReports(env));
  const results = visible.filter((r) => {
    const haystack = [
      r.title, r.type, r.typeOther, r.date, r.location, r.sector, r.severity,
      r.victim, r.perpetrator, r.description, r.actions, r.reportingGuard, displayNameFor(r.reportingGuard),
      ...(Array.isArray(r.notes) ? r.notes.flatMap((n) => [n.text, n.author, displayNameFor(n.author)]) : []),
    ].filter(Boolean).join("\n").toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
  return json({ reports: results, query: words.join(" ") });
}

/**
 * Permanently removes a report. Requires the deleteReports permission (global
 * admins have every permission), and only reports the person can see. Logged to the Activity
 * Log (one small write) since a deleted report can't be recovered.
 */
async function handleDeleteReport(request, env, session) {
  if (!permissionsForSession(session).includes("deleteReports")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }
  let id = "";
  try {
    const body = await request.json();
    id = String(body.id ?? "").trim();
  } catch { return json({ error: "Could not read the request" }, 400); }
  if (!id) return json({ error: "No report id given" }, 400);

  const reports = await readReports(env);
  const index = reports.findIndex((r) => r.id === id && canSeeReport(session, r));
  if (index === -1) return json({ error: "Report not found" }, 404);

  const [removed] = reports.splice(index, 1);
  await writeReports(env, reports);

  const title = removed.title && removed.title.trim() ? removed.title : removed.type + " \u2014 " + removed.location;
  await getLiveState(env).appendActivityEvent({
    timestamp: Date.now(), actor: session.user,
    action: "deleted a report by " + removed.reportingGuard, subject: title, kind: "report",
  });

  return json({ reports: reportsFor(session, reports) });
}

/** A person's clearance is their rank's `clearance` if set, else its level; globalAdmin sees everything. */
function viewerClearance(session) {
  if (permissionsForSession(session).includes("globalAdmin")) return Infinity;
  const info = rankInfo(findUser(session.user)?.rank ?? session.rank);
  return info.clearance ?? info.level;
}

/** Reports saved before clearance existed count as the lowest level. */
function reportClearance(report) {
  return Number.isInteger(report.clearance) ? report.clearance : 0;
}

function canSeeReport(session, report) {
  return reportClearance(report) <= viewerClearance(session);
}

/** The single place a report list is prepared for a viewer (clearance + archive rules, sorted). */
function reportsFor(session, reports) {
  const seen = reports.filter((r) => canSeeReport(session, r));
  return sortReports(visibleTo(session, seen, (r) => r.archived));
}

function allowedClearanceLevels(session) {
  const max = viewerClearance(session);
  return CLEARANCE_LEVELS.filter((c) => c.level <= max);
}

/** Validates the clearance a report is being filed/edited at. `existing` is the report's current value on edit. */
function resolveClearance(body, session, existing) {
  const allowed = allowedClearanceLevels(session);
  if (body.clearance === undefined || body.clearance === null || body.clearance === "") {
    return { value: existing ?? (allowed[0]?.level ?? 1) };
  }
  const level = Number(body.clearance);
  if (!Number.isInteger(level) || !allowed.some((c) => c.level === level)) {
    return { error: "You can't set a clearance above your own" };
  }
  return { value: level };
}

function validateReportFields(body) {
  const title = String(body.title ?? "").trim();
  const type = String(body.type ?? "").trim();
  const typeOther = String(body.typeOther ?? "").trim();
  const date = String(body.date ?? "").trim();
  const location = String(body.location ?? "").trim();
  const sector = String(body.sector ?? "").trim();
  const severity = String(body.severity ?? "").trim();
  const victim = String(body.victim ?? "").trim();
  const perpetrator = String(body.perpetrator ?? "").trim();
  const description = String(body.description ?? "").trim();
  const actions = String(body.actions ?? "").trim();

  if (!title) return { error: "A short title is required" };
  if (title.length > 120) return { error: "Title is too long (120 characters max)" };
  if (!REPORT_TYPES.has(type)) return { error: "Invalid report type" };
  if (type === "Other" && !typeOther) return { error: "Please specify the report type" };
  if (!date || Number.isNaN(Date.parse(date))) return { error: "A valid date is required" };
  if (!location) return { error: "Location is required" };
  if (!SECTORS.has(sector)) return { error: "A valid sector is required" };
  if (!SEVERITIES.has(severity)) return { error: "A valid severity is required" };
  if (!description) return { error: "Description is required" };

  return {
    fields: {
      title,
      type,
      typeOther: type === "Other" ? typeOther : "",
      date, location, sector, severity, victim, perpetrator, description, actions,
    }
  };
}

async function handleListReports(env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to view reports" }, 403);
  }
  const reports = await readReports(env);
  return json({ reports: reportsFor(session, reports) });
}

const UNREAD_WINDOW_MS = 72 * 60 * 60 * 1000;

/**
 * Small, minimal-payload list for the Home page widget: unarchived
 * reports from the last 72 hours that this specific guard hasn't opened
 * yet. Read status is per-guard (tracked in the DO), not shared, so
 * this genuinely differs per viewer -- unlike everything else on Home.
 */
async function handleRecentUnreadReports(env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ reports: [] });
  }
  const [reports, readIds] = await Promise.all([
    readReports(env),
    getLiveState(env).getReadReportIds(session.user),
  ]);
  const readSet = new Set(readIds);
  const cutoff = Date.now() - UNREAD_WINDOW_MS;

  const recent = reports
    .filter((r) => !r.archived && canSeeReport(session, r) && r.createdAt >= cutoff && !readSet.has(r.id))
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((r) => ({
      id: r.id,
      title: r.title && r.title.trim() ? r.title : r.type + " \u2014 " + r.location,
      reportingGuard: r.reportingGuard,
      createdAt: r.createdAt,
      severity: r.severity || null,
    }));

  return json({ reports: recent });
}

async function handleMarkReportRead(request, env, session) {
  let id = "";
  try {
    const body = await request.json();
    id = String(body.id ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }
  if (!id) return json({ error: "No report id given" }, 400);

  await getLiveState(env).markReportRead(session.user, id);
  return json({ ok: true });
}

async function handleCreateReport(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to file a report" }, 403);
  }

  let body;
  try { body = await request.json(); }
  catch { return json({ error: "Could not read the request" }, 400); }

  const validated = validateReportFields(body);
  if (validated.error) return json({ error: validated.error }, 400);
  const clearance = resolveClearance(body, session, undefined);
  if (clearance.error) return json({ error: clearance.error }, 400);

  const record = findUser(session.user);
  const report = {
    id: crypto.randomUUID(),
    reportingGuard: session.user,
    reportingRankLabel: rankInfo(record?.rank).label,
    ...validated.fields,
    clearance: clearance.value,
    notes: [],
    archived: false,
    createdAt: Date.now(),
    editedAt: null,
  };

  const reports = await readReports(env);
  reports.push(report);
  await writeReports(env, reports);

  return json({ report, reports: reportsFor(session, reports) });
}

/**
 * Edits an existing report's fields. Only the person who originally filed
 * it (reportingGuard) can edit it — canDoReports alone isn't enough, since
 * that would let anyone rewrite anyone else's report. Notes, archived
 * status, id, and who filed it are untouched by an edit.
 */
async function handleEditReport(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let body;
  try { body = await request.json(); }
  catch { return json({ error: "Could not read the request" }, 400); }

  const id = String(body.id ?? "").trim();
  if (!id) return json({ error: "No report id given" }, 400);

  const reports = await readReports(env);
  const target = reports.find((r) => r.id === id);
  if (!target || !canSeeReport(session, target)) return json({ error: "Report not found" }, 404);

  if (target.reportingGuard !== session.user && !isGlobalAdminSession(session)) {
    return json({ error: "Only the guard who filed this report can edit it" }, 403);
  }

  const validated = validateReportFields(body);
  if (validated.error) return json({ error: validated.error }, 400);
  const clearance = resolveClearance(body, session, target.clearance);
  if (clearance.error) return json({ error: clearance.error }, 400);

  Object.assign(target, validated.fields);
  target.clearance = clearance.value;
  target.editedAt = Date.now();
  target.editedBy = session.user;
  await writeReports(env, reports);

  return json({ reports: reportsFor(session, reports) });
}

/**
 * Appends a note to a report. Any holder of canDoReports can add one —
 * no separate permission, per design. A note can later be edited or
 * deleted only by the person who wrote it (see handleEditNote and
 * handleDeleteNote below).
 */
async function handleAddNote(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let id = "", text = "";
  try {
    const body = await request.json();
    id = String(body.id ?? "").trim();
    text = String(body.text ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  if (!id) return json({ error: "No report id given" }, 400);
  if (!text) return json({ error: "Note can't be empty" }, 400);

  const reports = await readReports(env);
  const target = reports.find((r) => r.id === id);
  if (!target || !canSeeReport(session, target)) return json({ error: "Report not found" }, 404);

  const record = findUser(session.user);
  if (!Array.isArray(target.notes)) target.notes = [];
  target.notes.push({
    id: crypto.randomUUID(),
    author: session.user,
    authorRankLabel: rankInfo(record?.rank).label,
    text,
    createdAt: Date.now(),
    editedAt: null,
  });

  await writeReports(env, reports);
  return json({ reports: reportsFor(session, reports) });
}

/**
 * Edits the text of a note. Only the person who originally wrote the
 * note can edit it — canDoReports alone isn't enough, same rule as
 * editing a report's own fields.
 */
async function handleEditNote(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let reportId = "", noteId = "", text = "";
  try {
    const body = await request.json();
    reportId = String(body.reportId ?? "").trim();
    noteId = String(body.noteId ?? "").trim();
    text = String(body.text ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  if (!reportId || !noteId) return json({ error: "Missing report or note id" }, 400);
  if (!text) return json({ error: "Note can't be empty" }, 400);

  const reports = await readReports(env);
  const report = reports.find((r) => r.id === reportId);
  if (!report || !canSeeReport(session, report)) return json({ error: "Report not found" }, 404);

  const note = Array.isArray(report.notes) ? report.notes.find((n) => n.id === noteId) : null;
  if (!note) return json({ error: "Note not found" }, 404);

  if (note.author !== session.user) {
    return json({ error: "Only the person who wrote a note can edit it" }, 403);
  }

  note.text = text;
  note.editedAt = Date.now();
  await writeReports(env, reports);
  return json({ reports: reportsFor(session, reports) });
}

/**
 * Deletes a note outright. Only the person who originally wrote the
 * note can delete it.
 */
async function handleDeleteNote(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let reportId = "", noteId = "";
  try {
    const body = await request.json();
    reportId = String(body.reportId ?? "").trim();
    noteId = String(body.noteId ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  if (!reportId || !noteId) return json({ error: "Missing report or note id" }, 400);

  const reports = await readReports(env);
  const report = reports.find((r) => r.id === reportId);
  if (!report || !canSeeReport(session, report)) return json({ error: "Report not found" }, 404);
  if (!Array.isArray(report.notes)) report.notes = [];

  const noteIndex = report.notes.findIndex((n) => n.id === noteId);
  if (noteIndex === -1) return json({ error: "Note not found" }, 404);

  if (report.notes[noteIndex].author !== session.user) {
    return json({ error: "Only the person who wrote a note can delete it" }, 403);
  }

  report.notes.splice(noteIndex, 1);
  await writeReports(env, reports);
  return json({ reports: reportsFor(session, reports) });
}

async function handleArchiveReport(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let id = "", archived = true;
  try {
    const body = await request.json();
    id = String(body.id ?? "").trim();
    archived = Boolean(body.archived);
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  if (!id) return json({ error: "No report id given" }, 400);

  const reports = await readReports(env);
  const target = reports.find((r) => r.id === id);
  if (!target || !canSeeReport(session, target)) return json({ error: "Report not found" }, 404);

  target.archived = archived;
  target.archivedBy = session.user;
  target.archivedAt = Date.now();
  await writeReports(env, reports);

  return json({ reports: reportsFor(session, reports) });
}

/* ---------- Militia Notice Board, backed by a single KV list -----------
 * Same architecture as Guard Reports (KV-backed, loaded on tab-open,
 * never polled), and the same canDoReports permission gate -- "similar
 * to reports" per the request. Deliberately a simpler schema than
 * reports: just a title and a body, since this is for general
 * announcements, not incidents (no type/sector/severity/victim/
 * perpetrator/actions). If notices should actually be gated behind a
 * different permission than reports, that's a one-line change below. */

async function readNotices(env) {
  const raw = await env.CLOCKINS.get(NOTICES_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeNotices(env, notices) {
  await env.CLOCKINS.put(NOTICES_KEY, JSON.stringify(notices));
}

function sortNotices(notices) {
  return [...notices].sort((a, b) => {
    if (a.archived !== b.archived) return a.archived ? 1 : -1; // active first
    return b.createdAt - a.createdAt; // newest first within each group
  });
}

function validateNoticeFields(body) {
  const title = String(body.title ?? "").trim();
  const noticeBody = String(body.body ?? "").trim();

  if (!title) return { error: "A title is required" };
  if (title.length > 120) return { error: "Title is too long (120 characters max)" };
  if (!noticeBody) return { error: "A body is required" };

  return { fields: { title, body: noticeBody } };
}

async function handleListNotices(env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to view the notice board" }, 403);
  }
  const notices = await readNotices(env);
  return json({ notices: sortNotices(visibleTo(session, notices, (n) => n.archived)) });
}

async function handleCreateNotice(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to post a notice" }, 403);
  }

  let body;
  try { body = await request.json(); }
  catch { return json({ error: "Could not read the request" }, 400); }

  const validated = validateNoticeFields(body);
  if (validated.error) return json({ error: validated.error }, 400);

  const record = findUser(session.user);
  const notice = {
    id: crypto.randomUUID(),
    postedBy: session.user,
    postedByRankLabel: rankInfo(record?.rank).label,
    ...validated.fields,
    notes: [],
    archived: false,
    archivedBy: null,
    archivedAt: null,
    createdAt: Date.now(),
    editedAt: null,
  };

  const notices = await readNotices(env);
  notices.push(notice);
  await writeNotices(env, notices);

  return json({ notice, notices: sortNotices(notices) });
}

/**
 * Edits an existing notice. Only the person who originally posted it
 * can edit it — canDoReports alone isn't enough, same rule as editing
 * a guard report.
 */
async function handleEditNotice(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let body;
  try { body = await request.json(); }
  catch { return json({ error: "Could not read the request" }, 400); }

  const id = String(body.id ?? "").trim();
  if (!id) return json({ error: "No notice id given" }, 400);

  const notices = await readNotices(env);
  const target = notices.find((n) => n.id === id);
  if (!target) return json({ error: "Notice not found" }, 404);

  if (target.postedBy !== session.user) {
    return json({ error: "Only the person who posted this notice can edit it" }, 403);
  }

  const validated = validateNoticeFields(body);
  if (validated.error) return json({ error: validated.error }, 400);

  Object.assign(target, validated.fields);
  target.editedAt = Date.now();
  await writeNotices(env, notices);

  return json({ notices: sortNotices(notices) });
}

async function handleAddNoticeNote(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let id = "", text = "";
  try {
    const body = await request.json();
    id = String(body.id ?? "").trim();
    text = String(body.text ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  if (!id) return json({ error: "No notice id given" }, 400);
  if (!text) return json({ error: "Note can't be empty" }, 400);

  const notices = await readNotices(env);
  const target = notices.find((n) => n.id === id);
  if (!target) return json({ error: "Notice not found" }, 404);

  const record = findUser(session.user);
  if (!Array.isArray(target.notes)) target.notes = [];
  target.notes.push({
    id: crypto.randomUUID(),
    author: session.user,
    authorRankLabel: rankInfo(record?.rank).label,
    text,
    createdAt: Date.now(),
    editedAt: null,
  });

  await writeNotices(env, notices);
  return json({ notices: sortNotices(notices) });
}

async function handleEditNoticeNote(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let noticeId = "", noteId = "", text = "";
  try {
    const body = await request.json();
    noticeId = String(body.noticeId ?? "").trim();
    noteId = String(body.noteId ?? "").trim();
    text = String(body.text ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  if (!noticeId || !noteId) return json({ error: "Missing notice or note id" }, 400);
  if (!text) return json({ error: "Note can't be empty" }, 400);

  const notices = await readNotices(env);
  const notice = notices.find((n) => n.id === noticeId);
  if (!notice) return json({ error: "Notice not found" }, 404);

  const note = Array.isArray(notice.notes) ? notice.notes.find((n) => n.id === noteId) : null;
  if (!note) return json({ error: "Note not found" }, 404);

  if (note.author !== session.user) {
    return json({ error: "Only the person who wrote a note can edit it" }, 403);
  }

  note.text = text;
  note.editedAt = Date.now();
  await writeNotices(env, notices);
  return json({ notices: sortNotices(notices) });
}

async function handleDeleteNoticeNote(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let noticeId = "", noteId = "";
  try {
    const body = await request.json();
    noticeId = String(body.noticeId ?? "").trim();
    noteId = String(body.noteId ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  if (!noticeId || !noteId) return json({ error: "Missing notice or note id" }, 400);

  const notices = await readNotices(env);
  const notice = notices.find((n) => n.id === noticeId);
  if (!notice) return json({ error: "Notice not found" }, 404);
  if (!Array.isArray(notice.notes)) notice.notes = [];

  const noteIndex = notice.notes.findIndex((n) => n.id === noteId);
  if (noteIndex === -1) return json({ error: "Note not found" }, 404);

  if (notice.notes[noteIndex].author !== session.user) {
    return json({ error: "Only the person who wrote a note can delete it" }, 403);
  }

  notice.notes.splice(noteIndex, 1);
  await writeNotices(env, notices);
  return json({ notices: sortNotices(notices) });
}

async function handleArchiveNotice(request, env, session) {
  const permissions = permissionsForSession(session);
  if (!permissions.includes("canDoReports")) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let id = "", archived = true;
  try {
    const body = await request.json();
    id = String(body.id ?? "").trim();
    archived = Boolean(body.archived);
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  if (!id) return json({ error: "No notice id given" }, 400);

  const notices = await readNotices(env);
  const target = notices.find((n) => n.id === id);
  if (!target) return json({ error: "Notice not found" }, 404);

  target.archived = archived;
  target.archivedBy = session.user;
  target.archivedAt = Date.now();
  await writeNotices(env, notices);

  return json({ notices: sortNotices(notices) });
}

const ACTIVITY_LOG_LIMIT = 40;

/**
 * A lightweight, Court+ activity feed -- deliberately not a separate
 * persistent log. Every event here is derived at read time from fields
 * reports and affairs already store (createdAt/editedAt/archivedAt,
 * and the actor of each, since edits and finishes are already
 * creator-only elsewhere in this file). Nothing new is written just
 * for this to exist.
 */
async function handleActivityLog(env, session) {
  if (!canViewActivityLogSession(session)) {
    return json({ error: "You don't have permission to view this" }, 403);
  }

  const live = getLiveState(env);
  const [reports, affairsList, loggedEvents] = await Promise.all([
    readReports(env),
    live.listAffairs(),
    live.getActivityEvents(),
  ]);

  // Lifecycle actions only, not content edits -- "edited a report"/
  // "edited a case" are deliberately left out here.
  const events = [...loggedEvents];

  for (const r of reports) {
    if (!canSeeReport(session, r)) continue;
    const title = r.title && r.title.trim() ? r.title : r.type + " \u2014 " + r.location;
    events.push({ timestamp: r.createdAt, actor: r.reportingGuard, action: "filed a report", subject: title, kind: "report" });
    if (r.archivedAt) {
      events.push({
        timestamp: r.archivedAt, actor: r.archivedBy,
        action: r.archived ? "archived a report" : "unarchived a report",
        subject: title, kind: "report",
      });
    }
  }

  for (const a of affairsList) {
    events.push({ timestamp: a.createdAt, actor: a.createdBy, action: "opened a case", subject: a.title, kind: "affair" });
    if (a.finishedAt) {
      events.push({ timestamp: a.finishedAt, actor: a.createdBy, action: "finished a case", subject: a.title, kind: "affair" });
    }
  }

  events.sort((x, y) => y.timestamp - x.timestamp);

  return json({ events: events.slice(0, ACTIVITY_LOG_LIMIT) });
}

/* ---------- external/internal affairs cards ---------- */

function sortAffairs(affairs) {
  return [...affairs].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? 1 : -1; // active first
    return b.createdAt - a.createdAt; // newest first within each group
  });
}

/**
 * Permission flags come from lib/users.js: the person's rank flags plus any
 * extra flags on their user line. The "globalAdmin" flag grants every flag.
 * It affects permission checks only -- session.rank is never changed, so
 * displayed rank and what's recorded on reports/cases stay real.
 */
function permissionsForSession(session) {
  return effectivePermissions(findUser(session.user));
}

/** Drops archived/finished items for anyone without the viewArchives flag. */
function visibleTo(session, items, isArchived) {
  if (permissionsForSession(session).includes("viewArchives")) return items;
  return items.filter((item) => !isArchived(item));
}

function canEditMotdSession(session) {
  return permissionsForSession(session).includes("editMotd");
}

function canManageAffairsSession(session) {
  return permissionsForSession(session).includes("manageAffairs");
}

function canViewActivityLogSession(session) {
  return permissionsForSession(session).includes("viewActivityLog");
}

async function handleListAffairs(env, session) {
  const affairs = await getLiveState(env).listAffairs();
  return json({ affairs: visibleTo(session, affairs, (a) => a.finished) });
}

async function handleCreateAffair(request, env, session) {
  if (!canManageAffairsSession(session)) {
    return json({ error: "You don't have permission to open a case" }, 403);
  }

  let title = "", description = "";
  try {
    const body = await request.json();
    title = String(body.title ?? "").trim();
    description = String(body.description ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  if (!title) return json({ error: "A title is required" }, 400);
  if (title.length > 120) return json({ error: "Title is too long (120 characters max)" }, 400);
  if (!description) return json({ error: "A description is required" }, 400);

  const record = findUser(session.user);
  const result = await getLiveState(env).createAffair({
    title, description,
    createdBy: session.user,
    createdByRankLabel: rankInfo(record?.rank).label,
  });

  return json(result);
}

/** Editing and finishing are both restricted to the card's own creator,
 * same ownership rule as editing a guard report — canManageAffairs alone
 * isn't enough, another Court member can't edit someone else's case. */
async function handleEditAffair(request, env, session) {
  if (!canManageAffairsSession(session)) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let id = "", title = "", description = "";
  try {
    const body = await request.json();
    id = String(body.id ?? "").trim();
    title = String(body.title ?? "").trim();
    description = String(body.description ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  if (!title) return json({ error: "A title is required" }, 400);
  if (title.length > 120) return json({ error: "Title is too long (120 characters max)" }, 400);
  if (!description) return json({ error: "A description is required" }, 400);

  const result = await getLiveState(env).editAffair({ id, title, description, user: session.user });
  if (result.error) return json({ error: result.error }, result.status);
  return json({ affairs: result.affairs });
}

async function handleFinishAffair(request, env, session) {
  if (!canManageAffairsSession(session)) {
    return json({ error: "You don't have permission to do that" }, 403);
  }

  let id = "";
  try {
    const body = await request.json();
    id = String(body.id ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  const result = await getLiveState(env).finishAffair({ id, user: session.user });
  if (result.error) return json({ error: result.error }, result.status);
  return json({ affairs: result.affairs });
}

/** Toggles the calling guard's own membership on a card — anyone can
 * join or leave, not just Court members; that gate only applies to
 * creating, editing, and finishing cases. */
async function handleJoinAffair(request, env, session) {
  let id = "";
  try {
    const body = await request.json();
    id = String(body.id ?? "").trim();
  } catch {
    return json({ error: "Could not read the request" }, 400);
  }

  const result = await getLiveState(env).joinAffair({ id, user: session.user });
  if (result.error) return json({ error: result.error }, result.status);
  return json({ affairs: result.affairs });
}

/* ---------- LiveState Durable Object ----------
 * One shared instance holds every piece of guild-wide state that gets
 * hammered by continuous polling: who's clocked in, who's on which
 * patrol, and open/closed affairs cases. Requests to a single DO
 * instance are serialized by the runtime, which is what actually solves
 * the KV eventual-consistency lag this replaced — not a config knob,
 * a different consistency model. Permission checks and input validation
 * stay in the Worker handlers above; this class only owns storage. */
const ACTIVITY_LOG_CAP = 300;

export class LiveState extends DurableObject {
  // ---- activity log ----
  // Clock-in and patrol state only ever hold CURRENT status, not
  // history -- there's nothing to derive an event feed from later the
  // way reports/affairs allow, so actions here are appended to an
  // actual stored log instead. Capped to bound storage growth; nothing
  // is lost that the UI shows anyway (only the most recent entries
  // ever get displayed).
  async appendActivityEvent(event) {
    const log = (await this.ctx.storage.get("activityLog")) || [];
    log.push(event);
    const trimmed = log.length > ACTIVITY_LOG_CAP ? log.slice(log.length - ACTIVITY_LOG_CAP) : log;
    await this.ctx.storage.put("activityLog", trimmed);
  }

  async getActivityEvents() {
    return (await this.ctx.storage.get("activityLog")) || [];
  }

  // ---- clock-in ----

  async getClockEntries() {
    return (await this.ctx.storage.get("clock")) || {};
  }

  /** Toggles the caller's own clock state. Returns the new state plus,
   * if this call was a clock-OUT, the since-timestamp of the session
   * that just ended — the Worker uses that to record hours on KV,
   * which stays separate from this object on purpose (append-heavy
   * history, not live status). Clocking out also clears any patrol
   * assignment, done here as one atomic step since both live in this
   * same object now. */
  async toggleClock(user) {
    const state = (await this.ctx.storage.get("clock")) || {};
    let clockedOutSince = null;
    if (state[user]) {
      clockedOutSince = state[user].since;
      delete state[user];
    } else {
      state[user] = { since: Date.now() };
    }
    await this.ctx.storage.put("clock", state);
    if (clockedOutSince !== null) await this._clearPatrol(user);
    await this.appendActivityEvent({
      timestamp: Date.now(), actor: user,
      action: clockedOutSince !== null ? "clocked out" : "clocked in",
      subject: "", kind: "clock",
    });
    return { state, clockedOutSince };
  }

  async forceClockOut(target, actor) {
    const state = (await this.ctx.storage.get("clock")) || {};
    if (state[target]) {
      delete state[target];
      await this.ctx.storage.put("clock", state);
      await this._clearPatrol(target);
      await this.appendActivityEvent({
        timestamp: Date.now(), actor,
        action: "force-clocked out", subject: target, kind: "clock",
      });
    }
    return { state };
  }

  // ---- patrol assignments ----

  async getPatrolAssignments() {
    return (await this.ctx.storage.get("patrol")) || {};
  }

  async setPatrol(user, patrol) {
    if (patrol !== null) {
      if (!VALID_PATROL_KEYS.has(patrol)) return { error: "Invalid patrol" };
      const clockState = (await this.ctx.storage.get("clock")) || {};
      if (!clockState[user]) return { error: "You must be clocked in to join a patrol" };
    }
    const assignments = (await this.ctx.storage.get("patrol")) || {};
    if (patrol === null) delete assignments[user];
    else assignments[user] = patrol;
    await this.ctx.storage.put("patrol", assignments);
    await this.appendActivityEvent({
      timestamp: Date.now(), actor: user,
      action: patrol === null ? "left a patrol" : "joined a patrol",
      subject: patrol === null ? "" : patrol, kind: "patrol",
    });
    return { assignments };
  }

  async _clearPatrol(user) {
    const assignments = (await this.ctx.storage.get("patrol")) || {};
    if (!(user in assignments)) return;
    delete assignments[user];
    await this.ctx.storage.put("patrol", assignments);
  }

  // ---- affairs ----

  async listAffairs() {
    return sortAffairs((await this.ctx.storage.get("affairs")) || []);
  }

  async createAffair({ title, description, createdBy, createdByRankLabel }) {
    const affairs = (await this.ctx.storage.get("affairs")) || [];
    const affair = {
      id: crypto.randomUUID(),
      title, description, createdBy, createdByRankLabel,
      createdAt: Date.now(), finished: false, finishedAt: null,
      editedAt: null, participants: [createdBy],
    };
    affairs.push(affair);
    await this.ctx.storage.put("affairs", affairs);
    return { affair, affairs: sortAffairs(affairs) };
  }

  async editAffair({ id, title, description, user }) {
    const affairs = (await this.ctx.storage.get("affairs")) || [];
    const target = affairs.find((a) => a.id === id);
    if (!target) return { error: "Case not found", status: 404 };
    if (target.createdBy !== user) {
      return { error: "Only the person who opened this case can edit it", status: 403 };
    }
    target.title = title;
    target.description = description;
    target.editedAt = Date.now();
    await this.ctx.storage.put("affairs", affairs);
    return { affairs: sortAffairs(affairs) };
  }

  async finishAffair({ id, user }) {
    const affairs = (await this.ctx.storage.get("affairs")) || [];
    const target = affairs.find((a) => a.id === id);
    if (!target) return { error: "Case not found", status: 404 };
    if (target.createdBy !== user) {
      return { error: "Only the person who opened this case can finish it", status: 403 };
    }
    target.finished = true;
    target.finishedAt = Date.now();
    await this.ctx.storage.put("affairs", affairs);
    return { affairs: sortAffairs(affairs) };
  }

  async joinAffair({ id, user }) {
    const affairs = (await this.ctx.storage.get("affairs")) || [];
    const target = affairs.find((a) => a.id === id);
    if (!target) return { error: "Case not found", status: 404 };
    if (!Array.isArray(target.participants)) target.participants = [];
    const idx = target.participants.indexOf(user);
    if (idx === -1) target.participants.push(user);
    else target.participants.splice(idx, 1);
    await this.ctx.storage.put("affairs", affairs);
    return { affairs: sortAffairs(affairs) };
  }

  // ---- all-time hours totals ----
  // Moved here from KV after a report of one person's own all-time total
  // showing a stale figure that persisted across relogins and devices —
  // consistent with KV's eventual-consistency model (a specific edge
  // node holding a stale cached copy of the value after a write), the
  // same class of bug already fixed for clock/patrol/affairs, just
  // manifesting as regional staleness rather than a request race here.

  async getAlltimeTotals() {
    return (await this.ctx.storage.get("alltime")) || {};
  }

  async adjustAlltimeTotal(user, deltaHours) {
    const totals = (await this.ctx.storage.get("alltime")) || {};
    totals[user] = Math.max(0, (totals[user] || 0) + deltaHours);
    await this.ctx.storage.put("alltime", totals);
  }

  async setAlltimeTotals(totals) {
    await this.ctx.storage.put("alltime", totals);
  }

  // ---- per-user read-report tracking ----
  // Deliberately per-user, not shared -- one guard reading a report
  // shouldn't mark it read for anyone else. Stored here (not KV) so it's
  // consistent across a guard's own devices without a propagation
  // window, same reasoning as everything else that moved into this
  // object tonight.

  async getReadReportIds(user) {
    const readByUser = (await this.ctx.storage.get("readReports")) || {};
    return Object.keys(readByUser[user] || {});
  }

  async markReportRead(user, reportId) {
    const readByUser = (await this.ctx.storage.get("readReports")) || {};
    if (!readByUser[user]) readByUser[user] = {};
    readByUser[user][reportId] = true;
    await this.ctx.storage.put("readReports", readByUser);
  }
}