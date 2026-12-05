/**
 * Mock of the Telegram Serverless `sdk` surface for offline tests.
 * Mimics `db.select(...).from(...).where(...).first()/limit()/offset()`,
 * `db.insert(rows).into(table).returning(...)`,
 * `db.update(patch).from(...).where(...)`, `db.delete().from(...).where(...).
 */

class EndpointError extends Error {
  constructor(message, opts = {}) {
    super(message);
    this.name = 'EndpointError';
    this.code = opts.code;
    this.type = 'ENDPOINT_ERROR';
    this.parameters = opts;
  }
}

const store = {};

function match(r, col, op, val) {
  const v = r[col];
  if (op === '=' || op === undefined) return v == val;
  if (op === '>=') return v >= val;
  if (op === 'like') return String(v || '').includes(String(val).replace(/%/g, ''));
  return true;
}

function rowBuilder() {
  let _table = null, _where = [], _order = null, _limit = null, _offset = 0;
  let _op = 'select', _rows = null, _patch = null;
  const q = {
    from(t) { _table = t; return q; },
    where(...a) { _where.push(a); return q; },
    orWhere(...a) { _where.push(['OR', a]); return q; },
    orderBy(c, d) { _order = [c, d]; return q; },
    limit(n) { _limit = n; return q; },
    offset(n) { _offset = n; return q; },
    returning(c) { return q; },
    into(t) { _table = t; return q; },
    async exec() {
      let data = store[_table] || [];
      if (_op === 'insert') {
        const arr = Array.isArray(_rows) ? _rows : [_rows];
        const out = [];
        for (const r of arr) {
          const row = { ...r, id: r.id ?? Date.now() + Math.random() };
          data.push(row);
          out.push(row);
        }
        store[_table] = data;
        return out;
      }
      for (const w of _where) {
        if (Array.isArray(w) && w[0] === 'OR') {
          data = data.filter(r => w[1].some(([col, op, val]) => match(r, col, op, val)));
        } else {
          const [col, op, val] = w;
          data = data.filter(r => match(r, col, op, val));
        }
      }
      if (_op === 'update') {
        const ids = new Set(data.map(d => d.id));
        store[_table] = store[_table].map(r => (ids.has(r.id) ? { ...r, ..._patch } : r));
        return data;
      }
      if (_op === 'delete') {
        const ids = new Set(data.map(d => d.id));
        store[_table] = (store[_table] || []).filter(r => !ids.has(r.id));
        return data;
      }
      // select
      if (_order) {
        const [c, dir] = _order;
        data.sort((a, b) => {
          const av = a[c], bv = b[c];
          if (av == null) return 1; if (bv == null) return -1;
          return dir === 'desc' ? (bv - av || String(bv).localeCompare(String(av))) : (av - bv || String(av).localeCompare(String(bv)));
        });
      }
      if (_offset) data = data.slice(_offset);
      if (_limit != null) data = data.slice(0, _limit);
      return data;
    },
    async first() { return (await q.exec())[0] || null; },
  };
  return q;
}

const db = {
  select(...cols) { const b = rowBuilder(); return b; },
  insert(rows) { const b = rowBuilder(); b._op = 'insert'; b._rows = rows; return b; },
  update(patch) { const b = rowBuilder(); b._op = 'update'; b._patch = patch; return b; },
  delete() { const b = rowBuilder(); b._op = 'delete'; return b; },
};

const api = {
  sendMessage: async () => ({ ok: true }),
  copyMessage: async () => ({ ok: true }),
  sendDocument: async () => ({ ok: true }),
  answerCallbackQuery: async () => ({ ok: true }),
  answerPreCheckoutQuery: async () => ({ ok: true }),
  getChat: async () => ({}),
  getChatMember: async () => ({ status: 'member' }),
  createInvoiceLink: async () => ({ link: 'https://t.me/invoice/mock' }),
};

async function mockFetch() { return new Response(JSON.stringify({ ok: true, data: {} })); }
class MockInputFile {}
class MockBotApiError extends Error {}
export { db, api, EndpointError, mockFetch as fetch, MockInputFile as InputFile, MockBotApiError as BotApiError };
