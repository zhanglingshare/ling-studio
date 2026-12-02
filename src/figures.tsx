import type { Repo, StudioData, Trail } from "./types";
import { plateLabel, shanghaiDay } from "./format";

const laneColor: Record<string, string> = {
  firewall: "#8e3b22",
  ledger: "#1d3e55",
  shelf: "#8a7358",
  quarantine: "#5c4d78",
  reference: "#3d5c4a",
};

type Lane = keyof typeof laneColor;

function laneOf(name: string, data: StudioData): Lane {
  const world = data.world;
  if (world.firewall.some((item) => item.id === name)) return "firewall";
  if (world.quarantine.some((item) => item.id === name)) return "quarantine";
  if (world.reference.some((item) => item.id === name) || world.profile.some((item) => item.id === name)) {
    return "reference";
  }
  if (world.name_only_shelf.some((item) => item.id === name)) return "shelf";
  return "ledger";
}

const laneTitle: Record<Lane, string> = {
  firewall: "不考核",
  ledger: "沙盘",
  shelf: "无描述",
  quarantine: "隔离",
  reference: "对照",
};

function labelOf(data: StudioData, repo: Repo): string {
  return plateLabel(repo, data.world.display_labels, data.world.display_label_basis).text;
}

export function TrailMap({
  data,
  trail,
  stopIndex,
}: {
  data: StudioData;
  trail: Trail | null;
  stopIndex: number;
}) {
  const rooms = data.world.climates;
  const stops = trail?.stops ?? [];
  const current = Math.min(stopIndex, Math.max(stops.length - 1, 0));
  const currentClimate = stops[current]?.climate;
  const seen = new Set(stops.slice(0, current + 1).map((stop) => stop.climate));
  return (
    <figure className="viz trail-step">
      <figcaption>轨迹穿过气候。当前站用实心点。</figcaption>
      <ol>
        {rooms.map((room) => (
          <li
            key={room.id}
            className={room.id === currentClimate ? "is-current" : seen.has(room.id) ? "is-on" : ""}
          >
            <strong>{room.name}</strong>
            <span>{room.mission}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function LifespanChart({
  data,
  selected,
  onSelect,
}: {
  data: StudioData;
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const repos = [...data.snapshot.repos].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const times = repos.flatMap((repo) => [Date.parse(repo.created_at), Date.parse(repo.pushed_at)]);
  const min = Math.min(...times);
  const max = Math.max(...times);
  const span = Math.max(max - min, 1);
  const padL = 168;
  const plotW = 620;
  const width = padL + plotW + 36;
  const rowH = 22;
  const lanes: Lane[] = ["firewall", "ledger", "shelf", "quarantine", "reference"];
  const grouped = lanes.map((lane) => ({
    lane,
    repos: repos.filter((repo) => laneOf(repo.name, data) === lane),
  }));
  let cursor = 16;
  const rows: { repo: Repo; y: number; lane: Lane }[] = [];
  const headers: { lane: Lane; y: number }[] = [];
  for (const group of grouped) {
    headers.push({ lane: group.lane, y: cursor + 12 });
    cursor += 18;
    for (const repo of group.repos) {
      rows.push({ repo, y: cursor + 12, lane: group.lane });
      cursor += rowH;
    }
    cursor += 8;
  }
  const height = cursor + 28;
  const xOf = (time: number) => padL + ((time - min) / span) * plotW;
  const ticks = monthTicks(min, max);
  return (
    <figure className="figure lifespan">
      <figcaption>
        每条线段从仓库创建画到最近一次 push。端点是 pushed_at，不是每天的提交。线段中间的空隙不是零产出。颜色是归类，不是分数。
      </figcaption>
      <div className="figure-scroll">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="公开仓库从创建到最近推送的时间跨度">
          {ticks.map((tick) => (
            <g key={tick.time}>
              <line x1={xOf(tick.time)} x2={xOf(tick.time)} y1={8} y2={height - 18} stroke="#d5cbb8" />
              <text x={xOf(tick.time)} y={height - 4} textAnchor="middle">
                {tick.label}
              </text>
            </g>
          ))}
          {headers.map((header) => (
            <text key={header.lane} x={8} y={header.y} fill={laneColor[header.lane]}>
              {laneTitle[header.lane]}
            </text>
          ))}
          {rows.map(({ repo, y, lane }) => {
            const x1 = xOf(Date.parse(repo.created_at));
            const x2 = xOf(Date.parse(repo.pushed_at));
            const active = selected === repo.name;
            return (
              <g
                key={repo.name}
                className="hit"
                onClick={() => onSelect(repo.name)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") onSelect(repo.name);
                }}
                role="button"
                tabIndex={0}
                aria-label={labelOf(data, repo)}
              >
                <text x={8} y={y + 4} fontSize={11}>
                  {labelOf(data, repo)}
                </text>
                <line
                  x1={x1}
                  x2={Math.max(x2, x1 + 2)}
                  y1={y}
                  y2={y}
                  stroke={active ? "#8e2f2a" : laneColor[lane]}
                  strokeWidth={active ? 4 : 2}
                />
                <circle cx={x2} cy={y} r={active ? 5 : 3.5} fill={active ? "#8e2f2a" : laneColor[lane]} />
                {repo.stargazers_count > 0 ? (
                  <text x={x2 + 8} y={y + 4} fontSize={11}>
                    {repo.stargazers_count} 星
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
}

function monthTicks(min: number, max: number): { time: number; label: string }[] {
  const ticks: { time: number; label: string }[] = [];
  const start = new Date(min);
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  while (cursor.getTime() <= max + 32 * 86400000) {
    if (cursor.getTime() >= min - 20 * 86400000 && cursor.getTime() <= max + 5 * 86400000) {
      const label = new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", month: "numeric" }).format(cursor);
      ticks.push({ time: cursor.getTime(), label: `${label}月` });
    }
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return ticks;
}

export function LanguageBar({ repos }: { repos: Repo[] }) {
  const counts = new Map<string, number>();
  for (const repo of repos) {
    const key = repo.language ?? "未检出";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const parts = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const total = repos.length || 1;
  return (
    <figure className="figure">
      <figcaption>主语言是 GitHub 对仓库的检测，不是工时，也不是成长分。</figcaption>
      <div className="lang-bar" role="img" aria-label="仓库主语言构成">
        {parts.map(([name, count]) => (
          <span key={name} style={{ flex: count }} title={`${name} ${count}`}>
            {name} {count}
          </span>
        ))}
      </div>
      <p className="source-line">共 {total} 个公开仓库。某一格为 0 不会出现，因为没有这种语言的仓库就不占宽度。</p>
    </figure>
  );
}

export function LifeCensus({
  data,
  selected,
  onSelect,
}: {
  data: StudioData;
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const wall = data.world.life_frames.flatMap((frame) => frame.works);
  return (
    <figure className="viz life-count">
      <figcaption>生活气候只放已经公开的作品。没有仓库的题材不进台，也不画成一堆色块。</figcaption>
      <p className="life-count-num">
        {wall.length}
        <small>件</small>
      </p>
      <ul>
        {wall.map((id) => {
          const repo = data.snapshot.repos.find((item) => item.name === id);
          if (!repo) return null;
          return (
            <li key={id}>
              <button
                type="button"
                className={selected === id ? "is-selected" : ""}
                aria-pressed={selected === id}
                onClick={() => onSelect(id)}
              >
                {labelOf(data, repo)}
              </button>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

export function EvidenceMatrix({
  data,
  selected,
  onSelect,
}: {
  data: StudioData;
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const byName = new Map(data.snapshot.repos.map((repo) => [repo.name, repo]));
  const rows = data.world.ledger.map((id) => byName.get(id)).filter((repo): repo is Repo => Boolean(repo));
  return (
    <figure className="viz status-board">
      <figcaption>
        决策模拟器，一位一行。实心是公开事实，空心是还没有材料。星标的 0 来自 API，不是成长分。生产落地一律空心。
      </figcaption>
      <ul>
        {rows.map((repo) => {
          const beads = [
            { name: "在场", on: true },
            { name: "页面", on: Boolean(repo.pages_checked[0]?.status || repo.has_pages) },
            { name: "职责", on: Boolean(repo.description) },
            { name: "许可", on: Boolean(repo.license_spdx && repo.license_spdx !== "NOASSERTION") },
            { name: "落地", on: false },
          ];
          return (
            <li key={repo.name}>
              <button
                type="button"
                className={selected === repo.name ? "is-selected" : ""}
                aria-pressed={selected === repo.name}
                onClick={() => onSelect(repo.name)}
              >
                <span className="status-name">
                  <strong>{labelOf(data, repo)}</strong>
                  <em>
                    {shanghaiDay(repo.pushed_at).slice(5)} · {repo.stargazers_count} 星
                    {repo.name === data.world.diagnosis_subject ? " · 诊断" : ""}
                  </em>
                </span>
                <span className="beads" aria-label={beads.map((bead) => `${bead.name}${bead.on ? "有" : "空"}`).join("，")}>
                  {beads.map((bead) => (
                    <i key={bead.name} className={bead.on ? "on" : ""}>
                      {bead.name}
                    </i>
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

export function GapFlow({
  pageStatus,
  hasDescription,
}: {
  pageStatus: string;
  hasDescription?: boolean;
}) {
  const steps = [
    { name: "在场", state: "仓库在", kind: "solid" },
    { name: "可打开", state: pageStatus, kind: "solid" },
    {
      name: "职责",
      state: hasDescription === false ? "空白" : "有说明",
      kind: hasDescription === false ? "hatch" : "solid",
    },
    { name: "使用", state: "空白", kind: "hatch" },
    { name: "生产落地", state: "空白", kind: "hatch" },
  ];
  return (
    <figure className="viz spine">
      <figcaption>公开链条。实心走到哪，空心就从哪开始。空心不是 0。</figcaption>
      <ol>
        {steps.map((step) => (
          <li key={step.name} className={step.kind === "hatch" ? "is-open" : "is-on"}>
            <strong>{step.name}</strong>
            <span>{step.state}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function PushCalendar({
  data,
  onSelect,
}: {
  data: StudioData;
  onSelect: (name: string) => void;
}) {
  const buckets = new Map<string, Repo[]>();
  for (const repo of data.snapshot.repos) {
    const day = shanghaiDay(repo.pushed_at);
    buckets.set(day, [...(buckets.get(day) ?? []), repo]);
  }
  const days = [...buckets.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const max = Math.max(...days.map(([, list]) => list.length), 1);
  const width = 760;
  const height = 210;
  const pad = { l: 28, r: 12, t: 16, b: 36 };
  const gap = (width - pad.l - pad.r) / days.length;
  return (
    <figure className="figure push-cal">
      <figcaption>
        柱高是「最近一次 push 落在这一天的仓库数」。没有仓库落到的日期不画柱，所以这不是一条补了 0 的日历。
      </figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="最近推送日期分布">
        <line x1={pad.l} y1={height - pad.b} x2={width - pad.r} y2={height - pad.b} />
        {days.map(([day, list], index) => {
          const barH = (list.length / max) * (height - pad.t - pad.b - 8);
          const x = pad.l + index * gap + 6;
          const y = height - pad.b - barH;
          return (
            <g key={day} className="hit" onClick={() => onSelect(list[0].name)} role="button" tabIndex={0}>
              <rect x={x} y={y} width={Math.max(gap - 14, 8)} height={barH} fill="#1d3e55" />
              <text x={x + 4} y={y - 4} fontSize={11}>
                {list.length}
              </text>
              <text x={x} y={height - 16} fontSize={10} transform={`rotate(40 ${x} ${height - 16})`}>
                {day.slice(5)}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

export function ShareFigure({ data }: { data: StudioData }) {
  const intel = data.intel;
  const max = intel.primary.axis_max;
  const march = intel.primary.points[0];
  const yPct = (value: number) => (value / max) * 100;
  return (
    <figure className="viz share">
      <figcaption>三月是 17% 的实心点。九月只公布了多于 40%，所以是开口。两点之间不连线。</figcaption>
      <div className="share-stage">
        <div className="share-side">
          <p className="share-num">
            {march.value}
            <small>%</small>
          </p>
          <p>2026 年 3 月 · 实心</p>
        </div>
        <div className="share-side">
          <p className="share-num is-open">
            多于 40
            <small>%</small>
          </p>
          <p>2026 年 9 月 · 开口</p>
        </div>
        <div className="share-plot" role="img" aria-label="三月 17%，九月多于 40%，不插值">
          {[0, 20, 40].map((tick) => (
            <span key={tick} className="share-grid" style={{ bottom: `${(tick / max) * 100}%` }}>
              {tick}
            </span>
          ))}
          <i className="share-dot" style={{ left: "22%", bottom: `${yPct(march.value)}%` }} />
          <i className="share-open" style={{ left: "72%", bottom: `${yPct(40)}%` }} />
        </div>
      </div>
    </figure>
  );
}

export function EmptyIncomeFigure({ data }: { data: StudioData }) {
  const axis = data.intel.empty_axis;
  return (
    <figure className="viz empty-plot">
      <figcaption>公开生产落地对照。轴留着，不补一条假曲线。</figcaption>
      <div className="empty-axis" role="img" aria-label="生产落地对照轴，没有曲线">
        <span>{axis.periods[0]}</span>
        <em>还没有可画的点</em>
        <span>{axis.periods[1]}</span>
      </div>
      <p>{axis.caption}</p>
    </figure>
  );
}

export function CompareBars({ data }: { data: StudioData }) {
  const multi = data.intel.comparisons.find((item) => item.id === "multi-file");
  const merge = data.intel.comparisons.find((item) => item.id === "merge-speed");
  const ratio = data.intel.comparisons.find((item) => item.id === "config-file-commits");
  return (
    <div className="compare-visuals">
      {multi?.rows ? (
        <figure className="figure">
          <figcaption>
            一次改多个文件。about 87% 画成开口，79% 画成实心。不要收成 87.0。
          </figcaption>
          <div className="hbar-list">
            {multi.rows.map((row) => {
              const approx = row.value_text.includes("about") || row.value_text.includes("roughly");
              const value = Number(row.value_text.replace(/[^\d.]/g, ""));
              return (
                <div key={row.value_text + (row.group ?? "")} className="track-row">
                  <span>{row.group}</span>
                  <i>
                    <b className={approx ? "is-approx" : ""} style={{ width: `${value}%` }} />
                  </i>
                  <em>{row.value_text}</em>
                </div>
              );
            })}
          </div>
        </figure>
      ) : null}
      {merge?.rows ? (
        <figure className="figure">
          <figcaption>两周内合并。只有两个月，不连成增长曲线。roughly / about 保持开口。</figcaption>
          <div className="merge-board">
            {["2026-02", "2026-09"].map((period) => (
              <div key={period}>
                <strong>{period}</strong>
                {merge.rows
                  ?.filter((row) => row.period === period)
                  .map((row) => {
                    const approx = /about|roughly/i.test(row.value_text);
                    const value = Number(row.value_text.replace(/[^\d.]/g, ""));
                    return (
                      <div key={row.group} className="track-row">
                        <span>{row.group}</span>
                        <i>
                          <b className={approx ? "is-approx" : ""} style={{ width: `${value}%` }} />
                        </i>
                        <em>{row.value_text}</em>
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>
          {merge.term_warning ? <p className="warning">{merge.term_warning}</p> : null}
        </figure>
      ) : null}
      {ratio ? (
        <figure className="figure">
          <figcaption>只画原文给出的倍数。没有两组各自的平均提交数，所以不标件数。</figcaption>
          <div className="ratio-viz" aria-label="八倍，相关不是因果">
            <span style={{ flex: 1 }}>无配置文件</span>
            <span style={{ flex: 8 }}>有配置文件 · eight times</span>
          </div>
          <p className="stamp">{ratio.causation}</p>
        </figure>
      ) : null}
    </div>
  );
}
