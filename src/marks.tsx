import type { Grade } from "./types";
import { gradeName } from "./format";

export function GradeMark({ grade }: { grade: Grade }) {
  return (
    <abbr className={`grade grade-${grade}`} title={gradeTitle(grade)}>
      {grade} {gradeName(grade)}
    </abbr>
  );
}

function gradeTitle(grade: Grade): string {
  switch (grade) {
    case "A":
      return "一手公开来源。旁边应有 URL、时间和定义。";
    case "B":
      return "作者或厂商自己写的话。能核对原文，没有第三方证实。";
    case "C":
      return "本工作室的推断。用来发现可能，不是事实。";
    case "D":
      return "未知或空白。这里没有数字。";
  }
}

export function Blank({ children = "空白" }: { children?: string }) {
  return (
    <span className="blank" title="没有来源。不是 0。">
      {children}
    </span>
  );
}

export function Measured({
  children,
  title,
  compact = false,
}: {
  children: string | number;
  title: string;
  compact?: boolean;
}) {
  const zero = children === 0 || children === "0";
  return (
    <span className={zero ? "measured measured-zero" : "measured"} title={title}>
      {children}
      {zero && !compact ? <small> 测到的</small> : null}
    </span>
  );
}
