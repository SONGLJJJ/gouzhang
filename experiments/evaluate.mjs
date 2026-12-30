import { check } from '../app/ledger.ts';

// 每例依次为场景、订单、回款、是否存在真实差错。金额均为整数元。
// 标签来自 README 中预设的原始凭证情境，两种方法只能看到单号和金额。
const cases = [
  ['01 正常收款',   [['A', 100], ['B', 100]], [['A', 100], ['B', 100]], false],
  ['02 不等额分笔', [['A', 100]],             [['A', 60], ['A', 40]],   false],
  ['03 同额分期',   [['A', 100]],             [['A', 50], ['A', 50]],   false],
  ['04 分笔少收',   [['A', 960]],             [['A', 600], ['A', 300]], true],
  ['05 未回款',     [['A', 100], ['B', 200]], [['A', 100]],             true],
  ['06 多收',       [['A', 100]],             [['A', 110]],             true],
  ['07 差额抵消',   [['A', 100], ['B', 200]], [['A', 90], ['B', 210]],  true],
  ['08 错单号',     [['A', 100], ['B', 200]], [['A', 100], ['C', 200]], true],
  ['09 重复记账',   [['A', 100]],             [['A', 50], ['A', 50]],   true],
  ['10 归属错误',   [['A', 100], ['B', 100]], [['A', 100], ['B', 100]], true],
];

const sum = rows => rows.reduce((total, [, amount]) => total + amount, 0);
const tsv = rows => rows.map(row => row.join('\t')).join('\n');
const classify = (error, flagged) => {
  if (error) return flagged ? 'TP' : 'FN';
  return flagged ? 'FP' : 'TN';
};

const results = cases.map(([name, orders, payments, error]) => {
  const mismatch = sum(orders) !== sum(payments);
  const rows = check([tsv(orders), tsv(payments)]);
  const flagged = rows.some(row => row.state !== '已匹配');
  return {
    场景: name,
    实情: error ? '差错' : '正常',
    总额法: classify(error, mismatch),
    逐单法: classify(error, flagged),
    逐单结果: rows.map(r => r.id + ' ' + r.state).join('、'),
  };
});

console.table(results);
const totals = ['总额法', '逐单法'].map(method => {
  const counts = { TP: 0, FP: 0, TN: 0, FN: 0 };
  for (const result of results) counts[result[method]]++;
  return { 方法: method, ...counts };
});
console.table(totals);
