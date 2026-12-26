/**
 * NicoFlow Lite
 * 日期：2026-12-27
 * 基准：NicoFlow v2.0.4（36 组 / 65 规则 / 27 规则集，已审计发布版）。
 * 定位：极简三组版——仅「默认代理 / 手动选择 / 自动选择」3 个策略组与
 *       Lan / AI规则 / ChinaLite 3 个规则集；无地区组、无业务组、无 AI 专线，
 *       不保证 AI / 流媒体固定出口，出口随自动选择（或手动选择）当前节点而定。
 * 入口仍为 main(config)，直接绑定到机场订阅配置，不含任何机场地址或节点凭据；
 * 不调用外部 JS、不传输用户配置；规则由客户端从固定公开 URL 更新。
 * 适配 FlClash（Concord Rust 内核）：全部 exclude-filter 正则不使用前后向环视，
 * 为 Rust regex 兼容写法；不使用 Smart 类型，自动选择为标准 url-test。
 * 规则集缓存路径与 v1 / v2 隔离（./ruleset/nico-flow-lite/）。
 * DNS / Sniffer / Hosts 保留基准行为，唯一调整：nameserver-policy 的
 * 国内规则集引用由 ChinaMax 改为 ChinaLite。
 */

var PORTABLE_SOURCES = {
  "Lan": "https://raw.githubusercontent.com/Amnesiash/ladder_rules_script/main/rules/mihomo/lan.yaml",
  "AI规则": "https://raw.githubusercontent.com/heimian0722-hash/clashrule/main/AI-Domain.yaml",
  "ChinaLite": "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo-lite/geosite/classical/cn.yaml"
};
// 规则集缓存文件名（稳定英文 slug，避免中文文件名与多版本互相覆盖缓存）。
var PORTABLE_SLUGS = { "Lan": "lan", "AI规则": "ai-general", "ChinaLite": "china-lite" };
// 多条表达式在 Mihomo / Concord 配置中以反引号分隔；逗号只用于用户输入分隔。
var PORTABLE_EXCLUSIONS = [
  "(?i)剩余|剩餘|已用|\\d+(?:\\.\\d+)?\\s*(?:GB|TB)(?:[^a-z]|$)|流量\\s*[:：]|traffic|remaining",
  "(?i)到期|过期|過期|有效期|expir",
  "(?i)重置|reset",
  "(?i)官网|官網|网址|網址|域名|公告|套餐|客服|群组|群組|频道|頻道|说明|說明|教程|失联|失聯|测试节点|測試節點|失效节点|失效節點|website|telegram|(?:^|[^a-z])tg(?:[^a-z]|$)"
];
var PORTABLE_NOTICE = PORTABLE_EXCLUSIONS.join("`");
// 图标复用基准对应图标：默认代理=Direct、手动选择=Available、自动选择=Auto（基准延迟优选同款）。
var PORTABLE_ICONS = {
  "默认代理": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Direct.png",
  "手动选择": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Available.png",
  "自动选择": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Auto.svg"
};
var PORTABLE_HEALTH = "https://www.gstatic.com/generate_204";
var PORTABLE_BUILTIN = ["DIRECT", "REJECT", "REJECT-DROP", "PASS", "COMPATIBLE", "GLOBAL"];

function portableUnique(a) { return a.filter(function (v, i) { return a.indexOf(v) === i; }); }
function portableObj(x) { return x && typeof x === "object" && !Array.isArray(x); }
// 全部正则均为 Rust regex 兼容写法（无环视）；脚本预筛选仅去除开头 (?i) 后以 i 标志匹配，与写入配置的表达式等价。
function portableMatch(s, pat) {
  return new RegExp(pat.replace(/^\(\?i\)/, ""), "i").test(s);
}
function portableExcluded(name) {
  return PORTABLE_EXCLUSIONS.some(function (p) { return portableMatch(name, p); });
}
function portableSelection(name, members, use, options, defaultSelected) {
  var obj = { name: name, type: "select", proxies: portableUnique(members) };
  if (use && use.length) obj.use = use.slice();
  if (options) Object.keys(options).forEach(function (k) { obj[k] = options[k]; });
  if (!obj.proxies.length && !(obj.use && obj.use.length)) obj.proxies = ["REJECT"];
  if (obj.proxies.length) obj["default-selected"] =
    obj.proxies.indexOf(defaultSelected) >= 0 ? defaultSelected : obj.proxies[0];
  return obj;
}
function portableAutomatic(name, members, use) {
  // 自动选择：标准 url-test（不用 Smart），全有效节点，900s 懒测速，tolerance 50；
  // 动态节点经 exclude-filter 排除伪节点；全部不可用/被过滤时 empty-fallback REJECT，
  // 不自动回退 DIRECT（DIRECT 仅供用户在默认代理中主动选择）。
  var obj = { name: name, type: "url-test", interval: 900, timeout: 5000, lazy: true,
    "max-failed-times": 2, url: PORTABLE_HEALTH, "expected-status": "204",
    tolerance: 50, "empty-fallback": "REJECT", "exclude-filter": PORTABLE_NOTICE };
  if (members.length) obj.proxies = portableUnique(members);
  if (use.length) obj.use = use.slice();
  if (!members.length && !use.length) obj.proxies = ["REJECT"];
  return obj;
}

function portableDNS() {
  var domestic = ["https://223.5.5.5/dns-query", "https://doh.pub/dns-query"];
  // 境外上游仅保留 Cloudflare 与 Google 两家 DoH；国内域名经 nameserver-policy 走国内 DoH。
  var foreign = ["https://1.1.1.1/dns-query", "https://dns.google/dns-query"];
  return {
    enable: true, listen: "127.0.0.1:1053", ipv6: false, "prefer-h3": false, "respect-rules": true,
    "use-system-hosts": false, "cache-algorithm": "arc", "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter": ["+.lan", "+.local", "+.msftconnecttest.com", "+.msftncsi.com",
      "localhost.ptlogin2.qq.com", "localhost.sec.qq.com", "+.in-addr.arpa", "+.ip6.arpa",
      "time.*.com", "time.*.gov", "pool.ntp.org", "localhost.work.weixin.qq.com",
      "captive.apple.com", "connect.rom.miui.com", "+.pool.ntp.org",
      "+.stun.*.*", "+.stun.*.*.*", "+.stun.*.*.*.*", "stun.l.google.com", "*.mcdn.bilivideo.cn"],
    "default-nameserver": ["223.5.5.5", "119.29.29.29"],
    nameserver: foreign, "proxy-server-nameserver": domestic.slice(),
    "direct-nameserver": domestic.slice(),
    "nameserver-policy": { "rule-set:Lan,ChinaLite": domestic.slice() }
  };
}
function portableSniffer() {
  return {
    enable: true, "force-dns-mapping": true, "parse-pure-ip": true, "override-destination": false,
    sniff: {
      HTTP: { ports: [80, "8080-8880"], "override-destination": true },
      TLS: { ports: [443, 8443] },
      QUIC: { ports: [443, 8443] }
    },
    "skip-domain": ["Mijia Cloud", "+.push.apple.com"]
  };
}
function portableProviders() {
  var p = {};
  Object.keys(PORTABLE_SOURCES).forEach(function (n) {
    p[n] = { type: "http", behavior: "classical", format: "yaml", interval: 86400,
      url: PORTABLE_SOURCES[n], path: "./ruleset/nico-flow-lite/" + PORTABLE_SLUGS[n] + ".yaml",
      proxy: "默认代理" };
  });
  return p;
}
function portableRules() {
  // 顺序：安全拒绝 → 私有网段/Lan 直连 → 进程与境外核心域名（默认代理）→ AI 规则集
  //      → 国内直连例外 → ChinaLite → GEOIP,CN → MATCH,默认代理。
  // 本地核心域名为保底：远程规则集缓存失效时仍有明确归属；每服务仅 1–3 条核心域名，
  // 不复制庞大列表。全部境外核心域名统一指向默认代理（无固定出口保证）。
  var rules = [
    "IP-CIDR,0.0.0.0/32,REJECT,no-resolve", "IP-CIDR6,::/128,REJECT,no-resolve",
    "AND,((IN-TYPE,TUN),(DST-PORT,853)),REJECT",
    // 私有网段内嵌直连，不依赖远程 Lan 规则集加载成功。
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve", "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve", "IP-CIDR,100.64.0.0/10,DIRECT,no-resolve",
    "IP-CIDR,169.254.0.0/16,DIRECT,no-resolve",
    "IP-CIDR6,fc00::/7,DIRECT,no-resolve", "IP-CIDR6,fe80::/10,DIRECT,no-resolve",
    "RULE-SET,Lan,DIRECT",
    // 应用进程规则直接内嵌（无 inline 提供器），先于域名规则匹配。
    "PROCESS-NAME,com.openai.chatgpt,默认代理", "PROCESS-NAME,com.anthropic.claude,默认代理",
    "PROCESS-NAME,com.facebook.aura,默认代理", "PROCESS-NAME,com.google.android.apps.bard,默认代理",
    "PROCESS-NAME,com.instagram.barcelona,默认代理", "PROCESS-NAME,com.instagram.android,默认代理",
    // AI 核心域名（基准清单：ChatGPT / Claude / Muse / Gemini）。
    "DOMAIN-SUFFIX,chatgpt.com,默认代理", "DOMAIN-SUFFIX,openai.com,默认代理",
    "DOMAIN-SUFFIX,oaistatic.com,默认代理", "DOMAIN-SUFFIX,oaiusercontent.com,默认代理",
    "DOMAIN-SUFFIX,sora.com,默认代理", "DOMAIN-SUFFIX,claude.ai,默认代理",
    "DOMAIN-SUFFIX,claude.com,默认代理", "DOMAIN-SUFFIX,anthropic.com,默认代理",
    "DOMAIN-SUFFIX,claudeusercontent.com,默认代理",
    "DOMAIN-SUFFIX,gemini.google.com,默认代理", "DOMAIN-SUFFIX,aistudio.google.com,默认代理",
    "DOMAIN-SUFFIX,generativelanguage.googleapis.com,默认代理",
    "DOMAIN-SUFFIX,muse.ai,默认代理", "DOMAIN-SUFFIX,meta.ai,默认代理",
    "DOMAIN-SUFFIX,metaaiusercontent.com,默认代理",
    // Threads / Instagram 核心域名（基准清单）；不内嵌 fbcdn.net 等 Meta 共享 CDN。
    "DOMAIN-SUFFIX,threads.net,默认代理", "DOMAIN-SUFFIX,threads.com,默认代理",
    "DOMAIN-SUFFIX,instagram.com,默认代理", "DOMAIN-SUFFIX,cdninstagram.com,默认代理",
    "DOMAIN-SUFFIX,ig.me,默认代理",
    // 补充核心域名（每服务 1–3 条主域名/CDN 域名，清单见 lite-notes.md）。
    "DOMAIN-SUFFIX,google.com,默认代理", "DOMAIN-SUFFIX,googleapis.com,默认代理",
    "DOMAIN-SUFFIX,gstatic.com,默认代理",
    "DOMAIN-SUFFIX,youtube.com,默认代理", "DOMAIN-SUFFIX,youtu.be,默认代理",
    "DOMAIN-SUFFIX,googlevideo.com,默认代理",
    "DOMAIN-SUFFIX,x.com,默认代理", "DOMAIN-SUFFIX,twitter.com,默认代理",
    "DOMAIN-SUFFIX,twimg.com,默认代理",
    "DOMAIN-SUFFIX,reddit.com,默认代理", "DOMAIN-SUFFIX,redd.it,默认代理",
    "DOMAIN-SUFFIX,redditmedia.com,默认代理",
    "DOMAIN-SUFFIX,telegram.org,默认代理", "DOMAIN-SUFFIX,t.me,默认代理",
    "DOMAIN-SUFFIX,telegra.ph,默认代理",
    "DOMAIN-SUFFIX,netflix.com,默认代理", "DOMAIN-SUFFIX,nflxvideo.net,默认代理",
    "DOMAIN-SUFFIX,nflximg.net,默认代理",
    "DOMAIN-SUFFIX,disneyplus.com,默认代理", "DOMAIN-SUFFIX,disney.com,默认代理",
    "DOMAIN-SUFFIX,tiktok.com,默认代理", "DOMAIN-SUFFIX,tiktokv.com,默认代理",
    "DOMAIN-SUFFIX,tiktokcdn.com,默认代理",
    "DOMAIN-SUFFIX,spotify.com,默认代理", "DOMAIN-SUFFIX,scdn.co,默认代理",
    "DOMAIN-SUFFIX,spotifycdn.com,默认代理",
    "DOMAIN-SUFFIX,github.com,默认代理", "DOMAIN-SUFFIX,githubusercontent.com,默认代理",
    "DOMAIN-SUFFIX,githubassets.com,默认代理",
    // AI 远程规则集（覆盖本地清单之外的 AI 服务域名）。
    "RULE-SET,AI规则,默认代理",
    // 国内直连例外：BiliBili 核心域名。ChinaLite 已含 bilibili.com，此处本地保底防
    // 规则集加载失败时落入 MATCH 走代理（国内 CDN 绕行/地区限定内容异常）；
    // 位于 ChinaLite 与 GEOIP 之前但目标同为 DIRECT，不改变正常路径结果。
    "DOMAIN-SUFFIX,bilibili.com,DIRECT", "DOMAIN-SUFFIX,hdslb.com,DIRECT",
    "DOMAIN-SUFFIX,bilivideo.com,DIRECT",
    "RULE-SET,ChinaLite,DIRECT",
    "GEOIP,CN,DIRECT",
    "MATCH,默认代理"
  ];
  return rules;
}
// 引用完整性自检：规则目标、RULE-SET 名称、组成员、规则集 proxy 必须全部可解析，
// 否则中止生成（内部不变量，正常路径不会触发）。
function portableValidate(groups, providers, rules, everyName) {
  var groupNames = groups.map(function (g) { return g.name; });
  var targets = groupNames.concat(PORTABLE_BUILTIN);
  groups.forEach(function (g) {
    (g.proxies || []).forEach(function (m) {
      if (everyName.indexOf(m) < 0 && targets.indexOf(m) < 0)
        throw Error("策略组「" + g.name + "」引用了不存在的成员：" + m);
    });
    if (g["empty-fallback"] && targets.indexOf(g["empty-fallback"]) < 0)
      throw Error("策略组「" + g.name + "」的 empty-fallback 不存在：" + g["empty-fallback"]);
  });
  Object.keys(providers).forEach(function (n) {
    if (targets.indexOf(providers[n].proxy) < 0)
      throw Error("规则集「" + n + "」的 proxy 不存在：" + providers[n].proxy);
  });
  rules.forEach(function (r) {
    var body = r.replace(/,no-resolve$/, "");
    var ok = targets.some(function (t) {
      return body === "MATCH," + t || body.slice(-(t.length + 1)) === "," + t;
    });
    if (!ok) throw Error("规则目标不存在：" + r);
    if (body.indexOf("RULE-SET,") === 0) {
      var setName = body.split(",")[1];
      if (!Object.prototype.hasOwnProperty.call(providers, setName))
        throw Error("规则引用了不存在的规则集：" + r);
    }
  });
}

function main(config) {
  if (!portableObj(config)) throw Error("机场配置必须是一个对象");
  var nodes = Array.isArray(config.proxies) ? config.proxies : [];
  var providers = portableObj(config["proxy-providers"]) ? config["proxy-providers"] : {};
  var providerNames = Object.keys(providers);
  var everyName = nodes.filter(function (p) {
    return portableObj(p) && typeof p.name === "string" && p.name.trim();
  }).map(function (p) { return p.name; });
  // 有效节点：排除通知/伪节点（剩余流量、到期、官网公告等）与内置名；不限地区与总数，
  // 中转多地区歧义节点同样保留在手动/自动选择中可用（Lite 无地区分类，不推断出口）。
  var real = portableUnique(everyName.filter(function (n) {
    return !portableExcluded(n) && PORTABLE_BUILTIN.indexOf(n) < 0;
  }));
  if (!real.length && !providerNames.length)
    throw Error("机场配置中没有可供选择的真实节点或 proxy-providers");
  if (everyName.length !== portableUnique(everyName).length)
    throw Error("机场配置的节点名称有重复，请先处理原订阅");

  var groups = [];
  // 1 默认代理：总入口，默认自动选择；DIRECT 仅供用户主动选择，不作故障自动回退。
  groups.push(portableSelection("默认代理", ["自动选择", "手动选择", "DIRECT"], null, null, "自动选择"));
  // 2 手动选择：全有效节点（静态 + 动态 Provider），默认首个有效节点；
  //    纯动态时脚本阶段拿不到远端列表，默认项由内核按 Provider 顺序决定。
  groups.push(portableSelection("手动选择", real, providerNames,
    { "empty-fallback": "REJECT", "exclude-filter": PORTABLE_NOTICE }, real[0]));
  // 3 自动选择：url-test 全有效节点。
  groups.push(portableAutomatic("自动选择", real, providerNames));
  groups.forEach(function (g) {
    if (PORTABLE_ICONS[g.name]) g.icon = PORTABLE_ICONS[g.name];
  });

  // 避免机场节点与生成组重名导致内核解析错误。不要静默改节点名或节点凭据。
  var groupNames = groups.map(function (g) { return g.name; });
  everyName.forEach(function (n) {
    if (groupNames.indexOf(n) >= 0)
      throw Error("机场存在与模板策略组重名的节点：" + n + "；请在机场配置中改名后再导入");
  });
  // 链式代理如果依赖原机场组，不猜测或静默修改其出口；发现缺失时明确报错。
  nodes.forEach(function (p) {
    if (portableObj(p) && typeof p["dialer-proxy"] === "string" &&
        everyName.concat(groupNames, PORTABLE_BUILTIN).indexOf(p["dialer-proxy"]) < 0)
      throw Error("机场的链式代理依赖了模板未包含的旧策略组，请先保留或改写该链路");
  });
  // 链式代理循环检测：节点与策略组统一有向图（组→成员、节点 dialer-proxy→目标）。
  // 确认循环即中止生成并报告路径（仅名称，不含服务器/凭据）；不静默修改机场参数。
  // 远程 Provider 内部节点的 dialer-proxy 在脚本阶段不可见，无法完整验证。
  (function () {
    // 无原型映射：节点名为 __proto__/constructor 等特殊属性名时不被原型机制干扰。
    var graph = Object.create(null);
    groups.forEach(function (g) {
      graph[g.name] = (g.proxies || []).filter(function (m) {
        return everyName.indexOf(m) >= 0 || groupNames.indexOf(m) >= 0;
      });
    });
    nodes.forEach(function (p) {
      if (portableObj(p) && typeof p.name === "string" && p.name.trim()) {
        var t = p["dialer-proxy"];
        graph[p.name] = (typeof t === "string" &&
          (everyName.indexOf(t) >= 0 || groupNames.indexOf(t) >= 0)) ? [t] : [];
      }
    });
    var WHITE = 0, GRAY = 1, BLACK = 2, color = Object.create(null), stack = [];
    Object.keys(graph).forEach(function (n) { color[n] = WHITE; });
    function visit(start) {
      // 迭代 DFS，避免长链递归溢出；stack 保存当前路径用于报告循环。
      var work = [[start, 0]];
      color[start] = GRAY; stack.push(start);
      while (work.length) {
        var frame = work[work.length - 1], node = frame[0], edges = graph[node] || [];
        if (frame[1] >= edges.length) { color[node] = BLACK; stack.pop(); work.pop(); continue; }
        var next = edges[frame[1]++];
        if (color[next] === GRAY) {
          var cycle = stack.slice(stack.indexOf(next)).concat([next]);
          throw Error("检测到链式代理循环引用：" + cycle.join(" → ") +
            "；请修正机场配置中的 dialer-proxy 链路后重试");
        }
        if (color[next] === WHITE) { color[next] = GRAY; stack.push(next); work.push([next, 0]); }
      }
    }
    Object.keys(graph).forEach(function (n) { if (color[n] === WHITE) visit(n); });
  })();

  var ruleProviders = portableProviders();
  var rules = portableRules();
  portableValidate(groups, ruleProviders, rules, everyName);

  // 覆盖策略、规则、规则源、DNS 及 sniffer；保留 proxies、proxy-providers、hosts、端口等其余原始参数。
  config.mode = "rule";
  config.dns = portableDNS();
  config.sniffer = portableSniffer();
  config["find-process-mode"] = "strict";
  config["proxy-groups"] = groups;
  config["rule-providers"] = ruleProviders;
  config.rules = rules;
  return config;
}
