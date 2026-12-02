import { useEffect } from "react";
import type { Climate, Repo, StudioData, StudioHash } from "./types";
import { formatBeijing, plateLabel } from "./format";
import {
  CompareBars,
  EmptyIncomeFigure,
  EvidenceMatrix,
  GapFlow,
  LanguageBar,
  LifeCensus,
  LifespanChart,
  PushCalendar,
  ShareFigure,
  TrailMap,
} from "./figures";
import { ConceptMap } from "./concept";
import { Blank, GradeMark, Measured } from "./marks";
import { WorkshopPanel } from "./workshop";

interface FieldProps {
  data: StudioData;
  state: StudioHash;
  onSelect: (name: string) => void;
  onTrail: (id: string) => void;
  onAdvance: () => void;
  onSilenceOpen: () => void;
  onClimate: (climate: Climate) => void;
}

export function Field({ data, state, onSelect, onTrail, onAdvance, onSilenceOpen, onClimate }: FieldProps) {
  const trail = data.world.trails.find((item) => item.id === state.trail) ?? null;
  const stop = trail?.stops[Math.min(state.stop, (trail?.stops.length ?? 1) - 1)] ?? null;
  return (
    <section className="field" data-climate={state.climate} aria-label="工作室现场">
      <TrailBar
        data={data}
        trailId={state.trail}
        stopIndex={state.stop}
        onTrail={onTrail}
        onAdvance={onAdvance}
      />
      {stop ? <p className="stop-caption">{stop.text}</p> : null}
      <ConceptMap
        data={data}
        climate={state.climate}
        selected={state.work}
        trailId={state.trail}
        onSelect={onSelect}
        onClimate={onClimate}
      />
      {state.climate === "life" ? <LifeField data={data} selected={state.work} onSelect={onSelect} /> : null}
      {state.climate === "works" ? (
        <WorksField
          data={data}
          selected={state.work}
          showSilence={state.doc === "silence" || state.trail === "silence"}
          onSelect={onSelect}
          onSilenceOpen={onSilenceOpen}
        />
      ) : null}
      {state.climate === "growth" ? <IncomeField data={data} selected={state.work} onSelect={onSelect} /> : null}
      {state.climate === "intel" ? <IntelField data={data} /> : null}
    </section>
  );
}

function TrailBar({
  data,
  trailId,
  stopIndex,
  onTrail,
  onAdvance,
}: {
  data: StudioData;
  trailId: string | null;
  stopIndex: number;
  onTrail: (id: string) => void;
  onAdvance: () => void;
}) {
  const trail = data.world.trails.find((item) => item.id === trailId);
  const stop = trail?.stops[Math.min(stopIndex, trail.stops.length - 1)];
  const last = trail ? stopIndex >= trail.stops.length - 1 : false;
  return (
    <div className="trail-bar">
      <p className="trail-kicker">跨气候轨迹</p>
      <div className="trail-list">
        {data.world.trails.map((item) => (
          <button
            key={item.id}
            type="button"
            className="trail-chip"
            aria-pressed={item.id === trailId}
            onClick={() => onTrail(item.id)}
          >
            <GradeMark grade={item.grade} />
            {item.title}
          </button>
        ))}
      </div>
      {trail && stop ? (
        <div className="trail-now">
          <p>
            第 {Math.min(stopIndex, trail.stops.length - 1) + 1} / {trail.stops.length} 站 · {stop.title}
          </p>
          <button type="button" onClick={onAdvance}>
            {last ? "再看这一站" : "走到下一站"}
          </button>
        </div>
      ) : (
        <p className="trail-hint">选一条轨迹。屋子不换，气候会换。</p>
      )}
      <TrailMap data={data} trail={trail ?? null} stopIndex={stopIndex} />
    </div>
  );
}

function Plate({
  repo,
  selected,
  mark,
  labels,
  labelBasis,
  onSelect,
}: {
  repo: Repo;
  selected: boolean;
  mark?: string;
  labels?: Record<string, string>;
  labelBasis?: string;
  onSelect: (name: string) => void;
}) {
  const label = plateLabel(repo, labels, labelBasis);
  return (
    <button
      type="button"
      className={`plate ${mark ? `plate-${mark}` : ""}`}
      aria-pressed={selected}
      onClick={() => onSelect(repo.name)}
    >
      {mark === "quarantine" ? <span className="stamp">概念 · 合成 · 隔离</span> : null}
      {mark === "firewall" ? <span className="stamp stamp-quiet">兴趣伙伴 · 不考核</span> : null}
      <strong>{label.text}</strong>
      <small>{repo.name}</small>
      <span className="plate-meta">
        <Measured compact title="GitHub stargazers_count。0 是测到的公开星标，不是成长分。牌上不重复写「测到的」，状态板和事实栏会写。">
          {repo.stargazers_count}
        </Measured>
        <span>星</span>
      </span>
    </button>
  );
}

function LifeField({
  data,
  selected,
  onSelect,
}: {
  data: StudioData;
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const byName = new Map(data.snapshot.repos.map((repo) => [repo.name, repo]));
  return (
    <div className="life-room">
      <header className="field-head">
        <h2>生活气候</h2>
        <p>摄影、运动、自然是空画框。没有照片，也不把空白写成零次出门。挂着的作品都算他干的活，不拿去计分。</p>
      </header>
      <LifeCensus data={data} selected={selected} onSelect={onSelect} />
      <div className="frames">
        {data.world.life_frames.map((frame) => (
          <article key={frame.id} className={frame.works.length ? "frame" : "frame frame-empty"}>
            <h3>{frame.title}</h3>
            {frame.works.length === 0 ? <span className="frame-hole" aria-label="空框" /> : null}
            <div className="frame-works">
              {frame.works.map((id) => {
                const repo = byName.get(id);
                return repo ? (
                  <Plate
                    key={id}
                    repo={repo}
                    selected={selected === id}
                    mark="firewall"
                    labels={data.world.display_labels}
                    labelBasis={data.world.display_label_basis}
                    onSelect={onSelect}
                  />
                ) : null;
              })}
            </div>
            <p>{frame.caption}</p>
          </article>
        ))}
      </div>
      <p className="source-line">
        <GradeMark grade={data.world.life_frame_source.grade} /> 空框用词来自现有站点首页：「
        {data.world.life_frame_source.quote}」
        <a href={data.world.life_frame_source.url}>出处</a>
      </p>
      <FarShelf data={data} selected={selected} onSelect={onSelect} />
    </div>
  );
}

function FarShelf({
  data,
  selected,
  onSelect,
}: {
  data: StudioData;
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const ids = new Set([
    ...data.world.ledger,
    ...data.world.quarantine.map((item) => item.id),
  ]);
  const repos = data.snapshot.repos.filter((repo) => ids.has(repo.name));
  return (
    <div className="far-shelf">
      <h3>远处的架子</h3>
      <p>模型员工和宇泰在这个气候里退后，不是消失。宇泰仍是隔离试用，不是生产落地。</p>
      <div className="plate-row">
        {repos.map((repo) => (
          <Plate
            key={repo.name}
            repo={repo}
            selected={selected === repo.name}
            mark={repo.name === "yutai-demo" ? "quarantine" : undefined}
            labels={data.world.display_labels}
            labelBasis={data.world.display_label_basis}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}

function WorksField({
  data,
  selected,
  showSilence,
  onSelect,
  onSilenceOpen,
}: {
  data: StudioData;
  selected: string | null;
  showSilence: boolean;
  onSelect: (name: string) => void;
  onSilenceOpen: () => void;
}) {
  const groups = groupWorks(data);
  return (
    <div className="works-room">
      <header className="field-head">
        <h2>作品气候</h2>
        <p>
          上面是员工名册。下面用演示数据跑通制作工坊：多智能体帮手、会话丝带、代码/页面双年轮。真实变化轴仍在更下面，基线可以没有点。每位员工独立长大。
        </p>
      </header>
      <WorkshopPanel data={data} selected={selected} onSelect={onSelect} />
      <PushCalendar data={data} onSelect={onSelect} />
      <SilencePlate data={data} open={showSilence} onSilenceOpen={onSilenceOpen} />
      <LifespanChart data={data} selected={selected} onSelect={onSelect} />
      <LanguageBar repos={data.snapshot.repos} />
      {groups.map((group) => (
        <section key={group.id} className="band">
          <h3>{group.title}</h3>
          <p>{group.note}</p>
          <div className="plate-row">
            {group.repos.map((repo) => (
              <Plate
                key={repo.name}
                repo={repo}
                selected={selected === repo.name}
                mark={group.mark}
                labels={data.world.display_labels}
                labelBasis={data.world.display_label_basis}
                onSelect={onSelect}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function groupWorks(data: StudioData) {
  const byName = new Map(data.snapshot.repos.map((repo) => [repo.name, repo]));
  const take = (ids: string[]) => ids.map((id) => byName.get(id)).filter((repo): repo is Repo => Boolean(repo));
  return [
    {
      id: "firewall",
      title: "兴趣伙伴 · 不考核",
      note: "这些是独立的 AI 员工，守着兴趣与亲子。星标留在这里，不搬去岗位缺口板。",
      mark: "firewall" as const,
      repos: take(data.world.firewall.map((item) => item.id)),
    },
    {
      id: "ledger",
      title: "模型员工",
      note: "作者写成沙盘、风洞或模拟。每一位独立长大。诊断只展开惠城。生产落地仍是空白，不把活的多少写成已经长大。",
      mark: undefined,
      repos: take(data.world.ledger),
    },
    {
      id: "shelf",
      title: "只有名字",
      note: "描述是空的。名字像沙盘，也不因此判成模型或生产系统。员工在场，职责空白。",
      mark: undefined,
      repos: take(data.world.name_only_shelf.map((item) => item.id)),
    },
    {
      id: "quarantine",
      title: "宇泰 · 隔离试用",
      note: "这也是一位员工。描述写明概念演示、合成数据。不把它当成生产系统，也不和沙盘画成一条事实曲线。",
      mark: "quarantine" as const,
      repos: take(data.world.quarantine.map((item) => item.id)),
    },
    {
      id: "reference",
      title: "工作台",
      note: "本工作台仓库和个人主页仓库。公开材料没有证明它们是生产系统。",
      mark: undefined,
      repos: take([
        ...data.world.reference.map((item) => item.id),
        ...data.world.profile.map((item) => item.id),
      ]),
    },
  ];
}

function SilencePlate({
  data,
  open,
  onSilenceOpen,
}: {
  data: StudioData;
  open: boolean;
  onSilenceOpen: () => void;
}) {
  const scan = data.scans.scans[data.scans.scans.length - 1];
  useEffect(() => {
    if (open) document.getElementById("silence")?.scrollIntoView({ block: "nearest" });
  }, [open]);
  return (
    <section className={`silence ${open ? "silence-open" : ""}`} id="silence">
      <h3>变化曲线</h3>
      <p>{data.scans.note}</p>
      <div className="axis-pair">
        <figure>
          <figcaption>检出的变化事件 · 不把基线画成点</figcaption>
          <svg viewBox="0 0 640 220" role="img" aria-label="只有坐标轴，没有数据点">
            <line x1="48" y1="20" x2="48" y2="180" />
            <line x1="48" y1="180" x2="620" y2="180" />
            {[0, 1, 2].map((tick) => (
              <g key={tick}>
                <line x1="42" x2="48" y1={180 - tick * 70} y2={180 - tick * 70} />
                <text x="36" y={184 - tick * 70} textAnchor="end">
                  {tick}
                </text>
              </g>
            ))}
            <text x="56" y="36">变化事件条数</text>
            <text x="520" y="206">扫描时间</text>
            <text x="300" y="110" textAnchor="middle">
              基线不打点
            </text>
          </svg>
          <p>
            变化记录 {data.changes.events.length} 条。
            {data.changes.events.length === 0
              ? "这个 0 是文件里的记录条数。最新一次扫描是「" + (scan?.kind ?? "未知") + "」，所以图上仍然不打点。"
              : "点只在真正写出事件时才该出现。本视图仍要求你读扫描说明，而不是只读高度。"}
          </p>
        </figure>
      </div>
      <ol className="scan-log">
        {data.scans.scans.map((item) => (
          <li key={item.at}>
            <GradeMark grade="A" /> {formatBeijing(item.at)} · {item.kind} · 看见 {item.repos_seen} 个公开仓库
            {typeof item.sha_fetched === "number" ? ` · SHA ${item.sha_fetched} 个` : ""}
            <br />
            {item.note}
          </li>
        ))}
      </ol>
      <details
        className="demo-inset"
        onToggle={(event) => {
          if (event.currentTarget.open) onSilenceOpen();
        }}
      >
        <summary>演示 · 若下一次扫描没有 SHA 变化</summary>
        <p className="stamp">演示，不是本次事实</p>
        <p>
          假如下一次扫描里，可比的 SHA 或 pushed_at 全部与上次相同：日志增加一行「未检出变化」。曲线仍不增加一个 y=0 的产能点。上面的牌子留在原处。GitHub 安静，屋子不空。
        </p>
      </details>
    </section>
  );
}

function IncomeField({
  data,
  selected,
  onSelect,
}: {
  data: StudioData;
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const byName = new Map(data.snapshot.repos.map((repo) => [repo.name, repo]));
  const firewall = data.world.firewall
    .map((item) => byName.get(item.id))
    .filter((repo): repo is Repo => Boolean(repo));
  const yutai = byName.get("yutai-demo");
  return (
    <div className="income-room">
      <header className="field-head">
        <h2>成长气候</h2>
        <p>
          每位项目是一位慢慢长大的 AI 员工。这条链只问公开进展和缺口：在场、可打开、职责、使用、生产落地。兴趣伙伴和宇泰不在考核板上，也没有从名册里删掉。
        </p>
        <p>{data.world.ledger_note}</p>
      </header>
      <GapFlow
        pageStatus={
          byName.get(data.world.diagnosis_subject)?.pages_checked[0]?.status
            ? `HTTP ${byName.get(data.world.diagnosis_subject)?.pages_checked[0]?.status}`
            : "未抽样"
        }
        hasDescription={Boolean(byName.get(data.world.diagnosis_subject)?.description)}
      />
      <EvidenceMatrix data={data} selected={selected} onSelect={onSelect} />
      <div className="below-ledger">
        <section className="firewall-tray">
          <h3>兴趣伙伴 · 不考核</h3>
          <p>兴趣、亲子、以及作者已声明免费的员工。它们在场。放在板外，是为了看见它们没有被当成岗位催熟。</p>
          <div className="plate-row">
            {firewall.map((repo) => (
              <Plate
                key={repo.name}
                repo={repo}
                selected={selected === repo.name}
                mark="firewall"
                labels={data.world.display_labels}
                labelBasis={data.world.display_label_basis}
                onSelect={onSelect}
              />
            ))}
          </div>
        </section>
        {yutai ? (
          <aside className={`quarantine-slip ${selected === yutai.name ? "is-selected" : ""}`}>
            <span className="stamp">概念 · 合成 · 隔离</span>
            <h3>宇泰在场，不在生产落地表</h3>
            <p>这也是一位员工。{data.world.quarantine[0]?.reason}</p>
            <button type="button" onClick={() => onSelect(yutai.name)}>
              看 {plateLabel(yutai, data.world.display_labels, data.world.display_label_basis).text} 的公开字段
            </button>
            <p className="struck">使用记录、生产落地：不适用。这里没有内部系统接入。</p>
          </aside>
        ) : null}
      </div>
    </div>
  );
}

function IntelField({ data }: { data: StudioData }) {
  const intel = data.intel;
  const primary = intel.primary;
  return (
    <div className="intel-room">
      <header className="field-head">
        <p className="eyebrow">一份个案，不是新闻流</p>
        <h2>{intel.title}</h2>
        <p>{intel.question}</p>
      </header>
      <div className="chart-pair">
        <ShareFigure data={data} />
        <EmptyIncomeFigure data={data} />
      </div>
      <div className="not-claims">
        {intel.not_the_claim.map((item) => (
          <p key={item}>{item}</p>
        ))}
      </div>
      <p className="source-line">
        <GradeMark grade={primary.grade} /> {primary.september_count.zh}
      </p>
      <p className="source-line">{primary.do_not_interpolate}</p>
      <CompareBars data={data} />
      <p className="second-case">
        <Blank>第二份个案</Blank> {intel.second_case.caption}
      </p>
    </div>
  );
}

export function climateQuestion(data: StudioData, climate: Climate): string {
  return data.world.climates.find((item) => item.id === climate)?.question ?? "";
}
