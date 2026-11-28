const headers = {
  page: ['top pages', 'pages', 'page', 'url', 'populäraste sidor', 'populäraste sidorna', 'bästa sidorna', 'sidor med flest klick', 'sidor', 'sida'],
  clicks: ['clicks', 'klick'],
  impressions: ['impressions', 'exponeringar', 'visningar'],
  ctr: ['ctr', 'klickfrekvens'],
  position: ['position', 'average position', 'genomsnittlig position'],
};

function splitRows(csv, separator) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  let closed = false;

  function pushCell() {
    row.push(cell);
    cell = '';
    closed = false;
  }

  function pushRow() {
    pushCell();
    if (row.some(value => value.trim())) rows.push(row);
    row = [];
  }

  for (let i = 0; i < csv.length; i++) {
    const char = csv[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (csv[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (char === separator) {
      pushCell();
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && csv[i + 1] === '\n') i++;
      pushRow();
    } else if (char === '"' && !cell && !closed) {
      quoted = true;
    } else {
      if (closed || char === '"') throw Error('CSV-filen innehåller en felaktigt citerad cell.');
      cell += char;
    }
  }
  if (quoted) throw Error('CSV-filen innehåller en oavslutad citerad cell.');
  pushRow();
  return rows;
}

function metric(cell, field, line) {
  const text = cell.trim().replace(/[\s\u00a0\u202f]/g, '');
  if (field === 'ctr' && !text.endsWith('%')) {
    throw Error(`Rad ${line} har en CTR utan procenttecken.`);
  }
  const normalized = text.replace(/%$/, '').replace(',', '.');
  if (!/^\d+(?:\.\d+)?$/.test(normalized)) throw Error(`Rad ${line} har ett ogiltigt tal.`);
  const value = Number(normalized);
  if (!Number.isFinite(value) ||
      (['clicks', 'impressions'].includes(field) && !Number.isSafeInteger(value)) ||
      (field === 'ctr' && value > 100)) {
    throw Error(`Rad ${line} har ett tal utanför tillåtet intervall.`);
  }
  return value;
}

export function parsePages(input) {
  const csv = input.replace(/^\uFEFF/, '');
  const firstLine = csv.trimStart().split(/\r?\n|\r/, 1)[0];
  const separator = [',', ';', '\t'].find(candidate => firstLine.includes(candidate)) ?? ',';
  const [header = [], ...rows] = splitRows(csv, separator);
  const labels = header.map(value => value.trim().toLowerCase());
  const columns = Object.entries(headers).map(([name, aliases]) => [name, labels.findIndex(label => aliases.includes(label))]);
  if (columns.some(([, index]) => index === -1)) {
    throw Error('Välj sidfilen från Search Console med URL, klick, exponeringar, CTR och position.');
  }
  if (rows.length === 0) throw Error('CSV-filen saknar sidrader.');

  const pages = new Map();
  rows.forEach((row, index) => {
    const line = index + 2;
    if (row.length !== header.length) throw Error(`Rad ${line} har fel antal kolumner.`);
    const page = {};
    for (const [name, column] of columns) {
      page[name] = name === 'page' ? row[column].trim() : metric(row[column], name, line);
    }
    if (!URL.canParse(page.page) || !/^https?:\/\//i.test(page.page)) {
      throw Error(`Rad ${line} saknar en fullständig webbadress.`);
    }
    if (pages.has(page.page)) throw Error(`Rad ${line} upprepar en webbadress.`);
    pages.set(page.page, page);
  });
  return pages;
}

export function comparePages(before, after) {
  const rows = [...new Set([...before.keys(), ...after.keys()])].map(url => {
    const previous = before.get(url);
    const current = after.get(url);
    const clickChange = previous && current ? current.clicks - previous.clicks : null;
    return { url, previous, current, clickChange };
  });
  const comparable = rows.filter(row => row.clickChange !== null);
  return {
    rows: rows.sort((a, b) => (a.clickChange ?? Infinity) - (b.clickChange ?? Infinity) || a.url.localeCompare(b.url)),
    fewer: comparable.reduce((total, row) => total + Math.min(0, row.clickChange), 0),
    more: comparable.reduce((total, row) => total + Math.max(0, row.clickChange), 0),
    matched: comparable.length,
  };
}

export function comparisonCsv(rows) {
  const fields = ['clicks', 'impressions', 'ctr', 'position'];
  const header = ['URL', 'Radstatus', 'Klickskillnad', 'Klick före', 'Klick efter',
    'Exponeringar före', 'Exponeringar efter', 'CTR före (%)', 'CTR efter (%)',
    'Position före', 'Position efter'];
  const lines = rows.map(({ url, previous, current, clickChange }) => [
    url, previous && current ? 'Båda perioderna' : previous ? 'Bara tidigare period' : 'Bara senare period',
    clickChange, ...fields.flatMap(key => [previous?.[key], current?.[key]]),
  ]);
  const escape = value => '"' + String(value ?? '').replace(/"/g, '""') + '"';
  return [header, ...lines].map(values => values.map(escape).join(',')).join('\r\n');
}
