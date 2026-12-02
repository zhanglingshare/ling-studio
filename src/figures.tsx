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
  const width = 760;
  const height = 118;
  const xs = rooms.map((_, index) => 70 + index * 180);
  const y = 46;
  const stops = trail?.stops ?? [];
  const current = Math.min(stopIndex, Math.max(stops.length - 1, 0));
  return (
    <figure className="figure trail-map">
      <figcaption>轨迹画在四间气候上。换气候不是换一间屋子。</figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="四种气候与当前轨迹">
        <line x1={xs[0]} x2={xs[3]} y1={y} y2={y} stroke="#c9bba6" />
        {rooms.map((room, index) => (
          <g key={room.id}>
            <rect x={xs[index] - 46} y={18} width={92} height={56} rx={2} fill="#f7f1e6" stroke="#1c1612" />
            <text x={xs[index]} y={42} textAnchor="middle">
              {room.name}
            </text>
            <text x={xs[index]} y={58} textAnchor="middle" className="svg-muted">
              {room.mission}
            </text>
          </g>
        ))}
        {stops.map((stop, index) => {
          const roomIndex = Math.max(0, rooms.findIndex((room) => room.id === stop.climate));
          const cx = xs[roomIndex];
          const cy = 92;
          const prev = index > 0 ? stops[index - 1] : null;
          const prevIndex = prev ? Math.max(0, rooms.findIndex((room) => room.id === prev.climate)) : roomIndex;
          return (
            <g key={`${stop.title}-${index}`}>
              {index > 0 ? (
                <line x1={xs[prevIndex]} y1={92} x2={cx} y2={cy} stroke="#8e2f2a" strokeWidth={index === current ? 2.4 : 1} />
              ) : null}
              <circle cx={cx} cy={cy} r={index === current ? 9 : 6} fill={index === current ? "#8e2f2a" : "#f7f1e6"} stroke="#8e2f2a" />
              <text x={cx} y={cy + 3} textAnchor="middle" fill={index === current ? "#f7f1e6" : "#8e2f2a"} fontSize={9}>
                {index + 1}
              </text>
            </g>
          );
        })}
      </svg>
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
  const wall = new Set(data.world.life_frames.flatMap((frame) => frame.works));
  return (
    <figure className="figure">
      <figcaption>
        {data.snapshot.repos.length} 个公开仓库。编辑规则把 {wall.size} 个放上生活的墙，其余留在远处。这不是生活评分，空框也不计次数。
      </figcaption>
      <div className="census" role="list">
        {data.snapshot.repos.map((repo) => {
          const lane = laneOf(repo.name, data);
          const onWall = wall.has(repo.name);
          return (
            <button
              key={repo.name}
              type="button"
              role="listitem"
              className={`census-dot ${onWall ? "on-wall" : ""} ${selected === repo.name ? "is-selected" : ""}`}
              style={{ background: onWall ? laneColor.firewall : laneColor[lane] }}
              aria-pressed={selected === repo.name}
              onClick={() => onSelect(repo.name)}
              title={labelOf(data, repo)}
            >
              <span>{labelOf(data, repo)}</span>
            </button>
          );
        })}
      </div>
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
    <figure className="figure">
      <figcaption>
        每位 AI 员工一行。深色格是有来源的事实。斜线空格是缺口，不是 0。星标格里的 0 写着「测到的」，因为它来自 API，不是成长分。
      </figcaption>
      <div className="matrix" role="table" aria-label="AI 员工状态板">
        <div className="matrix-row matrix-head" role="row">
          {["AI 员工", "近况", "页面", "职责说明", "星标", "许可", "生产落地"].map((cell) => (
            <span key={cell}>{cell}</span>
          ))}
        </div>
        {rows.map((repo) => (
          <button
            key={repo.name}
            type="button"
            className={`matrix-row ${selected === repo.name ? "is-selected" : ""}`}
            aria-pressed={selected === repo.name}
            onClick={() => onSelect(repo.name)}
          >
            <span className="matrix-name">
              {labelOf(data, repo)}
              {repo.name === data.world.diagnosis_subject ? " · 诊断" : ""}
            </span>
            <i className="cell cell-measured">{shanghaiDay(repo.pushed_at).slice(5)}</i>
            <i className={pageClass(repo)}>{pageText(repo)}</i>
            <i className={repo.description ? "cell cell-solid" : "cell cell-hatch"}>
              {repo.description ? "有" : "空白"}
            </i>
            <i className="cell cell-measured">
              {repo.stargazers_count}
              {repo.stargazers_count === 0 ? " 测到的" : " 星"}
            </i>
            <i className={licenseClass(repo)}>{licenseText(repo)}</i>
            <i className="cell cell-hatch">空白</i>
          </button>
        ))}
      </div>
    </figure>
  );
}

function pageText(repo: Repo): string {
  const status = repo.pages_checked[0]?.status;
  if (status) return String(status);
  if (repo.has_pages) return "未抽样";
  return "无";
}

function pageClass(repo: Repo): string {
  if (repo.pages_checked[0]?.status) return "cell cell-solid";
  if (repo.has_pages) return "cell cell-open";
  return "cell cell-hatch";
}

function licenseText(repo: Repo): string {
  if (!repo.license_spdx) return "未标明";
  if (repo.license_spdx === "NOASSERTION") return "未识别";
  return repo.license_spdx;
}

function licenseClass(repo: Repo): string {
  if (!repo.license_spdx) return "cell cell-hatch";
  if (repo.license_spdx === "NOASSERTION") return "cell cell-open";
  return "cell cell-solid";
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
    <figure className="figure">
      <figcaption>一位 AI 员工慢慢长大的公开链条。断开处是空格，不写成 0，也不谈钱。</figcaption>
      <ol className="gap-flow">
        {steps.map((step, index) => (
          <li key={step.name} className={step.kind}>
            <strong>{step.name}</strong>
            <span>{step.state}</span>
            {index < steps.length - 1 ? <b aria-hidden="true" /> : null}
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
  const width = 520;
  const height = 320;
  const pad = { l: 44, r: 16, t: 24, b: 36 };
  const max = intel.primary.axis_max;
  const yOf = (value: number) => pad.t + (1 - value / max) * (height - pad.t - pad.b);
  const xOf = (index: number) => pad.l + (index === 0 ? 0.28 : 0.72) * (width - pad.l - pad.r);
  const march = intel.primary.points[0];
  return (
    <figure className="figure chart">
      <figcaption>
        三月是 17% 的实心点。九月只公布了多于 40%，所以是开口，不是精确点。两点之间不连线。
      </figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="三月 17%，九月多于 40%，不插值">
        {[0, 10, 20, 30, 40, 50].map((tick) => (
          <g key={tick}>
            <line x1={pad.l} x2={width - pad.r} y1={yOf(tick)} y2={yOf(tick)} stroke="#2c4638" strokeOpacity={tick === 0 ? 1 : 0.35} />
            <text x={pad.l - 8} y={yOf(tick) + 4} textAnchor="end">
              {tick}
            </text>
          </g>
        ))}
        <circle cx={xOf(0)} cy={yOf(march.value)} r={7} fill="#d7e4cc" />
        <text x={xOf(0)} y={yOf(march.value) - 14} textAnchor="middle">
          17%
        </text>
        <text x={xOf(0)} y={height - 12} textAnchor="middle">
          2026-03
        </text>
        <line x1={xOf(1) - 36} x2={xOf(1) + 36} y1={yOf(40)} y2={yOf(40)} strokeDasharray="5 4" />
        <path d={`M ${xOf(1)} ${yOf(40) - 6} v -36 m -8 10 l 8 -14 l 8 14`} fill="none" stroke="#d7e4cc" />
        <text x={xOf(1)} y={yOf(40) - 52} textAnchor="middle">
          多于 40%
        </text>
        <text x={xOf(1)} y={height - 12} textAnchor="middle">
          2026-09
        </text>
      </svg>
    </figure>
  );
}

export function EmptyIncomeFigure({ data }: { data: StudioData }) {
  const axis = data.intel.empty_axis;
  return (
    <figure className="figure chart chart-empty">
      <figcaption>我们这边的公开生产落地对照。轴在，曲线不在。</figcaption>
      <svg viewBox="0 0 420 320" role="img" aria-label="生产落地对照轴，没有曲线">
        <line x1="48" y1="24" x2="48" y2="270" />
        <line x1="48" y1="270" x2="400" y2="270" />
        <text x="56" y="40">
          {axis.unit}
        </text>
        <text x="140" y="298" textAnchor="middle">
          {axis.periods[0]}
        </text>
        <text x="300" y="298" textAnchor="middle">
          {axis.periods[1]}
        </text>
        <text x="220" y="150" textAnchor="middle">
          没有点
        </text>
      </svg>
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
                <div key={row.value_text + (row.group ?? "")} className="hbar">
                  <span>{row.group}</span>
                  <i className={approx ? "hbar-approx" : ""} style={{ width: `${value}%` }} />
                  <b>{row.value_text}</b>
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
                      <div key={row.group} className="hbar">
                        <span>{row.group}</span>
                        <i className={approx ? "hbar-approx" : ""} style={{ width: `${value}%` }} />
                        <b>{row.value_text}</b>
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
          <div className="ratio" aria-label="八倍，相关不是因果">
            <span style={{ flex: 1 }}>无配置文件</span>
            <span style={{ flex: 8 }}>有配置文件 · eight times</span>
          </div>
          <p className="stamp">{ratio.causation}</p>
        </figure>
      ) : null}
    </div>
  );
}
