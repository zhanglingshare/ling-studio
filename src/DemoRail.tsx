import type { Seen, StudioHash } from "./types";

const steps = [
  {
    id: 1,
    minutes: "2 分钟",
    title: "四种气候，还是同一间屋子",
    action: "点开生活、作品、成长、情报。也可以按键盘 1 到 4。",
    see: "背景和气质变了，AI 员工还在。惠城或初一数学不会因为换气候而消失。",
    fail: "变成四个互不相关的后台，或一换气候员工就被清空。",
  },
  {
    id: 2,
    minutes: "3 分钟",
    title: "沿轨迹穿过三处气候",
    action: "点「做出来了，为什么还没长大」，再按「走到下一站」，直到第 3 站。",
    see: "同一位惠城员工，从作品到成长再到情报。成长那一站的生产落地是空白。",
    fail: "轨迹只是外链，或走到情报后变成一串新闻。",
  },
  {
    id: 3,
    minutes: "3 分钟",
    title: "读一份带来源的个案",
    action: "在情报气候看图、定义和局限，按下「局限和定义我核对过了」。",
    see: "三月是 17% 的实心点，九月是「多于 40%」而不是精确点。有原文链接、发布日、修订日和事件窗口。旁边的落地对照轴没有曲线。",
    fail: "写成「40% 的代码是 AI」，或把空的对照轴读成 0 次落地。",
  },
  {
    id: 4,
    minutes: "4 分钟",
    title: "读完惠城的进展诊断",
    action: "打开完整诊断，读到末尾，按下「我读到了不能回答的事」。",
    see: "员工在场，使用与生产落地是空白。作品页「钱去哪了」被标明不是岗位进度。宇泰不在落地表。三条可能各自写了要什么证据。",
    fail: "出现催款、客户跟进，或把兴趣伙伴算进岗位考核。",
  },
  {
    id: 5,
    minutes: "2 分钟",
    title: "分清沉默、空白和测到的零",
    action: "看作品气候的日期柱和变化曲线，打开「演示 · 若下一次扫描没有 SHA 变化」。",
    see: "日期柱有真实的 push 落点。变化曲线没有点。记录条数旁边的 0 写明是记录条数。状态板上的星标 0 写着「测到的」，生产落地是空框。演示段盖着「演示，不是本次事实」。",
    fail: "把没有变化画成成长 0，或把演示段当成已经发生的扫描。",
  },
  {
    id: 6,
    minutes: "1 分钟",
    title: "核对接入、伙伴和隔离",
    action: "打开右上角的「接入」，再回成长气候看板外的兴趣伙伴和宇泰。",
    see: "GitHub 公开读取已接入。模型 API 未接入，也不需要。宇泰内部是禁止接入。兴趣伙伴在考核板外。",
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
      return { demo: 1, view: "studio", doc: "none" };
    case 2:
      return {
        demo: 2,
        view: "studio",
        trail: "not-grown",
        stop: 0,
        climate: "works",
        work: "huicheng-simulator",
        doc: "none",
      };
    case 3:
      return { demo: 3, view: "studio", climate: "intel", work: null, doc: "none", trail: null, stop: 0 };
    case 4:
      return {
        demo: 4,
        view: "studio",
        climate: "growth",
        work: "huicheng-simulator",
        doc: "diagnosis",
        trail: "not-grown",
        stop: 1,
      };
    case 5:
      return { demo: 5, view: "studio", climate: "works", work: null, doc: "silence", trail: "silence", stop: 0 };
    case 6:
      return { demo: 6, view: "access" };
    default:
      return { demo: step };
  }
}
