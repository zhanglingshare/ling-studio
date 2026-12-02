import type { Climate, DocId, StudioHash, StudioView } from "./types";

const climates = new Set<Climate>(["life", "works", "income", "intel"]);
const views = new Set<StudioView>(["studio", "sources", "access"]);
const docs = new Set<DocId>(["none", "diagnosis", "silence"]);

export const defaultHash: StudioHash = {
  climate: "works",
  work: null,
  trail: null,
  stop: 0,
  demo: null,
  view: "studio",
  doc: "none",
};

export function parseHash(raw = window.location.hash): StudioHash {
  const params = new URLSearchParams(raw.replace(/^#/, ""));
  const climate = params.get("c");
  const view = params.get("view");
  const doc = params.get("doc");
  const demo = Number(params.get("demo"));
  const stop = Number(params.get("stop"));
  return {
    climate: climates.has(climate as Climate) ? (climate as Climate) : "works",
    work: params.get("w") || null,
    trail: params.get("trail") || null,
    stop: Number.isFinite(stop) && stop >= 0 ? stop : 0,
    demo: Number.isInteger(demo) && demo >= 1 && demo <= 6 ? demo : null,
    view: views.has(view as StudioView) ? (view as StudioView) : "studio",
    doc: docs.has(doc as DocId) ? (doc as DocId) : "none",
  };
}

export function serializeHash(state: StudioHash): string {
  const params = new URLSearchParams();
  params.set("c", state.climate);
  if (state.work) params.set("w", state.work);
  if (state.trail) params.set("trail", state.trail);
  if (state.stop) params.set("stop", String(state.stop));
  if (state.demo) params.set("demo", String(state.demo));
  if (state.view !== "studio") params.set("view", state.view);
  if (state.doc !== "none") params.set("doc", state.doc);
  const query = params.toString();
  return query ? `#${query}` : "#c=works";
}
