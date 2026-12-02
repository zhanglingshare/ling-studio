export type Climate = "life" | "works" | "growth" | "intel";
export type StudioView = "studio" | "sources" | "access";
export type DocId = "none" | "diagnosis" | "silence";
export type Scene = "roster" | "staff" | "change" | "workshop" | "growth" | "life" | "intel";
export type Grade = "A" | "B" | "C" | "D";

export interface StudioHash {
  climate: Climate;
  scene: Scene;
  work: string | null;
  trail: string | null;
  stop: number;
  demo: number | null;
  view: StudioView;
  doc: DocId;
}

export interface PageCheck {
  url: string;
  status: number | null;
  method: string | null;
  final_url: string;
  checked_at: string;
  error: string | null;
}

export interface Repo {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string | null;
  license_spdx: string | null;
  has_pages: boolean;
  visibility: string;
  size_kb: number;
  default_branch: string;
  archived: boolean;
  fork: boolean;
  topics: string[];
  branch_sha: string | null;
  branch_sha_state: string;
  pages_checked: PageCheck[];
}

export interface Snapshot {
  schema: string;
  owner: string;
  retrieved_at: string;
  auth: string;
  rate_limit_remaining: number | null;
  sources: { url: string; retrieved_at: string }[];
  field_notes: Record<string, string>;
  account: {
    login: string;
    html_url: string;
    name: string | null;
    company: string | null;
    blog: string | null;
    location: string | null;
    bio: string | null;
    twitter_username: string | null;
    public_repos: number;
    public_gists: number;
    followers: number;
    following: number;
    created_at: string;
    updated_at: string;
    hireable: boolean | null;
  };
  repos: Repo[];
}

export interface ChangeEvent {
  at: string;
  repo: string;
  kind: string;
  method: string;
  before: unknown;
  after: unknown;
  grade: Grade;
  note: string;
}

export interface Scan {
  id?: string;
  at: string;
  compared_to: string | null;
  kind: string;
  repos_seen: number;
  changes_recorded: number;
  unchanged?: string[];
  unchanged_count?: number;
  incomparable?: { repo: string; reason: string }[];
  note: string;
  auth?: string;
  sha_fetched?: number;
  sha_skipped?: number;
}

export interface TrailStop {
  climate: Climate;
  work: string | null;
  doc?: "diagnosis" | "silence";
  title: string;
  text: string;
}

export interface Trail {
  id: string;
  title: string;
  grade: Grade;
  summary: string;
  stops: TrailStop[];
}

export interface FamilyMember {
  id: string;
  slot: string;
  role: string;
}

export interface Family {
  id: string;
  title: string;
  axis: string;
  climate: Climate;
  note: string;
  members: FamilyMember[];
}

export interface World {
  schema: string;
  studio: string;
  subject_login: string;
  subject_name_source: {
    text: string;
    where: string;
    grade: Grade;
    note: string;
  };
  climates: { id: Climate; name: string; mission: string; question: string }[];
  families: Family[];
  life_frames: { id: string; title: string; works: string[]; caption: string }[];
  life_frame_source: {
    url: string;
    retrieved_at: string;
    quote: string;
    grade: Grade;
    note: string;
  };
  firewall: { id: string; reason: string }[];
  quarantine: { id: string; reason: string }[];
  reference: { id: string; reason: string }[];
  profile: { id: string; reason: string }[];
  ledger: string[];
  name_only_shelf: { id: string; reason: string }[];
  display_labels?: Record<string, string>;
  display_label_basis?: string;
  diagnosis_subject: string;
  ledger_note: string;
  phrase_watch: { phrase: string; grade: Grade; note: string };
  trails: Trail[];
}

export interface GithubActivity {
  schema: string;
  source: string;
  owner: string;
  retrieved_at: string;
  note: string;
  grade: Grade;
  push_events: {
    at: string;
    day: string;
    repo: string;
    full_repo: string;
    size: number;
    ref: string | null;
    head: string | null;
    commit_messages: string[];
    event_id: string;
  }[];
  push_by_day: { day: string; count: number; works: string[] }[];
  repo_pushed_at: {
    repo: string;
    pushed_at: string;
    updated_at: string;
    description: string;
  }[];
}

export interface IntelPoint {
  period: string;
  period_precision: string;
  comparator: "eq" | "gt";
  value: number;
  prose: string;
}

export interface IntelCase {
  schema: string;
  id: string;
  title: string;
  question: string;
  not_the_claim: string[];
  source: {
    title: string;
    publisher: string;
    authors: string;
    url: string;
    published: string;
    published_precision: string;
    updated: string;
    update_note: string;
    retrieved_at: string;
    retrieved_precision: string;
    event_window: {
      label: string;
      start: string;
      end: string;
      inclusive: boolean;
      section: string;
      prose: string;
    };
    grade: Grade;
    grade_note: string;
  };
  glossary: { term: string; prose: string; zh: string }[];
  primary: {
    id: string;
    name: string;
    grade: Grade;
    population: string;
    definition_en: string;
    definition_zh: string;
    unit: string;
    axis_max: number;
    points: IntelPoint[];
    do_not_interpolate: string;
    september_count: {
      text: string;
      comparator_note: string;
      prose: string;
      zh: string;
      grade: Grade;
    };
    limitations: string[];
  };
  comparisons: {
    id: string;
    name: string;
    grade: Grade;
    definition_zh?: string;
    term_warning?: string;
    population?: string;
    value_text?: string;
    causation?: string;
    rows?: { group?: string; period?: string; value_text: string }[];
    prose: string;
    limitations: string[];
  }[];
  other_figures_not_used_as_conclusion: { text: string; why_not_charted: string; grade: Grade }[];
  empty_axis: {
    title: string;
    unit: string;
    periods: string[];
    points: never[];
    grade: Grade;
    caption: string;
  };
  relation_to_ling: { grade: Grade; text: string; rejected: string };
  second_case: { state: string; caption: string };
}

export interface Diagnosis {
  schema: string;
  subject: string;
  title: string;
  question: string;
  readme: {
    url: string;
    raw_url: string;
    retrieved_at: string;
    retrieved_precision: string;
    grade: Grade;
    grade_note: string;
  };
  quotes: { id: string; text: string; grade: Grade; note?: string; where?: string }[];
  misread: { title: string; text: string; page_url: string; grade: Grade };
  sections: {
    id: string;
    title: string;
    slot?: "identity" | "gap" | "phrase" | "excluded";
    paragraphs: { grade: Grade; text: string }[];
  }[];
  possibilities: {
    id: string;
    title: string;
    grade: Grade;
    inference: string;
    evidence_needed: string;
  }[];
  would_change: string[];
  cannot_answer: string[];
}

export interface AccessDoc {
  schema: string;
  principle: string;
  items: {
    id: string;
    name: string;
    state: string;
    group: string;
    detail: string;
    if_model_down?: string;
  }[];
}

export interface WorkshopAgent {
  id: string;
  name: string;
  role: string;
  grade: Grade;
  note: string;
}

export interface WorkshopSession {
  id: string;
  stamp: string;
  at: string;
  agents: string[];
  work: string | null;
  title: string;
  landed: { kind: "code" | "pages" | "none"; summary: string };
  grade: Grade;
  note: string;
}

export interface WorkshopRingDay {
  day: string;
  count: number;
  works: string[];
}

export interface WorkshopDoc {
  schema: string;
  mode: "demo" | "live";
  stamp: string;
  principle: string;
  agents: WorkshopAgent[];
  sessions: WorkshopSession[];
  demo_rings: {
    stamp: string;
    code: WorkshopRingDay[];
    pages: WorkshopRingDay[];
  };
  usage_axis: {
    title: string;
    unit: string;
    points: never[];
    caption: string;
  };
}

export interface StudioData {
  snapshot: Snapshot;
  changes: { schema: string; note: string; events: ChangeEvent[] };
  scans: { schema: string; note: string; scans: Scan[] };
  world: World;
  activity: GithubActivity;
  intel: IntelCase;
  diagnosis: Diagnosis;
  access: AccessDoc;
  workshop: WorkshopDoc;
}

export interface Seen {
  climates: Climate[];
  trailDone: boolean;
  intelOpen: boolean;
  diagnosisEnd: boolean;
  silenceOpen: boolean;
  accessOpen: boolean;
  checks: number[];
}
