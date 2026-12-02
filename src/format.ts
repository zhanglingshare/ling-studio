import type { Grade, Repo } from "./types";

const beijing = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const beijingDay = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function formatBeijing(iso: string | null | undefined): string {
  if (!iso) return "没有时间";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${beijing.format(date)} 北京时间`;
}

export function shanghaiDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "时间无法解析";
  return beijingDay.format(date);
}

/** 名字或描述里写出了模拟、沙盘、风洞、预演、概念演示或合成。文本标记，不是生产判定。 */
export function countsAsModel(repo: Repo): boolean {
  return /模拟|沙盒|沙盘|风洞|预演|概念演示|合成|demo/i.test(
    `${repo.name}\n${repo.description ?? ""}`,
  );
}

export function plateLabel(
  repo: Repo,
  labels?: Record<string, string>,
  editorialBasis = "编辑短题，便于上墙。不是仓库字段。描述全文在事实栏。",
): { text: string; basis: string } {
  const custom = labels?.[repo.name];
  if (custom) return { text: custom, basis: editorialBasis };
  return shortLabel(repo);
}

export function shortLabel(repo: Repo): { text: string; basis: string } {
  const description = repo.description?.trim();
  if (!description) return { text: repo.name, basis: "描述为空，短标题改用仓库名" };
  const head = description.split(/[：:·｜|]/)[0]?.trim() ?? "";
  if (!head) return { text: repo.name, basis: "描述无法截短，改用仓库名" };
  if (head.length > 16) {
    return { text: `${head.slice(0, 16)}…`, basis: "从描述开头截断，全文在下方事实栏" };
  }
  return { text: head, basis: "取描述里第一个分隔符之前的文字" };
}

export function gradeName(grade: Grade): string {
  switch (grade) {
    case "A":
      return "一手";
    case "B":
      return "自述";
    case "C":
      return "推断";
    case "D":
      return "未知";
  }
}

export function findRepo(repos: Repo[], name: string | null): Repo | undefined {
  if (!name) return undefined;
  return repos.find((repo) => repo.name === name);
}
