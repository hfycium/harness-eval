const fs = require('fs');
const dir = '.tools/unpacked';

// --- Paid: drop trailing formatted-only rows 44-58, fix dimension/validation ---
let paid = fs.readFileSync(dir + '/xl/worksheets/sheet2.xml', 'utf8');
paid = paid.replace(/<dimension ref="A1:D58"\/>/, '<dimension ref="A1:D43"/>');
for (let r = 44; r <= 58; r++) {
  const re = new RegExp('<row r="' + r + '">[\\s\\S]*?<\\/row>');
  if (!re.test(paid)) throw new Error('Paid row not found: ' + r);
  paid = paid.replace(re, '');
}
paid = paid.replace('sqref="D1:D43"', 'sqref="D1:D43"'); // already correct
paid = paid.replace('<selection activeCell="F49" sqref="F49" />', '<selection activeCell="D43" sqref="D43" />');
fs.writeFileSync(dir + '/xl/worksheets/sheet2.xml', paid);

// --- NotPaid: drop trailing formatted-only rows 8-12, fix dimension/validation ---
let np = fs.readFileSync(dir + '/xl/worksheets/sheet3.xml', 'utf8');
np = np.replace(/<dimension ref="A1:D12"\/>/, '<dimension ref="A1:D7"/>');
for (let r = 8; r <= 12; r++) {
  const re = new RegExp('<row r="' + r + '">[\\s\\S]*?<\\/row>');
  if (!re.test(np)) throw new Error('NotPaid row not found: ' + r);
  np = np.replace(re, '');
}
np = np.replace('sqref="D1:D12"', 'sqref="D1:D7"');
fs.writeFileSync(dir + '/xl/worksheets/sheet3.xml', np);
console.log('modified');
