// HTML helpers for ASP.NET WebForms pages (hidden state fields, grid tables, pagers).
import * as cheerio from "cheerio";

const text = ($el) => $el.text().replace(/\s+/g, " ").trim();

export function load(html) {
  return cheerio.load(html);
}

// Every named form control, with its current value. Used to post the form back.
export function readForm($) {
  const fields = {};
  $("input, select, textarea").each((_, el) => {
    const $el = $(el);
    const name = $el.attr("name");
    if (!name) return;
    const tag = el.tagName.toLowerCase();
    const type = ($el.attr("type") || "text").toLowerCase();
    if (["submit", "button", "image", "reset", "file"].includes(type)) return;
    if ((type === "checkbox" || type === "radio") && $el.attr("checked") === undefined) return;
    if (tag === "select") {
      const sel = $el.find("option[selected]").first();
      fields[name] = sel.length ? sel.attr("value") ?? text(sel) : $el.find("option").first().attr("value") ?? "";
    } else {
      fields[name] = $el.attr("value") ?? "";
    }
  });
  return fields;
}

export function formAction($, pageUrl) {
  const action = $("form").first().attr("action");
  return action ? new URL(action, pageUrl).toString() : pageUrl;
}

// Pick filter values by what the options say. Returns what was set, for the audit trail.
export function applyFilters($, fields, { state = "Rajasthan" } = {}) {
  const applied = [];
  $("select").each((_, el) => {
    const $el = $(el);
    const name = $el.attr("name");
    if (!name) return;
    const options = $el.find("option").toArray().map((o) => ({ value: $(o).attr("value") ?? text($(o)), label: text($(o)) }));
    const wantState = options.find((o) => o.label.toLowerCase() === state.toLowerCase());
    if (wantState) {
      fields[name] = wantState.value;
      applied.push({ field: name, label: wantState.label });
      return;
    }
    if (/year/i.test(name) || /year/i.test($el.attr("id") || "")) {
      const all = options.find((o) => /^(--\s*)?all(\s+years?)?(\s*--)?$/i.test(o.label)) || options.find((o) => /\ball\b/i.test(o.label));
      if (all) {
        fields[name] = all.value;
        applied.push({ field: name, label: all.label });
      }
    }
  });
  return applied;
}

// The control that runs the search, as a { name, value } pair to include in the post.
export function findSubmit($) {
  const btn = $("input[type=submit], input[type=button], button")
    .toArray()
    .map((el) => ({ name: $(el).attr("name"), value: $(el).attr("value") ?? text($(el)) }))
    .find((b) => b.name && /search|submit|show|view|go|find/i.test(b.value));
  return btn || null;
}

// All data tables on the page. A grid is a table with a header row and at least one body row.
export function findGrids($, pageUrl) {
  const grids = [];
  const hasHeaderRow = (t) => $(t).find("> tbody > tr, > tr").toArray().some((r) => $(r).find("> th").length >= 2);
  $("table").each((_, tbl) => {
    const $t = $(tbl);
    // Tables inside a data grid's cells hold one record's fields. They are not grids.
    if ($t.parents("table").toArray().some(hasHeaderRow)) return;
    // Skip layout tables that wrap other tables. A grid's own pager is a nested table, so ignore those.
    const wraps = !hasHeaderRow(tbl) && $t.find("table").toArray().some((n) => !$(n).closest("tr").find("a[href*='Page$']").length);
    if (wraps) return;
    const rows = $t.find("> tbody > tr, > tr").toArray();
    if (rows.length < 2) return;
    let headerIdx = rows.findIndex((r) => $(r).find("> th").length >= 2);
    if (headerIdx < 0) headerIdx = 0;
    const headers = $(rows[headerIdx]).find("> th, > td").toArray().map((c) => text($(c)));
    if (headers.length < 2 || headers.every((h) => !h)) return;
    const body = [];
    for (const r of rows.slice(headerIdx + 1)) {
      const $r = $(r);
      if (isPagerRow($, $r)) continue;
      const cells = $r.find("> td").toArray();
      if (cells.length < Math.max(2, headers.length - 1)) continue;
      const links = $r
        .find("a[href]")
        .toArray()
        .map((a) => $(a).attr("href"))
        .filter((h) => h && !h.startsWith("javascript:") && !h.startsWith("#"))
        .map((h) => new URL(h, pageUrl).toString());
      body.push({ ...readCells($, headers, cells), links });
    }
    if (body.length) grids.push({ headers, rows: body });
  });
  return grids.sort((a, b) => b.rows.length - a.rows.length);
}

// Columns such as "Proposal Details" hold a small "label : value" table. Turn each label into a column.
const LABEL_COLUMNS = /proposal details|location|important dates/i;
const DROP_COLUMNS = /^(s\.? ?no\.?)$|attached files|timeline/i;

function readCells($, headers, cells) {
  const nested = cells.some((c, i) => LABEL_COLUMNS.test(headers[i] ?? "") && $(c).find("table").length);
  if (!nested) return { cells: cells.map((c) => text($(c))) };
  const out = { headers: [], cells: [] };
  cells.forEach((c, i) => {
    const header = headers[i] ?? "";
    if (DROP_COLUMNS.test(header)) return;
    if (LABEL_COLUMNS.test(header) && $(c).find("table").length) {
      $(c)
        .find("tr")
        .each((_, tr) => {
          const tds = $(tr).children("td").toArray().map((td) => text($(td)));
          if (tds.length === 3 && tds[1] === ":") {
            out.headers.push(tds[0]);
            out.cells.push(tds[2]);
          }
        });
      return;
    }
    out.headers.push(header);
    out.cells.push(text($(c)));
  });
  return out;
}

// The count a result page claims, for checking that every row was read.
export function claimedTotal($) {
  const m = $("body").text().match(/(\d+)\s+Proposals? has been Found/i);
  return m ? Number(m[1]) : null;
}

// Dashboard counts that link to a proposal list. Zero counts are skipped.
export function listLinks($, pageUrl) {
  return $("a[href*='online_track_proposal']")
    .toArray()
    .map((a) => ({ url: new URL($(a).attr("href"), pageUrl).toString(), count: Number(text($(a))) }))
    .filter((l) => l.count > 0);
}

function isPagerRow($, $r) {
  return $r.find("a[href*='Page$']").length > 0 || $r.find("td[colspan] table").length > 0;
}

// Next page of a GridView pager: { target, argument } or null.
export function nextPageTarget($) {
  const links = [];
  let current = null;
  $("tr").each((_, tr) => {
    const $tr = $(tr);
    const anchors = $tr.find("a[href*='Page$']");
    // Only the pager's own row. An outer row would read serial numbers as the current page.
    if (!anchors.length || $tr.find("tr").find("a[href*='Page$']").length) return;
    const row = $tr.find("td table td, td").toArray();
    for (const cell of row) {
      const $c = $(cell);
      if ($c.find("td").length) continue;
      const label = text($c);
      if (/^\d+$/.test(label) && !$c.find("a").length) current = parseInt(label, 10);
    }
    anchors.each((__, a) => {
      const m = ($(a).attr("href") || "").match(/__doPostBack\('([^']+)','(Page\$[^']+)'\)/);
      if (m) links.push({ target: m[1], argument: m[2], label: text($(a)) });
    });
  });
  if (!links.length) return null;
  const pageNum = (l) => (/^Page\$(\d+)$/.test(l.argument) ? parseInt(l.argument.slice(5), 10) : null);
  if (current != null) {
    const exact = links.find((l) => pageNum(l) === current + 1);
    if (exact) return exact;
    const after = links.filter((l) => (pageNum(l) ?? 0) > current).sort((a, b) => pageNum(a) - pageNum(b))[0];
    if (after) return after;
  }
  const next = links.find((l) => l.argument === "Page$Next");
  return next || null;
}
