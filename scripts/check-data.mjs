import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const dataDir = path.join(root, "public", "data");

function read(name) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, name), "utf8"));
}

const world = read("world.json");
const snapshot = read("github-snapshot.json");
const changes = read("changes.json");
const scans = read("scans.json");
const intel = read("intel-case.json");
const diagnosis = read("diagnosis.json");
const access = read("access.json");
const workshop = read("workshop.json");
const activity = read("github-activity.json");

const failures = [];
const fail = (message) => failures.push(message);

const repoNames = new Set(snapshot.repos.map((repo) => repo.name));
const lists = {
  firewall: world.firewall.map((item) => item.id),
  quarantine: world.quarantine.map((item) => item.id),
  reference: world.reference.map((item) => item.id),
  profile: world.profile.map((item) => item.id),
  ledger: world.ledger,
  name_only_shelf: world.name_only_shelf.map((item) => item.id),
};

const seen = new Map();
for (const [list, ids] of Object.entries(lists)) {
  for (const id of ids) {
    if (!repoNames.has(id)) fail(`${list} names a repo that is not in the snapshot: ${id}`);
    if (seen.has(id)) fail(`${id} is in both ${seen.get(id)} and ${list}`);
    seen.set(id, list);
  }
}
for (const name of repoNames) {
  if (!seen.has(name)) fail(`snapshot repo is unclassified and would be invisible: ${name}`);
}

const familySeen = new Map();
for (const family of world.families ?? []) {
  if (!family.members?.length) fail(`family ${family.id} has no members`);
  for (const member of family.members) {
    if (!repoNames.has(member.id)) fail(`family ${family.id} names a missing repo: ${member.id}`);
    if (familySeen.has(member.id)) fail(`${member.id} is in two families`);
    familySeen.set(member.id, family.id);
  }
}
for (const name of repoNames) {
  if (!familySeen.has(name)) fail(`snapshot repo is not in a product family: ${name}`);
}
if (!Array.isArray(activity.push_events) || activity.push_events.length < 1) {
  fail("github activity has no public push events");
}
for (const event of activity.push_events) {
  if (event.repo && !repoNames.has(event.repo)) fail(`push event names unknown repo ${event.repo}`);
}

if (lists.quarantine.length !== 1 || lists.quarantine[0] !== "yutai-demo") {
  fail("yutai-demo must be the only quarantined repo");
}
for (const id of lists.firewall) {
  if (lists.ledger.includes(id)) fail(`firewall repo entered the ledger: ${id}`);
}
if (!lists.ledger.includes(diagnosis.subject)) fail("diagnosis subject is not on the ledger");
if (lists.firewall.includes(diagnosis.subject)) fail("diagnosis subject is firewalled");
if (!lists.firewall.includes("grade7-math-visualized")) fail("grade7 must stay firewalled");
if (!lists.firewall.includes("parent-vent-observatory")) fail("parent-vent must stay firewalled");

const yutai = snapshot.repos.find((repo) => repo.name === "yutai-demo");
if (!yutai?.description?.includes("合成数据")) fail("yutai description no longer says 合成数据; quarantine copy must be revisited");

for (const trail of world.trails) {
  for (const stop of trail.stops) {
    if (stop.work && !repoNames.has(stop.work)) fail(`trail ${trail.id} points at missing work ${stop.work}`);
  }
}

if (intel.primary.points.length !== 2) fail("primary intel series must stay two published points");
if (intel.primary.points[1].comparator !== "gt") fail("September share is a lower bound, not an exact point");
if (intel.empty_axis.points.length !== 0) fail("income axis in the intel case must stay empty");
if (!intel.source.url.startsWith("https://github.blog/")) fail("intel source url missing");
for (const point of intel.primary.points) {
  for (const key of ["period", "comparator", "prose", "value"]) {
    if (point[key] === undefined || point[key] === null) fail(`intel point missing ${key}`);
  }
}
for (const item of intel.comparisons) {
  if (!item.limitations?.length) fail(`comparison ${item.id} has no limitations`);
  if (!item.prose) fail(`comparison ${item.id} has no prose`);
}

const diagnosisText = JSON.stringify(diagnosis);
if (/@/.test(diagnosisText)) fail("diagnosis contains an email address");
if (/收入为\s*0|总收入\s*0|¥\s*0|￥\s*0/.test(diagnosisText)) fail("diagnosis writes income as zero");
if (/买方|收款格|变现气候|商业诊断/.test(diagnosisText)) fail("diagnosis still frames money instead of growth gaps");
if (!diagnosis.quotes?.length) fail("diagnosis has no quotes");
if (!diagnosis.cannot_answer?.length) fail("diagnosis has no limits");
if (!world.climates.some((item) => item.id === "growth" && item.name === "成长")) {
  fail("growth climate missing");
}
if (!world.trails.some((item) => item.id === "not-grown")) fail("not-grown trail missing");
if (world.trails.some((item) => item.id === "not-income")) fail("old not-income trail must be removed");

if (!Array.isArray(changes.events)) fail("changes.events missing");
if (!scans.scans?.length) fail("scans missing");
if (scans.scans[0].kind !== "baseline" && scans.scans[0].kind !== "comparison") {
  fail("first scan kind is unexpected");
}

const secret = /(sk-[A-Za-z0-9]{8,}|ghp_[A-Za-z0-9]{8,}|github_pat_[A-Za-z0-9_]+|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z\-_]{20}|xox[baprs]-[A-Za-z0-9-]+)/;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", "dist", ".git"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(json|md|py|mjs|ts|tsx|yml|css|html)$/.test(entry.name)) {
      const text = fs.readFileSync(full, "utf8");
      if (secret.test(text)) fail(`possible secret in ${path.relative(root, full)}`);
    }
  }
}
walk(root);

if (!access.items.some((item) => item.id === "model" && item.state.includes("不需要"))) {
  fail("model access is not marked unnecessary");
}
if (!access.items.some((item) => item.id === "yutai-internal" && item.state.includes("禁止"))) {
  fail("yutai internal access must be forbidden");
}
if (!access.items.some((item) => item.id === "workshop" && /演示/.test(item.state))) {
  fail("workshop access must be marked as demo roster");
}

if (workshop.mode !== "demo") fail("workshop must stay in demo mode until real exports exist");
if (!/演示/.test(workshop.stamp)) fail("workshop stamp must say 演示");
if (!Array.isArray(workshop.agents) || workshop.agents.length < 5) fail("workshop needs the declared agent roster");
for (const id of ["doubao", "gpt", "cursor", "workbuddy", "volcengine"]) {
  if (!workshop.agents.some((agent) => agent.id === id)) fail(`workshop missing agent ${id}`);
}
if (!Array.isArray(workshop.sessions) || workshop.sessions.length < 1) fail("workshop needs demo sessions");
for (const session of workshop.sessions) {
  if (!/演示/.test(session.stamp)) fail(`session ${session.id} missing 演示 stamp`);
  if (session.work && !repoNames.has(session.work)) fail(`session ${session.id} points at missing work ${session.work}`);
  for (const agentId of session.agents) {
    if (!workshop.agents.some((agent) => agent.id === agentId)) fail(`session ${session.id} unknown agent ${agentId}`);
  }
}
if (!Array.isArray(workshop.usage_axis.points) || workshop.usage_axis.points.length !== 0) {
  fail("usage axis must stay empty until APIs are connected");
}
if (!workshop.demo_rings?.code?.length || !workshop.demo_rings?.pages?.length) {
  fail("demo rings need both code and pages series");
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(
  `check-data: ${repoNames.size} repos classified once; intel, diagnosis, access, workshop demo, secrets ok`,
);
