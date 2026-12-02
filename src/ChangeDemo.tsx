import { useEffect, useMemo, useRef, useState } from "react";
import type { StudioData } from "./types";
import { plateLabel } from "./format";

interface ChangeDemoProps {
  data: StudioData;
  selected: string | null;
  onSelect: (name: string) => void;
  onPlayed: () => void;
}

export function ChangeDemo({ data, selected, onSelect, onPlayed }: ChangeDemoProps) {
  const rings = data.workshop.demo_rings;
  const days = useMemo(
    () => [...new Set([...rings.code.map((item) => item.day), ...rings.pages.map((item) => item.day)])].sort(),
    [rings],
  );
  const [cursor, setCursor] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) {
      if (timer.current) window.clearInterval(timer.current);
      return;
    }
    timer.current = window.setInterval(() => {
      setCursor((current) => {
        if (current >= days.length - 1) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, 900);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [playing, days.length]);

  const revealed = cursor < 0 ? [] : days.slice(0, cursor + 1);
  const activeDay = cursor < 0 ? null : days[cursor];
  const codeMap = new Map(rings.code.map((item) => [item.day, item]));
  const pageMap = new Map(rings.pages.map((item) => [item.day, item]));
  const max = Math.max(
    1,
    ...rings.code.map((item) => item.count),
    ...rings.pages.map((item) => item.count),
  );
  const width = Math.max(720, days.length * 96 + 80);
  const activeWorks = new Set([
    ...(activeDay ? codeMap.get(activeDay)?.works ?? [] : []),
    ...(activeDay ? pageMap.get(activeDay)?.works ?? [] : []),
  ]);

  return (
    <section className="scene-panel change-demo" aria-label="变化演示">
      <header className="field-head">
        <p className="eyebrow">单独一幕</p>
        <h2>变化怎么长出来</h2>
        <p>不一次摊开所有日子。按播放，年轮一圈圈出现。这是演示层，盖着章；真实 `changes.json` 仍可能是空的。</p>
        <p className="stamp">{rings.stamp}</p>
      </header>
      <div className="change-controls">
        <button
          type="button"
          className="play-btn"
          onClick={() => {
            if (playing) {
              setPlaying(false);
              return;
            }
            if (cursor >= days.length - 1) setCursor(-1);
            onPlayed();
            setPlaying(true);
          }}
        >
          {playing ? "暂停" : cursor >= days.length - 1 ? "再播一次" : "播放变化"}
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setCursor(-1);
          }}
        >
          回到起点
        </button>
        <p>
          {activeDay ? `正落到 ${activeDay}` : "还没有落下任何一天"} · 已显现 {revealed.length} / {days.length} 天
        </p>
      </div>
      <div className="figure-scroll">
        <svg className="change-stage" viewBox={`0 0 ${width} 260`} role="img" aria-label="可播放的演示年轮">
          <line x1="48" y1="24" x2="48" y2="180" />
          <line x1="48" y1="180" x2={width - 20} y2="180" />
          <text x="56" y="22" fontSize={12}>
            事件条数 · 演示
          </text>
          {days.map((day, index) => {
            const shown = index <= cursor;
            const code = codeMap.get(day);
            const page = pageMap.get(day);
            const x = 70 + index * ((width - 100) / Math.max(days.length - 1, 1));
            const yCode = code ? 180 - (code.count / max) * 130 : 180;
            const yPage = page ? 180 - (page.count / max) * 130 : 180;
            return (
              <g key={day} className={`change-day ${shown ? "is-on" : ""} ${day === activeDay ? "is-now" : ""}`}>
                {code ? (
                  <rect
                    className="ring-code rise"
                    x={x - 14}
                    y={shown ? yCode : 180}
                    width={12}
                    height={shown ? 180 - yCode : 0}
                    onClick={() => code.works[0] && onSelect(code.works[0])}
                  />
                ) : null}
                {page ? (
                  <rect
                    className="ring-page rise"
                    x={x + 2}
                    y={shown ? yPage : 180}
                    width={12}
                    height={shown ? 180 - yPage : 0}
                    onClick={() => page.works[0] && onSelect(page.works[0])}
                  />
                ) : null}
                <text x={x} y={204} textAnchor="middle" fontSize={11}>
                  {day.slice(5)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="change-cast" aria-live="polite">
        <h3>{activeDay ? `${activeDay} 动到的员工` : "等待播放"}</h3>
        <div className="plate-row">
          {[...activeWorks].map((name) => {
            const repo = data.snapshot.repos.find((item) => item.name === name);
            if (!repo) return null;
            const label = plateLabel(repo, data.world.display_labels, data.world.display_label_basis).text;
            return (
              <button
                key={name}
                type="button"
                className={`plate pulse ${selected === name ? "is-selected" : ""}`}
                aria-pressed={selected === name}
                onClick={() => onSelect(name)}
              >
                <strong>{label}</strong>
                <small>{name}</small>
              </button>
            );
          })}
          {activeDay && activeWorks.size === 0 ? <p>这一天演示层没有挂上具体员工。</p> : null}
        </div>
      </div>
    </section>
  );
}
