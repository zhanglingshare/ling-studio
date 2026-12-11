/* 价值尺：五句话是尺子。选定眼前的作品、场面或决定，点更接近的那一侧。没点就空着。 */
(() => {
  const RULERS = [
    {
      id: "1",
      text: "不替人思考，而是拓展人的思考边界。",
      ask: "这是在替人思考，还是在拓展思考边界？",
      left: "替人思考",
      right: "拓展思考边界",
    },
    {
      id: "2",
      text: "不替人判断，而是改善人的判断条件。",
      ask: "这是在替人下判断，还是在改善判断条件？",
      left: "替人下判断",
      right: "改善判断条件",
    },
    {
      id: "3",
      text: "不迎合人的认知，而是持续发现和矫正认知偏差。",
      ask: "这是在迎合人的认知，还是在发现和矫正认知偏差？",
      left: "迎合人的认知",
      right: "持续发现和矫正认知偏差",
    },
    {
      id: "4",
      text: "不依附任何AI，而是让所有AI为人的认知服务。",
      ask: "这是在依附任何AI，还是在让所有AI为人的认知服务？",
      left: "依附任何AI",
      right: "让所有AI为人的认知服务",
    },
    {
      id: "5",
      text: "不只是记录已经发生的世界，而是帮助人提前看见正在形成的世界。",
      ask: "这是在记录已经发生的世界，还是在帮助人提前看见正在形成的世界？",
      left: "记录已经发生的世界",
      right: "提前看见正在形成的世界",
    },
  ];

  const GROUPS = [
    ["now", "眼前正在看"],
    ["scene", "广场上的场面"],
    ["work", "公开记录"],
    ["decision", "协作里的决定"],
    ["candidate", "候选场面"],
    ["note", "写下的"],
  ];

  const STORE = "ling-studio-ruler-v1";

  function loadState() {
    const empty = { focus: "", custom: [], marks: {} };
    try {
      const raw = JSON.parse(localStorage.getItem(STORE) || "{}");
      const marks = {};
      if (raw.marks && typeof raw.marks === "object") {
        for (const [key, value] of Object.entries(raw.marks)) {
          if (value === "left" || value === "right") marks[key] = value;
        }
      }
      const custom = Array.isArray(raw.custom)
        ? raw.custom
            .filter((item) => item && typeof item.id === "string" && typeof item.title === "string" && item.title.trim())
            .slice(-12)
            .map((item) => ({
              id: item.id,
              kind: "决定",
              group: "note",
              title: item.title.trim().slice(0, 80),
              detail: "",
              status: "写下的，只存在这台浏览器",
            }))
        : [];
      return { focus: typeof raw.focus === "string" ? raw.focus : "", custom, marks };
    } catch {
      return empty;
    }
  }

const state = loadState();
let rulerPin = null;
let rulerHeld = null;
let factsReady = [...known.values()].some((event) => event && event.simulated === false && event.source === "github");

  function save() {
    try {
      localStorage.setItem(
        STORE,
        JSON.stringify({ focus: state.focus, custom: state.custom, marks: state.marks }),
      );
    } catch {
      /* 这台浏览器不让写本地记录时，这一次看法只留在当前页。 */
    }
  }

  function cut(text, max) {
    const value = String(text || "");
    return typeof t3cut === "function" ? t3cut(value, max) : value.length > max ? value.slice(0, max - 1) + "…" : value;
  }

function shortDate(value) {
  const match = String(value || "").match(/(\d{4})-(\d{2})-(\d{2})/);
  return match ? match[2] + "-" + match[3] : "";
}

function workSubject(event) {
  const project = map.get(event.project_id);
  return {
    id: "work:" + event.id,
    kind: "作品",
    group: "work",
    title: event.title || "未命名记录",
    detail: event.summary || "",
    status: [shortDate(event.occurred_at), project ? project.name : "", "公开记录，尚未独立复核"].filter(Boolean).join(" · "),
  };
}

  function decisionSubject(event) {
    const project = map.get(event.work_id);
    return {
      id: "decision:" + event.id,
      kind: "决定",
      group: "decision",
      title: event.title || "未命名决定",
      detail: event.summary || "",
      status: (project ? project.name + " · " : "") + "外部协作记录，未核验执行",
    };
  }

  function sceneSubject(scene) {
    const status = scene.status || "";
    const candidate = /候选|非真实/.test(status);
    return {
      id: "scene:" + (scene.title || scene.id || "scene"),
      kind: candidate ? "候选" : "场面",
      group: candidate ? "candidate" : "scene",
      title: scene.title || "未命名场面",
      detail: scene.line || "",
      status,
    };
  }

  function fromPlaza(scene) {
    if (scene.external && scene.external.simulated === false && scene.external.source === "github") {
      return workSubject(scene.external);
    }
    return sceneSubject(scene);
  }

  function projectSubject(project) {
    return {
      id: "project:" + project.id,
      kind: "作品",
      group: "now",
      title: project.name,
      detail: project.task || "",
      status: "在册项目。这条没有新的公开记录。",
    };
  }

  function catalog() {
    const items = [];
    const seen = new Set();
    const push = (item) => {
      if (!item || !item.id || seen.has(item.id)) return;
      seen.add(item.id);
      items.push(item);
    };

    if (rulerHeld) push({ ...rulerHeld, group: "now" });

    let scenes = [];
    try {
      scenes = plazaScenes32();
    } catch {
      scenes = [];
    }
    const current = plazaCurrent32 || scenes[0] || null;
    if (current && !rulerHeld) {
      const subject = fromPlaza(current);
      if (subject.group !== "candidate") subject.group = "now";
      push(subject);
    }
    for (const scene of scenes) {
      if (scene.external && scene.external.source === "github") continue;
      push(sceneSubject(scene));
    }

    const works = [...known.values()]
      .filter((event) => event && event.simulated === false && event.source === "github")
      .sort((a, b) => String(b.occurred_at).localeCompare(String(a.occurred_at)));
    for (const event of works) push(workSubject(event));

    const themeIds = new Set((plazaThemes32 || []).map((scene) => scene.id).filter(Boolean));
    for (const event of aiRecords19.values()) {
      if (!event || event.simulated !== false || themeIds.has(event.id)) continue;
      push(decisionSubject(event));
    }
    for (const note of state.custom) push(note);
    return items;
  }

  function liveSubject() {
    try {
      if (route14 === "plaza" && plazaCurrent32) return fromPlaza(plazaCurrent32);
      if (route14 === "ai") {
        const event = typeof aiCurrent19 === "function" ? aiCurrent19() : null;
        if (event && event.simulated === false) return decisionSubject(event);
        return null;
      }
      if (route14 === "room" || route14 === "profile") {
        const real = [...known.values()]
          .filter((event) => event && event.simulated === false && event.project_id === focus14)
          .sort((a, b) => String(b.occurred_at).localeCompare(String(a.occurred_at)));
        if (real[0]) return workSubject(real[0]);
        const project = map.get(focus14);
        if (project) return projectSubject(project);
      }
      if (route14 === "audit" && current?.e && current.e.simulated === false && current.e.source === "github") {
        return workSubject(current.e);
      }
    } catch {
      return null;
    }
    return null;
  }

  function currentSubject(items) {
    const list = items || catalog();
    return list.find((item) => item.id === state.focus) || null;
  }

  function markCount(id) {
    return RULERS.reduce((count, ruler) => count + (state.marks[id + "|" + ruler.id] ? 1 : 0), 0);
  }

function ensureFocus(items) {
  if (state.focus && items.some((item) => item.id === state.focus)) return;
  if (state.focus.startsWith("work:") && !factsReady) return;
  const next = items[0]?.id || "";
  if (state.focus === next) return;
  state.focus = next;
  save();
}

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function paintSubjects() {
    const host = $("vrSubjects");
    if (!host) return;
    const items = catalog();
    ensureFocus(items);
    host.replaceChildren();
    if (!items.length) {
      host.append(el("p", "vr-empty-list", "眼前没有可引用的记录。写下一条决定也能量。"));
      return;
    }
    for (const [group, label] of GROUPS) {
      const groupItems = items.filter((item) => item.group === group);
      if (!groupItems.length) continue;
      host.append(el("div", "vr-glabel", label));
      for (const item of groupItems) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "vr-sub";
        button.dataset.vrSubject = item.id;
        button.setAttribute("aria-pressed", item.id === state.focus ? "true" : "false");
        button.append(el("span", "vr-k", item.kind), el("b", "", item.title), el("small", "", cut(item.status, 36)));
        host.append(button);
      }
    }
  }

  function paintSelection() {
    if (!$("vrTitle")) return;
    const items = catalog();
    ensureFocus(items);
    const subject = currentSubject(items);
    $("vrTitle").textContent = subject ? subject.title : "选一件眼前的事";
    const detail = $("vrDetail");
    detail.textContent = subject && subject.detail ? subject.detail : "";
    detail.hidden = !detail.textContent;
    const status = $("vrStatus");
    status.textContent = subject ? subject.status : "点一件作品、场面或决定，再拿一句话去量。";
    const count = subject ? markCount(subject.id) : 0;
    $("vrBadge").textContent = !subject ? "还没选定" : count === 0 ? "还没量" : "已量 " + count + " 把";

    for (const ruler of RULERS) {
      const mark = subject ? state.marks[subject.id + "|" + ruler.id] : "";
      const card = document.querySelector('[data-vr-card="' + ruler.id + '"]');
      if (!card) continue;
      card.classList.toggle("is-marked", Boolean(mark));
      for (const side of ["left", "right"]) {
        const button = card.querySelector('[data-vr-side="' + side + '"]');
        if (!button) continue;
        button.disabled = !subject;
        button.setAttribute("aria-pressed", mark === side ? "true" : "false");
      }
      const clear = card.querySelector("[data-vr-clear]");
      if (clear) clear.hidden = !mark;
    }

    document.querySelectorAll("[data-vr-subject]").forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.vrSubject === state.focus ? "true" : "false");
    });
    paintLog(items);
  }

  function paintLog(items) {
    const host = $("vrLog");
    if (!host) return;
    host.replaceChildren(el("h3", "", "已经量过"));
    const marked = items.filter((item) => markCount(item.id) > 0);
    if (!marked.length) {
      host.append(el("p", "vr-empty", "还没有写下看法。"));
      return;
    }
    for (const item of marked) {
      const sides = RULERS.filter((ruler) => state.marks[item.id + "|" + ruler.id]).map((ruler) =>
        state.marks[item.id + "|" + ruler.id] === "left" ? ruler.left : ruler.right,
      );
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.vrJump = item.id;
      button.textContent = item.title + " · " + sides.join(" · ");
      host.append(button);
    }
  }

  function buildRulers() {
    const host = $("vrRulers");
    host.replaceChildren();
    for (const ruler of RULERS) {
      const card = el("article", "vr-card");
      card.dataset.vrCard = ruler.id;
      const ask = el("p", "vr-ask", ruler.ask);
      ask.id = "vr-ask-" + ruler.id;
      const poles = el("div", "vr-poles");
      poles.setAttribute("role", "group");
      poles.setAttribute("aria-labelledby", ask.id);
      for (const side of ["left", "right"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.vrPick = ruler.id;
        button.dataset.vrSide = side;
        button.textContent = ruler[side];
        poles.append(button);
      }
      const clear = document.createElement("button");
      clear.type = "button";
      clear.className = "vr-clear";
      clear.dataset.vrClear = ruler.id;
      clear.textContent = "收回这条看法";
      clear.hidden = true;
      card.append(el("p", "vr-sentence", ruler.text), ask, poles, clear);
      host.append(card);
    }
    const log = el("section", "vr-log");
    log.id = "vrLog";
    host.append(log);
  }

  function buildDrawer() {
    const dialog = el("dialog", "drawer21");
    dialog.id = "drawer21";
    dialog.setAttribute("aria-labelledby", "drawerTitle21");
    const head = el("div", "drawerHead21");
    const title = el("b", "", "前往研究空间");
    title.id = "drawerTitle21";
    const close = document.createElement("button");
    close.type = "button";
    close.dataset.close22 = "";
    close.setAttribute("aria-label", "关闭抽屉");
    close.textContent = "×";
    head.append(title, close);
    const body = el("div", "drawerBody21");
    body.id = "drawerBody21";
    const nav = el("div");
    nav.id = "navDrawer22";
    const list = el("div", "navList22");
    for (const [id, name, sub] of t3spaces) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.t3space = id;
      button.append(el("b", "", name), el("small", "", sub));
      list.append(button);
    }
    const self = document.createElement("button");
    self.type = "button";
    self.dataset.action14 = "go";
    self.dataset.value14 = "ruler";
    self.setAttribute("aria-current", "true");
    self.append(el("b", "", "价值尺"), el("small", "", "拿五句话量眼前的事"));
    list.append(self);
    nav.append(list);
    const record = el("div");
    record.id = "recordDrawer22";
    record.hidden = true;
    body.append(nav, record);
    dialog.append(head, body);
    return dialog;
  }

function renderRuler() {
  if (typeof v31stop === "function") v31stop();
  if (typeof v31button === "function") v31button();
    const open = $("drawer21");
    if (open?.open) open.close();
    if (rulerPin) {
      rulerHeld = rulerPin;
      state.focus = rulerPin.id;
      rulerPin = null;
      save();
    }

    const nav = $("nav14");
    nav.replaceChildren();
    const back = document.createElement("button");
    back.type = "button";
    back.dataset.action14 = "go";
    back.dataset.value14 = "home";
    back.textContent = "‹ 全城";
    const crumb = el("span", "crumb21", "价值尺");
    const more = document.createElement("button");
    more.type = "button";
    more.className = "more21";
    more.dataset.open22 = "nav";
    more.setAttribute("aria-label", "选择研究空间");
    more.textContent = "去哪里 ▾";
    nav.append(back, crumb, more);

    const stage = el("div", "t3stage vr-stage");
    stage.id = "vrStage";
    const top = el("div", "t3top vr-top");
    const copy = el("div");
    copy.append(el("div", "t3eyebrow", "价值尺"));
    const title = el("h2", "");
    title.id = "vrTitle";
    const detail = el("p", "vr-detail");
    detail.id = "vrDetail";
    const status = el("p", "vr-status");
    status.id = "vrStatus";
    const live = el("p", "vr-live");
    live.id = "vrLive";
    live.setAttribute("aria-live", "polite");
    copy.append(title, detail, status, live);
    const badge = el("div", "t3badge");
    badge.id = "vrBadge";
    top.append(copy, badge);

    const bench = el("div", "vr-bench");
    const subjects = el("div", "vr-subjects");
    const scroll = el("div", "vr-scroll");
    scroll.id = "vrSubjects";
    scroll.setAttribute("aria-label", "要量的事");
    const form = document.createElement("form");
    form.className = "vr-note";
    const input = document.createElement("input");
    input.name = "note";
    input.maxLength = 80;
    input.required = true;
    input.placeholder = "写下一条正要做的决定";
    input.setAttribute("aria-label", "写下一条正要做的决定");
    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "primary";
    submit.textContent = "拿来量";
    form.append(input, submit);
    subjects.append(scroll, form);
    const rulers = el("div", "vr-rulers");
    rulers.id = "vrRulers";
    rulers.setAttribute("aria-label", "五条价值");
    bench.append(subjects, rulers);
    stage.append(top, bench);

    const foot = el("div", "stageFoot21");
    foot.append(el("span", "", "点一句，再点更接近的那一侧。没选就空着。"));

    const stageHost = $("stage14");
    stageHost.replaceChildren(stage, foot, buildDrawer());
    buildRulers();
    paintSubjects();
    paintSelection();
    syncHeader();
  }

  function syncHeader() {
    const button = $("rulerBtn");
    if (!button) return;
    const on = route14 === "ruler";
    button.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function closeDrawer() {
    const dialog = $("drawer21");
    if (dialog?.open) dialog.close();
  }

  function injectRulerEntries() {
    const list = document.querySelector("#navDrawer22 .navList22");
    if (list && !list.querySelector('[data-value14="ruler"]')) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.action14 = "go";
      button.dataset.value14 = "ruler";
      button.append(el("b", "", "价值尺"), el("small", "", "拿五句话量眼前的事"));
      list.append(button);
    }
    const foot = document.querySelector("#stage14 .stageFoot21");
    if (foot && route14 !== "ruler" && !foot.querySelector("[data-ruler-take]")) {
      const live = liveSubject();
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.rulerTake = "1";
      button.textContent = live ? "用价值尺量这条" : "打开价值尺";
      if (live) button.title = live.title;
      foot.append(button);
    }
    syncHeader();
  }

  if (!tabs14.some((tab) => tab[0] === "ruler")) tabs14.push(["ruler", "价值尺"]);
  titles14.ruler = ["06 / RULER", "价值尺", "拿五句话量眼前的作品、场面或决定。"];

  const previousGo = go14;
go14 = function (page, dept) {
  if (page === "ruler") {
    closeDrawer();
    route14 = "ruler";
    if (location.hash !== "#ruler") location.hash = "ruler";
    render14();
    return;
  }
  return previousGo(page, dept);
};

  const previousRender = render14;
  render14 = function () {
    closeDrawer();
    if (route14 === "ruler") {
      renderRuler();
      return;
    }
    previousRender();
    injectRulerEntries();
  };

  const previousGet = v31get;
  v31get = function () {
    if (route14 === "ruler") return null;
    return previousGet();
  };

const previousImport = importFeed;
importFeed = function (feed) {
  const count = previousImport(feed);
  if ([...known.values()].some((event) => event && event.simulated === false && event.source === "github")) {
    factsReady = true;
  }
  if (route14 === "ruler") render14();
  return count;
};

  const voice = $("voice");
  const entry = document.createElement("button");
  entry.id = "rulerBtn";
  entry.className = "deskLink";
  entry.type = "button";
  entry.title = "用五句话量眼前的作品、场面或决定";
  entry.textContent = "价值尺";
  entry.setAttribute("aria-pressed", "false");
  entry.addEventListener("click", () => go14("ruler"));
  voice.before(entry);

  document.addEventListener("click", (event) => {
    const subjectButton = event.target.closest("[data-vr-subject]");
    if (subjectButton) {
      state.focus = subjectButton.dataset.vrSubject;
      save();
      paintSelection();
      announce("");
      return;
    }
    const pick = event.target.closest("[data-vr-pick]");
    if (pick) {
      const subject = currentSubject();
      if (!subject || pick.disabled) return;
      const ruler = RULERS.find((item) => item.id === pick.dataset.vrPick);
      const key = subject.id + "|" + ruler.id;
      if (state.marks[key] === pick.dataset.vrSide) delete state.marks[key];
      else state.marks[key] = pick.dataset.vrSide;
      save();
      paintSelection();
      announce(state.marks[key] ? "记下：" + ruler[state.marks[key]] : "收回了这条看法");
      return;
    }
    const clear = event.target.closest("[data-vr-clear]");
    if (clear) {
      const subject = currentSubject();
      if (!subject) return;
      delete state.marks[subject.id + "|" + clear.dataset.vrClear];
      save();
      paintSelection();
      announce("收回了这条看法");
      return;
    }
    const jump = event.target.closest("[data-vr-jump]");
    if (jump) {
      state.focus = jump.dataset.vrJump;
      save();
      paintSelection();
      document.querySelector('[data-vr-subject="' + CSS.escape(state.focus) + '"]')?.scrollIntoView({
        block: "nearest",
        inline: "nearest",
      });
      return;
    }
    const take = event.target.closest("[data-ruler-take]");
    if (take) {
      const live = liveSubject();
      if (live) rulerPin = live;
      go14("ruler");
    }
  });

  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.classList.contains("vr-note")) return;
    event.preventDefault();
    const input = form.querySelector("input");
    const title = input.value.trim();
    if (!title) return;
    const note = {
      id: "note:" + Date.now().toString(36),
      kind: "决定",
      group: "note",
      title: title.slice(0, 80),
      detail: "",
      status: "写下的，只存在这台浏览器",
    };
    state.custom.push(note);
    state.focus = note.id;
    input.value = "";
    save();
    paintSubjects();
    paintSelection();
    announce("拿来量：" + note.title);
  });

  function announce(text) {
    const live = $("vrLive");
    if (live) live.textContent = text;
  }

  window.__town.ruler = function () {
    return {
      route: route14,
      focus: state.focus,
      sentences: RULERS.map((ruler) => ruler.text),
      ask: RULERS.map((ruler) => ruler.ask),
      marks: { ...state.marks },
      subjects: catalog().map((item) => ({ id: item.id, kind: item.kind, title: item.title, group: item.group })),
    };
  };

  const hashPage = location.hash.replace(/^#/, "").split("/")[0];
  if (hashPage === "ruler") {
    route14 = "ruler";
    render14();
  } else {
    injectRulerEntries();
  }
})();
