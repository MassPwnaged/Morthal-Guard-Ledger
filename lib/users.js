// Add or remove users here, then push to GitHub to deploy.
// Keep this repo private -- passphrases are stored in plaintext.
//
// A USER LINE LOOKS LIKE:
//   { name: "Wias", passphrase: "...", rank: "vicecaptain", group: "court", group: "court",
//     memberSince: "2026-05-20", permissions: ["globalAdmin"] }
//
//   rank         which rank they hold. You can write the rank's numeric id
//                (rank: 105), its key (rank: "militia") or its label
//                (rank: "Guard"). Case, spaces and punctuation are ignored.
//                Ids never change, so relabelling a rank is always safe.
//                Rank sets the label, sort order (level) and default
//                permissions. Ranks sharing a level sort by their optional
//                `order` (higher first, default 0), then by name.
//   group        which Home divider they appear under. Must match a `key`
//                in DIVIDERS below. REQUIRED -- anyone missing or with an
//                unknown group is shown under a visible "Unassigned"
//                divider (and logged) so mistakes can't hide.
//   permissions  OPTIONAL. Extra permission flags for just this person, added
//                on top of what their rank already gives them.
//   displayName  OPTIONAL. The name people SEE, when someone's name changes.
//                `name` is the permanent key that all hours, reports, notes,
//                paid marks and patrols are stored under, so NEVER edit `name`
//                on an existing person -- set displayName instead and all
//                their old data follows. Reports, notes and past Activity Log
//                lines show the new name too. A retired `name` can never be
//                given to a different person (it would inherit their data),
//                and displayName must not match anyone else's name or
//                displayName; the startup check flags both.
//   icons        OPTIONAL. Badge icons for just this person, e.g. icons: ["cuff"].
//                Added on top of any icons their rank gives. See ICONS below.
//   memberSince  "YYYY-MM-DD", or "" if unknown (site shows a dash).
//
// PERMISSION FLAGS (add any to a rank's list, or to one user's list):
//   viewAllHours     see everyone's weekly hours, not just your own
//   manageClockins   force clock-out, clear a day's hours, add hours,
//                    recalculate all-time totals
//   canDoReports     create/view/edit/archive Guard Reports, report notes,
//                    and the Militia Notice Board
//   editMotd         change the message of the day
//   manageAffairs    create, edit and finish Auxiliary Affairs
//   viewActivityLog  open the Activity Log
//   viewArchives     see archived reports, archived notices and finished
//                    Auxiliary Affairs (without it they are hidden entirely)
//   deleteReports    permanently delete any report you can see (Delete button
//                    in the report window; no undo, logged to the Activity Log)
//   searchReports    keyword search box on the Reports page: searches every
//                    report you are allowed to read (archived ones included if
//                    you have viewArchives), plus their notes
//   markPaid         tick the Paid button next to each person on the Weekly
//                    Hours tab (resets every week). Everyone who can open the
//                    Hours tab can SEE it; only this flag can change it.
//   globalAdmin      GLOBAL OVERRIDE. Grants every flag above. Affects
//                    permission checks only -- never the displayed rank or
//                    what is recorded on reports and cases.
// (Joining a patrol is not a flag: it just requires being clocked in.)
//
// To add a new flag: add its name to the lists above, then give it to the
// ranks/users who should have it. A brand-new flag only does something once
// code checks for it, so ask for the feature to be wired up.
//
// DIVIDERS (Home roster sections). Order here = order on the page. To make a
// new one, add a line to DIVIDERS and set `group` on the people who belong.
// Inside a divider people sort by rank level (highest first), then name.
//
// Optional `row` on a divider: dividers that share the same `row` value are
// shown SIDE BY SIDE on Home (at the position of the first one in the list).
// Add `col: N` to stack several dividers in the same column (same N) of a row.
// Leave `row` off for a normal full-width divider. On narrow screens the columns
// stack one under another, in list order, so keep each column's dividers in order.

export const ALL_PERMISSIONS = [
  "viewAllHours", "manageClockins", "canDoReports",
  "editMotd", "manageAffairs", "viewActivityLog", "viewArchives", "markPaid", "deleteReports", "searchReports", "globalAdmin",
];

// CLEARANCE LEVELS for Guard Reports. Someone's clearance is their rank's
// `level`. A report can only be read by people whose clearance is at or above
// the report's, and a person can only file/edit a report at their own level or
// below. A rank can override its clearance with an optional `clearance: n`
// (e.g. Thane sorts at level 4 but has Guard clearance 2); otherwise it is
// the rank's level. `level` here must match rank levels; `label` is what the report form
// shows (several ranks can share one level). The first entry is the lowest
// (the default; old reports count as this). globalAdmin sees everything.
/**
 * ICONS -- small silver badges shown in a row beside a person's name on the
 * Home roster and the On Patrol list. They are display-only (they grant
 * nothing); use them to show who holds a privilege or title at a glance.
 *
 * Give icons to a whole rank (`icons: ["cuff"]` inside RANKS) or to single
 * people (`icons: ["cuff"]` on their USERS line). The two lists are merged,
 * and icons always appear in the order they are listed HERE, so every row
 * lines up the same way.
 *
 * TO ADD AN ICON: add an entry below. `svg` is the inside of a 48x48 box.
 * By default it is drawn with strokes only and the site sets the silver
 * colour, stroke width and round line ends. An icon may override any of that
 * with its own fill/stroke colours (the healing icons do). Keep keys lowercase,
 * no spaces. `label` is the hover text,
 * so write it as a short plain sentence saying what the icon means.
 */
export const ICONS = {
  cuff: {
    label: "Has cuff privileges",
    svg: '<g transform="rotate(45 24 26)" stroke="#6E747C"><circle cx="12" cy="29" r="8"/><circle cx="36" cy="29" r="8"/><rect x="7" y="15" width="10" height="6" rx="2"/><rect x="31" y="15" width="10" height="6" rx="2"/><rect x="21" y="26.5" width="6" height="5" rx="2.5"/></g>',
  },
  healer: {
    label: "Has Healing: can heal themselves",
    spell: true,
    svg: '<path d="M16 4h16v12h12v16H32v12H16V32H4V16h12z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/>',
  },
  healinghands: {
    label: "Has Healing Hands: can heal other people",
    spell: true,
    svg: '<path d="M16 4h16v12h12v16H32v12H16V32H4V16h12z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/><path d="M8 24H38M32 18l6 6-6 6" fill="none" stroke="#2E9E4F" stroke-width="3.5"/>',
  },
  healother: {
    label: "Has Heal Other: can revive people who are down",
    spell: true,
    svg: '<path d="M24 42.5C10 33 4.5 25.5 4.5 17A10.5 10.5 0 0 1 24 11.5 10.5 10.5 0 0 1 43.5 17C43.5 25.5 38 33 24 42.5z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="2"/><path d="M24 34V17M17 23.5l7-7 7 7" fill="none" stroke="#2E9E4F" stroke-width="4"/>',
  },
  cure: {
    label: "Has Cure: can cure disease",
    spell: true,
    svg: '<g transform="rotate(-45 24 24)"><path d="M24 14H14a10 10 0 0 0 0 20h10z" fill="#2E9E4F" stroke="#FFFFFF" stroke-width="3"/><path d="M24 14h10a10 10 0 0 1 0 20H24z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="3"/><path d="M10.5 20.5q1.2-2 3.5-2h4" fill="none" stroke="#BFE8C9" stroke-width="2.2"/></g>',
  },
  turnundead: {
    label: "Has Turn Undead: Can make undead flee",
    spell: true,
    svg: '<g stroke="#F2C14E" stroke-width="3.5"><path d="M24 1.5V7" transform="rotate(0 24 24)"/><path d="M24 1.5V7" transform="rotate(45 24 24)"/><path d="M24 1.5V7" transform="rotate(90 24 24)"/><path d="M24 1.5V7" transform="rotate(135 24 24)"/><path d="M24 1.5V7" transform="rotate(180 24 24)"/><path d="M24 1.5V7" transform="rotate(225 24 24)"/><path d="M24 1.5V7" transform="rotate(270 24 24)"/><path d="M24 1.5V7" transform="rotate(315 24 24)"/></g><g transform="translate(2.4 2.4) scale(0.9)"><path d="M24 12C31 12 35.5 16.5 35.5 22.5C35.5 26 34 28.5 32 30V34C32 35 31.5 35.5 30.5 35.5H17.5C16.5 35.5 16 35 16 34V30C14 28.5 12.5 26 12.5 22.5C12.5 16.5 17 12 24 12Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1"/><circle cx="19.5" cy="23" r="3.2" fill="#1C1410" stroke="none"/><circle cx="28.5" cy="23" r="3.2" fill="#1C1410" stroke="none"/><path d="M24 26.5L22 30H26Z" fill="#1C1410" stroke="none"/><path d="M20.5 32V35.5M24 32V35.5M27.5 32V35.5" stroke="#1C1410" stroke-width="1.5"/></g>',
  },
  courage: {
    label: "Has Courage: gives stamina and temporary health to a single ally",
    spell: true,
    svg: '<g transform="rotate(40 24 24) translate(0 .5)"><path d="M24 3l5 7V30H19V10z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.5"/><path d="M24 12V27" stroke="#35CDB4" stroke-width="2.2"/><path d="M13.5 32h21" stroke="#35CDB4" stroke-width="5"/><path d="M24 35v5" stroke="#1C8F7F" stroke-width="5"/><circle cx="24" cy="43" r="3" fill="#35CDB4" stroke="none"/></g><path d="M7 15c1.5-5 5-8.5 10-10M4.5 25.5c-.3-1.5 0-3 0-4" stroke="#35CDB4" stroke-width="4"/>',
  },
  rally: {
    label: "Has Rally: gives stamina and temporary health to a group of allies",
    spell: true,
    svg: '<path d="M24 45C12 45 4.5 38 4.5 28.5 4.5 21 9 18 10.5 9c4 2.5 5.5 5.5 6 9 2.5-4 3-9 7.5-16 4.5 7 5 12 7.5 16 .5-3.5 2-6.5 6-9C39 18 43.5 21 43.5 28.5 43.5 38 36 45 24 45z" fill="#35CDB4" stroke="#35CDB4" stroke-width="1.5"/><g stroke="#1C140E" stroke-width="4.5"><path d="M24 9l5 7V30H19V16z" fill="#1C140E"/><path d="M13.5 32h21" stroke-width="10"/><path d="M24 34v8" stroke-width="10"/></g><path d="M24 9l5 7V30H19V16z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.5"/><path d="M24 18V27" stroke="#1C8F7F" stroke-width="2.2"/><path d="M13.5 32h21" stroke="#FFFFFF" stroke-width="5"/><path d="M24 35v5" stroke="#B9F3E8" stroke-width="5"/><circle cx="24" cy="43" r="3" fill="#FFFFFF" stroke="none"/>',
  },
  calm: {
    label: "Has Calm: can stop people and creatures from fighting",
    spell: true,
    svg: '<g transform="translate(43.5 5.5) scale(-0.8 0.8)"><path d="M17 45.5V39h-5c-2.2 0-3.2-1-3.2-3v-4.2c0-.8-.3-1.3-1-1.6L5 28.8c-.6-.3-.7-.8-.4-1.4L8 20.5C8.3 10 15.5 3 25.5 3 36 3 43.5 10.5 43.5 20.5c0 6.5-2.8 11-6.5 14.5v10.5z" fill="#7CC4EA" stroke="#7CC4EA" stroke-width="12"/><path d="M17 45.5V39h-5c-2.2 0-3.2-1-3.2-3v-4.2c0-.8-.3-1.3-1-1.6L5 28.8c-.6-.3-.7-.8-.4-1.4L8 20.5C8.3 10 15.5 3 25.5 3 36 3 43.5 10.5 43.5 20.5c0 6.5-2.8 11-6.5 14.5v10.5z" fill="#1C140E" stroke="#1C140E" stroke-width="5"/><path d="M17 45.5V39h-5c-2.2 0-3.2-1-3.2-3v-4.2c0-.8-.3-1.3-1-1.6L5 28.8c-.6-.3-.7-.8-.4-1.4L8 20.5C8.3 10 15.5 3 25.5 3 36 3 43.5 10.5 43.5 20.5c0 6.5-2.8 11-6.5 14.5v10.5z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.2"/><path d="M12.5 21.5c1.5 2.8 5.5 2.8 7 0" stroke="#1C140E" stroke-width="3.1"/></g>',
  },
  banishdaedra: {
    label: "Has Banish or Expel Daedra: Can Dispel Daedric effects or damage daedric entities",
    spell: true,
    svg: '<path d="M9 44V22C9 11 16 4 24 4s15 7 15 18v22" fill="none" stroke="#8E949C" stroke-width="5"/><path d="M24 41c-7 0-9.5-5-8-10 1-3.5 4-5 4.5-10 3 2 4 4 4 6.5 1.5-1.5 2-3.5 1.5-6 4.5 3.5 7 7.5 6.5 12-.5 5-4 7.5-8.5 7.5z" fill="#A259E6" stroke="#A259E6" stroke-width="1.5"/><path d="M24 38.5c-2.5 0-3.5-2-3-4 .4-1.7 2-2.8 2.7-5 2 2 3.3 3.8 3.3 5.7 0 2-1.2 3.3-3 3.3z" fill="#E9D2FF" stroke="none"/>',
  },
};

/** Icon keys for one person: their rank's icons plus their own, in ICONS order. */
export function iconsFor(user) {
  const rankKey = resolveRankKey(user?.rank);
  const set = new Set([
    ...((rankKey && RANKS[rankKey]?.icons) || []),
    ...(Array.isArray(user?.icons) ? user.icons : []),
  ]);
  return Object.keys(ICONS).filter((k) => set.has(k));
}

/** The name to SHOW for a stored name: the person's displayName if they have one, else the name itself. */
export function displayNameFor(name) {
  const u = USERS.find((x) => x.name === name);
  const shown = typeof u?.displayName === "string" ? u.displayName.trim() : "";
  return shown || name;
}

/** { storedName: displayName } for everyone who has been renamed (small; sent to the browser). */
export function displayNameMap() {
  const map = {};
  for (const u of USERS) {
    const shown = typeof u.displayName === "string" ? u.displayName.trim() : "";
    if (shown && shown !== u.name) map[u.name] = shown;
  }
  return map;
}

export const CLEARANCE_LEVELS = [
  { level: 1,  label: "Guard Initiate" },
  { level: 2,  label: "Guard / Soldier" },
  { level: 3,  label: "Veteran Guard" },
  { level: 4,  label: "Sergeant" },
  { level: 5,  label: "Lieutenant" },
  { level: 6,  label: "Vice-Captain" },
  { level: 7,  label: "Captain" },
  { level: 8,  label: "Court" },
  { level: 9,  label: "Baron" },
  { level: 10, label: "Lady Commander / Lord Regent" },
  { level: 11, label: "Jarl" },
  { level: 12, label: "Game Master" },
];

// Groups basically
export const DIVIDERS = [
  { key: "court",     label: "High Court", row: "courts", col: 1 },
  { key: "lowcourt",  label: "Low Court", row: "courts", col: 2 },
  { key: "noncourtier",  label: "Non-Courtiers", row: "courts", col: 2 },
  { key: "militia",   label: "Guard", row: "guards", col: 1 },
  { key: "haafingar", label: "Haafingar" },
  { key: "snowhawk", label: "Snowhawk Garrison", row: "guards", col: 2 },
  { key: "hjaalmarchknights", label: "Knights of Hjaalmarch", row: "guards", col: 2 },
  { key: "empire", label: "The Empire" },
  { key: "gm",        label: "Game Master" },
];

// ranks exist 101-139
// new ranks must add to this. Please add to the count to make it easy
// as the ranks are NOT in order. Lol.
// any rank that has an order property sorts it. Higher order means higher in the list.
export const RANKS = {
  gm: {
    label: "Game Master",
    id: 101,
    level: 12,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","searchReports"],
  },
  jarl: {
    label: "Jarl",
    id: 102,
    level: 11,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid","deleteReports","searchReports"],
  },
  ladycommander: {
    label: "Lady Commander",
    id: 103,
    level: 10,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid","deleteReports","searchReports"],
  },
  lordcommander: {
    label: "Lord Commander",
    id: 132,
    level: 10,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid","deleteReports","searchReports"],
  },
  lordregent: {
    label: "Lord Regent",
    id: 104,
    level: 10,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid","deleteReports","searchReports"],
  },
  ladyregent: {
    label: "Lady Regent",
    id: 134,
    level: 10,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid","deleteReports","searchReports"],
  },
  baron: {
    label: "Baron",
    id: 105,
    level: 9,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid","deleteReports","searchReports"],
  },
  lord: {
    label: "Lord",
    id: 126,
    level: 9,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid","searchReports"],
  },
  lady: {
    label: "Lady",
    id: 133,
    level: 9,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid","searchReports"],
  },
  court: {
    label: "Court",
    id: 106,
    level: 8,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid"],
  },
  courtalchemist: {
    label: "Court Alchemist",
    id: 137,
    level: 8,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid"],
  },
  ambassador: {
    label: "Ambassador",
    id: 119,
    level: 8,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid"],
  },
  stewardess: {
    label: "Stewardess",
    id: 120,
    level: 8,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid"],
  },
  steward: {
    label: "Steward",
    id: 131,
    level: 8,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid"],
  },
  provost: {
    label: "Provost",
    id: 124,
    level: 8,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","searchReports"],
  },
  courtmagistrate: {
    label: "Magistrate",
    id: 121,
    level: 8,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid","deleteReports","searchReports"],
  },
  captain: {
    label: "Captain",
    id: 107,
    level: 7,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid"],
  },
  // this is snowhawk's Marshal, same level as Captain of guard
  marshal: {
    label: "Marshall",
    id: 125,
    level: 7,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives","markPaid"],
  },
  vicecaptain: {
    label: "Vice-Captain",
    id: 108,
    level: 6,
    permissions: ["viewAllHours", "manageClockins", "canDoReports", "editMotd", "manageAffairs", "viewActivityLog", "viewArchives"],
  },
  lieutenant: {
    label: "Lieutenant",
    id: 109,
    level: 5,
    permissions: ["viewAllHours", "manageClockins", "canDoReports","editMotd", "manageAffairs", "viewActivityLog", "viewArchives"],
  },
  // this is snowhawk's captain, level of Lieutenant of Guard
  snowhawkcaptain: {
    label: "Banneret",
    id: 130,
    level: 5,
    permissions: ["viewAllHours", "manageClockins", "canDoReports","editMotd", "manageAffairs", "viewActivityLog", "viewArchives"],
  },
  // Guard only: above Sergeant, below Lieutenant. Same permissions as Sergeant.
  watchmaster: {
    label: "Watch Master",
    id: 139,
    level: 4,
    order: 4,
    permissions: ["canDoReports", "manageAffairs", "viewArchives"],
  },
  sergeant: {
    label: "Sergeant",
    id: 110,
    level: 4,
    order: 3,
    permissions: ["canDoReports", "manageAffairs", "viewArchives"],
  },
  warden: {
    label: "Warden",
    id: 127,
    level: 4,
    order: 2,
    permissions: ["canDoReports", "manageAffairs", "viewArchives"],
  },
  housecarl: {
    label: "Housecarl",
    id: 111,
    level: 4,
    order: 3,
    permissions: ["canDoReports", "manageAffairs", "viewArchives"],
  },
  thane: {
    label: "Thane",
    id: 123,
    level: 4,
    order: 2,
    clearance: 2,
    permissions: ["canDoReports", "manageAffairs", "viewArchives"],
  },
  corporal: {
    label: "Corporal",
    id: 112,
    level: 4,
    order: 2,
    permissions: ["canDoReports", "manageAffairs", "viewArchives"],
  },
  knight: {
    label: "Knight",
    id: 128,
    level: 4,
    order: 1,
    permissions: ["canDoReports", "manageAffairs", "viewArchives"],
  },
  militiavet: {
    label: "Veteran Guard",
    id: 113,
    level: 3,
    permissions: ["canDoReports", "viewArchives"],
  },
  soldier: {
    label: "Soldier",
    id: 122,
    level: 2,
    permissions: ["canDoReports", "viewArchives"],
  },
  militia: {
    label: "Guard",
    id: 114,
    level: 2,
    permissions: ["canDoReports", "viewArchives"],
  },
  recruit: {
    label: "Guard Initiate",
    id: 115,
    level: 1,
    permissions: ["canDoReports"],
  },
  squire: {
    label: "Squire",
    id: 136,
    level: 1,
    permissions: ["canDoReports"],
  },
  trainee: {
    label: "Trainee",
    id: 138,
    level: 1,
    // No flags at all: no reports, notices or archives. Can still clock in.
    // hideSpellBadges: the Home roster shows them no spell badges (cuffs still show).
    hideSpellBadges: true,
    permissions: [],
  },
  magistrate: {
    label: "Magistrate's Office",
    id: 116,
    level: 1,
    permissions: ["canDoReports", "viewArchives"],
  },
  haafingarrangers: {
    label: "Haafingar Rangers",
    id: 117,
    level: 1,
    permissions: ["canDoReports", "viewArchives"],
  },
  haafingarrleadership: {
    label: "Haafingar Leadership",
    id: 118,
    level: 1,
    permissions: ["canDoReports", "viewArchives"],
  },
  imperialoffice: {
    label: "Imperial Office",
    id: 129,
    level: 1,
    permissions: ["canDoReports", "viewArchives"],
  },
  envoy: {
    label: "Envoy",
    id: 135,
    level: 4,
    order: 4,
    permissions: ["canDoReports", "manageAffairs", "viewArchives"],
  },
};

// List of all members in the ledger. Comment out anyone that leaves or is otherwise not part of the ledger to remove access
// Uncommenting will instantly return access and retain old information

// Icons are their abilities such as cuffing or magic. Make sure each item is seperated by a comma inside of icons.
// Format: icons: ["cuff", "healer"]
// List of Icons. cuff, healer, healinghands, healother, cure, banishdaedra, turnundead

// displayName can be used to change their name without nuking their database info.

// If you don't need to apply a field such as icons or display name, don't put them in the user's entry.
// IE forgo putting display name if their regular name is fine as is.

// Template for new entries
// { name: "EnterName", passphrase: "zzzzzzzzz", rank: "militia", group: "militia", icons: ["cuff"], memberSince: "1999-01-01" },

export const USERS = [
  { name: "Sleeps-On-Ground", passphrase: "spongelouders", rank: "jarl", group: "court", icons: ["cuff"], memberSince: "2026-05-21" },
  { name: "Gregard Smithersley", passphrase: "leythers", rank: "courtmagistrate", group: "court", memberSince: "2026-05-20" },
  { name: "Devona", passphrase: "noveda", rank: "stewardess", group: "court", icons: ["healinghands"], memberSince: "2026-09-10" },
//  { name: "Thenn GiantsBane", passphrase: "bentthaneginns", rank: "Captain", group: "court", memberSince: "2026-09-10" },
  { name: "Wias", passphrase: "siwe", rank: "ladycommander", group: "court", icons: ["cuff", "healinghands", "healother", "turnundead"], memberSince: "2026-05-20", permissions: ["globalAdmin"] },
  { name: "Imin", passphrase: "imym", rank: "thane", group: "lowcourt", icons: ["cuff", "healinghands"], memberSince: "2026-06-12" },
  { name: "Marcel Bellerose", passphrase: "rosebellecelm", rank: "sergeant", group: "militia", icons: ["cuff"], memberSince: "2026-09-17" },
  { name: "Morgana Bellerose", passphrase: "nagromellerose", rank: "courtalchemist", group: "lowcourt", icons: ["healer"], memberSince: "2026-09-17" },
//  { name: "Iota Plopits", passphrase: "itspopltia", rank: "militiavet", group: "militia", memberSince: "2026-07-27" },
//  { name: "Rallus Invel", passphrase: "levniralsul", rank: "militiavet", group: "militia", memberSince: "2026-09-17" },
  { name: "Gordon Zelphel", passphrase: "lephlenordo", rank: "militiavet", group: "militia", icons: ["cuff"], memberSince: "2026-09-09" },
//  { name: "Bollvar Lostwood", passphrase: "woodlostvarllob", rank: "Recruit", group: "militia", memberSince: "2026-09-10" },
//  { name: "Bogel Rubs-One", passphrase: "grousebonelb", rank: "Recruit", group: "militia", memberSince: "2026-09-10" },
  { name: "Turrel Durge", passphrase: "durgeturrel", rank: "vicecaptain", group: "militia", icons: ["cuff"], memberSince: "2026-09-10" },
//  { name: "Sword Saint Notos", passphrase: "notossaintsword", rank: "Recruit", group: "militia", memberSince: "2026-09-11" },
  { name: "Dhubag", passphrase: "gabduh", rank: "ambassador", group: "court", icons: ["cuff", "healinghands"], memberSince: "2026-05-10" },
//  { name: "Gur Ganug", passphrase: "ganuggur", rank: "Recruit", group: "militia", memberSince: "2026-09-10" },
//  { name: "Heals-With-Hands", passphrase: "dahswitheals", rank: "Recruit", group: "militia", memberSince: "2026-09-20" },
  { name: "Simon Petrikov", passphrase: "rikopetonsi", rank: "captain", group: "militia", icons: ["cuff", "healer"], memberSince: "2026-09-20" },
//  { name: "Geff Frost-Fist", passphrase: "rosttsifgeff", rank: "Recruit", group: "militia", memberSince: "2026-09-21" },
//  { name: "Amaya Sirarus", passphrase: "risarusayama", rank: "Recruit", group: "militia", memberSince: "2026-06-27" },
//  { name: "Kaladas Wolfsbane", passphrase: "fowlsnabedasalak", rank: "Jarl", group: "court", memberSince: "" },
  { name: "Ligorn Oakenwing", passphrase: "keningworngli", rank: "housecarl", group: "court", icons: ["cuff", "healinghands", "turnundead", "banishdaedra"], memberSince: "2026-09-12" },
//  { name: "Tenebris Silvam", passphrase: "ilvamsirenet", rank: "court", group: "court", memberSince: "2026-09-12" },
  { name: "Game Master", passphrase: "gmaccessmeower", rank: "gm", group: "gm", memberSince: "" },
//  { name: "Magistrate's Office", passphrase: "iceffostratemagis", rank: "Magistrate", group: "haafingar", memberSince: "" },
//  { name: "Haafingar Leadership", passphrase: "derhsipfingar", rank: "haafingarrleadership", group: "haafingar", memberSince: "" },
//  { name: "Haafingar Rangers", passphrase: "angersfingerhaa", rank: "HaafingarRangers", group: "haafingar", memberSince: "" },
//  { name: "Dro'vashi", passphrase: "ashivord", rank: "Recruit", group: "militia", memberSince: "2026-10-06" },
//  { name: "Dar", passphrase: "radkhajiiti", rank: "militiavet", group: "militia", memberSince: "2026-10-08" },
  { name: "Weselton", passphrase: "notselwe", rank: "militia", group: "militia", icons: ["cuff"], memberSince: "2026-10-18" },
//  { name: "Elliana Zeriene", passphrase: "reliezeneanial", rank: "militia", group: "militia", icons: ["cuff"], memberSince: "2026-10-24" },
  { name: "Nibbles-Da-Stones", passphrase: "stonedanibbler", rank: "knight", group: "hjaalmarchknights", displayName: "Ser Vosnassa", icons: ["cuff"], memberSince: "2026-06-12" },
//  { name: "Vandar", passphrase: "darnav", rank: "recruit", group: "militia", memberSince: "2026-10-28" },
  { name: "Sworn Blade Fallenshade", passphrase: "shadenlafnorse", rank: "Knight", group: "hjaalmarchknights", displayName: "Ser Fallenshade Skar-desh Razorclaw", icons: ["cuff"], memberSince: "2026-10-28" },
//  { name: "Walks-by-Wind", passphrase: "diwybskalks", rank: "provost", group: "court", memberSince: "2026-05-10" },
  { name: "Hekla Bonecleaver", passphrase: "blcreaevekalnheo", rank: "provost", group: "lowcourt", icons: ["cuff", "healinghands"], memberSince: "2026-12-27" },
  { name: "Ufa", passphrase: "ufadeez", rank: "snowhawkcaptain", group: "snowhawk", displayName: "Ufa Calmbringer", icons: ["cuff"], memberSince: "2026-11-14" },
  { name: "Ma'gh Tesh", passphrase: "sheghtesh", rank: "militia", group: "militia", icons: ["cuff"], memberSince: "2026-11-18" },
//  { name: "Jorik Roriksson", passphrase: "rojrikskiorson", rank: "Court", group: "court", memberSince: "2026-11-14" },
//  { name: "Flake Greenwood", passphrase: "woodfelkearneg", rank: "recruit", group: "militia", memberSince: "2026-10-30" },
  { name: "Nurgle Khan", passphrase: "nahgurlek", rank: "militia", group: "militia", icons: ["cuff"], memberSince: "2026-11-24" },
  { name: "Toryn Bearskin", passphrase: "barnyokistern", rank: "lord", group: "court", displayName: "Toryn Stormblood", icons: ["cuff"], memberSince: "2026-11-14" },
  { name: "Tsulin Honey-Bear", passphrase: "hobensunyearlit", rank: "warden", group: "snowhawk", icons: ["cuff"], memberSince: "2026-11-14" },
  { name: "Clodowig Fox-Speaker", passphrase: "forkedpixelsgowoac", rank: "marshal", group: "snowhawk", icons: ["cuff", "healinghands", "healother", "cure"], memberSince: "2026-11-14" },
  { name: "Hod Hogran", passphrase: "ogrdohan", rank: "militiavet", group: "snowhawk", icons: ["cuff"], memberSince: "2026-11-14" },
  { name: "Try-Zen-The-Finite", passphrase: "ntiniyezherettf", rank: "militia", group: "militia", icons: ["cuff", "healer"], memberSince: "2026-12-19" },
  { name: "Rilaor Savothren", passphrase: "oeorrrasailhvtn", rank: "militia", group: "snowhawk", memberSince: "2026-12-19" },
  { name: "Linus DuVrie", passphrase: "vnuidsulrie", rank: "housecarl", group: "court", icons: ["cuff"], memberSince: "2026-12-19" },
  { name: "Jaw'Dat", passphrase: "adawtj", rank: "militia", group: "militia", icons: ["cuff", "healinghands", "calm"], memberSince: "2026-12-20" },
  { name: "Thatcher Ivythorn", passphrase: "chtihterhvatnyor", rank: "housecarl", group: "court", displayName: "Thatcher Ivythorn", icons: ["cuff", "healer", "healinghands"], memberSince: "2026-12-19" },
//  { name: "Vlaidmir Kuzo", passphrase: "zvordkualiim", rank: "recruit", group: "militia", memberSince: "2026-12-20" },
  { name: "Satmona Fellsaber", passphrase: "snlfsolmaatbeare", rank: "sergeant", group: "militia", icons: ["cuff","healinghands"], memberSince: "2026-12-28" },
  { name: "Imperial Office", passphrase: "longlivetheempire", rank: "imperialoffice", group: "empire", memberSince: "2026-12-22" },
  { name: "Ra'Violi", passphrase: "tortellini", rank: "envoy", group: "noncourtier", memberSince: "2026-12-22" },
  { name: "Skjalgar Frosthearth", passphrase: "Jarlgothfrakthessar", rank: "sergeant", group: "snowhawk", icons: ["cuff", "healinghands", "healother", "cure"], memberSince: "2026-10-23" },
  { name: "Aldkus Fellsaber", passphrase: "Kussy", rank: "watchmaster", group: "militia", icons: ["cuff", "healer", "courage", "calm"], memberSince: "2026-06-13" },
  { name: "Tsurugi Ravenwatch", passphrase: "uaivtcrthusrwgane", rank: "trainee", group: "militia", memberSince: "2026-12-30" },
  { name: "Valtharion Serathain", passphrase: "ithnhlaitsaenrovaar", rank: "trainee", group: "militia", memberSince: "2026-12-31" },
  { name: "Aerinyl Aedorin", passphrase: "ireaadroynlien", rank: "militia", group: "militia", memberSince: "2026-12-29" },
  { name: "Eats Rocks", passphrase: "toothache", rank: "housecarl", group: "lowcourt", icons: ["healinghands", "healother", "courage"], memberSince: "2027-01-01" }
];

export function findUser(name) {
  return USERS.find((u) => u.name === name) ?? null;
}

/**
 * Finds a rank from whatever a user line says. Accepts, in any case and
 * ignoring spaces/punctuation: the rank's numeric `id`, its key in RANKS,
 * or its label. So rank: 105, rank: "militia" and rank: "Guard" all work.
 * Returns the RANKS key, or null if nothing matches.
 */
export function resolveRankKey(input) {
  if (input === null || input === undefined) return null;
  const raw = String(input).trim().toLowerCase();
  if (!raw) return null;
  const squash = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
  const want = squash(raw);
  for (const [key, r] of Object.entries(RANKS)) {
    if (String(r.id) === raw || key === raw) return key;
  }
  for (const [key, r] of Object.entries(RANKS)) {
    if (key === want || squash(r.label) === want) return key;
  }
  return null;
}

export function normalizeRankKey(rankKey) {
  return resolveRankKey(rankKey) ?? "";
}

export function rankInfo(rankKey) {
  const key = resolveRankKey(rankKey);
  return (key && RANKS[key]) || { label: rankKey ?? "Unranked", level: 0, permissions: [] };
}

/** True for ranks (Trainee) that must not be shown spell badges on the roster. */
export function hidesSpellBadges(user) {
  return rankInfo(user?.rank).hideSpellBadges === true;
}

export function permissionsFor(rankKey) {
  return rankInfo(rankKey).permissions;
}

/**
 * Final flag list for a person: their rank's flags plus any extra flags on
 * their own user line. "globalAdmin" expands to every flag.
 */
export function effectivePermissions(user) {
  const set = new Set([
    ...permissionsFor(user?.rank),
    ...(Array.isArray(user?.permissions) ? user.permissions : []),
  ]);
  if (set.has("globalAdmin")) return [...ALL_PERMISSIONS];
  return [...set];
}

export function hasPermission(userName, flag) {
  return effectivePermissions(findUser(userName)).includes(flag);
}

/** The divider a user belongs to, or the visible fallback. */
export const UNASSIGNED_DIVIDER = { key: "__unassigned", label: "Unassigned" };

export function dividerFor(user) {
  return DIVIDERS.find((d) => d.key === user?.group) ?? UNASSIGNED_DIVIDER;
}

/** Rank levels that no clearance level covers exactly (clearance falls back to the nearest one below). */
export function clearanceLevelFor(level) {
  let best = null;
  for (const c of CLEARANCE_LEVELS) if (c.level <= level) best = c;
  return best;
}

/** Mistakes in this file, so they show up in logs instead of failing silently. */
export function configProblems() {
  const problems = [];
  for (const u of USERS) {
    if (!resolveRankKey(u.rank)) problems.push(`${u.name}: unknown rank "${u.rank}"`);
    if (!DIVIDERS.some((d) => d.key === u.group)) problems.push(`${u.name}: unknown group "${u.group}"`);
    for (const p of u.permissions ?? []) {
      if (!ALL_PERMISSIONS.includes(p)) problems.push(`${u.name}: unknown permission "${p}"`);
    }
    for (const i of u.icons ?? []) {
      if (!ICONS[i]) problems.push(`${u.name}: unknown icon "${i}"`);
    }
    if (u.displayName !== undefined && !(typeof u.displayName === "string" && u.displayName.trim())) {
      problems.push(`${u.name}: displayName is empty`);
    }
  }
  // Names are the permanent key for all stored data, so each must be unique,
  // and a displayName must not impersonate anyone else's name or displayName.
  const owner = new Map();
  const norm = (s) => String(s).trim().toLowerCase();
  for (const u of USERS) {
    const k = norm(u.name);
    if (owner.has(k)) problems.push(`${u.name}: name is used by another user too (data would merge)`);
    else owner.set(k, u.name);
  }
  for (const u of USERS) {
    if (typeof u.displayName !== "string" || !u.displayName.trim()) continue;
    const k = norm(u.displayName);
    if (k === norm(u.name)) continue;
    if (owner.has(k)) problems.push(`${u.name}: displayName "${u.displayName}" clashes with ${owner.get(k)}`);
    else owner.set(k, u.name);
  }
  const seenIds = new Set();
  const seenLabels = new Set();
  for (const [k, r] of Object.entries(RANKS)) {
    if (r.id === undefined) problems.push(`rank ${k}: missing id`);
    else if (seenIds.has(String(r.id))) problems.push(`rank ${k}: duplicate id ${r.id}`);
    seenIds.add(String(r.id));
    const lab = r.label.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (seenLabels.has(lab)) problems.push(`rank ${k}: duplicate label "${r.label}"`);
    seenLabels.add(lab);
  }
  const clearanceSeen = new Set();
  for (const c of CLEARANCE_LEVELS) {
    if (clearanceSeen.has(c.level)) problems.push(`clearance level ${c.level} listed twice`);
    clearanceSeen.add(c.level);
  }
  for (const [k, r] of Object.entries(RANKS)) {
    if (r.clearance !== undefined && !clearanceSeen.has(r.clearance)) problems.push(`rank ${k}: clearance ${r.clearance} has no entry in CLEARANCE_LEVELS`);
  }
  for (const [k, r] of Object.entries(RANKS)) {
    if (r.level >= 1 && !clearanceSeen.has(r.level)) problems.push(`rank ${k}: level ${r.level} has no entry in CLEARANCE_LEVELS`);
  }
  for (const [k, r] of Object.entries(RANKS)) {
    for (const p of r.permissions) {
      if (!ALL_PERMISSIONS.includes(p)) problems.push(`rank ${k}: unknown permission "${p}"`);
    }
    for (const i of r.icons ?? []) {
      if (!ICONS[i]) problems.push(`rank ${k}: unknown icon "${i}"`);
    }
  }
  return problems;
}

for (const p of configProblems()) console.warn("[users.js]", p);