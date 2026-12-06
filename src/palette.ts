import type { StudioData } from "./types";

export const familyColor: Record<string, string> = {
  "decision-simulators": "#1c3d5a",
  "math-versions": "#a33b2b",
  "enterprise-ai": "#5c4d78",
  "life-companions": "#8d5a32",
  "town-workshops": "#7a6a3f",
  workbench: "#3e5c4a",
};

export function familyMeta(data: StudioData, name: string) {
  for (const family of data.world.families) {
    const member = family.members.find((item) => item.id === name);
    if (member) return { family, member, color: familyColor[family.id] ?? "#1c1612" };
  }
  return null;
}
