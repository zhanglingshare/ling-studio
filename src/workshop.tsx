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
  const works = [
    ...new Set(data.workshop.sessions.map((session) => session.work).filter(Boolean)),
  ] as string[];
  return (
    <figure className="viz agent-row">
      <figcaption>
        帮手名册。不画星座，也不画假年轮。会话仍标着演示。
        {selected ? ` 当前作品：${labelOf(data, selected)}。` : ""}
      </figcaption>
      <ul>
        {data.workshop.agents.map((agent) => (
          <li key={agent.id}>
            <strong>{agent.name}</strong>
            <span>{agent.role}</span>
          </li>
        ))}
      </ul>
      <div className="agent-works">
        {works.map((name) => (
          <button
            key={name}
            type="button"
            className={selected === name ? "is-selected" : ""}
            aria-pressed={selected === name}
            onClick={() => onSelect(name)}
          >
            {labelOf(data, name)}
          </button>
        ))}
      </div>
    </figure>
  );
}

function UsageEmpty({ data }: { data: StudioData }) {
  const axis = data.workshop.usage_axis;
  return (
    <figure className="viz empty-plot">
      <figcaption>
        {axis.title} · {axis.unit}
      </figcaption>
      <div className="empty-axis" role="img" aria-label="用量轴为空">
        <span>工具</span>
        <em>还没有用量曲线</em>
        <span>未接入</span>
      </div>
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
