"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const SCRIPTS = [
  { key: "Full", file: "Nico-Flow-Full.js" },
  { key: "Standard", file: "Nico-Flow-Standard.js" },
  { key: "Lite", file: "Nico-Flow-Lite.js" }
];
const TIMEOUT_MS = 15000;
const MAX_RETRIES = 2;
const CONCURRENCY = 6;
const JSON_OUT = process.argv.includes("--json");
const STRICT = process.argv.includes("--strict");

function loadScriptOutputs() {
  const ruleSets = new Map(); // url -> { url, names: Set, versions: Set, meta: [] }
  const icons = new Map(); // url -> { url, groups: Set, versions: Set }
  const dummy = {
    "proxy-providers": {
      Demo: { type: "http", url: "https://example.com/demo.yaml" }
    }
  };
  for (const spec of SCRIPTS) {
    const code = fs.readFileSync(path.join(ROOT, spec.file), "utf8");
    const ctx = vm.createContext({});
    vm.runInContext(code, ctx, { filename: spec.file });
    const out = ctx.main(JSON.parse(JSON.stringify(dummy)));
    for (const [name, rp] of Object.entries(out["rule-providers"] || {})) {
      if (!ruleSets.has(rp.url)) {
        ruleSets.set(rp.url, { url: rp.url, names: new Set(), versions: new Set(), behavior: rp.behavior, format: rp.format });
      }
      const entry = ruleSets.get(rp.url);
      entry.names.add(name);
      entry.versions.add(spec.key);
    }
    for (const g of out["proxy-groups"] || []) {
      if (!g.icon) continue;
      if (!icons.has(g.icon)) {
        icons.set(g.icon, { url: g.icon, groups: new Set(), versions: new Set() });
      }
      const entry = icons.get(g.icon);
      entry.groups.add(g.name);
      entry.versions.add(spec.key);
    }
  }
  return {
    ruleSets: Array.from(ruleSets.values()),
    icons: Array.from(icons.values())
  };
}

function unquoteYamlScalar(raw) {
  let s = raw.trim();
  if ((s.startsWith("'") && s.endsWith("'")) || (s.startsWith('"') && s.endsWith('"'))) {
    const q = s[0];
    s = s.slice(1, -1);
    if (q === "'") s = s.replace(/''/g, "'");
    else s = s.replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    return s;
  }
  // strip unquoted trailing inline comment
  const hashIdx = s.search(/\s+#/);
  if (hashIdx >= 0) s = s.slice(0, hashIdx).trim();
  return s;
}

function parseClassicalYamlPayload(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  let inPayload = false;
  let payloadSeen = false;
  let baseIndent = -1;
  const items = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const indent = line.search(/\S/);
    if (!inPayload) {
      const m = line.match(/^(\s*)payload\s*:\s*(.*)$/);
      if (m) {
        payloadSeen = true;
        inPayload = true;
        baseIndent = m[1].length;
        const rest = m[2].trim();
        if (rest && rest !== "[]") {
          if (rest.startsWith("[") && rest.endsWith("]")) {
            const inner = rest.slice(1, -1).trim();
            if (inner) {
              for (const part of inner.split(",")) {
                const v = unquoteYamlScalar(part);
                if (v) items.push(v);
              }
            }
          }
        }
      }
      continue;
    }
    if (indent <= baseIndent && !trimmed.startsWith("-")) {
      inPayload = false;
      continue;
    }
    if (trimmed.startsWith("- ")) {
      items.push(unquoteYamlScalar(trimmed.slice(2)));
    } else if (trimmed === "-") {
      items.push("");
    }
  }
  return { payloadSeen, items };
}

function looksLikeHtml(buf, contentType) {
  const ct = (contentType || "").toLowerCase();
  if (ct.includes("text/html")) return true;
  const head = buf.subarray(0, 512).toString("utf8").trimStart().toLowerCase();
  return head.startsWith("<!doctype html") || head.startsWith("<html") || head.includes("<head>") || head.includes("<body>");
}

function isValidImageBuffer(buf, contentType, url) {
  const ct = (contentType || "").toLowerCase();
  if (buf.length < 16) return { ok: false, reason: "响应体过小" };
  if (looksLikeHtml(buf, ct)) return { ok: false, reason: "返回了 HTML 页面" };
  // Magic bytes: PNG, JPEG, GIF, WebP, ICO, or SVG text
  const isPng = buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isJpg = buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isGif = buf.length >= 4 && buf.subarray(0, 4).toString("ascii") === "GIF8";
  const isWebp = buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
  const textHead = buf.subarray(0, 1024).toString("utf8").replace(/^\uFEFF/, "").trimStart().toLowerCase();
  const isSvg = textHead.startsWith("<svg") || (textHead.startsWith("<?xml") && buf.toString("utf8").toLowerCase().includes("<svg"));
  if (isPng || isJpg || isGif || isWebp || isSvg) return { ok: true, kind: isSvg ? "svg" : (isPng ? "png" : (isJpg ? "jpg" : (isGif ? "gif" : "webp"))) };
  if (ct.startsWith("image/")) return { ok: true, kind: ct };
  if (/\.svg(\?|$)/i.test(url) && buf.toString("utf8").toLowerCase().includes("<svg")) return { ok: true, kind: "svg" };
  return { ok: false, reason: `未识别的图片格式 (content-type: ${ct || "none"})` };
}

const VALID_RULE_TYPES = new Set([
  "DOMAIN", "DOMAIN-SUFFIX", "DOMAIN-KEYWORD", "DOMAIN-REGEX", "DOMAIN-WILDCARD",
  "IP-CIDR", "IP-CIDR6", "IP-SUFFIX", "IP-ASN", "SRC-IP-CIDR", "SRC-IP-ASN",
  "SRC-PORT", "DST-PORT", "IN-PORT", "PROCESS-NAME", "PROCESS-PATH", "NETWORK",
  "DSCP", "GEOIP", "GEOSITE", "RULE-SET", "AND", "OR", "NOT", "SUB-RULE", "UID"
]);

function extractDomain(rule) {
  const parts = rule.split(",");
  if (parts.length < 2) return null;
  const type = parts[0].trim().toUpperCase();
  const val = parts[1].trim().toLowerCase().replace(/^\.+/, "");
  if (type === "DOMAIN" || type === "DOMAIN-SUFFIX") return { type, domain: val };
  return null;
}

async function fetchWithRetry(url) {
  let lastErr = null;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { "user-agent": "NicoFlow-ResourceCheck/2.0.5" }
      });
      const arrayBuf = await res.arrayBuffer();
      clearTimeout(timer);
      if (res.status >= 500 && attempt < MAX_RETRIES) {
        lastErr = new Error(`HTTP ${res.status}`);
        await new Promise(r => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      return {
        ok: res.ok,
        status: res.status,
        contentType: res.headers.get("content-type") || "",
        buf: Buffer.from(arrayBuf)
      };
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (attempt < MAX_RETRIES) {
        await new Promise(r => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
    }
  }
  return { ok: false, status: 0, error: lastErr ? lastErr.message : "unknown error" };
}

async function mapWithConcurrency(items, limit, fn) {
  const out = new Array(items.length);
  let nextIdx = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const idx = nextIdx++;
      if (idx >= items.length) break;
      out[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return out;
}

function intersectDomains(aSet, bSet) {
  const hits = [];
  if (!aSet || !bSet) return hits;
  const [small, big] = aSet.size <= bSet.size ? [aSet, bSet] : [bSet, aSet];
  for (const d of small) {
    if (big.has(d)) hits.push(d);
  }
  return hits.sort();
}

function analyzeOverlaps(domainsByName) {
  const pairChecks = [
    ["Microsoft", "github", "已知优先级处理：GitHub 规则位于 Microsoft 之前"],
    ["Google", "google-play", "已知优先级处理：GooglePlay 规则位于 Google 之前"],
    ["Google", "youtube", "已知优先级处理：YouTube 规则位于 Google 之前"],
    ["GlobalMedia", "BiliBili", "已知优先级处理：BiliBili 规则位于 GlobalMedia 之前（Standard/Full）"],
    ["GlobalMedia", "Netflix", "流媒体集合与专集重叠"],
    ["GlobalMedia", "Disney", "流媒体集合与专集重叠"],
    ["GlobalMedia", "TikTok", "流媒体集合与专集重叠"],
    ["GlobalMedia", "Spotify", "流媒体集合与专集重叠"],
    ["AI规则", "OpenAI", "AI 综合集与专集重叠（专集位于 AI规则 之前）"],
    ["AI规则", "Claude", "AI 综合集与专集重叠（专集位于 AI规则 之前）"],
    ["AI规则", "MuseAI", "AI 综合集与专集重叠（专集位于 AI规则 之前）"],
    ["AI规则", "Gemini", "AI 综合集与专集重叠（专集位于 AI规则 之前）"],
    ["SocialWorld", "Telegram", "Standard 社交主集与 Telegram 补缺集重叠"],
    ["SocialWorld", "Reddit", "Standard 社交主集与 Reddit 补缺集重叠"],
    ["ChinaMax", "BiliBili", "国内全量集与 BiliBili 专集重叠（BiliBili 位于 ChinaMax 之前）"],
    ["ChinaMax", "SteamCN", "国内全量集与 SteamCN 专集重叠"],
    ["ChinaLite", "BiliBili", "国内轻量集与 BiliBili 专集重叠"],
    ["ChinaMax", "Apple", "国内全量集与 Apple 专集重叠（Apple 位于 ChinaMax 之前）"],
    ["ChinaMax", "Microsoft", "国内全量集与 Microsoft 专集重叠（Microsoft 位于 ChinaMax 之前）"]
  ];
  const overlaps = [];
  for (const [a, b, note] of pairChecks) {
    if (!domainsByName.has(a) || !domainsByName.has(b)) continue;
    const shared = intersectDomains(domainsByName.get(a), domainsByName.get(b));
    if (shared.length > 0) {
      overlaps.push({ a, b, count: shared.length, sample: shared.slice(0, 8), note });
    }
  }
  const broadWatch = [
    ["MuseAI", ["meta.com", "facebook.com", "fbcdn.net", "instagram.com", "threads.net"]],
    ["Microsoft", ["github.com", "githubusercontent.com"]],
    ["Google", ["youtube.com", "play.google.com", "gemini.google.com"]],
    ["GlobalMedia", ["bilibili.com", "youtube.com", "tiktok.com"]],
    ["AI规则", ["google.com", "meta.com", "microsoft.com", "apple.com"]]
  ];
  const broadFindings = [];
  for (const [name, watchList] of broadWatch) {
    const set = domainsByName.get(name);
    if (!set) continue;
    const found = watchList.filter(d => set.has(d));
    if (found.length > 0) {
      broadFindings.push({ ruleSet: name, domains: found });
    }
  }
  // 检查任意规则集中是否出现单标签顶级域宽泛规则（例如 DOMAIN-SUFFIX,com / cn）
  const tldRisks = [];
  for (const [name, set] of domainsByName.entries()) {
    const tlds = [];
    for (const d of set) {
      if (d && !d.includes(".")) tlds.push(d);
    }
    if (tlds.length > 0) tldRisks.push({ ruleSet: name, tlds: tlds.sort() });
  }
  return { overlaps, broadFindings, tldRisks };
}

async function main() {
  const { ruleSets, icons } = loadScriptOutputs();
  const domainsByName = new Map();
  const rsResults = await mapWithConcurrency(ruleSets, CONCURRENCY, async (entry) => {
    const res = await fetchWithRetry(entry.url);
    const names = Array.from(entry.names);
    const versions = Array.from(entry.versions);
    if (res.status === 0) {
      return { kind: "ruleset", status: "unreachable", httpStatus: 0, url: entry.url, names, versions, error: res.error };
    }
    if (!res.ok) {
      return { kind: "ruleset", status: "unreachable", httpStatus: res.status, url: entry.url, names, versions, error: `HTTP ${res.status}` };
    }
    if (res.buf.length === 0) {
      return { kind: "ruleset", status: "format_error", httpStatus: res.status, url: entry.url, names, versions, error: "响应体为空" };
    }
    if (looksLikeHtml(res.buf, res.contentType)) {
      return { kind: "ruleset", status: "format_error", httpStatus: res.status, url: entry.url, names, versions, error: "错误返回 HTML 页面" };
    }
    const text = res.buf.toString("utf8");
    const parsed = parseClassicalYamlPayload(text);
    if (!parsed.payloadSeen || parsed.items.length === 0) {
      return { kind: "ruleset", status: "format_error", httpStatus: res.status, url: entry.url, names, versions, error: "缺少有效非空 YAML payload 数组" };
    }
    let invalidLines = 0;
    const sampleInvalid = [];
    const domainSet = new Set();
    for (const item of parsed.items) {
      const ruleType = item.split(",")[0].trim().toUpperCase();
      if (!item.includes(",") || !VALID_RULE_TYPES.has(ruleType)) {
        invalidLines++;
        if (sampleInvalid.length < 3) sampleInvalid.push(item);
      }
      const d = extractDomain(item);
      if (d) domainSet.add(d.domain);
    }
    for (const n of names) {
      domainsByName.set(n, domainSet);
    }
    return {
      kind: "ruleset",
      status: invalidLines === 0 ? "ok" : "format_warning",
      httpStatus: res.status,
      bytes: res.buf.length,
      count: parsed.items.length,
      invalidLines,
      sampleInvalid,
      url: entry.url,
      names,
      versions
    };
  });

  const iconResults = await mapWithConcurrency(icons, CONCURRENCY, async (entry) => {
    const res = await fetchWithRetry(entry.url);
    const groups = Array.from(entry.groups);
    const versions = Array.from(entry.versions);
    if (res.status === 0) {
      return { kind: "icon", status: "unreachable", httpStatus: 0, url: entry.url, groups, versions, error: res.error };
    }
    if (!res.ok) {
      return { kind: "icon", status: "unreachable", httpStatus: res.status, url: entry.url, groups, versions, error: `HTTP ${res.status}` };
    }
    const imgCheck = isValidImageBuffer(res.buf, res.contentType, entry.url);
    if (!imgCheck.ok) {
      return { kind: "icon", status: "format_error", httpStatus: res.status, url: entry.url, groups, versions, error: imgCheck.reason };
    }
    return { kind: "icon", status: "ok", httpStatus: res.status, bytes: res.buf.length, imgType: imgCheck.kind, url: entry.url, groups, versions };
  });

  const overlapReport = analyzeOverlaps(domainsByName);
  const all = rsResults.concat(iconResults);
  const summary = {
    ruleSetCount: ruleSets.length,
    iconCount: icons.length,
    totalUniqueUrls: all.length,
    ok: all.filter(x => x.status === "ok").length,
    formatWarning: all.filter(x => x.status === "format_warning").length,
    formatError: all.filter(x => x.status === "format_error").length,
    unreachable: all.filter(x => x.status === "unreachable").length
  };

  if (JSON_OUT) {
    console.log(JSON.stringify({ summary, ruleSets: rsResults, icons: iconResults, overlapReport }, null, 2));
  } else {
    console.log(`NicoFlow v2.0.5 Resource Check`);
    console.log(`Unique rule-sets: ${summary.ruleSetCount}, Unique icons: ${summary.iconCount}, Total URLs: ${summary.totalUniqueUrls}`);
    console.log(`Status -> OK: ${summary.ok}, Format Warning: ${summary.formatWarning}, Format Error: ${summary.formatError}, Unreachable: ${summary.unreachable}`);
    const abnormal = all.filter(x => x.status !== "ok");
    if (abnormal.length > 0) {
      console.log("\nAbnormal / Unreachable Resources:");
      for (const a of abnormal) {
        console.log(`  [${a.kind}/${a.status}] ${a.url} -> ${a.error || `invalidLines=${a.invalidLines} (${a.sampleInvalid.join("; ")})`}`);
      }
    }
    if (overlapReport.overlaps.length > 0) {
      console.log("\nRule-set Overlaps (informational, verify priority):");
      for (const o of overlapReport.overlaps) {
        console.log(`  ${o.a} ∩ ${o.b}: ${o.count} domains (e.g. ${o.sample.join(", ")}) — ${o.note}`);
      }
    }
    if (overlapReport.broadFindings.length > 0) {
      console.log("\nBroad Domain Coverage Watch:");
      for (const b of overlapReport.broadFindings) {
        console.log(`  ${b.ruleSet}: ${b.domains.join(", ")}`);
      }
    }
    if (overlapReport.tldRisks.length > 0) {
      console.log("\nSingle-label TLD Risks:");
      for (const t of overlapReport.tldRisks) {
        console.log(`  ${t.ruleSet}: ${t.tlds.join(", ")}`);
      }
    }
  }

  if (summary.formatError > 0 || (STRICT && (summary.unreachable > 0 || summary.formatWarning > 0))) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Resource check crashed:", err && err.message ? err.message : String(err));
  process.exit(1);
});
