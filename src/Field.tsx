import { useEffect } from "react";
import type { Climate, Repo, Scene, StudioData, StudioHash } from "./types";
import { formatBeijing, plateLabel } from "./format";
import {
  CompareBars,
  EmptyIncomeFigure,
  EvidenceMatrix,
  GapFlow,
  LifeCensus,
  ShareFigure,
  TrailMap,
} from "./figures";
import { ConceptMap } from "./concept";
import { Blank, GradeMark, Measured } from "./marks";
import { WorkshopPanel } from "./workshop";
import { ChangeDemo } from "./ChangeDemo";

interface FieldProps {
  data: StudioData;
  state: StudioHash;
  onSelect: (name: string) => void;
  onTrail: (id: string) => void;
  onAdvance: () => void;
  onSilenceOpen: () => void;
  onClimate: (climate: Climate) => void;
  onScene: (scene: Scene) => void;
  onChangePlayed: () => void;
}

const sceneNav: { id: Scene; label: string; hint: string }[] = [
  { id: "roster", label: "名册", hint: "谁在场" },
  { id: "staff", label: "员工", hint: "一位" },
  { id: "change", label: "变化", hint: "可播放" },
  { id: "workshop", label: "工坊", hint: "谁帮手" },
  { id: "growth", label: "缺口", hint: "缺什么" },
  { id: "life", label: "生活", hint: "空画框" },
  { id: "intel", label: "情报", hint: "外面" },
];

export function Field({
  data,
  state,
  onSelect,
  onTrail,
  onAdvance,
  onSilenceOpen,
  onClimate,
  onScene,
  onChangePlayed,
}: FieldProps) {
  const trail = data.world.trails.find((item) => item.id === state.trail) ?? null;
  const stop = trail?.stops[Math.min(state.stop, (trail?.stops.length ?? 1) - 1)] ?? null;
  return (
    <section className="field scene-field" data-climate={state.climate} data-scene={state.scene} aria-label="工作室现场">
      <TrailBar data={data} trailId={state.trail} stopIndex={state.stop} onTrail={onTrail} onAdvance={onAdvance} />
      {stop ? <p className="stop-caption enter">{stop.text}</p> : null}
      <nav className="scene-nav" aria-label="场景">
        {sceneNav.map((item) => (
          <button
            key={item.id}
            type="button"
            className="scene-chip"
            aria-pressed={state.scene === item.id}
            onClick={() => onScene(item.id)}
          >
            <strong>{item.label}</strong>
            <span>{item.hint}</span>
          </button>
        ))}
      </nav>
      <div key={state.scene} className="scene-stage enter">
        {state.scene === "roster" ? (
          <RosterScene data={data} state={state} onSelect={onSelect} onClimate={onClimate} onScene={onScene} />
        ) : null}
        {state.scene === "staff" ? (
          <p className="scene-hint">右边阅读席只看这一位员工。左边只留名册入口。</p>
        ) : null}
        {state.scene === "staff" ? (
          <ConceptMap
            data={data}
            climate={state.climate}
            selected={state.work}
            trailId={state.trail}
            onSelect={onSelect}
            onClimate={onClimate}
          />
        ) : null}
        {state.scene === "change" ? (
          <ChangeDemo data={data} selected={state.work} onSelect={onSelect} onPlayed={onChangePlayed} />
        ) : null}
        {state.scene === "workshop" ? <WorkshopPanel data={data} selected={state.work} onSelect={onSelect} /> : null}
        {state.scene === "growth" ? <IncomeField data={data} selected={state.work} onSelect={onSelect} /> : null}
        {state.scene === "life" ? <LifeField data={data} selected={state.work} onSelect={onSelect} /> : null}
        {state.scene === "intel" ? <IntelField data={data} /> : null}
        {state.doc === "silence" || state.trail === "silence" ? (
          <SilencePlate data={data} open onSilenceOpen={onSilenceOpen} />
        ) : null}
      </div>
    </section>
  );
}

function RosterScene({
  data,
  state,
  onSelect,
  onClimate,
  onScene,
}: {
  data: StudioData;
  state: StudioHash;
  onSelect: (name: string) => void;
  onClimate: (climate: Climate) => void;
  onScene: (scene: Scene) => void;
}) {
  return (
    <div className="roster-scene">
      <header className="field-head">
        <p className="eyebrow">第一幕</p>
        <h2>员工名册</h2>
        <p>这一幕只放名册。点一位员工进入下一幕；要看变化，去「变化」场景播放。</p>
      </header>
      <ConceptMap
        data={data}
        climate={state.climate}
        selected={state.work}
        trailId={state.trail}
        onSelect={(name) => {
          onSelect(name);
          onScene("staff");
        }}
        onClimate={onClimate}
      />
      <div className="scene-exits">
        <button type="button" onClick={() => onScene("change")}>
          下一幕 · 播放变化
        </button>
        <button type="button" onClick={() => onScene("workshop")}>
          去工坊
        </button>
        <button type="button" onClick={() => onScene("growth")}>
          看缺口板
        </button>
      </div>
    </div>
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
      <p className="trail-kicker">跨场景轨迹</p>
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
        <p className="trail-hint">选一条轨迹。屋子换场景，不换仓库世界。</p>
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
      className={`plate ${mark ? `plate-${mark}` : ""} ${selected ? "is-selected" : ""}`}
      aria-pressed={selected}
      onClick={() => onSelect(repo.name)}
    >
      {mark === "quarantine" ? <span className="stamp">概念 · 合成 · 隔离</span> : null}
      {mark === "firewall" ? <span className="stamp stamp-quiet">兴趣伙伴 · 不考核</span> : null}
      <strong>{label.text}</strong>
      <small>{repo.name}</small>
      <span className="plate-meta">
        <Measured compact title="GitHub stargazers_count。0 是测到的公开星标，不是成长分。">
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
        <p className="eyebrow">生活这一幕</p>
        <h2>空画框也在场</h2>
        <p>摄影、运动、自然是空画框。没有照片，也不把空白写成零次出门。</p>
      </header>
      <LifeCensus data={data} selected={selected} onSelect={onSelect} />
      <div className="frames">
        {data.world.life_frames.map((frame) => (
          <article key={frame.id} className={frame.works.length ? "frame enter" : "frame frame-empty enter"}>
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
    </div>
  );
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
    <section className={`silence ${open ? "silence-open" : ""} enter`} id="silence">
      <h3>真实变化轴</h3>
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
              : "点只在真正写出事件时才该出现。"}
          </p>
        </figure>
      </div>
      <details
        className="demo-inset"
        open={open}
        onToggle={(event) => {
          if (event.currentTarget.open) onSilenceOpen();
        }}
      >
        <summary>演示 · 若下一次扫描没有 SHA 变化</summary>
        <p className="stamp">演示，不是本次事实</p>
        <p>
          假如下一次扫描里，可比的 SHA 或 pushed_at 全部与上次相同：日志增加一行「未检出变化」。曲线仍不增加一个 y=0
          的成长点。上面的员工留在原处。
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
  const subject = byName.get(data.world.diagnosis_subject);
  return (
    <div className="income-room">
      <header className="field-head">
        <p className="eyebrow">缺口这一幕</p>
        <h2>每位员工缺什么</h2>
        <p>只看状态板与缺口链。不谈钱。兴趣伙伴和宇泰不在考核板上。</p>
        <p>{data.world.ledger_note}</p>
      </header>
      <GapFlow
        pageStatus={subject?.pages_checked[0]?.status ? `HTTP ${subject.pages_checked[0].status}` : "未抽样"}
        hasDescription={Boolean(subject?.description)}
      />
      <EvidenceMatrix data={data} selected={selected} onSelect={onSelect} />
      <div className="below-ledger">
        <section className="firewall-tray">
          <h3>兴趣伙伴 · 不考核</h3>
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
            <p>{data.world.quarantine[0]?.reason}</p>
            <button type="button" onClick={() => onSelect(yutai.name)}>
              看 {plateLabel(yutai, data.world.display_labels, data.world.display_label_basis).text}
            </button>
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
        <p className="eyebrow">情报这一幕</p>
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
