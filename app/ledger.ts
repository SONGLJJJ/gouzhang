export const example = [
  '订单号\t应收金额\nSO-12058\t398.00\nSO-12059\t960.00\nSO-12060\t128.00\nSO-12061\t268.50\nSO-12062\t189.00\nSO-12063\t420.00\nSO-12064\t358.00\nSO-12065\t677.80',
  '订单号\t回款金额\nSO-12058\t398.00\nSO-12059\t600.00\nSO-12059\t300.00\nSO-12061\t268.50\nSO-12062\t189.00\nSO-12063\t420.00\nSO-12064\t358.00\nSO-12065\t677.80\nSO-12066\t35.00',
];
export const money = (v: number) =>
  (v / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function fields(line: string) {
  if (line.includes('\t')) return line.split('\t').map((s) => s.trim());
  const cols: string[] = [];
  let value = '',
    inside = false,
    closed = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inside) {
      if (ch !== '"') value += ch;
      else if (line[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        inside = false;
        closed = true;
      }
    } else if (ch === ',' || ch === '，') {
      cols.push(value.trim());
      value = '';
      closed = false;
    } else if (ch === '"' && !closed && !value.trim()) {
      inside = true;
      value = '';
    } else if (closed && ch.trim()) return [];
    else value += ch;
  }
  return inside ? [] : [...cols, value.trim()];
}
function parse(s: string, label: string) {
  const m = new Map<string, number[]>();
  const lines = s.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
  let nrows = 0,
    header = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const cols = fields(line);
    const id = cols[0],
      value = (cols[1] || '').replace(/^[¥￥]\s*/, '');
    const fail = (why: string) => Error(label + '第 ' + (i + 1) + ' 行' + why);
    if (cols.length !== 2 || !id || id.length > 90) throw fail('需要两列，分别为单号和金额。');
    if (
      !header &&
      !nrows &&
      /^(?:平台)?(?:订单号|订单编号|单号|交易号|编号|订单ID|order[ _-]?(?:no|id))$/i.test(id) &&
      /应收|实收|金额|回款|价格|amount|paid|总额/i.test(value)
    ) {
      header = true;
      continue;
    }
    if (++nrows > 10000) throw Error(label + '超过一万行，请分批处理。');
    if (!/^-?(?:\d{1,10}|\d{1,3}(?:,\d{3}){1,3})(?:\.\d{1,2})?$/.test(value))
      throw fail('的金额格式错误，请填最多两位小数的数字。');
    const n = Math.round(Number(value.replaceAll(',', '')) * 100);
    if (Math.abs(n) > 99999999999) throw fail('金额过大。');
    if (!m.has(id)) m.set(id, []);
    m.get(id)!.push(n);
  }
  if (!m.size) throw Error('请填写' + label + '的单号和金额。');
  return m;
}
function sum(list: number[]) {
  return list.reduce((x, y) => x + y, 0);
}
export function check(input: string[]) {
  const orders = parse(input[0], '订单表'),
    paid = parse(input[1], '回款表');
  const ids = Array.from(new Set([...orders.keys(), ...paid.keys()]));
  return ids.map((id) => {
    const a = orders.get(id) || [],
      b = paid.get(id) || [];
    const due = sum(a),
      got = sum(b),
      diff = got - due;
    const state =
      a.length > 1
        ? '重复订单'
        : !a.length
          ? '无对应订单'
          : !b.length
            ? '未回款'
            : new Set(b).size < b.length
              ? '同额待核'
              : diff > 0
                ? '多收'
                : diff < 0
                  ? '少收'
                  : '已匹配';
    return { id, due, got, diff, state, a, b };
  });
}
export function asCSV(rows: ReturnType<typeof check>) {
  const quote = (s: string) => '"' + s.replaceAll('"', '""') + '"';
  const body = rows
    .map((r) =>
      [
        quote("'" + r.id),
        r.a.length === 1 ? (r.due / 100).toFixed(2) : '',
        r.b.length ? (r.got / 100).toFixed(2) : '',
        r.a.length === 1 ? (r.diff / 100).toFixed(2) : '',
        r.state,
        r.a.length,
        r.b.length,
      ].join(','),
    )
    .join('\r\n');
  return '\uFEFF单号（文本）,应收金额,已回款,回款减应收,核对结果,订单行数,回款笔数\r\n' + body;
}
