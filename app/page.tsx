import { useState, useRef } from 'react';
import {
  ClipboardList,
  ShieldCheck,
  ChevronDown,
  Download,
  CircleAlert,
  RotateCcw,
  Banknote,
  ArrowLeftRight,
  CircleCheck,
  Trash2,
  Copy,
  Upload,
} from 'lucide-react';
import { example, check, money, asCSV } from './ledger';

const count = 80;
type Rows = ReturnType<typeof check>;
function Receipt() {
  return (
    <svg className="receipt" viewBox="0 0 300 166" aria-hidden="true">
      <g stroke="#638a70" fill="none" opacity=".38">
        <path d="M8 121L90 39h171M35 144h200l59-59M70 157l76-76h125" strokeDasharray="4 5" />
        <circle cx="205" cy="89" r="65" />
      </g>
      <g transform="translate(63 31) rotate(-13 57 55)">
        <path
          d="M2 0h113v118l-11-7-11 7-11-7-11 7-11-7-11 7-11-7-11 7-11-7-14 7Z"
          fill="#b2ed9c"
          stroke="#304e39"
          strokeWidth="2"
        />
        <path d="M17 20h50m-50 13h32m-32 17h83m-83 15h45m-45 15h80" stroke="#38664b" strokeWidth="4" />
      </g>
      <g transform="translate(132 14) rotate(10 55 66)">
        <path
          d="M0 0h110v130l-11-7-11 7-11-7-11 7-11-7-11 7-11-7-11 7-11-7-11 7Z"
          fill="#fff"
          stroke="#233e31"
          strokeWidth="2.6"
        />
        <path d="M15 19h32m-32 9h47" stroke="#173d31" strokeWidth="4" />
        <path d="M14 46h81m-81 12h53m-53 13h81m-81 12h39" stroke="#bfd4c3" strokeWidth="3.4" />
        <path d="M14 104h66" stroke="#173d31" strokeDasharray="2 3" strokeWidth="11" />
      </g>
      <circle cx="235" cy="111" r="31" fill="#174e39" stroke="#fff" strokeWidth="4" />
      <path
        d="m221 111 10 10 18-21"
        stroke="#bef89e"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path d="M41 30v22M30 41h22m205-22v15m-8-8h16" stroke="#254735" strokeWidth="3" />
    </svg>
  );
}
export default function Home() {
  const [data, setData] = useState<string[]>(example),
    [rows, setRows] = useState<Rows>(() => check(example));
  const [err, setErr] = useState(''),
    [only, setOnly] = useState(false),
    [limit, setLimit] = useState(count);
  const file0 = useRef<HTMLInputElement>(null),
    file1 = useRef<HTMLInputElement>(null);
  const demo = data.every((v, i) => v === example[i]);
  const issues = rows.filter((r) => r.state !== '已匹配'),
    show = only ? issues : rows;
  function change(a: string[]) {
    setData(a);
    setRows([]);
    setOnly(false);
    setLimit(count);
    setErr('');
  }
  function run(a = data) {
    try {
      const list = check(a);
      setRows(list);
      setOnly(false);
      setLimit(count);
      setErr('');
      requestAnimationFrame(() =>
        document.getElementById('report')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      );
    } catch (e) {
      setRows([]);
      setErr((e as Error).message);
    }
  }
  function save() {
    const url = URL.createObjectURL(new Blob([asCSV(show)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = (demo ? '示例-' : '') + (only ? '差异清单' : '勾账核对结果') + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  async function load(f: File | undefined, i: number) {
    if (!f) return;
    if (!/\.(txt|csv|tsv)$/i.test(f.name) || f.size > 2000000) {
      setErr('请选择 2 MB 以内的 CSV、TSV 或 TXT 文件。Excel 文件请直接复制两列。');
      return;
    }
    try {
      const buf = await f.arrayBuffer();
      let s = '';
      try {
        s = new TextDecoder('utf-8', { fatal: true }).decode(buf);
      } catch {
        s = new TextDecoder('gb18030', { fatal: true }).decode(buf);
      }
      update(i, s);
    } catch {
      setErr('读取失败，请在 Excel 中复制单号和金额两列。');
    }
  }
  function update(i: number, s: string) {
    const a = demo ? ['', ''] : [...data];
    a[i] = s;
    change(a);
  }
  return (
    <>
      <header>
        <nav>
          <a className="brand" href="#top">
            <img src="./favicon.svg" alt="" width="37" height="37" />
            勾账
          </a>
          <div className="links">
            <a href="#desk">在线核对</a>
            <a href="#rules">使用说明</a>
            <a className="lab" href="./lab.html">
              对账实验
            </a>
          </div>
        </nav>
      </header>
      <main id="top">
        <section className="intro">
          <div>
            <div className="kicker">
              <ShieldCheck size={17} /> 本地计算，账单不上传
            </div>
            <h1>哪笔订单还没到账？</h1>
            <p>粘贴两张表，按单号汇总分笔回款，找出漏款、多收和重复订单。</p>
          </div>
          <Receipt />
        </section>
        <section className="panel" id="desk">
          <div className="bar">
            <h2>核对工作台 {demo && <span className="tag">示例数据</span>}</h2>
            <div className="actions">
              <button
                className="link"
                onClick={() => {
                  change(example);
                  setRows(check(example));
                }}
              >
                <RotateCcw />
                载入示例
              </button>
              <button className="link" onClick={() => change(['', ''])}>
                <Trash2 />
                清空
              </button>
            </div>
          </div>
          <div className="pair">
            {['订单应收', '实际回款'].map((label, i) => {
              const ref = i ? file1 : file0;
              return (
                <div className="box" key={i}>
                  <div className="bar">
                    <label htmlFor={'box' + i}>
                      {i ? <Banknote /> : <ClipboardList />}
                      {label}
                    </label>
                    <button className="link" onClick={() => ref.current?.click()}>
                      <Upload />
                      导入 CSV
                    </button>
                  </div>
                  <input
                    type="file"
                    hidden
                    accept=".csv,.tsv,.txt"
                    ref={ref}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void load(f, i);
                      e.target.value = '';
                    }}
                  />
                  <textarea
                    id={'box' + i}
                    aria-label={label}
                    autoComplete="off"
                    spellCheck={false}
                    value={data[i]}
                    onFocus={(e) => {
                      if (demo) e.target.select();
                    }}
                    onPaste={(e) => {
                      if (demo) {
                        e.preventDefault();
                        update(i, e.clipboardData.getData('text'));
                      }
                    }}
                    onChange={(e) => update(i, e.target.value)}
                    placeholder={
                      '从 Excel 复制两列粘贴到这里\n订单号\t' +
                      (i ? '回款金额' : '应收金额') +
                      '\nA001\t128.00'
                    }
                  />
                </div>
              );
            })}
          </div>
          {err && (
            <p className="error" role="alert">
              {err}
            </p>
          )}
          <div className="bottom">
            <span>
              <Copy />从 Excel 复制单号和金额两列，每表最多 10,000 行
            </span>
            <button className="solid" onClick={() => run()}>
              <ArrowLeftRight />
              开始核对
            </button>
          </div>
        </section>
        {rows.length > 0 && (
          <section id="report" className="panel">
            <div className="bar">
              <h2>核对结果{demo && <span className="tag">示例</span>}</h2>
              <button className="outline" onClick={save} disabled={!show.length}>
                <Download />
                {only ? '导出差异' : '导出全部'} CSV
              </button>
            </div>
            <div className="reportline" aria-live="polite">
              <div>
                <b>{rows.length}</b> 个单号
              </div>
              <div className="ok">
                <CircleCheck />
                {rows.length - issues.length} 笔匹配
              </div>
              <div className="warn">
                <CircleAlert />
                {issues.length} 笔待核
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={only}
                  onChange={(e) => {
                    setOnly(e.target.checked);
                    setLimit(count);
                  }}
                />
                只看差异
              </label>
            </div>
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    {['订单号', '应收（元）', '已回款（元）', '回款减应收', '核对结果'].map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {show.slice(0, limit).map((r) => (
                    <tr key={r.id}>
                      <td>
                        {r.id}
                        {r.a.length > 1 && <small>订单 {r.a.length} 行</small>}
                      </td>
                      <td>{r.a.length === 1 ? money(r.due) : '—'}</td>
                      <td>
                        {r.b.length > 1 && <small>{r.b.length} 笔</small>}
                        {r.b.length ? money(r.got) : '—'}
                      </td>
                      <td className={r.diff ? 'strong' : ''}>
                        {r.a.length !== 1 ? '—' : (r.diff > 0 ? '+' : '') + money(r.diff)}
                      </td>
                      <td>
                        <span className={'pill ' + (r.state === '已匹配' ? 'ok' : 'warn')}>
                          {r.state}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!show.length && <p className="ok">没有发现差异。</p>}
            {show.length > limit && (
              <button className="link more" onClick={() => setLimit(limit + count)}>
                显示更多（当前 {limit} / {show.length}）
              </button>
            )}
          </section>
        )}
        <section id="rules">
          <h2>使用说明</h2>
          {[
            [
              '数据需要什么格式？',
              '每张表至少一条记录，只放单号和人民币金额两列，支持从 Excel 粘贴、制表符或英文逗号分隔的纯文本。金额保留最多两位小数。单号按文本精确匹配，注意长数字和前导零。粘贴时请先清空示例，或直接覆盖示例中的一张表。',
            ],
            [
              '重复订单和多笔回款怎么算？',
              '同号回款会相加，同号同金额会标记为“同额待核”，请排除重复流水。重复订单不计算差额。跨店铺有同号时，先在两张表的单号前加上相同的店铺前缀。',
            ],
            [
              '表格会被保存吗？',
              '订单和回款仅在本页计算。刷新会重置内容，请先导出结果。导出的单号带英文单引号前缀，用于保护长单号和前导零。',
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <ChevronDown />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer>
        <a href="https://github.com/SONGLJJJ/gouzhang">贰玖 · GitHub</a>
        　/　核对结果供复查，请以原始账单为准。　<a href="./lab.html">试一试，账平了就一定对吗？</a>
      </footer>
    </>
  );
}
