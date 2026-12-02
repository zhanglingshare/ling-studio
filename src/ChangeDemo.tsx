import { useEffect, useMemo, useRef, useState } from "react";
import type { StudioData } from "./types";
import { plateLabel } from "./format";
import { familyColor, familyMeta } from "./palette";

interface ChangeDemoProps {
  data: StudioData;
  selected: string | null;
  onSelect: (name: string) => void;
  onPlayed: () => void;
}

export function ChangeDemo({ data, selected, onSelect, onPlayed }: ChangeDemoProps) {
  const activity = data.activity;
  const days = activity.push_by_day;
  const [cursor, setCursor] = useState(99);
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

  const familyOf = useMemo(() => {
    const map = new Map<string, string>();
    for (const family of data.world.families) {
      for (const member of family.members) map.set(member.id, family.title);
    }
    return map;
  }, [data.world.families]);

  const stacks = useMemo(
    () =>
      days.map((bucket) => {
        const counts = new Map<string, number>();
        for (const event of activity.push_events) {
          if (event.day !== bucket.day) continue;
          const id = familyMeta(data, event.repo)?.family.id ?? "other";
          counts.set(id, (counts.get(id) ?? 0) + 1);
        }
        return [...counts.entries()];
      }),
    [activity.push_events, data, days],
  );

  const activeDay = cursor < 0 ? null : days[cursor]?.day ?? null;
  const activeBucket = cursor < 0 ? null : days[cursor];
  const max = Math.max(1, ...days.map((item) => item.count));
  const dayEvents = activeDay
    ? activity.push_events.filter((item) => item.day === activeDay).slice(0, 6)
    : [];

  return (
    <section className="scene-panel change-demo" aria-label="GitHub 变化">
      <header className="field-head">
        <p className="eyebrow">GitHub 自己交代</p>
        <h2>公开推送怎么落下来</h2>
        <p>
          柱子来自 GitHub 公开 PushEvent，不是演示年轮。{activity.note} 检索于{" "}
          {activity.retrieved_at.replace("T", " ").replace("+00:00", " UTC")}。
        </p>
        <p className="stamp">来源 · {activity.source}</p>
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
            setCursor(-1);
            onPlayed();
            setPlaying(true);
          }}
        >
          {playing ? "暂停" : "播放变化"}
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
          {playing && activeDay
            ? `正落到 ${activeDay}`
            : playing
              ? "从第一天开始"
              : "窗口里的推送都在"}{" "}
          · {days.length} 天 · {activity.push_events.length} 条公开推送
        </p>
      </div>
      <div className="viz stem-chart" role="img" aria-label="GitHub 公开推送按日，按产品线分色">
        <div className="stems">
          {days.map((bucket, index) => {
            const shown = index <= cursor;
            const height = shown ? (bucket.count / max) * 168 : 0;
            return (
              <div key={bucket.day} className={`stem-col ${bucket.day === activeDay ? "is-now" : ""}`}>
                <strong>{shown ? bucket.count : ""}</strong>
                <button
                  type="button"
                  className="stem"
                  style={{ height }}
                  onClick={() => bucket.works[0] && onSelect(bucket.works[0])}
                  aria-label={`${bucket.day} ${bucket.count} 条推送`}
                >
                  {(stacks[index] ?? []).map(([id, count]) => (
                    <i
                      key={id}
                      style={{
                        flex: count,
                        background: familyColor[id] ?? "#6e6256",
                      }}
                    />
                  ))}
                </button>
                <span>{bucket.day.slice(5)}</span>
              </div>
            );
          })}
        </div>
        <ul className="stem-legend">
          {data.world.families.map((family) => (
            <li key={family.id}>
              <i style={{ background: familyColor[family.id] }} />
              {family.title}
            </li>
          ))}
        </ul>
      </div>
      <div className="change-cast" aria-live="polite">
        <h3>{activeDay ? `${activeDay} 动到的仓库` : "等待播放"}</h3>
        <div className="plate-row">
          {(activeBucket?.works ?? []).map((name) => {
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
                <small>
                  {familyOf.get(name) ?? "未分类"} · {name}
                </small>
              </button>
            );
          })}
        </div>
        {dayEvents.length ? (
          <ol className="push-log">
            {dayEvents.map((item) => (
              <li key={item.event_id}>
                <button type="button" className="text-button" onClick={() => onSelect(item.repo)}>
                  {item.at.slice(11, 19)} · {item.repo}
                </button>
                <span>
                  {familyOf.get(item.repo) ?? "未分类"} · {item.size} commit
                  {item.commit_messages[0] ? ` · ${item.commit_messages[0]}` : ""}
                </span>
              </li>
            ))}
          </ol>
        ) : null}
      </div>
      <aside className="pushed-aside">
        <h3>各仓最近 pushed_at</h3>
        <p>这是仓库字段，不是事件流。和上面的公开事件窗口可以不一致。</p>
        <ul>
          {activity.repo_pushed_at.slice(0, 8).map((item) => (
            <li key={item.repo}>
              <button type="button" className="text-button" onClick={() => onSelect(item.repo)}>
                {item.repo}
              </button>
              <span>
                {item.pushed_at.replace("T", " ").slice(0, 16)} UTC · {familyOf.get(item.repo) ?? "未分类"}
              </span>
            </li>
          ))}
        </ul>
      </aside>
    </section>
  );
}
