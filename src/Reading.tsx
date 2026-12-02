import type { ReactNode } from "react";
import type { Repo, StudioData, StudioHash } from "./types";
import { countsAsModel, findRepo, formatBeijing, plateLabel } from "./format";
import { GapFlow } from "./figures";
import { Blank, GradeMark, Measured } from "./marks";
import { WorkshopNotes } from "./workshop";

interface ReadingProps {
  data: StudioData;
  state: StudioHash;
  onOpenDiagnosis: () => void;
  onDiagnosisEnd: () => void;
  onIntelChecked: () => void;
  onCloseDiagnosis: () => void;
}

export function Reading({
  data,
  state,
  onOpenDiagnosis,
  onDiagnosisEnd,
  onIntelChecked,
  onCloseDiagnosis,
}: ReadingProps) {
  if (state.view === "sources") return <Sources data={data} />;
  if (state.view === "access") return <AccessView data={data} />;
  if (state.doc === "diagnosis") {
    return (
      <article className="reading" aria-label="进展诊断">
        <DiagnosisView data={data} onEnd={onDiagnosisEnd} onClose={onCloseDiagnosis} />
      </article>
    );
  }
  const repo = findRepo(data.snapshot.repos, state.work);
  if (state.climate === "intel") {
    return (
      <article className="reading" aria-label="阅读席">
        {repo ? (
          <p className="source-line">
            轨迹还停在 {plateLabel(repo, data.world.display_labels, data.world.display_label_basis).text}。个案的定义和局限在下面，不换成这件作品的星标。
          </p>
        ) : null}
        <IntelReading data={data} onIntelChecked={onIntelChecked} />
      </article>
    );
  }
  return (
    <article className="reading" aria-label="阅读席">
      {repo ? (
        <WorkSheet data={data} repo={repo} onOpenDiagnosis={onOpenDiagnosis} />
      ) : (
        <ClimateEssay data={data} state={state} onIntelChecked={onIntelChecked} />
      )}
    </article>
  );
}

function ClimateEssay({
  data,
  state,
  onIntelChecked,
}: {
  data: StudioData;
  state: StudioHash;
  onIntelChecked: () => void;
}) {
  const climate = data.world.climates.find((item) => item.id === state.climate);
  const trail = data.world.trails.find((item) => item.id === state.trail);
  return (
    <>
      <p className="eyebrow">{climate?.mission}</p>
      <h2>{climate?.question}</h2>
      {trail ? (
        <section>
          <h3>
            <GradeMark grade={trail.grade} /> {trail.title}
          </h3>
          <p>{trail.summary}</p>
        </section>
      ) : (
        <p>
          先在左边点开一位 AI 员工，或点一条轨迹。轨迹会带着同一位员工穿过不同气候。兴趣伙伴走到成长气候时，会停在考核板外。
        </p>
      )}
      {state.climate === "intel" ? <IntelReading data={data} onIntelChecked={onIntelChecked} /> : null}
      {state.climate === "growth" ? (
        <section>
          <h3>怎么读状态板</h3>
          <p>
            星标列里的 0 来自 API，是测到的公开星标。使用与生产落地没有来源，所以是空格。空格不能加成「成长分为零」。本气候不谈钱。
          </p>
          <p>惠城是唯一展开的进展诊断。点那一行，再打开诊断。</p>
        </section>
      ) : null}
      {state.climate === "life" ? (
        <section>
          <h3>空框不是零次生活</h3>
          <p>{data.world.life_frame_source.note}</p>
        </section>
      ) : null}
      {state.climate === "works" ? (
        <section>
          <h3>两套时间，不要合成一个分数</h3>
          <p>
            上方的日期柱是各 AI 员工最近一次 push 的落点。下方的变化曲线只记录「和上一份快照相比变了没有」。第一次只有基线，所以曲线没有点。昨天有
            push，和「还没有变化点」可以同时为真。不要合成一个长大分数。
          </p>
        </section>
      ) : null}
    </>
  );
}

function IntelReading({ data, onIntelChecked }: { data: StudioData; onIntelChecked: () => void }) {
  const intel = data.intel;
  return (
    <section className="intel-reading" id="intel-limits">
      <h3>
        <GradeMark grade={intel.relation_to_ling.grade} /> 和张凌的作品
      </h3>
      <p>{intel.relation_to_ling.text}</p>
      <p className="warning">{intel.relation_to_ling.rejected}</p>
      <h3>定义</h3>
      <dl>
        {intel.glossary.map((item) => (
          <div key={item.term}>
            <dt>{item.term}</dt>
            <dd>
              {item.zh}
              <br />
              <span className="prose-en">{item.prose}</span>
            </dd>
          </div>
        ))}
      </dl>
      <h3>局限</h3>
      <ul>
        {intel.primary.limitations.map((item) => (
          <li key={item}>{item}</li>
        ))}
        {intel.comparisons.flatMap((item) => item.limitations.map((limit) => `${item.name}：${limit}`)).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <h3>同页有、此处不当成结论的数字</h3>
      <ul>
        {intel.other_figures_not_used_as_conclusion.map((item) => (
          <li key={item.text}>
            <GradeMark grade={item.grade} /> {item.text}
            <br />
            {item.why_not_charted}
          </li>
        ))}
      </ul>
      <p>
        <GradeMark grade={intel.source.grade} /> 发布 {intel.source.published}（精确到日），修订 {intel.source.updated}。事件窗口 {intel.source.event_window.start} 至 {intel.source.event_window.end}，含首尾。检索日 {intel.source.retrieved_at}。
      </p>
      <p>{intel.source.grade_note}</p>
      <p>
        <a href={intel.source.url}>{intel.source.title}</a>
      </p>
      <button type="button" onClick={onIntelChecked}>
        局限和定义我核对过了
      </button>
    </section>
  );
}

function WorkSheet({
  data,
  repo,
  onOpenDiagnosis,
}: {
  data: StudioData;
  repo: Repo;
  onOpenDiagnosis: () => void;
}) {
  const label = plateLabel(repo, data.world.display_labels, data.world.display_label_basis);
  const reason = reasonFor(data, repo.name);
  const phrase = data.world.phrase_watch.phrase;
  const matched = Boolean(repo.description?.includes(phrase));
  return (
    <>
      <p className="eyebrow">{label.basis}</p>
      <h2>{label.text}</h2>
      <p className="repo-id">{repo.name}</p>
      {reason ? (
        <p>
          <GradeMark grade={reason.grade} /> {reason.text}
        </p>
      ) : null}
      <p className="count-line">
        {countsAsModel(repo)
          ? "作者把它写成模型、沙盘、风洞或概念演示。这是一位独立长大的 AI 员工。它不因此变成生产系统。"
          : "这也是一位独立长大的 AI 员工。公开材料没有证明它是正在运行的生产系统，所以生产落地格空着。"}
      </p>
      <WorkshopNotes data={data} work={repo.name} />
      <dl className="facts">
        <Fact term="描述" note="API description 字段">
          {repo.description ?? <Blank>描述为空</Blank>}
        </Fact>
        <Fact term="可见性" note="API visibility">
          <Measured title="公开列表返回的 visibility">{repo.visibility}</Measured>
        </Fact>
        <Fact term="最近 push" note={data.snapshot.field_notes.pushed_at}>
          {formatBeijing(repo.pushed_at)}
        </Fact>
        <Fact term="创建" note="API created_at">
          {formatBeijing(repo.created_at)}
        </Fact>
        <Fact term="星标" note={data.snapshot.field_notes.stargazers_count}>
          <Measured title={data.snapshot.field_notes.stargazers_count}>{repo.stargazers_count}</Measured>
        </Fact>
        <Fact term="复刻" note="forks_count，不是读者">
          <Measured title="GitHub forks_count">{repo.forks_count}</Measured>
        </Fact>
        <Fact term="未关闭计数" note={data.snapshot.field_notes.open_issues_count}>
          <Measured title={data.snapshot.field_notes.open_issues_count}>{repo.open_issues_count}</Measured>
        </Fact>
        <Fact term="语言" note="GitHub 检测的主语言，空则是空">
          {repo.language ?? <Blank>空</Blank>}
        </Fact>
        <Fact term="许可" note="license.spdx_id">
          {repo.license_spdx ?? <Blank>空</Blank>}
        </Fact>
        <Fact term="分支 SHA" note={data.snapshot.field_notes.branch_sha}>
          {repo.branch_sha ? (
            <span className="sha">{repo.branch_sha.slice(0, 12)}</span>
          ) : (
            <Blank>{repo.branch_sha_state}</Blank>
          )}
        </Fact>
        <Fact term="Pages" note={data.snapshot.field_notes.has_pages}>
          {repo.has_pages ? "已开启" : "未开启"}
        </Fact>
        <Fact term="homepage 字段" note={data.snapshot.field_notes.homepage}>
          {repo.homepage ? <a href={repo.homepage}>{repo.homepage}</a> : <Blank>空</Blank>}
        </Fact>
      </dl>
      {repo.pages_checked.length ? (
        <section>
          <h3>抽样请求过的网页</h3>
          <ul>
            {repo.pages_checked.map((check) => (
              <li key={check.url}>
                <a href={check.url}>{check.url}</a> · HTTP {check.status ?? "无状态"} · {check.method} · {formatBeijing(check.checked_at)}
                {check.error ? ` · ${check.error}` : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p>
          <Blank>未检查网页</Blank> 这次扫描没有请求它的页面。不要把「未检查」写成打不开。
        </p>
      )}
      {matched ? (
        <p>
          <GradeMark grade="A" /> 描述含有「{phrase}」。这是字符串匹配，不是商业结论。
        </p>
      ) : null}
      {repo.name === "boluo-internal" ? (
        <p className="warning">
          描述写着私有研发，visibility 却是 {repo.visibility}。两句并列。公开仓库不能再被当成私有边界。
        </p>
      ) : null}
      <p>
        <a href={repo.html_url}>在 GitHub 打开仓库</a>
      </p>
      {repo.name === data.world.diagnosis_subject ? (
        <button type="button" onClick={onOpenDiagnosis}>
          打开完整进展诊断
        </button>
      ) : null}
    </>
  );
}

function Fact({ term, note, children }: { term: string; note: string; children: ReactNode }) {
  return (
    <div>
      <dt>
        {term}
        <small>{note}</small>
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

function reasonFor(data: StudioData, name: string): { grade: "A" | "C"; text: string } | null {
  const firewall = data.world.firewall.find((item) => item.id === name);
  if (firewall) return { grade: "C", text: firewall.reason };
  const quarantine = data.world.quarantine.find((item) => item.id === name);
  if (quarantine) return { grade: "A", text: quarantine.reason };
  const reference = data.world.reference.find((item) => item.id === name);
  if (reference) return { grade: "A", text: reference.reason };
  const profile = data.world.profile.find((item) => item.id === name);
  if (profile) return { grade: "A", text: profile.reason };
  const shelf = data.world.name_only_shelf.find((item) => item.id === name);
  if (shelf) return { grade: "A", text: shelf.reason };
  if (data.world.ledger.includes(name)) {
    return { grade: "C", text: "描述存在，所以放进状态板。生产落地格仍然空白。这不是认定它已在生产运行。" };
  }
  return null;
}

export function DiagnosisView({
  data,
  onEnd,
  onClose,
}: {
  data: StudioData;
  onEnd: () => void;
  onClose: () => void;
}) {
  const diagnosis = data.diagnosis;
  const repo = findRepo(data.snapshot.repos, diagnosis.subject);
  const phrase = data.world.phrase_watch.phrase;
  const matched = data.snapshot.repos.filter((item) => item.description?.includes(phrase));
  return (
    <div className="diagnosis" id="diagnosis">
      <p className="eyebrow">一份进展诊断</p>
      <button type="button" className="text-button" onClick={onClose}>
        回到这位员工的事实栏
      </button>
      <h2>{diagnosis.title}</h2>
      <p>{diagnosis.question}</p>
      <GapFlow
        pageStatus={repo?.pages_checked[0]?.status ? `HTTP ${repo.pages_checked[0].status}` : "未抽样"}
        hasDescription={Boolean(repo?.description)}
      />
      <p className="count-line">每位员工独立长大。这张板只标公开缺口，不把活的多少写成没干活，也不谈钱。</p>
      <aside className="misread">
        <h3>
          <GradeMark grade={diagnosis.misread.grade} /> {diagnosis.misread.title}
        </h3>
        <p>{diagnosis.misread.text}</p>
        <a href={diagnosis.misread.page_url}>{diagnosis.misread.page_url}</a>
      </aside>
      {diagnosis.sections.map((section) => (
        <section key={section.id}>
          <h3>{section.title}</h3>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph.text}>
              <GradeMark grade={paragraph.grade} /> {paragraph.text}
            </p>
          ))}
          {section.slot === "identity" && repo ? <IdentitySlot data={data} repo={repo} /> : null}
          {section.slot === "gap" ? <GapSlot /> : null}
          {section.slot === "phrase" ? (
            <ul>
              {matched.map((item) => (
                <li key={item.name}>
                  {plateLabel(item, data.world.display_labels, data.world.display_label_basis).text} · {item.name}
                </li>
              ))}
              {matched.length === 0 ? <li>这次快照里没有仓库含这句短语。</li> : null}
            </ul>
          ) : null}
          {section.slot === "excluded" ? <ExcludedSlot data={data} /> : null}
        </section>
      ))}
      <section>
        <h3>作者原文</h3>
        <p>
          <GradeMark grade={diagnosis.readme.grade} /> 检索日 {diagnosis.readme.retrieved_at}。{diagnosis.readme.grade_note}
        </p>
        {diagnosis.quotes.map((quote) => (
          <blockquote key={quote.id}>
            <p>{quote.text}</p>
            <footer>
              <GradeMark grade={quote.grade} /> {quote.where ?? "README"}
              {quote.note ? `。${quote.note}` : ""}
            </footer>
          </blockquote>
        ))}
        <p>
          <a href={diagnosis.readme.url}>README</a>
        </p>
      </section>
      <section>
        <h3>三条可能</h3>
        {diagnosis.possibilities.map((item) => (
          <article key={item.id} className="possibility">
            <h4>
              <GradeMark grade={item.grade} /> {item.title}
            </h4>
            <p>{item.inference}</p>
            <p>
              <strong>要把它变成事实，需要：</strong>
              {item.evidence_needed}
            </p>
          </article>
        ))}
      </section>
      <section>
        <h3>什么会改变这张诊断</h3>
        <ul>
          {diagnosis.would_change.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <section>
        <h3>不能回答的事</h3>
        <ul>
          {diagnosis.cannot_answer.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <button type="button" onClick={onEnd}>
          我读到了「不能回答的事」
        </button>
      </section>
    </div>
  );
}

function IdentitySlot({ data, repo }: { data: StudioData; repo: Repo }) {
  return (
    <dl className="facts">
      <Fact term="仓库" note="html_url">
        <a href={repo.html_url}>{repo.html_url}</a>
      </Fact>
      <Fact term="星标" note={data.snapshot.field_notes.stargazers_count}>
        <Measured title={data.snapshot.field_notes.stargazers_count}>{repo.stargazers_count}</Measured>
      </Fact>
      <Fact term="未关闭计数" note={data.snapshot.field_notes.open_issues_count}>
        <Measured title={data.snapshot.field_notes.open_issues_count}>{repo.open_issues_count}</Measured>
      </Fact>
      <Fact term="许可字段" note="license_spdx">
        {repo.license_spdx ?? <Blank>空</Blank>}
      </Fact>
      <Fact term="最近 push" note="pushed_at">
        {formatBeijing(repo.pushed_at)}
      </Fact>
      {repo.pages_checked.map((check) => (
        <Fact key={check.url} term="HTTP" note={formatBeijing(check.checked_at)}>
          {check.status ?? "无状态"} · <a href={check.url}>{check.url}</a>
        </Fact>
      ))}
    </dl>
  );
}

function GapSlot() {
  const cells = [
    { name: "员工在公开仓库里", state: "有", kind: "fact" as const },
    { name: "稳定使用", state: "空白", kind: "blank" as const },
    { name: "下一次明确职责", state: "空白", kind: "blank" as const },
    { name: "生产落地", state: "空白", kind: "blank" as const },
  ];
  return (
    <ol className="gap-chain">
      {cells.map((cell) => (
        <li key={cell.name} className={cell.kind}>
          <span>{cell.name}</span>
          {cell.kind === "blank" ? <Blank /> : <strong>{cell.state}</strong>}
        </li>
      ))}
    </ol>
  );
}

function ExcludedSlot({ data }: { data: StudioData }) {
  return (
    <ul>
      {data.world.firewall.map((item) => (
        <li key={item.id}>
          {item.id}：{item.reason}
        </li>
      ))}
      {data.world.quarantine.map((item) => (
        <li key={item.id}>
          {item.id}：{item.reason}
        </li>
      ))}
    </ul>
  );
}

export function Sources({ data }: { data: StudioData }) {
  const account = data.snapshot.account;
  return (
    <article className="reading document">
      <p className="eyebrow">来源</p>
      <h2>这间屋子用到的公开材料</h2>
      <p>
        名字「张凌」来自仓库描述「{data.world.subject_name_source.text}」。{data.world.subject_name_source.note} 账号 name 字段：
        {account.name ?? "空"}。bio：{account.bio ?? "空"}。followers{" "}
        <Measured title="GitHub followers。不是网页读者，不是客户。">{account.followers}</Measured>
        ，following {account.following}。公开仓库数 {account.public_repos}。账号创建于 {formatBeijing(account.created_at)}。
      </p>
      <h3>这次 GitHub 检索</h3>
      <ul>
        {data.snapshot.sources.map((source) => (
          <li key={source.url}>
            <a href={source.url}>{source.url}</a> · {formatBeijing(source.retrieved_at)} · {data.snapshot.auth}
            {data.snapshot.rate_limit_remaining !== null ? ` · 剩余额度 ${data.snapshot.rate_limit_remaining}` : ""}
          </li>
        ))}
      </ul>
      <h3>字段定义</h3>
      <dl>
        {Object.entries(data.snapshot.field_notes).map(([key, note]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{note}</dd>
          </div>
        ))}
      </dl>
      <h3>仓库</h3>
      <ul>
        {data.snapshot.repos.map((repo) => (
          <li key={repo.name}>
            <a href={repo.html_url}>{repo.name}</a>
            {repo.homepage ? (
              <>
                {" "}
                · <a href={repo.homepage}>homepage</a>
              </>
            ) : null}
          </li>
        ))}
      </ul>
      <h3>诊断与情报</h3>
      <ul>
        <li>
          <a href={data.diagnosis.readme.url}>惠城 README</a> · 检索日 {data.diagnosis.readme.retrieved_at}
        </li>
        <li>
          <a href={data.intel.source.url}>{data.intel.source.title}</a> · 发布 {data.intel.source.published} · 修订 {data.intel.source.updated} · 本工作室检索日 {data.intel.source.retrieved_at}
        </li>
        <li>
          <a href={data.world.life_frame_source.url}>现有凌哥工作台首页</a> · 生活空框用词的出处 · 检索日 {data.world.life_frame_source.retrieved_at}
        </li>
      </ul>
      <h3>等级</h3>
      <ul>
        <li>A 一手公开来源。数字能回到 URL。</li>
        <li>B 作者或厂商自述。</li>
        <li>C 本工作室的推断。</li>
        <li>D 未知或空白，没有数字。</li>
      </ul>
    </article>
  );
}

export function AccessView({ data }: { data: StudioData }) {
  const last = data.scans.scans[data.scans.scans.length - 1];
  return (
    <article className="reading document">
      <p className="eyebrow">数据接入</p>
      <h2>接了什么，故意不接什么</h2>
      <p>{data.access.principle}</p>
      <p className="stamp">{data.workshop.stamp}</p>
      <p>
        工坊名册现有 {data.workshop.agents.map((agent) => agent.name).join("、")}。演示会话{" "}
        {data.workshop.sessions.length} 条。用量点 {data.workshop.usage_axis.points.length} 个。
      </p>
      <p>
        最近一次扫描：{last ? `${formatBeijing(last.at)} · ${last.kind} · ${last.auth ?? data.snapshot.auth}` : "没有扫描记录"}
        {typeof last?.sha_fetched === "number" ? ` · 取到 SHA ${last.sha_fetched}，跳过 ${last.sha_skipped}` : ""}。
      </p>
      <ul className="access-list">
        {data.access.items.map((item) => (
          <li key={item.id} className={`access-${item.group}`}>
            <div>
              <strong>{item.name}</strong>
              <span className="access-state">{item.state}</span>
            </div>
            <p>{item.detail}</p>
            {item.if_model_down ? <p>{item.if_model_down}</p> : null}
          </li>
        ))}
      </ul>
    </article>
  );
}
