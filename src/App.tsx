import { useEffect, useState } from "react";
import { DemoRail, demoDestination } from "./DemoRail";
import { Field } from "./Field";
import { formatBeijing } from "./format";
import { climateForScene, parseHash, sceneForClimate, serializeHash } from "./hash";
import { loadStudio } from "./load";
import { Reading } from "./Reading";
import type { Climate, Scene, Seen, StudioData, StudioHash } from "./types";

const seenKey = "possibility-studio-seen-v2";

const emptySeen: Seen = {
  climates: [],
  trailDone: false,
  intelOpen: false,
  diagnosisEnd: false,
  silenceOpen: false,
  accessOpen: false,
  checks: [],
};

function loadSeen(): Seen {
  try {
    const raw = localStorage.getItem(seenKey);
    if (!raw) return emptySeen;
    const parsed = JSON.parse(raw) as Partial<Seen>;
    return {
      ...emptySeen,
      ...parsed,
      climates: Array.isArray(parsed.climates) ? parsed.climates : [],
      checks: Array.isArray(parsed.checks) ? parsed.checks : [],
    };
  } catch {
    return emptySeen;
  }
}

function showReading(state: StudioHash): boolean {
  if (state.view !== "studio") return true;
  if (state.doc === "diagnosis") return true;
  return state.scene === "staff" || state.scene === "intel" || state.scene === "growth";
}

export function App() {
  const [data, setData] = useState<StudioData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<StudioHash>(() => parseHash());
  const [seen, setSeen] = useState<Seen>(() => loadSeen());

  useEffect(() => {
    loadStudio()
      .then(setData)
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "数据没有读到");
      });
  }, []);

  useEffect(() => {
    const next = serializeHash(state);
    if (window.location.hash !== next) window.location.hash = next;
  }, [state]);

  useEffect(() => {
    const onHash = () => setState(parseHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    localStorage.setItem(seenKey, JSON.stringify(seen));
  }, [seen]);

  useEffect(() => {
    if (!data) return;
    const trail = data.world.trails.find((item) => item.id === state.trail);
    setSeen((current) => {
      const climates = current.climates.includes(state.climate)
        ? current.climates
        : [...current.climates, state.climate];
      const trailDone =
        current.trailDone ||
        Boolean(trail && state.trail === "not-grown" && state.stop >= trail.stops.length - 1);
      const accessOpen = current.accessOpen || state.view === "access";
      if (
        climates.length === current.climates.length &&
        trailDone === current.trailDone &&
        accessOpen === current.accessOpen
      ) {
        return current;
      }
      return { ...current, climates, trailDone, accessOpen };
    });
  }, [data, state]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      const map: Record<string, Climate> = { "1": "life", "2": "works", "3": "growth", "4": "intel" };
      const climate = map[event.key];
      if (!climate) return;
      setState((current) => ({
        ...current,
        climate,
        scene: sceneForClimate(climate),
        view: "studio",
        doc: "none",
      }));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const patch = (partial: Partial<StudioHash>) => setState((current) => ({ ...current, ...partial }));

  const goScene = (scene: Scene) => {
    patch({
      scene,
      climate: climateForScene(scene),
      view: "studio",
      doc: scene === "change" && state.doc === "silence" ? "silence" : "none",
    });
  };

  if (error) {
    return (
      <main className="boot">
        <h1>数据没有读出来</h1>
        <p>{error}</p>
        <p>按 DEPLOY.md 用本地服务器打开，不要直接双击 HTML。</p>
      </main>
    );
  }
  if (!data) {
    return (
      <main className="boot">
        <h1>可能性工作室</h1>
        <p>正在读本地的 JSON。</p>
      </main>
    );
  }

  const climate = data.world.climates.find((item) => item.id === state.climate);
  const reading = showReading(state);

  return (
    <div className="app" data-climate={state.climate} data-scene={state.scene}>
      <a className="skip" href="#reading">
        跳到阅读席
      </a>
      <a className="demo-jump" href="#demo">
        演示测试
      </a>
      <DemoRail
        seen={seen}
        state={state}
        onGoto={(step) => patch(demoDestination(step))}
        onCheck={(step) =>
          setSeen((current) =>
            current.checks.includes(step) ? current : { ...current, checks: [...current.checks, step] },
          )
        }
        onReset={() => {
          setSeen(emptySeen);
          patch({
            demo: 1,
            view: "studio",
            trail: null,
            work: null,
            doc: "none",
            stop: 0,
            climate: "works",
            scene: "roster",
          });
        }}
      />
      <div className="desk">
        <header className="top">
          <div className="brand">
            <span className="seal breathe" aria-hidden="true">
              可
            </span>
            <div>
              <p className="eyebrow">张凌的公开作品</p>
              <h1>可能性工作室</h1>
            </div>
          </div>
          <p className="top-line">一幕只做一件事。员工独立长大。变化要播放才显现。空白不是零。不谈钱。</p>
          <nav>
            <button type="button" aria-pressed={state.view === "studio"} onClick={() => patch({ view: "studio" })}>
              工作室
            </button>
            <button type="button" aria-pressed={state.view === "sources"} onClick={() => patch({ view: "sources" })}>
              来源
            </button>
            <button type="button" aria-pressed={state.view === "access"} onClick={() => patch({ view: "access" })}>
              接入
            </button>
            <a className="town-entry" href={`${import.meta.env.BASE_URL}v3.2/`} title="人物与事件演出：读同一份事件包">
              小镇演出
            </a>
          </nav>
          <p className="retrieved">GitHub 检索于 {formatBeijing(data.snapshot.retrieved_at)}</p>
        </header>
        {state.view === "studio" ? (
          <>
            <div className="lenses" role="tablist" aria-label="气候">
              {data.world.climates.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={state.climate === item.id}
                  onClick={() =>
                    patch({
                      climate: item.id,
                      scene: sceneForClimate(item.id),
                      view: "studio",
                      doc: "none",
                    })
                  }
                >
                  <small>0{index + 1}</small>
                  {item.name}
                  <span>{item.mission}</span>
                </button>
              ))}
            </div>
            <p className="climate-question">{climate?.question}</p>
            <div className={`stage ${reading ? "" : "stage-solo"} ${state.doc === "diagnosis" ? "doc-open" : ""}`}>
              <Field
                data={data}
                state={state}
                onSelect={(name) =>
                  patch({
                    work: name,
                    view: "studio",
                    scene: "staff",
                    climate: "works",
                    doc: state.doc === "diagnosis" && name !== data.diagnosis.subject ? "none" : state.doc,
                  })
                }
                onTrail={(id) => {
                  const trail = data.world.trails.find((item) => item.id === id);
                  const stop = trail?.stops[0];
                  const climate = stop?.climate ?? state.climate;
                  patch({
                    trail: id,
                    stop: 0,
                    view: "studio",
                    climate,
                    scene: stop?.doc === "diagnosis" ? "growth" : sceneForClimate(climate),
                    work: stop?.work ?? null,
                    doc: stop?.doc ?? "none",
                  });
                }}
                onAdvance={() => {
                  const trail = data.world.trails.find((item) => item.id === state.trail);
                  if (!trail) return;
                  const next = Math.min(state.stop + 1, trail.stops.length - 1);
                  const stop = trail.stops[next];
                  patch({
                    stop: next,
                    climate: stop.climate,
                    scene: stop.doc === "diagnosis" ? "growth" : sceneForClimate(stop.climate),
                    work: stop.work,
                    doc: stop.doc ?? "none",
                    view: "studio",
                  });
                }}
                onSilenceOpen={() => setSeen((current) => ({ ...current, silenceOpen: true }))}
                onClimate={(climate) =>
                  patch({ climate, scene: sceneForClimate(climate), view: "studio", doc: "none" })
                }
                onScene={goScene}
                onChangePlayed={() => setSeen((current) => ({ ...current, silenceOpen: true }))}
              />
              {reading ? (
                <div id="reading" className="enter">
                  <Reading
                    data={data}
                    state={state}
                    onOpenDiagnosis={() =>
                      patch({
                        doc: "diagnosis",
                        climate: "growth",
                        scene: "growth",
                        work: data.diagnosis.subject,
                        view: "studio",
                      })
                    }
                    onDiagnosisEnd={() => setSeen((current) => ({ ...current, diagnosisEnd: true }))}
                    onIntelChecked={() => setSeen((current) => ({ ...current, intelOpen: true }))}
                    onCloseDiagnosis={() => patch({ doc: "none", scene: "staff" })}
                  />
                </div>
              ) : null}
            </div>
          </>
        ) : (
          <div id="reading" className="stage single enter">
            <Reading
              data={data}
              state={state}
              onOpenDiagnosis={() =>
                patch({ doc: "diagnosis", view: "studio", climate: "growth", scene: "growth" })
              }
              onDiagnosisEnd={() => setSeen((current) => ({ ...current, diagnosisEnd: true }))}
              onIntelChecked={() => setSeen((current) => ({ ...current, intelOpen: true }))}
              onCloseDiagnosis={() => patch({ doc: "none", view: "studio", scene: "roster" })}
            />
          </div>
        )}
      </div>
    </div>
  );
}
