import type { Climate, StudioData } from "./types";
import { plateLabel } from "./format";
import { familyColor, familyMeta } from "./palette";

interface ConceptMapProps {
  data: StudioData;
  climate: Climate;
  selected: string | null;
  trailId: string | null;
  onSelect: (name: string) => void;
  onClimate: (climate: Climate) => void;
}

const places: { id: string; x: number; y: number }[] = [
  { id: "longmen-simulator", x: 30, y: 12 },
  { id: "huicheng-simulator", x: 16, y: 34 },
  { id: "boluo-simulator", x: 46, y: 24 },
  { id: "boluo-internal", x: 58, y: 36 },
  { id: "boluo-lab", x: 64, y: 26 },
  { id: "lilin-decision-simulator", x: 50, y: 50 },
  { id: "zhongkai-simulator", x: 24, y: 54 },
  { id: "newzk-simulator", x: 36, y: 64 },
  { id: "huiyang-simulator", x: 16, y: 76 },
  { id: "dayawan-industrial-sandbox", x: 40, y: 80 },
  { id: "huizhou-simulator", x: 66, y: 58 },
  { id: "huidong-simulator", x: 80, y: 30 },
  { id: "hainan-simulator", x: 84, y: 74 },
  { id: "huizhou-radar", x: 72, y: 12 },
  { id: "huang-simulator", x: 8, y: 92 },
  { id: "shanhai-sandbox", x: 24, y: 92 },
];

const spanMin = Date.parse("2026-10-01T00:00:00Z");
const SPAN_FLOOR = Date.parse("2026-12-03T00:00:00Z");

// The right edge follows the newest recorded push, so a new push never
// overflows the plate. The floor keeps the chart from stretching on quiet days.
function spanEnd(repos: { pushed_at: string }[]): number {
  return Math.max(SPAN_FLOOR, ...repos.map((repo) => Date.parse(repo.pushed_at)).filter(Number.isFinite));
}

function pct(iso: string, spanMax: number): number {
  return ((Date.parse(iso) - spanMin) / (spanMax - spanMin)) * 100;
}

export function ConceptMap(props: ConceptMapProps) {
  const trail = props.data.world.trails.find((item) => item.id === props.trailId) ?? null;
  const byName = new Map(props.data.snapshot.repos.map((repo) => [repo.name, repo]));
  const others = props.data.world.families.filter((family) => family.id !== "decision-simulators");
  const label = (name: string) => {
    const repo = byName.get(name);
    return repo ? plateLabel(repo, props.data.world.display_labels, props.data.world.display_label_basis).text : name;
  };
  return (
    <div className="atlas">
      <SpanChart data={props.data} selected={props.selected} onSelect={props.onSelect} />
      <figure className="viz district">
        <figcaption>
          决策模拟器按县、区、镇分开站。位置是阅读用的排布，不是测绘地图。描述为空的仓用空心点，不编职责。
          {trail ? ` 当前轨迹：${trail.title}。` : ""}
        </figcaption>
        <div className="district-field" role="img" aria-label="决策模拟器按县区排布">
          <p className="district-mark" aria-hidden="true">
            惠州
          </p>
          {places.map((place) => {
            const repo = byName.get(place.id);
            const meta = familyMeta(props.data, place.id);
            if (!repo || !meta) return null;
            const blank = !repo.description;
            return (
              <button
                key={place.id}
                type="button"
                className={`place ${blank ? "is-blank" : ""} ${props.selected === place.id ? "is-selected" : ""}`}
                style={{ left: `${place.x}%`, top: `${place.y}%` }}
                aria-pressed={props.selected === place.id}
                onClick={() => props.onSelect(place.id)}
              >
                <i className="dot" />
                <strong>{label(place.id)}</strong>
                <em>{meta.member.slot}</em>
              </button>
            );
          })}
        </div>
      </figure>
      <div className="family-rail">
        {others.map((family) => (
          <article key={family.id} className="family-card">
            <button type="button" className="family-jump" onClick={() => props.onClimate(family.climate)}>
              <span className="swatch" style={{ background: familyColor[family.id] }} />
              <strong>{family.title}</strong>
              <em>{family.axis}</em>
            </button>
            <ul>
              {family.members.map((member) => (
                <li key={member.id}>
                  <button type="button" onClick={() => props.onSelect(member.id)}>
                    {label(member.id)}
                    <small>{member.slot}</small>
                  </button>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}

export function StaffGlance({
  data,
  name,
}: {
  data: StudioData;
  name: string | null;
}) {
  if (!name) {
    return <p className="scene-hint">从名册点一位员工，这里只看他一个人。</p>;
  }
  const repo = data.snapshot.repos.find((item) => item.name === name);
  const meta = familyMeta(data, name);
  if (!repo || !meta) return null;
  const label = plateLabel(repo, data.world.display_labels, data.world.display_label_basis).text;
  const spanMax = spanEnd(data.snapshot.repos);
  const left = pct(repo.created_at, spanMax);
  const width = Math.max(pct(repo.pushed_at, spanMax) - left, 1.4);
  return (
    <figure className="viz staff-glance">
      <figcaption>
        {meta.family.title} · {meta.member.slot} · {meta.member.role}
      </figcaption>
      <h3>{label}</h3>
      <p className="repo-id">{repo.name}</p>
      <div className="glance-track" aria-label="从创建到最近推送">
        <i style={{ left: `${left}%`, width: `${width}%`, background: meta.color }} />
      </div>
      <p className="glance-meta">
        <span>创建 {repo.created_at.slice(0, 10)}</span>
        <span>最近推送 {repo.pushed_at.slice(0, 10)}</span>
      </p>
    </figure>
  );
}

function SpanChart({
  data,
  selected,
  onSelect,
}: {
  data: StudioData;
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const byName = new Map(data.snapshot.repos.map((repo) => [repo.name, repo]));
  const spanMax = spanEnd(data.snapshot.repos);
  const ticks = [
    { iso: "2026-10-01T00:00:00Z", label: "10月" },
    { iso: "2026-11-01T00:00:00Z", label: "11月" },
    { iso: "2026-12-01T00:00:00Z", label: "12月" },
  ];
  return (
    <figure className="viz span-chart">
      <figcaption>每条线从创建画到最近一次 push。端点是 pushed_at。颜色是产品线，不是分数。线中间的空隙不是零产出。</figcaption>
      <div className="span-scroll">
        <div className="span-plot">
          <div className="span-ticks" aria-hidden="true">
            {ticks.map((tick) => (
              <span key={tick.label} style={{ left: `${pct(tick.iso, spanMax)}%` }}>
                {tick.label}
              </span>
            ))}
          </div>
          {data.world.families.map((family) => (
            <div key={family.id} className="span-family">
              <p style={{ color: familyColor[family.id] }}>{family.title}</p>
              {family.members.map((member) => {
                const repo = byName.get(member.id);
                if (!repo) return null;
                const left = pct(repo.created_at, spanMax);
                const width = Math.max(pct(repo.pushed_at, spanMax) - left, 1.2);
                const label = plateLabel(repo, data.world.display_labels, data.world.display_label_basis).text;
                return (
                  <button
                    key={member.id}
                    type="button"
                    className={`span-row ${selected === member.id ? "is-selected" : ""}`}
                    aria-pressed={selected === member.id}
                    onClick={() => onSelect(member.id)}
                  >
                    <span className="span-label">
                      <strong>{label}</strong>
                      <em>{member.slot}</em>
                    </span>
                    <span className="span-track">
                      <i style={{ left: `${left}%`, width: `${width}%`, background: familyColor[family.id] }} />
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
