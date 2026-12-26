// Synthetic ASP.NET-style site used only by tests. Not real PARIVESH data.
import http from "node:http";

export const ROWS = Array.from({ length: 23 }, (_, i) => ({
  no: `TEST/RJ/${String(i + 1).padStart(3, "0")}`,
  name: i % 3 === 0 ? `Test limestone mine ${i + 1}` : i % 3 === 1 ? `Test solar park ${i + 1}` : `Test road upgrade near Ranthambore ${i + 1}`,
  company: `Test Co ${i + 1}`,
  category: i % 3 === 0 ? "Mining of minerals" : i % 3 === 1 ? "Solar" : "Highway",
  district: ["Jaisalmer", "Alwar", "Sawai Madhopur"][i % 3],
  area: `${(i + 1) * 7}.5`,
  status: ["Under Process", "EC Granted", "Rejected"][i % 3],
  date: `${String((i % 27) + 1).padStart(2, "0")}/0${(i % 9) + 1}/2023`,
}));
const PAGE = 10;

function pager(current, pages) {
  const cells = [];
  for (let p = 1; p <= pages; p++) cells.push(p === current ? `<td><span>${p}</span></td>` : `<td><a href="javascript:__doPostBack('ctl00$gv','Page$${p}')">${p}</a></td>`);
  return `<tr><td colspan="6"><table><tr>${cells.join("")}</tr></table></td></tr>`;
}

function grid(pageNo, rows) {
  const slice = rows.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const pages = Math.ceil(rows.length / PAGE);
  const body = slice
    .map((r) => `<tr><td><a href="/detail.aspx?id=${r.no}">${r.no}</a></td><td>${r.name}</td><td>${r.company}</td><td>${r.category}</td><td>${r.district}</td><td>${r.area}</td><td>${r.status}</td><td>${r.date}</td></tr>`)
    .join("");
  return `<table id="gv"><tr><th>Proposal No</th><th>Project Name</th><th>Company</th><th>Category</th><th>District</th><th>Area (ha)</th><th>Status</th><th>Date of Submission</th></tr>${body}${pager(pageNo, pages)}</table>`;
}

const form = (inner) => `<html><body><form method="post" action="./page.aspx"><input type="hidden" name="__VIEWSTATE" value="vs"/><input type="hidden" name="__EVENTTARGET" value=""/><input type="hidden" name="__EVENTARGUMENT" value=""/>${inner}</form></body></html>`;
const selects = `<select name="ddlState"><option value="0">-- Select --</option><option value="27">Goa</option><option value="24">Rajasthan</option></select><select name="ddlYear"><option value="">-- Select --</option><option value="-1">All</option><option value="2024">2024</option></select><input type="submit" name="btnSearch" value="Search"/>`;

export function start({ flaky = false } = {}) {
  const state = { posts: [], gets: 0 };
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      res.setHeader("content-type", "text/html");
      res.setHeader("set-cookie", "ASP.NET_SessionId=abc; path=/");
      const url = new URL(req.url, "http://x");
      const needsSearch = !url.pathname.toLowerCase().includes("staterecord");
      if (req.method === "GET") {
        state.gets++;
        if (flaky && state.gets === 1) {
          res.statusCode = 503;
          res.end("busy");
          return;
        }
        res.end(form(needsSearch ? selects : grid(1, ROWS)));
        return;
      }
      const f = Object.fromEntries(new URLSearchParams(body));
      state.posts.push(f);
      if (needsSearch && !f.__EVENTTARGET && !(f.ddlState === "24" && f.ddlYear === "-1" && f.btnSearch)) {
        res.end(form(selects));
        return;
      }
      const m = (f.__EVENTARGUMENT || "").match(/^Page\$(\d+)$/);
      res.end(form((needsSearch ? "" : "") + grid(m ? +m[1] : 1, ROWS)));
    });
  });
  return new Promise((r) => server.listen(0, "127.0.0.1", () => r({ server, state, base: `http://127.0.0.1:${server.address().port}` })));
}
