import type { Seen, StudioHash } from "./types";

const steps = [
  {
    id: 1,
    minutes: "2 分钟",
    title: "四种气候，换场景",
    action: "点开生活、作品、成长、情报。也可以按键盘 1 到 4。",
    see: "每一幕只留一件主事。名册、缺口、空画框、情报图不会堆在同一屏。",
    fail: "变成四个互不相关的后台，或一屏同时塞满所有模块。",
  },
  {
    id: 2,
    minutes: "3 分钟",
    title: "沿轨迹穿过三处气候",
    action: "点「做出来了，为什么还没长大」，再按「走到下一站」，直到第 3 站。",
    see: "同一位惠城员工，从名册到缺口再到情报。生产落地是空白。",
    fail: "轨迹只是外链，或走到情报后变成一串新闻。",
  },
  {
    id: 3,
    minutes: "3 分钟",
    title: "读一份带来源的个案",
    action: "进入情报场景，看图、定义和局限，按下「局限和定义我核对过了」。",
    see: "三月是 17% 的实心点，九月是「多于 40%」。旁边的落地对照轴没有曲线。",
    fail: "写成「40% 的代码是 AI」，或把空轴读成 0 次落地。",
  },
  {
    id: 4,
    minutes: "4 分钟",
    title: "读完惠城的进展诊断",
    action: "在缺口或员工场景打开完整诊断，读到末尾，按下「我读到了不能回答的事」。",
    see: "员工在场，使用与生产落地是空白。作品页「钱去哪了」不是岗位进度。",
    fail: "出现催款，或把兴趣伙伴算进岗位考核。",
  },
  {
    id: 5,
    minutes: "2 分钟",
    title: "播放变化演示",
    action: "打开「变化」场景，按「播放变化」，看年轮一圈圈出现；需要时再打开真实变化轴的演示说明。",
    see: "日子按播放显现，不是一上来全画满。演示盖章。真实变化轴仍可不打点。",
    fail: "没有播放就假装已经看见变化，或把演示当成已发生的扫描。",
  },
  {
    id: 6,
    minutes: "1 分钟",
    title: "核对接入、伙伴和隔离",
    action: "打开右上角的「接入」，再回缺口场景看板外的兴趣伙伴和宇泰。",
    see: "GitHub 已接入。模型 API 未接入，也不需要。宇泰内部禁止接入。",
    fail: "页面里出现密钥，或宇泰被写成已连接的生产系统。",
  },
] as const;

export function armed(step: number, seen: Seen): boolean {
  switch (step) {
    case 1:
      return seen.climates.length >= 4;
    case 2:
      return seen.trailDone;
    case 3:
      return seen.intelOpen;
    case 4:
      return seen.diagnosisEnd;
    case 5:
      return seen.silenceOpen;
    case 6:
      return seen.accessOpen;
    default:
      return false;
  }
}

interface DemoRailProps {
  seen: Seen;
  state: StudioHash;
  onGoto: (step: number) => void;
  onCheck: (step: number) => void;
  onReset: () => void;
}

export function DemoRail({ seen, state, onGoto, onCheck, onReset }: DemoRailProps) {
  const done = seen.checks.length;
  return (
    <aside className="rail" id="demo" aria-label="演示测试">
      <p className="eyebrow">演示测试</p>
      <h2>六步，大约十五分钟</h2>
      <p className="rail-lead">按顺序走。看见之后再勾。勾选记在这台浏览器里。</p>
      <p className="rail-progress">
        已勾 {done} / 6
        {seen.climates.length < 4 ? ` · 气候 ${seen.climates.length}/4` : " · 四种气候都看过"}
      </p>
      <ol>
        {steps.map((step) => {
          const ready = armed(step.id, seen);
          const checked = seen.checks.includes(step.id);
          return (
            <li key={step.id} className={state.demo === step.id ? "is-current" : ""}>
              <button type="button" className="step-title" onClick={() => onGoto(step.id)}>
                <span>0{step.id}</span>
                {step.title}
                <small>{step.minutes}</small>
              </button>
              {state.demo === step.id ? (
                <div className="step-body">
                  <p>
                    <strong>做</strong> {step.action}
                  </p>
                  <p>
                    <strong>看见</strong> {step.see}
                  </p>
                  <p>
                    <strong>失败的样子</strong> {step.fail}
                  </p>
                  <button type="button" disabled={!ready || checked} onClick={() => onCheck(step.id)}>
                    {checked ? "这一步已勾" : ready ? "我看见了" : "先完成上面的动作"}
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      <button type="button" className="text-button" onClick={onReset}>
        重置演示记录
      </button>
      <p className="rail-more">向下滚动，进入工作室。</p>
    </aside>
  );
}

export function demoDestination(step: number): Partial<StudioHash> {
  switch (step) {
    case 1:
      return { demo: 1, view: "studio", doc: "none", scene: "roster", climate: "works" };
    case 2:
      return {
        demo: 2,
        view: "studio",
        trail: "not-grown",
        stop: 0,
        climate: "works",
        scene: "roster",
        work: "huicheng-simulator",
        doc: "none",
      };
    case 3:
      return {
        demo: 3,
        view: "studio",
        climate: "intel",
        scene: "intel",
        work: null,
        doc: "none",
        trail: null,
        stop: 0,
      };
    case 4:
      return {
        demo: 4,
        view: "studio",
        climate: "growth",
        scene: "growth",
        work: "huicheng-simulator",
        doc: "diagnosis",
        trail: "not-grown",
        stop: 1,
      };
    case 5:
      return {
        demo: 5,
        view: "studio",
        climate: "works",
        scene: "change",
        work: null,
        doc: "silence",
        trail: "silence",
        stop: 0,
      };
    case 6:
      return { demo: 6, view: "access" };
    default:
      return { demo: step };
  }
}
