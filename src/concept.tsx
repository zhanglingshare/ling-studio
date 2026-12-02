import type { Climate, StudioData } from "./types";
import { countsAsModel, plateLabel } from "./format";

type Cluster = "firewall" | "ledger" | "shelf" | "quarantine" | "reference";

const centers: Record<Cluster, { x: number; y: number; r: number }> = {
  firewall: { x: 168, y: 200, r: 112 },
  ledger: { x: 670, y: 310, r: 205 },
  shelf: { x: 1080, y: 120, r: 64 },
  quarantine: { x: 1080, y: 530, r: 76 },
  reference: { x: 168, y: 540, r: 80 },
};

const fill: Record<Cluster, string> = {
  firewall: "#8e3b22",
  ledger: "#1d3e55",
  shelf: "#8a7358",
  quarantine: "#5c4d78",
  reference: "#3d5c4a",
};

interface ConceptMapProps {
  data: StudioData;
  climate: Climate;
  selected: string | null;
  trailId: string | null;
  onSelect: (name: string) => void;
  onClimate: (climate: Climate) => void;
}

export function ConceptMap(props: ConceptMapProps) {
  const positions = layout(props.data);
  const label = (name: string) => {
    const repo = props.data.snapshot.repos.find((item) => item.name === name);
    return repo ? plateLabel(repo, props.data.world.display_labels, props.data.world.display_label_basis).text : name;
  };
  const at = (name: string) => positions.get(name) ?? { x: 0, y: 0, cluster: "ledger" as Cluster };
  return (
    <figure className="figure graph-wrap">
      <figcaption>
        模型系统还是真实系统，凌哥干的活都算。虚线套环是名字或描述里写了模拟、沙盘、风洞、预演或概念演示的作品。图下方的空心是真实生产系统：没有公开材料证明某件作品已在生产里运行，就不填。空着不是没干活。圆一样大。星数不决定大小。变化在图下面的推送柱和空白变化轴。簇内不连线。
      </figcaption>
      <div className="figure-scroll">
        <svg className="state-graph" viewBox="0 0 1200 700" data-focus={props.climate} role="img" aria-label="公开作品的状态图">
          {(Object.keys(centers) as Cluster[]).map((cluster) => (
            <ClusterField key={cluster} cluster={cluster} onClimate={props.onClimate} />
          ))}
          <TrailPaths at={at} active={props.trailId} />
          <HollowMark x={900} y={640} title="收款" />
          <g className="real-empty">
            <ellipse cx={460} cy={650} rx={108} ry={32} />
            <text x={460} y={646} textAnchor="middle">
              真实生产系统
            </text>
            <text x={460} y={662} textAnchor="middle">
              没有材料 · 空着
            </text>
          </g>
          {[...positions.entries()].map(([name, point]) => {
            const repo = props.data.snapshot.repos.find((item) => item.name === name);
            return (
              <Node
                key={name}
                name={name}
                label={label(name)}
                x={point.x}
                y={point.y}
                cluster={point.cluster}
                originX={centers[point.cluster].x}
                originY={centers[point.cluster].y}
                model={repo ? countsAsModel(repo) : false}
                selected={props.selected === name}
                stars={repo?.stargazers_count ?? 0}
                onSelect={props.onSelect}
              />
            );
          })}
          <text x={900} y={678} textAnchor="middle" fontSize={11} fill="#7a5b40">
            空白，不是 0
          </text>
          <g className="intel-mark">
            <text x={560} y={28} textAnchor="middle" fontSize={13}>
              情报 · 多于 40%
            </text>
          </g>
        </svg>
      </div>
    </figure>
  );
}

function layout(data: StudioData): Map<string, { x: number; y: number; cluster: Cluster }> {
  const groups: Record<Cluster, string[]> = {
    firewall: data.world.firewall.map((item) => item.id),
    ledger: data.world.ledger,
    shelf: data.world.name_only_shelf.map((item) => item.id),
    quarantine: data.world.quarantine.map((item) => item.id),
    reference: [...data.world.reference.map((item) => item.id), ...data.world.profile.map((item) => item.id)],
  };
  const map = new Map<string, { x: number; y: number; cluster: Cluster }>();
  (Object.keys(groups) as Cluster[]).forEach((cluster) => {
    const ids = groups[cluster];
    const center = centers[cluster];
    ids.forEach((id, index) => {
      const angle = -Math.PI / 2 + (ids.length === 1 ? 0 : (index / ids.length) * Math.PI * 2);
      const radius = ids.length === 1 ? 0 : center.r * 0.78;
      map.set(id, {
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius,
        cluster,
      });
    });
  });
  return map;
}

function ClusterField({ cluster, onClimate }: { cluster: Cluster; onClimate: (climate: Climate) => void }) {
  const center = centers[cluster];
  const climate = clusterClimate(cluster);
  return (
    <g className={`cluster cluster-${cluster}`} onClick={() => onClimate(climate)}>
      <ellipse cx={center.x} cy={center.y} rx={center.r + 36} ry={center.r + 28} fill={fill[cluster]} opacity={0.08} />
      {cluster === "quarantine" ? (
        <ellipse cx={center.x} cy={center.y} rx={center.r + 28} ry={center.r + 22} fill="none" stroke="#5c4d78" strokeDasharray="5 4" />
      ) : null}
      <text x={center.x} y={center.y - center.r - 8} textAnchor="middle" fontSize={13} fill={fill[cluster]}>
        {clusterName(cluster)}
      </text>
    </g>
  );
}

function clusterClimate(cluster: Cluster): Climate {
  if (cluster === "firewall") return "life";
  if (cluster === "ledger" || cluster === "shelf" || cluster === "reference") return "works";
  return "income";
}

function clusterName(cluster: Cluster): string {
  if (cluster === "firewall") return "兴趣与亲子 · 算活，不入账";
  if (cluster === "ledger") return "模型系统 · 算他干的活";
  if (cluster === "shelf") return "只有名字 · 也算活";
  if (cluster === "quarantine") return "宇泰 · 算活，不是订单";
  return "工作台 · 算活";
}

function Node({
  name,
  label,
  x,
  y,
  cluster,
  originX,
  originY,
  model,
  selected,
  stars,
  onSelect,
}: {
  name: string;
  label: string;
  x: number;
  y: number;
  cluster: Cluster;
  originX: number;
  originY: number;
  model: boolean;
  selected: boolean;
  stars: number;
  onSelect: (name: string) => void;
}) {
  const r = selected ? 16 : 11;
  const dx = x - originX;
  const dy = y - originY;
  const len = Math.hypot(dx, dy);
  const ox = len === 0 ? 0 : (dx / len) * 26;
  const oy = len === 0 ? 24 : (dy / len) * 18;
  const anchor = ox < -6 ? "end" : ox > 6 ? "start" : "middle";
  return (
    <g className={`hit node node-${cluster}`} onClick={(event) => { event.stopPropagation(); onSelect(name); }}>
      <circle cx={x} cy={y} r={r} fill={selected ? "#8e2f2a" : fill[cluster]} />
      {model ? <circle className="model-ring" cx={x} cy={y} r={r + 7} /> : null}
      {stars > 0 ? (
        <text x={x + (ox < 0 ? 16 : -16)} y={y - 12} fontSize={10} textAnchor={ox < 0 ? "start" : "end"}>
          {stars} 星
        </text>
      ) : null}
      <text x={x + ox} y={y + oy} textAnchor={anchor} dominantBaseline="middle" fontSize={10}>
        {label}
      </text>
    </g>
  );
}

function HollowMark({ x, y, title }: { x: number; y: number; title: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={16} fill="#f7f1e6" stroke="#9a7b62" strokeDasharray="3 2" />
      <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fill="#7a5b40">
        空白
      </text>
      <text x={x} y={y - 24} textAnchor="middle" fontSize={11}>
        {title}
      </text>
    </g>
  );
}

function TrailPaths({
  at,
  active,
}: {
  at: (name: string) => { x: number; y: number };
  active: string | null;
}) {
  const huicheng = at("huicheng-simulator");
  const grade7 = at("grade7-math-visualized");
  const parent = at("parent-vent-observatory");
  const yutai = at("yutai-demo");
  const intel = { x: 560, y: 28 };
  const pay = { x: 900, y: 640 };
  const stop = { x: 390, y: 390 };
  return (
    <g className="trail-paths">
      <path
        d={`M ${huicheng.x} ${huicheng.y} L ${pay.x} ${pay.y} L ${intel.x} ${intel.y}`}
        fill="none"
        stroke="#8e2f2a"
        strokeWidth={active === "not-income" ? 2.6 : 1.2}
        strokeDasharray={active === "not-income" ? undefined : "6 4"}
      />
      <path
        d={`M ${grade7.x} ${grade7.y} L ${parent.x} ${parent.y} L ${stop.x} ${stop.y}`}
        fill="none"
        stroke="#8e3b22"
        strokeWidth={active === "never-monetize" ? 2.6 : 1}
        strokeDasharray="2 4"
      />
      <text x={stop.x} y={stop.y} textAnchor="middle" fontSize={16} fill="#8e2f2a">
        ×
      </text>
      <text x={stop.x} y={stop.y + 16} textAnchor="middle" fontSize={11} fill="#8e2f2a">
        不入账
      </text>
      <line
        x1={yutai.x - 16}
        y1={yutai.y}
        x2={yutai.x - 52}
        y2={yutai.y}
        stroke="#5c4d78"
        strokeWidth={active === "quarantine" ? 3 : 1.6}
      />
    </g>
  );
}
