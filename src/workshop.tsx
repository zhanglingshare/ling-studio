import type { StudioData, WorkshopSession } from "./types";
import { formatBeijing, plateLabel } from "./format";
import { Blank, GradeMark } from "./marks";

interface WorkshopPanelProps {
  data: StudioData;
  selected: string | null;
  onSelect: (name: string) => void;
}

export function WorkshopPanel({ data, selected, onSelect }: WorkshopPanelProps) {
  const workshop = data.workshop;
  const sessions = workshop.sessions.filter((session) =>
    selected ? session.work === selected : true,
  );
  return (
    <section className="workshop" aria-label="多智能体工坊">
      <header className="field-head">
        <p className="eyebrow">制作现场</p>
        <h2>多智能体工坊</h2>
        <p>{workshop.principle}</p>
        <p className="stamp">{workshop.stamp}</p>
      </header>
      <Constellation data={data} selected={selected} onSelect={onSelect} />
      <DemoRings data={data} selected={selected} onSelect={onSelect} />
      <UsageEmpty data={data} />
      <SessionList
        data={data}
        sessions={sessions}
        selected={selected}
        onSelect={onSelect}
      />
    </section>
  );
}

function Constellation({
  data,
  selected,
  onSelect,
}: {
  data: StudioData;
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const agents = data.workshop.agents;
  const cx = 420;
  const cy = 210;
  const r = 132;
  const agentAt = agents.map((agent, index) => {
    const angle = -Math.PI / 2 + (index / agents.length) * Math.PI * 2;
    return {
      agent,
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  });
  const workNames = [
    ...new Set(data.workshop.sessions.map((session) => session.work).filter(Boolean)),
  ] as string[];
  const workAt = new Map(
    workNames.map((name, index) => {
      const angle = -Math.PI / 2 + (index / Math.max(workNames.length, 1)) * Math.PI * 2;
      return [
        name,
        {
          x: cx + Math.cos(angle) * 48,
          y: cy + Math.sin(angle) * 48,
        },
      ] as const;
    }),
  );
  const ribbons = data.workshop.sessions.filter((session) => session.work && session.landed.kind !== "none");
  return (
    <figure className="figure">
      <figcaption>
        工坊星座：点一样大，只表示名册在场。丝带只连有演示登记、且已落到公开作品的会话。
        {selected ? ` 当前只强调与「${labelOf(data, selected)}」有关的丝带。` : ""}
      </figcaption>
      <div className="figure-scroll">
        <svg className="workshop-constellation" viewBox="0 0 840 420" role="img" aria-label="多智能体工坊星座">
          <circle cx={cx} cy={cy} r={r + 28} fill="none" stroke="currentColor" strokeOpacity={0.15} />
          <text x={cx} y={cy - r - 40} textAnchor="middle" fontSize={13}>
            制作现场 · 演示
          </text>
          {ribbons.map((session) => {
            const work = session.work ? workAt.get(session.work) : null;
            if (!work) return null;
            const active = !selected || session.work === selected;
            return session.agents.map((agentId) => {
              const star = agentAt.find((item) => item.agent.id === agentId);
              if (!star) return null;
              return (
                <path
                  key={`${session.id}-${agentId}`}
                  className={active ? "ribbon is-on" : "ribbon"}
                  d={`M ${star.x} ${star.y} Q ${cx} ${cy} ${work.x} ${work.y}`}
                  fill="none"
                />
              );
            });
          })}
          {[...workAt.entries()].map(([name, point]) => (
            <g
              key={name}
              className={`hit work-star ${selected === name ? "is-selected" : ""}`}
              onClick={() => onSelect(name)}
            >
              <circle cx={point.x} cy={point.y} r={selected === name ? 14 : 10} />
              <text x={point.x} y={point.y + 28} textAnchor="middle" fontSize={11}>
                {labelOf(data, name)}
              </text>
            </g>
          ))}
          {agentAt.map(({ agent, x, y }) => (
            <g key={agent.id} className="agent-star">
              <circle cx={x} cy={y} r={16} />
              <text x={x} y={y + 4} textAnchor="middle" fontSize={12}>
                {agent.name}
              </text>
              <text x={x} y={y + 36} textAnchor="middle" fontSize={10}>
                {agent.role}
              </text>
            </g>
          ))}
          <g className="unlanded-mark">
            <circle cx={720} cy={340} r={18} fill="none" strokeDasharray="3 2" />
            <text x={720} y={344} textAnchor="middle" fontSize={11}>
              未落地
            </text>
            <text x={720} y={372} textAnchor="middle" fontSize={10}>
              有会话，树上不假装长年轮
            </text>
          </g>
          {data.workshop.sessions
            .filter((session) => session.landed.kind === "none")
            .flatMap((session) =>
              session.agents.map((agentId) => {
                const star = agentAt.find((item) => item.agent.id === agentId);
                if (!star) return null;
                return (
                  <path
                    key={`u-${session.id}-${agentId}`}
                    className="ribbon ribbon-ghost"
                    d={`M ${star.x} ${star.y} Q 620 300 720 340`}
                    fill="none"
                  />
                );
              }),
            )}
        </svg>
      </div>
    </figure>
  );
}

function DemoRings({
  data,
  selected,
  onSelect,
}: {
  data: StudioData;
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const rings = data.workshop.demo_rings;
  const days = [...new Set([...rings.code.map((item) => item.day), ...rings.pages.map((item) => item.day)])].sort();
  const max = Math.max(
    1,
    ...rings.code.map((item) => item.count),
    ...rings.pages.map((item) => item.count),
  );
  const width = Math.max(680, days.length * 88 + 80);
  const height = 220;
  const xOf = (index: number) => 56 + index * ((width - 80) / Math.max(days.length - 1, 1));
  const yOf = (count: number) => 170 - (count / max) * 120;
  const codeMap = new Map(rings.code.map((item) => [item.day, item]));
  const pageMap = new Map(rings.pages.map((item) => [item.day, item]));
  return (
    <figure className="figure">
      <figcaption>
        演示双年轮：实心柱是代码/推送示意，空心柱是页面指纹示意。{rings.stamp}
      </figcaption>
      <div className="figure-scroll">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="演示代码年轮与页面年轮">
          <line x1="40" y1="20" x2="40" y2="170" />
          <line x1="40" y1="170" x2={width - 20} y2="170" />
          <text x="44" y="18" fontSize={11}>
            事件条数 · 演示
          </text>
          {days.map((day, index) => {
            const code = codeMap.get(day);
            const page = pageMap.get(day);
            const x = xOf(index);
            const active =
              !selected ||
              Boolean(code?.works.includes(selected) || page?.works.includes(selected));
            return (
              <g key={day} opacity={active ? 1 : 0.28}>
                {code ? (
                  <rect
                    className="ring-code"
                    x={x - 14}
                    y={yOf(code.count)}
                    width={12}
                    height={170 - yOf(code.count)}
                    onClick={() => code.works[0] && onSelect(code.works[0])}
                  />
                ) : null}
                {page ? (
                  <rect
                    className="ring-page"
                    x={x + 2}
                    y={yOf(page.count)}
                    width={12}
                    height={170 - yOf(page.count)}
                    onClick={() => page.works[0] && onSelect(page.works[0])}
                  />
                ) : null}
                <text x={x} y={190} textAnchor="middle" fontSize={10}>
                  {day.slice(5)}
                </text>
                <text x={x} y={206} textAnchor="middle" fontSize={9}>
                  {code ? `码 ${code.count}` : ""}
                  {code && page ? " · " : ""}
                  {page ? `页 ${page.count}` : ""}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="source-line">
        真实 <code>changes.json</code> 仍按采集结果为准；上面是跑通界面用的演示层。
      </p>
    </figure>
  );
}

function UsageEmpty({ data }: { data: StudioData }) {
  const axis = data.workshop.usage_axis;
  return (
    <figure className="figure chart-empty">
      <figcaption>
        {axis.title} · {axis.unit}
      </figcaption>
      <svg viewBox="0 0 640 160" role="img" aria-label="用量轴为空">
        <line x1="48" y1="20" x2="48" y2="120" />
        <line x1="48" y1="120" x2="600" y2="120" />
        <text x="56" y="36">调用次数</text>
        <text x="300" y="78" textAnchor="middle">
          轴在，曲线不在
        </text>
        <text x="520" y="144">工具</text>
      </svg>
      <p className="source-line">
        <Blank>未接入用量</Blank> {axis.caption}
      </p>
    </figure>
  );
}

function SessionList({
  data,
  sessions,
  selected,
  onSelect,
}: {
  data: StudioData;
  sessions: WorkshopSession[];
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const byId = new Map(data.workshop.agents.map((agent) => [agent.id, agent]));
  return (
    <div className="session-list">
      <h3>{selected ? `与「${labelOf(data, selected)}」有关的演示会话` : "演示会话账"}</h3>
      <ul>
        {sessions.map((session) => (
          <li key={session.id} className={session.work && selected === session.work ? "is-selected" : ""}>
            <p className="stamp">{session.stamp}</p>
            <strong>{session.title}</strong>
            <p>
              <GradeMark grade={session.grade} /> {formatBeijing(session.at)} ·{" "}
              {session.agents.map((id) => byId.get(id)?.name ?? id).join(" · ")}
            </p>
            <p>{session.landed.summary}</p>
            <p>{session.note}</p>
            {session.work ? (
              <button type="button" onClick={() => onSelect(session.work!)}>
                打开 {labelOf(data, session.work)}
              </button>
            ) : (
              <p className="source-line">
                <Blank>未落到公开作品</Blank>
              </p>
            )}
          </li>
        ))}
      </ul>
      {sessions.length === 0 ? <p>这件作品还没有演示会话。</p> : null}
    </div>
  );
}

export function WorkshopNotes({
  data,
  work,
}: {
  data: StudioData;
  work: string;
}) {
  const sessions = data.workshop.sessions.filter((session) => session.work === work);
  if (!sessions.length) {
    return (
      <section className="workshop-notes">
        <h3>制作附注</h3>
        <p className="stamp">{data.workshop.stamp}</p>
        <p>
          <Blank>无演示会话</Blank> 不表示没用过智能体，只表示演示账里还没挂上这件作品。
        </p>
      </section>
    );
  }
  const byId = new Map(data.workshop.agents.map((agent) => [agent.id, agent]));
  return (
    <section className="workshop-notes">
      <h3>制作附注</h3>
      <p className="stamp">{data.workshop.stamp}</p>
      <ul>
        {sessions.map((session) => (
          <li key={session.id}>
            <strong>{session.title}</strong>
            <span>
              {" "}
              · {session.agents.map((id) => byId.get(id)?.name ?? id).join(" · ")} · {session.landed.summary}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function labelOf(data: StudioData, name: string): string {
  const repo = data.snapshot.repos.find((item) => item.name === name);
  if (!repo) return name;
  return plateLabel(repo, data.world.display_labels, data.world.display_label_basis).text;
}
