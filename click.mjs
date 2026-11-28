import { parsePages, comparePages, comparisonCsv } from './click-data.mjs';

const get = id => document.getElementById(id);
const integers = new Intl.NumberFormat('sv-SE');
const decimals = new Intl.NumberFormat('sv-SE', {maximumFractionDigits: 2});
const change = new Intl.NumberFormat('sv-SE', {signDisplay: 'exceptZero'});
const pageSize = 30;
const maxBytes = 5 * 1024 * 1024;
let rows = [];
let offset = 0;
let operation = 0;

const demoBefore = `Populäraste sidor;Klick;Exponeringar;CTR;Position
https://exempel.se/flyttstad/;124;1550;8%;4,3
https://exempel.se/kontorsstad/;80;2100;3,81%;5,2
https://exempel.se/hemstad/;45;1150;3,91%;7,2
https://exempel.se/storstada/;16;600;2,67%;9,1`;
const demoAfter = `Top pages,Clicks,Impressions,CTR,Position
https://exempel.se/flyttstad/,51,1530,3.33%,4.6
https://exempel.se/kontorsstad/,55,1375,4%,7.1
https://exempel.se/hemstad/,61,1420,4.3%,6.6
https://exempel.se/fonsterputs/,28,870,3.22%,8.2`;

function renderRows() {
  const end = Math.min(offset + pageSize, rows.length);
  const fragment = document.createDocumentFragment();
  for (const {url, previous, current, clickChange} of rows.slice(offset, end)) {
    const row = document.createElement('tr');
    const page = document.createElement('th');
    page.scope = 'row';
    page.textContent = url;
    row.append(page);
    const pair = (key, format) => [previous, current].map(entry => entry ? format(entry[key]) : '—').join(' → ');
    const values = [
      pair('clicks', n => integers.format(n)),
      clickChange === null ? 'Saknas i en period' : change.format(clickChange),
      pair('impressions', n => integers.format(n)),
      pair('ctr', n => `${decimals.format(n)} %`),
      pair('position', n => decimals.format(n)),
    ];
    for (const value of values) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    row.cells[2].classList.toggle('tool-loss', clickChange < 0);
    fragment.append(row);
  }
  get('click-rows').replaceChildren(fragment);
  get('click-pages').hidden = rows.length <= pageSize;
  get('row-range').textContent = `${offset + 1}–${end} av ${rows.length}`;
  get('previous-rows').disabled = offset === 0;
  get('next-rows').disabled = end === rows.length;
}

function showComparison(before, after, label) {
  const comparison = comparePages(before, after);
  rows = comparison.rows;
  offset = 0;
  const summary = comparison.matched ? [change.format(comparison.fewer), change.format(comparison.more)] : ['—', '—'];
  get('click-loss').textContent = summary[0];
  get('click-gain').textContent = summary[1];
  get('click-net').textContent = comparison.matched ? change.format(comparison.fewer + comparison.more) : '—';
  get('click-match').textContent = `${comparison.matched} av ${rows.length}`;
  get('click-results').hidden = false;
  get('click-status').textContent = comparison.matched ? label : `${label} Inga webbadresser matchar.`;
  renderRows();
}

async function readExport(id, label) {
  const file = get(id).files[0];
  if (!file) throw Error(`Välj en CSV-fil för ${label}.`);
  if (file.size > maxBytes) throw Error(`Välj en CSV-fil på högst 5 MB för ${label}.`);
  const content = await file.text();
  try {
    return parsePages(content);
  } catch (error) {
    throw Error(`${label}: ${error.message}`);
  }
}

get('click-inputs').addEventListener('submit', async event => {
  event.preventDefault();
  const current = ++operation;
  get('click-results').hidden = true;
  get('click-status').textContent = 'Läser de två CSV-filerna …';
  try {
    const [before, after] = await Promise.all([
      readExport('before', 'Tidigare period'), readExport('after', 'Senare period'),
    ]);
    if (current === operation) showComparison(before, after, 'Visar jämförelsen av dina filer.');
  } catch (error) {
    if (current === operation) get('click-status').textContent = error.message;
  }
});
get('try-demo').addEventListener('click', () => {
  operation++;
  showComparison(parsePages(demoBefore), parsePages(demoAfter), 'Visar exempeldata.');
});
get('previous-rows').addEventListener('click', () => { offset -= pageSize; renderRows(); });
get('next-rows').addEventListener('click', () => { offset += pageSize; renderRows(); });

get('download-click-report').addEventListener('click', () => {
  const file = new Blob(['\uFEFF', comparisonCsv(rows)], {type: 'text/csv;charset=utf-8'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'moreillon-klickjamforelse.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
});
