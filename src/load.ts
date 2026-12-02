import type { StudioData } from "./types";

const files = [
  "github-snapshot.json",
  "changes.json",
  "scans.json",
  "world.json",
  "intel-case.json",
  "diagnosis.json",
  "access.json",
  "workshop.json",
  "github-activity.json",
] as const;

export async function loadStudio(): Promise<StudioData> {
  const base = import.meta.env.BASE_URL;
  const entries = await Promise.all(
    files.map(async (file) => {
      const response = await fetch(`${base}data/${file}`);
      if (!response.ok) throw new Error(`${file} 返回 ${response.status}`);
      return [file, await response.json()] as const;
    }),
  );
  const bag = Object.fromEntries(entries);
  return {
    snapshot: bag["github-snapshot.json"],
    changes: bag["changes.json"],
    scans: bag["scans.json"],
    world: bag["world.json"],
    activity: bag["github-activity.json"],
    intel: bag["intel-case.json"],
    diagnosis: bag["diagnosis.json"],
    access: bag["access.json"],
    workshop: bag["workshop.json"],
  };
}
