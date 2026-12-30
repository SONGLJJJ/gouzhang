import assert from 'node:assert/strict';
import test from 'node:test';
import { asCSV, check, example } from '../app/ledger.ts';

test('内置示例按单号汇总分笔回款，保留只出现在一侧的单号', () => {
  const rows = check(example);
  assert.equal(rows.length, 9);
  const issues = rows.filter((row) => row.state !== '已匹配');
  assert.deepEqual(
    issues.map((r) => [r.id, r.state, r.due, r.got]),
    [
      ['SO-12059', '少收', 96000, 90000],
      ['SO-12060', '未回款', 12800, 0],
      ['SO-12066', '无对应订单', 0, 3500],
    ],
  );
  assert.equal(issues[0].diff, -6000);
});

test('金额按分计算，支持千分位、负数冲销和一分钱差额', () => {
  const rows = check([
    'A,0.30\nB,"1,234.56"\nC,999999999.99\nD,0',
    'A,0.10\nA,0.20\nB,1235\nB,-0.44\nC,999999999.98\nD,0.01',
  ]);
  assert.deepEqual(
    rows.map((r) => [r.state, r.diff]),
    [
      ['已匹配', 0],
      ['已匹配', 0],
      ['少收', -1],
      ['多收', 1],
    ],
  );
});

test('同号同额回款保留每一笔，即使合计相符也提示复核', () => {
  const [row] = check(['A,100', 'A,50\nA,50.00']);
  assert.equal(row.state, '同额待核');
  assert.deepEqual(row.b, [5000, 5000]);
  assert.equal(row.got, 10000);
});

test('重复订单优先提示，导出时不填应收金额和差额', () => {
  const rows = check(['A,10\nA,10', 'A,10\nA,10']);
  assert.equal(asCSV(rows).split('\r\n')[1], '"\'A",,20.00,,重复订单,2,2');
});

test('空表或仅有表头时，提示补全相应表格', () => {
  for (const blank of ['', ' \r\n', '订单号\t金额\r\n']) {
    assert.throws(() => check([blank, 'A,1']), /请填写订单表的单号和金额/);
    assert.throws(() => check(['A,1', blank]), /请填写回款表的单号和金额/);
  }
});

test('错误列数和非法金额提示原始表名及行号', () => {
  assert.throws(() => check(['A,1,2', 'A,1']), /订单表第 1 行需要两列/);
  for (const invalid of ['1.234', '1e6', '']) {
    assert.throws(() => check(['A,1', '单号,金额\n\nA,' + invalid]), /回款表第 3 行的金额格式错误/);
  }
});

test('每表最多一万条数据，表头不计入行数', () => {
  const data = '单号,金额\n' + Array.from({ length: 10000 }, (_, i) => i + ',1').join('\n');
  assert.equal(check([data, data]).length, 10000);
  assert.throws(() => check([data + '\nX,1', 'X,1']), /订单表超过一万行/);
  assert.throws(() => check(['X,1', data + '\nX,1']), /回款表超过一万行/);
});

test('Excel 两列粘贴后，全量和差异 CSV 均使用带 BOM 的表头及七列数据', () => {
  const rows = check([
    '\uFEFF订单号\t应收金额\r\nSO-12058\t398.00\r\nSO-12059\t960.00\r\nSO-12060\t128.00\r\n',
    '订单号\t回款金额\r\nSO-12058\t398.00\r\nSO-12059\t600.00\r\nSO-12059\t300.00\r\nSO-12066\t35.00\r\n',
  ]);
  const header = '\uFEFF单号（文本）,应收金额,已回款,回款减应收,核对结果,订单行数,回款笔数';
  const matched = '"\'SO-12058",398.00,398.00,0.00,已匹配,1,1';
  const issues = [
    '"\'SO-12059",960.00,900.00,-60.00,少收,1,2',
    '"\'SO-12060",128.00,,-128.00,未回款,1,0',
    '"\'SO-12066",,35.00,,无对应订单,0,1',
  ];
  assert.equal(asCSV(rows), [header, matched, ...issues].join('\r\n'));
  const differences = rows.filter((row) => row.state !== '已匹配');
  assert.equal(asCSV(differences), [header, ...issues].join('\r\n'));
});

test('单号按文本匹配，CSV 保留前导零和长数字，转义引号并添加文本前缀', () => {
  const data = '001,1\n1,1\n000111222333444555,1\n"A,""B",1\n=1+2,1';
  const rows = check([data, data]);
  assert.deepEqual(
    rows.map((r) => r.id),
    ['001', '1', '000111222333444555', 'A,"B', '=1+2'],
  );
  const lines = asCSV(rows).split('\r\n').slice(1);
  const ids = ['"\'001"', '"\'1"', '"\'000111222333444555"', '"\'A,""B"', '"\'=1+2"'];
  assert.deepEqual(
    lines,
    ids.map((id) => id + ',1.00,1.00,0.00,已匹配,1,1'),
  );
});
