"use strict";

const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");
const { performance } = require("node:perf_hooks");

const ROOT = path.resolve(__dirname, "..");
const SCRIPTS = [
  {
    key: "Full",
    file: "Nico-Flow-Full.js",
    groups: 36,
    rules: 65,
    providers: 27,
    hasRegions: true,
    hasAi: true,
    cacheDir: "./ruleset/nico-flow-v2/",
    groupOrder: [
      "默认代理", "手动选择", "延迟优选", "故障转移", "智能优选",
      "ChatGPT", "Claude", "Muse", "Gemini", "AI服务",
      "Threads", "instagram", "X", "Reddit", "Telegram",
      "Youtube", "Netflix", "Disney", "TikTok", "Spotify",
      "BiliBili", "Github", "GooglePlay", "Google", "Apple",
      "Microsoft", "SteamCN", "Steam", "PayPal", "GlobalMedia",
      "🇭🇰 Hong Kong", "🇸🇬 Singapore", "🇯🇵 Japan", "🇨🇳 Taiwan", "🇺🇸 United States",
      "⭐ AI专线"
    ]
  },
  {
    key: "Standard",
    file: "Nico-Flow-Standard.js",
    groups: 15,
    rules: 67,
    providers: 15,
    hasRegions: true,
    hasAi: true,
    cacheDir: "./ruleset/nico-flow-standard/",
    groupOrder: [
      "默认代理", "手动选择", "智能优选",
      "AI服务", "社交媒体", "流媒体", "Google服务", "系统服务", "游戏平台",
      "🇭🇰 Hong Kong", "🇸🇬 Singapore", "🇯🇵 Japan", "🇨🇳 Taiwan", "🇺🇸 United States",
      "⭐ AI专线"
    ]
  },
  {
    key: "Lite",
    file: "Nico-Flow-Lite.js",
    groups: 3,
    rules: 73,
    providers: 3,
    hasRegions: false,
    hasAi: false,
    cacheDir: "./ruleset/nico-flow-lite/",
    groupOrder: ["默认代理", "手动选择", "自动选择"]
  }
];

const BUILTINS = new Set(["DIRECT", "REJECT", "REJECT-DROP", "PASS", "COMPATIBLE", "GLOBAL"]);
const SKIP_BENCH = process.argv.includes("--skip-bench");
const JSON_OUT = process.argv.includes("--json");

function loadSandbox(file) {
  const fullPath = path.join(ROOT, file);
  const code = fs.readFileSync(fullPath, "utf8");
  const ctx = vm.createContext({});
  vm.runInContext(code, ctx, { filename: file });
  return { code, ctx, fullPath };
}

function plain(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// Test the actual downloadable file. Only the pure generator precedes the DOM adapter.
function loadMultiGenerator() {
  const file = "NicoFlow-Multi-v2.0.5.html";
  const html = fs.readFileSync(path.join(ROOT, file), "utf8").replace(/\r\n/g, "\n");
  const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g));
  assert.equal(scripts.length, 1);
  const script = scripts[0][1];
  const hash = createHash("sha256").update(script).digest("base64");
  assert.ok(html.includes("script-src 'sha256-" + hash + "'"), "generator CSP hash mismatch");
  assert.ok(html.includes("connect-src 'none'"), "offline generator must block network requests");
  const coreEnd = script.indexOf("\nconst $=id=>document.");
  assert.ok(coreEnd > 0, "missing generator / UI boundary");
  return vm.runInNewContext(
    script.slice(0, coreEnd) + "\n({buildProfile,makeFile,checkAddress})",
    { URL }, { filename: file, timeout: 2000 }
  );
}

function makeStandardNodes() {
  return [
    { name: "🇭🇰 香港 01", type: "ss", server: "192.0.2.1", port: 443, password: "demo-password-hk" },
    { name: "🇸🇬 新加坡 01", type: "ss", server: "192.0.2.2", port: 443, password: "demo-password-sg" },
    { name: "🇯🇵 日本 01", type: "ss", server: "192.0.2.3", port: 443, password: "demo-password-jp" },
    { name: "🇺🇸 美国 01 x0.5", type: "ss", server: "192.0.2.4", port: 443, password: "demo-password-us" },
    { name: "🇹🇼 台湾 01", type: "ss", server: "192.0.2.5", port: 443, password: "demo-password-tw" },
    { name: "🇩🇪 德国 01", type: "ss", server: "192.0.2.6", port: 443, password: "demo-password-de" }
  ];
}

function makeScaledNodes(count) {
  const prefixes = [
    "🇭🇰 香港", "🇸🇬 新加坡", "🇯🇵 日本", "🇺🇸 美国", "🇹🇼 台湾", "🇩🇪 德国",
    "🇭🇰 HKG", "🇸🇬 SG", "🇯🇵 东京", "🇺🇸 LAX", "🇹🇼 Taipei", "🇺🇸 SEA"
  ];
  const arr = [];
  for (let i = 0; i < count; i++) {
    arr.push({
      name: `${prefixes[i % prefixes.length]} 节点 ${i}${(i % 4 === 0) ? " x0.5" : ""}`,
      type: "ss",
      server: `192.0.2.${(i % 250) + 1}`,
      port: 443
    });
  }
  return arr;
}

function parseRuleTarget(rule) {
  const body = rule.replace(/,no-resolve$/, "");
  let depth = 0;
  let lastComma = -1;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      assert.ok(depth >= 0, `Unbalanced ')' in rule: ${rule}`);
    } else if (ch === "," && depth === 0) {
      lastComma = i;
    }
  }
  assert.equal(depth, 0, `Unbalanced parens in rule: ${rule}`);
  assert.ok(lastComma > 0, `Invalid rule format: ${rule}`);
  return {
    target: body.slice(lastComma + 1),
    ruleSet: body.startsWith("RULE-SET,") ? body.split(",")[1] : null
  };
}

function assertIntegrity(cfg, spec) {
  const groups = cfg["proxy-groups"];
  const ruleProviders = cfg["rule-providers"];
  const rules = cfg.rules;
  const proxyProviders = cfg["proxy-providers"] || {};
  const nodeNames = new Set((cfg.proxies || []).map(p => p.name));
  const groupNames = new Set(groups.map(g => g.name));
  assert.equal(groupNames.size, groups.length, `${spec.key}: duplicate group names`);

  for (const g of groups) {
    assert.ok(!nodeNames.has(g.name), `${spec.key}: group collides with node ${g.name}`);
    const members = g.proxies || [];
    for (const m of members) {
      assert.notEqual(m, g.name, `${spec.key}: self-reference in ${g.name}`);
      assert.ok(
        nodeNames.has(m) || groupNames.has(m) || BUILTINS.has(m),
        `${spec.key}: invalid member ${m} in ${g.name}`
      );
    }
    if (Object.prototype.hasOwnProperty.call(g, "default-selected")) {
      assert.ok(members.includes(g["default-selected"]), `${spec.key}: invalid default-selected in ${g.name}`);
    }
    if (g["empty-fallback"]) {
      assert.ok(
        nodeNames.has(g["empty-fallback"]) || groupNames.has(g["empty-fallback"]) || BUILTINS.has(g["empty-fallback"]),
        `${spec.key}: invalid empty-fallback in ${g.name}`
      );
    }
    for (const u of (g.use || [])) {
      assert.ok(Object.prototype.hasOwnProperty.call(proxyProviders, u), `${spec.key}: unknown use provider ${u} in ${g.name}`);
    }
    for (const field of ["filter", "exclude-filter"]) {
      if (g[field]) {
        for (const expr of g[field].split("`")) {
          assert.ok(!/\(\?[=!<]|\\[1-9]/.test(expr), `${spec.key}: non-Rust regex construct in ${g.name}.${field}: ${expr}`);
          assert.doesNotThrow(() => new RegExp(expr.replace(/^\(\?i\)/, ""), "i"), `${spec.key}: invalid regex in ${g.name}.${field}`);
        }
      }
    }
  }

  for (const r of rules) {
    const info = parseRuleTarget(r);
    assert.ok(groupNames.has(info.target) || BUILTINS.has(info.target), `${spec.key}: invalid rule target in ${r}`);
    if (info.ruleSet !== null) {
      assert.ok(Object.prototype.hasOwnProperty.call(ruleProviders, info.ruleSet), `${spec.key}: missing rule-provider ${info.ruleSet}`);
    }
  }

  for (const [k, v] of Object.entries(ruleProviders)) {
    assert.ok(groupNames.has(v.proxy) || BUILTINS.has(v.proxy), `${spec.key}: invalid rule-provider proxy for ${k}: ${v.proxy}`);
    assert.ok(v.path.startsWith(spec.cacheDir), `${spec.key}: unexpected cache dir for ${k}: ${v.path}`);
  }

  for (const [k] of Object.entries(cfg.dns["nameserver-policy"] || {})) {
    if (k.startsWith("rule-set:")) {
      for (const s of k.slice(9).split(",")) {
        const name = s.trim();
        assert.ok(Object.prototype.hasOwnProperty.call(ruleProviders, name), `${spec.key}: missing DNS rule-set ${name}`);
      }
    }
  }
}

function assertThrowsWith(fn, expectedSubstring, contextMsg) {
  let threw = false;
  try {
    fn();
  } catch (err) {
    threw = true;
    const msg = err && err.message ? err.message : String(err);
    assert.ok(
      msg.includes(expectedSubstring),
      `${contextMsg}: expected error containing "${expectedSubstring}", got "${msg}"`
    );
    assert.ok(
      !/secret|password|uuid|token|example\.com\/sub/i.test(msg),
      `${contextMsg}: error leaked sensitive string: "${msg}"`
    );
  }
  assert.ok(threw, `${contextMsg}: expected function to throw containing "${expectedSubstring}"`);
}

function assertNoPartialMutation(ctx, inputCfg, expectedSubstring, contextMsg) {
  const snapshot = JSON.stringify(inputCfg);
  assertThrowsWith(() => ctx.main(inputCfg), expectedSubstring, contextMsg);
  assert.equal(JSON.stringify(inputCfg), snapshot, `${contextMsg}: input config was mutated on failure`);
}

const results = {
  passed: 0,
  failed: 0,
  skipped: 0,
  failures: [],
  benchmarks: {}
};

function runTest(version, name, fn) {
  try {
    fn();
    results.passed++;
  } catch (err) {
    results.failed++;
    results.failures.push({ version, name, message: err && err.message ? err.message : String(err) });
  }
}

// Track shared cross-version exclusion consistency
const exclusionArrays = {};

runTest("All", "Multi: public template uses three placeholders and matches the offline export", () => {
  const generator = loadMultiGenerator();
  const sample = ["https://a.invalid/clash", "https://b.invalid/clash", "https://c.invalid/clash"];
  const file = path.join(ROOT, "NicoFlow-Full-3Sub-v2.0.5.yaml");
  const yaml = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  // Never print a diff of a potentially personalized YAML in the test logs.
  assert.ok(yaml === generator.makeFile("Full", sample, 6, true), "public YAML template changed");
  for (const invalid of [...sample, "", "file:///local", "not a URL"]) {
    assert.ok(generator.checkAddress(invalid).issue, "invalid subscription accepted");
  }
  const url = "https://sub.example.org/a?x=a+b%26c&y=1";
  assert.equal(generator.checkAddress(" " + url + " ").url, url);
  assert.equal(generator.checkAddress(url + "#label").key, generator.checkAddress(url).key);
  assert.throws(() => generator.buildProfile("Full", [], 6));
  assert.throws(() => generator.buildProfile("Full", Array(27).fill(url), 6));
});

for (const spec of SCRIPTS) {
  const { ctx, fullPath } = loadSandbox(spec.file);
  exclusionArrays[spec.key] = Array.from(ctx.PORTABLE_EXCLUSIONS);

  runTest(spec.key, "Multi: independent subscriptions, prefixes and parity with main(config)", () => {
    const generator = loadMultiGenerator();
    for (const count of [1, 3, 4, 26]) {
      const hours = count === 3 ? 6 : 12;
      const urls = Array.from({ length: count }, (_, i) => "https://sub.example.org/" + i + "?x=a+b%26c&y=1");
      const profile = plain(generator.buildProfile(spec.key, urls, hours));
      const sources = profile["proxy-providers"];
      const names = Object.keys(sources);
      assert.equal(names.length, count);
      for (const [i, name] of names.entries()) {
        const source = sources[name];
        const letter = String.fromCharCode(65 + i);
        assert.equal(name, "Nico-" + letter);
        assert.equal(source.type, "http");
        assert.equal(source.url, urls[i]);
        assert.equal(source.interval, hours * 3600);
        assert.equal(source.proxy, "DIRECT");
        assert.equal(source.override["additional-prefix"], "[" + letter + "] ");
      }
      const groups = profile["proxy-groups"].filter(g => g.use);
      assert.equal(groups.length, { Full: 10, Standard: 8, Lite: 2 }[spec.key]);
      for (const group of groups) {
        assert.deepEqual(group.use, names);
        assert.equal(group["empty-fallback"], "REJECT");
      }
      assertIntegrity(profile, spec);
      const expected = ctx.main({ "proxy-providers": plain(sources) });
      assert.deepEqual(profile, plain(expected));
      assert.deepEqual(plain(ctx.main(plain(profile))), profile);
    }
  });

  // A. Syntax check
  runTest(spec.key, "A: node --check syntax", () => {
    execFileSync(process.execPath, ["--check", fullPath], { stdio: "pipe" });
  });

  // B, C, D, E, W, X. Basic execution, counts, order, pure static, integrity, preservation
  runTest(spec.key, "B/C/D/E/W/X: static config counts, order, integrity, and preservation", () => {
    const input = {
      port: 7890,
      "mixed-port": 7893,
      "allow-lan": true,
      hosts: { "nas.local": "192.168.1.2" },
      "proxy-groups": [{ name: "旧策略组", type: "select", proxies: ["DIRECT"] }],
      proxies: makeStandardNodes()
    };
    const out = ctx.main(input);
    assert.equal(out.mode, "rule");
    assert.equal(out["find-process-mode"], "strict");
    assert.equal(out.port, 7890);
    assert.equal(out["mixed-port"], 7893);
    assert.equal(out["allow-lan"], true);
    assert.deepEqual(plain(out.hosts), { "nas.local": "192.168.1.2" });
    assert.deepEqual(plain(out.proxies), makeStandardNodes());
    assert.equal(out["proxy-groups"].length, spec.groups);
    assert.equal(out.rules.length, spec.rules);
    assert.equal(Object.keys(out["rule-providers"]).length, spec.providers);
    assert.deepEqual(plain(out["proxy-groups"].map(g => g.name)), spec.groupOrder);
    assertIntegrity(out, spec);
  });

  // Check rule parsing for AND/OR/NOT/MATCH/no-resolve helpers
  runTest(spec.key, "W: portableRuleInfo handles AND/OR/NOT/MATCH/no-resolve", () => {
    assert.deepEqual(plain(ctx.portableRuleInfo("MATCH,默认代理")), { target: "默认代理", ruleSet: null });
    assert.deepEqual(plain(ctx.portableRuleInfo("IP-CIDR,0.0.0.0/32,REJECT,no-resolve")), { target: "REJECT", ruleSet: null });
    assert.deepEqual(plain(ctx.portableRuleInfo("AND,((IN-TYPE,TUN),(DST-PORT,853)),REJECT")), { target: "REJECT", ruleSet: null });
    assert.deepEqual(plain(ctx.portableRuleInfo("OR,((DOMAIN,a.com),(DOMAIN,b.com)),默认代理")), { target: "默认代理", ruleSet: null });
    assert.deepEqual(plain(ctx.portableRuleInfo("NOT,((DOMAIN,a.com)),DIRECT")), { target: "DIRECT", ruleSet: null });
    assert.deepEqual(plain(ctx.portableRuleInfo("RULE-SET,Lan,DIRECT")), { target: "DIRECT", ruleSet: "Lan" });
    assertThrowsWith(() => ctx.portableRuleInfo("AND,((IN-TYPE,TUN),REJECT"), "括号不匹配", `${spec.key} unbalanced rule`);
  });

  // Check default-selected & business options exactness
  runTest(spec.key, "D: business group options and defaults", () => {
    const out = ctx.main({ proxies: makeStandardNodes() });
    const byName = Object.fromEntries(out["proxy-groups"].map(g => [g.name, g]));
    if (spec.key === "Full") {
      assert.equal(byName["默认代理"]["default-selected"], "智能优选");
      assert.deepEqual(plain(byName["ChatGPT"].proxies), ["⭐ AI专线", "🇺🇸 United States", "🇸🇬 Singapore", "🇯🇵 Japan"]);
      assert.equal(byName["Netflix"]["default-selected"], "🇸🇬 Singapore");
      assert.equal(byName["Disney"]["default-selected"], "🇭🇰 Hong Kong");
      assert.equal(byName["TikTok"]["default-selected"], "🇯🇵 Japan");
      assert.equal(byName["PayPal"]["default-selected"], "🇭🇰 Hong Kong");
      assert.equal(byName["Spotify"]["default-selected"], "默认代理");
      assert.equal(byName["BiliBili"]["default-selected"], "DIRECT");
      assert.equal(byName["Apple"]["default-selected"], "DIRECT");
      assert.equal(byName["Microsoft"]["default-selected"], "DIRECT");
      assert.equal(byName["SteamCN"]["default-selected"], "DIRECT");
      assert.equal(byName["智能优选"].type, "smart");
    } else if (spec.key === "Standard") {
      assert.equal(byName["默认代理"]["default-selected"], "智能优选");
      assert.deepEqual(plain(byName["AI服务"].proxies), ["⭐ AI专线", "🇺🇸 United States", "🇸🇬 Singapore", "🇯🇵 Japan"]);
      assert.equal(byName["社交媒体"]["default-selected"], "默认代理");
      assert.equal(byName["流媒体"]["default-selected"], "默认代理");
      assert.equal(byName["Google服务"]["default-selected"], "默认代理");
      assert.equal(byName["系统服务"]["default-selected"], "DIRECT");
      assert.equal(byName["游戏平台"]["default-selected"], "默认代理");
      assert.equal(byName["智能优选"].type, "smart");
    } else {
      assert.deepEqual(plain(byName["默认代理"].proxies), ["自动选择", "手动选择", "DIRECT"]);
      assert.equal(byName["默认代理"]["default-selected"], "自动选择");
      assert.equal(byName["自动选择"].type, "url-test");
    }
  });

  // F. Pure dynamic provider (select groups omit empty proxies & default-selected)
  runTest(spec.key, "F: pure dynamic provider omits empty proxies and default-selected", () => {
    const out = ctx.main({
      "proxy-providers": {
        Airport: { type: "http", url: "https://example.com/provider.yaml", interval: 3600 }
      }
    });
    assertIntegrity(out, spec);
    const manual = out["proxy-groups"].find(g => g.name === "手动选择");
    assert.ok(!Object.prototype.hasOwnProperty.call(manual, "proxies"), `${spec.key}: 手动选择 must omit empty proxies`);
    assert.ok(!Object.prototype.hasOwnProperty.call(manual, "default-selected"), `${spec.key}: 手动选择 must omit default-selected`);
    assert.deepEqual(plain(manual.use), ["Airport"]);
    if (spec.hasRegions) {
      for (const rn of ["🇭🇰 Hong Kong", "🇸🇬 Singapore", "🇯🇵 Japan", "🇨🇳 Taiwan", "🇺🇸 United States"]) {
        const rg = out["proxy-groups"].find(g => g.name === rn);
        assert.ok(!Object.prototype.hasOwnProperty.call(rg, "proxies"), `${spec.key}: ${rn} must omit empty proxies`);
        assert.ok(!Object.prototype.hasOwnProperty.call(rg, "default-selected"), `${spec.key}: ${rn} must omit default-selected`);
        assert.deepEqual(plain(rg.use), ["Airport"]);
      }
      const ai = out["proxy-groups"].find(g => g.name === "⭐ AI专线");
      assert.ok(!Object.prototype.hasOwnProperty.call(ai, "proxies"));
      assert.deepEqual(plain(ai.use), ["Airport"]);
    }
    if (spec.key === "Full") {
      const byName = Object.fromEntries(out["proxy-groups"].map(g => [g.name, g]));
      // 普通业务在纯动态下回退默认代理，地区受限业务保留首选未确认地区
      assert.equal(byName["Threads"]["default-selected"], "默认代理");
      assert.equal(byName["Netflix"]["default-selected"], "🇸🇬 Singapore");
      assert.equal(byName["Disney"]["default-selected"], "🇭🇰 Hong Kong");
      assert.equal(byName["TikTok"]["default-selected"], "🇯🇵 Japan");
      assert.equal(byName["PayPal"]["default-selected"], "🇭🇰 Hong Kong");
    }
  });

  // G. Mixed static + dynamic subscription
  runTest(spec.key, "G: mixed static and dynamic subscription keeps both proxies and use", () => {
    const out = ctx.main({
      proxies: makeStandardNodes(),
      "proxy-providers": {
        Backup: { type: "http", url: "https://example.com/backup.yaml" }
      }
    });
    assertIntegrity(out, spec);
    const manual = out["proxy-groups"].find(g => g.name === "手动选择");
    assert.ok(Array.isArray(manual.proxies) && manual.proxies.length === 6);
    assert.equal(manual["default-selected"], "🇭🇰 香港 01");
    assert.deepEqual(plain(manual.use), ["Backup"]);
  });

  // H, I, V. Missing regions / all AI regions missing / restricted business REJECT behavior
  runTest(spec.key, "H/I/V: missing regions and AI fallback / restricted REJECT", () => {
    const out = ctx.main({
      proxies: [{ name: "🇩🇪 德国 01", type: "ss", server: "192.0.2.10", port: 443 }]
    });
    assertIntegrity(out, spec);
    const byName = Object.fromEntries(out["proxy-groups"].map(g => [g.name, g]));
    if (spec.hasRegions) {
      for (const rn of ["🇭🇰 Hong Kong", "🇸🇬 Singapore", "🇯🇵 Japan", "🇨🇳 Taiwan", "🇺🇸 United States"]) {
        assert.deepEqual(plain(byName[rn].proxies), ["REJECT"]);
        assert.equal(byName[rn]["default-selected"], "REJECT");
      }
      assert.deepEqual(plain(byName["⭐ AI专线"].proxies), ["REJECT"]);
      assert.equal(byName["⭐ AI专线"]["empty-fallback"], "REJECT");
    }
    if (spec.key === "Full") {
      // 指定地区全缺失时，地区受限业务默认指向首选空地区组（其成员为 REJECT），不回退手动选择
      for (const [bname, expectedGroup] of [
        ["Netflix", "🇸🇬 Singapore"],
        ["Disney", "🇭🇰 Hong Kong"],
        ["TikTok", "🇯🇵 Japan"],
        ["PayPal", "🇭🇰 Hong Kong"]
      ]) {
        assert.equal(byName[bname]["default-selected"], expectedGroup);
        assert.deepEqual(plain(byName[expectedGroup].proxies), ["REJECT"]);
      }
    }
  });

  // J, K. All notice nodes / empty & abnormal configs
  runTest(spec.key, "J/K: all notice nodes and empty/abnormal configs", () => {
    assertNoPartialMutation(
      ctx,
      { proxies: [{ name: "剩余流量 100GB" }, { name: "官网地址" }, { name: "TG客服" }] },
      "没有可供选择的真实节点",
      `${spec.key} all notices`
    );
    assertNoPartialMutation(ctx, {}, "没有可供选择的真实节点", `${spec.key} empty config`);
    assertThrowsWith(() => ctx.main(null), "必须是一个对象", `${spec.key} null config`);
    assertThrowsWith(() => ctx.main([]), "必须是一个对象", `${spec.key} array config`);
    assertThrowsWith(() => ctx.main("bad"), "必须是一个对象", `${spec.key} string config`);
  });

  // L, M, N. Duplicate node names / group collision / builtin collision
  runTest(spec.key, "L/M/N: duplicate, group collision, and builtin collision", () => {
    assertNoPartialMutation(
      ctx,
      { proxies: [{ name: "🇭🇰 HK 01" }, { name: "🇭🇰 HK 01" }] },
      "节点名称有重复",
      `${spec.key} duplicate`
    );
    assertNoPartialMutation(
      ctx,
      { proxies: [{ name: "手动选择" }, { name: "🇭🇰 HK 01" }] },
      "与模板策略组重名",
      `${spec.key} group collision`
    );
    for (const bi of ["DIRECT", "REJECT", "REJECT-DROP", "PASS", "COMPATIBLE", "GLOBAL"]) {
      assertNoPartialMutation(
        ctx,
        { proxies: [{ name: bi }, { name: "🇭🇰 HK 01" }] },
        `与内置保留策略重名`,
        `${spec.key} builtin collision ${bi}`
      );
    }
  });

  // O. Special property names
  runTest(spec.key, "O: special property names (__proto__, constructor, prototype, toString)", () => {
    const specialOk = JSON.parse(JSON.stringify({
      proxies: [
        { name: "__proto__", "dialer-proxy": "constructor" },
        { name: "constructor", "dialer-proxy": "prototype" },
        { name: "prototype", "dialer-proxy": "toString" },
        { name: "toString" }
      ]
    }));
    const out = ctx.main(specialOk);
    assertIntegrity(out, spec);

    const specialCycle = JSON.parse(
      '{"proxies":[{"name":"__proto__","dialer-proxy":"constructor"},{"name":"constructor","dialer-proxy":"prototype"},{"name":"prototype","dialer-proxy":"toString"},{"name":"toString","dialer-proxy":"__proto__"}]}'
    );
    assertNoPartialMutation(ctx, specialCycle, "链式代理循环引用", `${spec.key} special name cycle`);
  });

  // P. dialer-proxy empty/whitespace/non-string/invalid/self/cycle/multi-layer chain
  runTest(spec.key, "P: dialer-proxy validation, normalization, and cycles", () => {
    const emptyNode = { name: "🇭🇰 HK 01", "dialer-proxy": "", server: "192.0.2.1", port: 443 };
    const wsNode = { name: "🇸🇬 SG 01", "dialer-proxy": "   ", server: "192.0.2.2", port: 443 };
    const normalNode = { name: "🇯🇵 JP 01", server: "192.0.2.3", port: 443 };
    const out = ctx.main({ proxies: [emptyNode, wsNode, normalNode] });
    assert.ok(!Object.prototype.hasOwnProperty.call(out.proxies[0], "dialer-proxy"), `${spec.key}: empty dialer-proxy should be stripped`);
    assert.ok(!Object.prototype.hasOwnProperty.call(out.proxies[1], "dialer-proxy"), `${spec.key}: whitespace dialer-proxy should be stripped`);
    // 原始节点对象不得被原地修改
    assert.equal(emptyNode["dialer-proxy"], "");
    assert.equal(wsNode["dialer-proxy"], "   ");

    assertNoPartialMutation(
      ctx,
      { proxies: [{ name: "🇭🇰 HK 01", "dialer-proxy": 123 }] },
      "必须是字符串",
      `${spec.key} non-string dialer-proxy`
    );
    assertNoPartialMutation(
      ctx,
      {
        "proxy-groups": [{ name: "旧中转组", type: "select", proxies: ["DIRECT"] }],
        proxies: [{ name: "🇭🇰 HK 01", "dialer-proxy": "旧中转组" }]
      },
      "已被覆写移除的策略组「旧中转组」",
      `${spec.key} removed old group dialer-proxy`
    );
    assertNoPartialMutation(
      ctx,
      { proxies: [{ name: "🇭🇰 HK 01", "dialer-proxy": "缺失目标" }] },
      "引用了不存在的节点或策略组「缺失目标」",
      `${spec.key} missing target dialer-proxy`
    );
    assertNoPartialMutation(
      ctx,
      { proxies: [{ name: "🇭🇰 HK 01", "dialer-proxy": "🇭🇰 HK 01" }] },
      "链式代理循环引用",
      `${spec.key} self dialer-proxy`
    );
    assertNoPartialMutation(
      ctx,
      { proxies: [{ name: "🇺🇸 US 01", "dialer-proxy": "默认代理" }] },
      "链式代理循环引用",
      `${spec.key} group-node cycle`
    );
    // 正常多层链式代理
    const chain = ctx.main({
      proxies: [
        { name: "出口A", "dialer-proxy": "中转B" },
        { name: "中转B", "dialer-proxy": "入口C" },
        { name: "入口C", "dialer-proxy": "DIRECT" }
      ]
    });
    assertIntegrity(chain, spec);
  });

  // Q. Provider proxy & override.dialer-proxy invalid refs, empty normalization, definite vs potential cycle
  runTest(spec.key, "Q: provider proxy and override.dialer-proxy checks", () => {
    // 已移除旧策略组
    assertNoPartialMutation(
      ctx,
      {
        "proxy-groups": [{ name: "旧策略组", type: "select", proxies: ["DIRECT"] }],
        "proxy-providers": {
          Airport: { type: "http", url: "https://example.com/sub.yaml", proxy: "旧策略组" }
        }
      },
      "动态订阅「Airport」的 proxy 引用了已被覆写移除的策略组「旧策略组」",
      `${spec.key} provider dead proxy`
    );
    assertNoPartialMutation(
      ctx,
      {
        "proxy-groups": [{ name: "旧策略组", type: "select", proxies: ["DIRECT"] }],
        "proxy-providers": {
          Airport: { type: "http", url: "https://example.com/sub.yaml", override: { "dialer-proxy": "旧策略组" } }
        }
      },
      "动态订阅「Airport」的 override.dialer-proxy 引用了已被覆写移除的策略组「旧策略组」",
      `${spec.key} provider dead override.dialer-proxy`
    );
    // 非字符串
    assertNoPartialMutation(
      ctx,
      {
        "proxy-providers": {
          Airport: { type: "http", url: "https://example.com/sub.yaml", proxy: 42 }
        }
      },
      "proxy 必须是字符串",
      `${spec.key} provider non-string proxy`
    );
    // 空字符串规范化（不改原始对象）
    const origPv = {
      type: "http",
      url: "https://example.com/sub.yaml",
      proxy: "   ",
      override: { "dialer-proxy": "", udp: true }
    };
    const normOut = ctx.main({ "proxy-providers": { Airport: origPv } });
    assert.ok(!Object.prototype.hasOwnProperty.call(normOut["proxy-providers"].Airport, "proxy"));
    assert.ok(!Object.prototype.hasOwnProperty.call(normOut["proxy-providers"].Airport.override, "dialer-proxy"));
    assert.equal(normOut["proxy-providers"].Airport.override.udp, true);
    assert.equal(origPv.proxy, "   ");
    assert.equal(origPv.override["dialer-proxy"], "");

    // 确定循环（纯动态下下载代理指向完全依赖自身的策略组）
    assertNoPartialMutation(
      ctx,
      {
        "proxy-providers": {
          Airport: { type: "http", url: "https://example.com/sub.yaml", proxy: "手动选择" }
        }
      },
      "存在确定的依赖循环",
      `${spec.key} definite provider proxy cycle`
    );
    assertNoPartialMutation(
      ctx,
      {
        "proxy-providers": {
          Airport: { type: "http", url: "https://example.com/sub.yaml", override: { "dialer-proxy": "手动选择" } }
        }
      },
      "存在确定的依赖循环",
      `${spec.key} definite provider override cycle`
    );
    if (spec.hasAi) {
      assertNoPartialMutation(
        ctx,
        {
          "proxy-providers": {
            Airport: { type: "http", url: "https://example.com/sub.yaml", proxy: "AI服务" }
          }
        },
        "存在确定的依赖循环",
        `${spec.key} indirect provider cycle via AI服务`
      );
    }
    // 互锁循环（A 和 B 都只依赖手动选择）
    assertNoPartialMutation(
      ctx,
      {
        "proxy-providers": {
          ProvA: { type: "http", url: "https://example.com/a.yaml", proxy: "手动选择" },
          ProvB: { type: "http", url: "https://example.com/b.yaml", proxy: "手动选择" }
        }
      },
      "存在确定的依赖循环",
      `${spec.key} mutual provider cycle`
    );
    // 潜在依赖（默认代理包含 DIRECT，混合订阅手动选择包含独立静态节点）不得误报
    const pot1 = ctx.main({
      "proxy-providers": {
        Airport: { type: "http", url: "https://example.com/sub.yaml", proxy: "默认代理" }
      }
    });
    assertIntegrity(pot1, spec);
    const pot2 = ctx.main({
      proxies: makeStandardNodes(),
      "proxy-providers": {
        Airport: { type: "http", url: "https://example.com/sub.yaml", proxy: "手动选择" }
      }
    });
    assertIntegrity(pot2, spec);
    const pot3 = ctx.main({
      "proxy-providers": {
        ProvA: { type: "http", url: "https://example.com/a.yaml", proxy: "手动选择" },
        ProvB: { type: "http", url: "https://example.com/b.yaml", proxy: "DIRECT" }
      }
    });
    assertIntegrity(pot3, spec);
    // 静态节点经由仅依赖该 Provider 的组：Full/Standard 经美国地区组构成纯动态确定循环；
    // Lite 无地区组，跳板直接依赖手动选择会先触发静态组-节点循环检测。
    if (spec.hasRegions) {
      assertNoPartialMutation(
        ctx,
        {
          proxies: [{ name: "跳板", "dialer-proxy": "🇺🇸 United States" }],
          "proxy-providers": {
            Airport: { type: "http", url: "https://example.com/sub.yaml", proxy: "跳板" }
          }
        },
        "存在确定的依赖循环",
        `${spec.key} definite provider cycle via static node`
      );
    } else {
      assertNoPartialMutation(
        ctx,
        {
          proxies: [{ name: "跳板", "dialer-proxy": "手动选择" }],
          "proxy-providers": {
            Airport: { type: "http", url: "https://example.com/sub.yaml", proxy: "跳板" }
          }
        },
        "链式代理循环引用",
        `${spec.key} static node cycle caught via 手动选择`
      );
    }
  });

  // T. Notice / pseudo-node exclusion positive & negative regression cases
  runTest(spec.key, "T: notice node exclusion keep/exclude regression cases", () => {
    const mustKeep = [
      "Telegram专线",
      "Telegram 专用节点",
      "TG 日本专线",
      "Preset US",
      "US 1Gbps",
      "日本 10Gbps",
      "美国高速 01",
      "新加坡流媒体专线",
      "香港 10GB 专线"
    ];
    const mustExclude = [
      "剩余流量 100GB",
      "已用流量 20GB",
      "流量：100GB",
      "订阅到期 2027-01-01",
      "流量重置时间",
      "Traffic Remaining 100GB",
      "Telegram群",
      "Telegram频道",
      "TG客服",
      "官网地址",
      "套餐说明",
      "失效节点",
      "测试节点",
      // 额外保守公告边界用例
      "100GB",
      "10GB / 100GB",
      "https://t.me/demo_channel",
      "TG Group",
      "加入TG",
      "官方TG",
      "Expired 2026-01-01",
      "Reset: 2027-01-01"
    ];
    for (const n of mustKeep) {
      assert.equal(ctx.portableExcluded(n), false, `${spec.key}: should KEEP "${n}"`);
    }
    for (const n of mustExclude) {
      assert.equal(ctx.portableExcluded(n), true, `${spec.key}: should EXCLUDE "${n}"`);
    }
  });

  // R, S, U. Region recognition, AI ambiguity static vs dynamic consistency, multiplier sorting
  if (spec.hasRegions && spec.hasAi) {
    runTest(spec.key, "R: region recognition and Taiwan port boundary fixes", () => {
      const regionCases = [
        ["Taipei 01", [4]],
        ["TAIPEI 02", [4]],
        ["臺灣 01", [4]],
        ["台北南港", [4]],
        ["臺北南港", [4]],
        ["高雄小港", [4]],
        ["台北南港-香港", [0, 4]],
        ["香港01", [0]],
        ["HKG 01", [0]],
        ["深港专线", [0]],
        ["深港-美国", [0, 3]],
        ["Seattle 01", [3]],
        ["SEA 01", [3]],
        ["新加坡01", [1]],
        ["SG-SEA 01", [1, 3]]
      ];
      for (const [name, expected] of regionCases) {
        assert.deepEqual(plain(ctx.portableRegionHits(name)), expected, `${spec.key}: regionHits("${name}")`);
      }
      // 校验静态过滤与动态地区 filter / exclude-filter 一致
      const dynCfg = ctx.main({ "proxy-providers": { P: { type: "http", url: "https://example.com/p.yaml" } } });
      const groupByName = Object.fromEntries(dynCfg["proxy-groups"].map(g => [g.name, g]));
      for (const [name, expected] of regionCases) {
        const expectedGroup = expected.length === 1 ? ctx.PORTABLE_REGIONS[expected[0]].name : null;
        for (const r of ctx.PORTABLE_REGIONS) {
          const g = groupByName[r.name];
          const inFilter = g.filter.split("`").some(p => ctx.portableMatch(name, p));
          const inExclude = g["exclude-filter"].split("`").some(p => ctx.portableMatch(name, p));
          const selected = inFilter && !inExclude;
          assert.equal(selected, r.name === expectedGroup, `${spec.key}: dynamic ${r.name} for "${name}"`);
        }
      }
    });

    runTest(spec.key, "S: static and dynamic AI ambiguity exclusion consistency", () => {
      const mustExcludeFromAi = [
        "US-JP", "JP-US", "JP/SG", "SG_US", "US1JP", "JP2SG",
        "美国-日本", "日本-新加坡", "美国新加坡",
        "日本US", "US日本", "🇯🇵US",
        "LAX-TYO", "TYO-SIN", "LAX-SIN",
        "洛杉矶-东京", "东京-洛杉矶", "硅谷-大阪", "软银-美国",
        "SG-SEA 01", "香港-日本", "深港-美国", "台湾-新加坡"
      ];
      const mustAllowInAi = [
        "日本-PLUS", "USDT 日本01", "ASUS 日本",
        "USA 01", "US01", "JP02", "SG03",
        "🇺🇸 美国 01", "东京 01", "LAX 01",
        "新加坡高速01", "Singapore 01", "美国 1Gbps"
      ];
      const dynCfg = ctx.main({ "proxy-providers": { P: { type: "http", url: "https://example.com/p.yaml" } } });
      const aiGroup = dynCfg["proxy-groups"].find(g => g.name === "⭐ AI专线");
      const manualGroup = dynCfg["proxy-groups"].find(g => g.name === "手动选择");
      const aiFilters = aiGroup.filter.split("`");
      const aiExcludes = aiGroup["exclude-filter"].split("`");
      const manualExcludes = manualGroup["exclude-filter"].split("`");

      for (const n of mustExcludeFromAi) {
        // 静态：不得进入 AI 专线
        const hits = ctx.portableRegionHits(n);
        const staticAllowed = hits.length === 1 && [1, 2, 3].includes(hits[0]) && !ctx.portableExcluded(n);
        assert.equal(staticAllowed, false, `${spec.key}: static AI should exclude "${n}"`);
        // 动态：不得进入 AI 专线
        const dynAllowed = aiFilters.some(p => ctx.portableMatch(n, p)) && !aiExcludes.some(p => ctx.portableMatch(n, p));
        assert.equal(dynAllowed, false, `${spec.key}: dynamic AI should exclude "${n}"`);
        // 手动选择仍须保留
        assert.equal(manualExcludes.some(p => ctx.portableMatch(n, p)), false, `${spec.key}: 手动选择 should keep "${n}"`);
      }

      for (const n of mustAllowInAi) {
        const hits = ctx.portableRegionHits(n);
        const staticAllowed = hits.length === 1 && [1, 2, 3].includes(hits[0]) && !ctx.portableExcluded(n);
        assert.equal(staticAllowed, true, `${spec.key}: static AI should allow "${n}"`);
        const dynAllowed = aiFilters.some(p => ctx.portableMatch(n, p)) && !aiExcludes.some(p => ctx.portableMatch(n, p));
        assert.equal(dynAllowed, true, `${spec.key}: dynamic AI should allow "${n}"`);
      }
    });

    runTest(spec.key, "U: AI multiplier recognition, tie-break, and 5/3/2 cap", () => {
      const multCases = [
        ["🇺🇸 US 01 | 0.5x", 0.5],
        ["🇺🇸 US 01 | x0.5", 0.5],
        ["🇺🇸 US 01 | ×2", 2],
        ["🇺🇸 US 01 | 2×", 2],
        ["🇺🇸 US 01 | 倍率：1.5", 1.5],
        ["🇺🇸 US 01 | 倍率1.5ms", null],
        ["🇺🇸 US 01 | 倍率：1TB", null],
        ["🇺🇸 US 01 | x1.5ms", null],
        ["🇺🇸 LAX01", null],
        ["🇺🇸 SJC02", null],
        ["🇺🇸 US 01 2x3", null],
        ["🇺🇸 US -1x", null],
        ["🇺🇸 US-1x", 1],
        ["🇺🇸 US 0x", null]
      ];
      for (const [name, exp] of multCases) {
        assert.equal(ctx.portableMultiplier(name), exp, `${spec.key}: multiplier("${name}")`);
      }
      const proxies = [
        "🇺🇸 US-A 2x", "🇺🇸 US-B", "🇺🇸 US-C 专线", "🇺🇸 US-D 0.5x",
        "🇺🇸 US-E 0.5x 高速", "🇺🇸 US-F 1x", "🇺🇸 US-G 3x",
        "🇯🇵 JP-1", "🇯🇵 JP-2 0.2x", "🇯🇵 JP-3 专线", "🇯🇵 JP-4 2x",
        "🇸🇬 SG-1", "🇸🇬 SG-2 0.5x", "🇸🇬 SG-3 2x"
      ].map(name => ({ name, type: "ss", server: "192.0.2.9", port: 443 }));
      const out = ctx.main({ proxies });
      const ai = out["proxy-groups"].find(g => g.name === "⭐ AI专线");
      assert.deepEqual(plain(ai.proxies), [
        "🇺🇸 US-E 0.5x 高速", "🇺🇸 US-D 0.5x", "🇺🇸 US-C 专线", "🇺🇸 US-B", "🇺🇸 US-F 1x",
        "🇯🇵 JP-2 0.2x", "🇯🇵 JP-3 专线", "🇯🇵 JP-1",
        "🇸🇬 SG-2 0.5x", "🇸🇬 SG-1"
      ]);
    });
  }

  // W (direct): portableValidate catches every malformed reference class
  runTest(spec.key, "W: portableValidate rejects malformed groups, rules, providers, and DNS refs", () => {
    const baseDns = { "nameserver-policy": { "rule-set:Lan": ["https://223.5.5.5/dns-query"] } };
    const baseRp = { Lan: { proxy: "默认代理" } };
    const baseGroups = [{ name: "默认代理", type: "select", proxies: ["DIRECT"], "default-selected": "DIRECT" }];
    const baseRules = ["RULE-SET,Lan,DIRECT", "MATCH,默认代理"];
    assertThrowsWith(
      () => ctx.portableValidate(baseGroups.concat(baseGroups), baseRp, baseRules, baseDns, [], {}, [], null),
      "策略组名称重复",
      `${spec.key} duplicate group`
    );
    assertThrowsWith(
      () => ctx.portableValidate([{ name: "默认代理", type: "select", proxies: ["默认代理"] }], baseRp, baseRules, baseDns, [], {}, [], null),
      "直接引用了自身",
      `${spec.key} self group ref`
    );
    assertThrowsWith(
      () => ctx.portableValidate([{ name: "默认代理", type: "select", proxies: ["DIRECT"], "default-selected": "不存在" }], baseRp, baseRules, baseDns, [], {}, [], null),
      "default-selected",
      `${spec.key} invalid default-selected`
    );
    assertThrowsWith(
      () => ctx.portableValidate([{ name: "默认代理", type: "select", proxies: ["DIRECT"], "empty-fallback": "不存在" }], baseRp, baseRules, baseDns, [], {}, [], null),
      "empty-fallback",
      `${spec.key} invalid empty-fallback`
    );
    assertThrowsWith(
      () => ctx.portableValidate([{ name: "默认代理", type: "select", use: ["不存在源"] }], baseRp, baseRules, baseDns, [], {}, [], null),
      "proxy-provider",
      `${spec.key} invalid use`
    );
    assertThrowsWith(
      () => ctx.portableValidate(baseGroups, baseRp, ["RULE-SET,不存在集,DIRECT", "MATCH,默认代理"], baseDns, [], {}, [], null),
      "不存在的规则集",
      `${spec.key} invalid RULE-SET`
    );
    assertThrowsWith(
      () => ctx.portableValidate(baseGroups, baseRp, ["MATCH,不存在组"], baseDns, [], {}, [], null),
      "规则目标不存在",
      `${spec.key} invalid rule target`
    );
    assertThrowsWith(
      () => ctx.portableValidate(baseGroups, { Lan: { proxy: "不存在组" } }, baseRules, baseDns, [], {}, [], null),
      "规则集「Lan」的 proxy 不存在",
      `${spec.key} invalid rule-provider proxy`
    );
    assertThrowsWith(
      () => ctx.portableValidate(baseGroups, baseRp, baseRules, { "nameserver-policy": { "rule-set:Lan,缺失集": [] } }, [], {}, [], null),
      "DNS nameserver-policy 引用了不存在的规则集",
      `${spec.key} invalid DNS rule-set`
    );
    assertThrowsWith(
      () => ctx.portableValidate(
        [{ name: "A组", type: "select", proxies: ["B组"] }, { name: "B组", type: "select", proxies: ["A组"] }],
        { Lan: { proxy: "DIRECT" } }, ["MATCH,DIRECT"], baseDns, [], {}, [], null
      ),
      "循环引用",
      `${spec.key} group-only cycle`
    );
  });

  // Z. Determinism
  runTest(spec.key, "Z: repeated execution determinism", () => {
    const out1 = ctx.main({ proxies: makeStandardNodes() });
    const out2 = ctx.main({ proxies: makeStandardNodes() });
    assert.deepEqual(plain(out1), plain(out2));
  });

  // Check Y: validate failure does not mutate original config even with mixed valid/invalid entries
  runTest(spec.key, "Y: failed validation leaves original config untouched", () => {
    const orig = {
      mode: "global",
      port: 7890,
      hosts: { "a.local": "127.0.0.1" },
      "proxy-groups": [{ name: "旧组", type: "select", proxies: ["DIRECT"] }],
      proxies: [
        { name: "🇭🇰 HK 01", "dialer-proxy": "" },
        { name: "🇺🇸 US 01", "dialer-proxy": "旧组" }
      ]
    };
    assertNoPartialMutation(ctx, orig, "已被覆写移除的策略组「旧组」", `${spec.key} no mutation`);
  });

  // Performance benchmark
  if (!SKIP_BENCH) {
    const sizes = [100, 500, 2000, 5000];
    results.benchmarks[spec.key] = {};
    for (const sz of sizes) {
      const nodes = makeScaledNodes(sz);
      for (let w = 0; w < 2; w++) ctx.main({ proxies: nodes.slice() });
      const runs = sz >= 5000 ? 5 : 9;
      const times = [];
      for (let r = 0; r < runs; r++) {
        const t0 = performance.now();
        ctx.main({ proxies: nodes.slice() });
        times.push(Number((performance.now() - t0).toFixed(2)));
      }
      const sorted = times.slice().sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      const medianMs = Number((sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2).toFixed(2));
      results.benchmarks[spec.key][sz] = { runs, medianMs };
    }
  }
}

// Cross-version consistency check for PORTABLE_EXCLUSIONS
runTest("All", "T: PORTABLE_EXCLUSIONS identical across Full, Standard, Lite", () => {
  assert.deepEqual(exclusionArrays.Full, exclusionArrays.Standard);
  assert.deepEqual(exclusionArrays.Full, exclusionArrays.Lite);
});

const envInfo = {
  node: process.version,
  platform: process.platform,
  arch: process.arch,
  cpus: os.cpus().length,
  cpuModel: os.cpus()[0]?.model || "unknown"
};

if (JSON_OUT) {
  console.log(JSON.stringify({ env: envInfo, ...results }, null, 2));
} else {
  console.log(`NicoFlow v2.0.5 Regression Tests (Node ${envInfo.node}, ${envInfo.platform}/${envInfo.arch}, ${envInfo.cpus} CPUs)`);
  console.log(`Total: ${results.passed + results.failed + results.skipped}, Passed: ${results.passed}, Failed: ${results.failed}, Skipped: ${results.skipped}`);
  if (!SKIP_BENCH) {
    console.log("Benchmarks (median ms, warmup=2, runs=9 for <=2000 / 5 for 5000):");
    for (const spec of SCRIPTS) {
      const b = results.benchmarks[spec.key];
      console.log(`  ${spec.key}: 100=${b[100].medianMs}ms, 500=${b[500].medianMs}ms, 2000=${b[2000].medianMs}ms, 5000=${b[5000].medianMs}ms`);
    }
  }
  if (results.failed > 0) {
    console.error("\nFailures:");
    for (const f of results.failures) {
      console.error(`  [${f.version}] ${f.name}: ${f.message}`);
    }
  }
}

if (results.failed > 0) process.exit(1);
