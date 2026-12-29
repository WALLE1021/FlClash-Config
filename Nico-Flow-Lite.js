/**
 * NicoFlow Lite v2.0.5
 * 日期：2026-12-29
 * 定位：极简三组版——仅「默认代理 / 手动选择 / 自动选择」3 个策略组与
 *       Lan / AI规则 / ChinaLite 3 个规则集；无地区组、无业务组、无 AI 专线，
 *       不保证 AI / 流媒体固定出口，出口随自动选择（或手动选择）当前节点而定。
 * v2.0.5 稳定性修复：
 *   - 完善运行时引用校验，新增 proxy-providers.*.proxy / override.dialer-proxy
 *     失效引用检测与确定性下载依赖循环检测；
 *   - 公告节点排除规则补充英文边界与语境判断（避免误删 Preset、Telegram 专线、10GB 专线等）；
 *   - 节点与内置保留名冲突提前报错；空 dialer-proxy 按未设置处理且校验失败不改原配置；
 *   - 纯动态 Provider 模式下 select 组省略空 proxies 数组与无效 default-selected。
 * 入口仍为 main(config)，直接绑定到机场订阅配置，不含任何机场地址或节点凭据；
 * 不调用外部 JS、不传输用户配置；规则由客户端从固定公开 URL 更新。
 * 适配 FlClash（Concord Rust 内核）：全部 exclude-filter 正则不使用前后向环视与反向引用，
 * 为 Rust regex 兼容写法；不使用 Smart 类型，自动选择为标准 url-test。
 * 规则集缓存路径独立隔离（./ruleset/nico-flow-lite/）。
 * DNS / Sniffer / Hosts 保持基准行为，nameserver-policy 国内规则集引用为 ChinaLite。
 */

var PORTABLE_SOURCES = {
  "Lan": "https://raw.githubusercontent.com/Amnesiash/ladder_rules_script/main/rules/mihomo/lan.yaml",
  "AI规则": "https://raw.githubusercontent.com/heimian0722-hash/clashrule/main/AI-Domain.yaml",
  "ChinaLite": "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo-lite/geosite/classical/cn.yaml"
};
// 规则集缓存文件名（稳定英文 slug，避免中文文件名与多版本互相覆盖缓存）。
var PORTABLE_SLUGS = { "Lan": "lan", "AI规则": "ai-general", "ChinaLite": "china-lite" };
// 多条表达式在 Mihomo / Concord 配置中以反引号分隔；逗号只用于用户输入分隔。
// 流量/容量、reset、expir、telegram/tg 均结合严格边界或公告语境，避免误删真实节点。
var PORTABLE_EXCLUSIONS = [
  "(?i)剩余|剩餘|已用|流量\\s*[:：]|^\\s*\\d+(?:\\.\\d+)?\\s*(?:GB|TB)\\s*$|\\d+(?:\\.\\d+)?\\s*(?:GB|TB)\\s*/\\s*\\d+(?:\\.\\d+)?\\s*(?:GB|TB)(?:[^a-z]|$)|(?:流量|可用|余额|餘額|用量|消耗|quota|data|used|left)\\s*[:：]?\\s*\\d+(?:\\.\\d+)?\\s*(?:GB|TB)(?:[^a-z]|$)|\\d+(?:\\.\\d+)?\\s*(?:GB|TB)\\s*(?:可用|剩余|剩餘|已用|left|used|remaining|total)|(?:^|[^a-z])(?:traffic|remaining)(?:[^a-z]|$)",
  "(?i)到期|过期|過期|有效期|(?:^|[^a-z])expir(?:e|ed|es|ing|y|ation)?(?:[^a-z]|$)",
  "(?i)重置|(?:^|[^a-z])reset(?:[^a-z]|$)",
  "(?i)官网|官網|网址|網址|域名|公告|套餐|客服|群组|群組|频道|頻道|说明|說明|教程|失联|失聯|测试节点|測試節點|失效节点|失效節點|(?:^|[^a-z])website(?:[^a-z]|$)|(?:^|[^a-z])(?:telegram|tg)\\s*(?:群|群组|群組|频道|頻道|客服|公告|通知|bot|group|channel|support|official|link|t\\.me|https?://|@|[:：])|(?:群|群组|群組|频道|頻道|客服|公告|通知|联系|聯繫|关注|關注|加入|官网|官網|官方|防失联|防失聯)\\s*[:：]?\\s*(?:telegram|tg)(?:[^a-z]|$)|^\\s*(?:https?://|t\\.me/)\\S*\\s*$"
];
var PORTABLE_NOTICE = PORTABLE_EXCLUSIONS.join("`");
// 图标复用基准对应图标：默认代理=Direct、手动选择=Available、自动选择=Auto（延迟优选同款）。
var PORTABLE_ICONS = {
  "默认代理": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Direct.png",
  "手动选择": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Available.png",
  "自动选择": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Auto.svg"
};
var PORTABLE_HEALTH = "https://www.gstatic.com/generate_204";
var PORTABLE_BUILTIN = ["DIRECT", "REJECT", "REJECT-DROP", "PASS", "COMPATIBLE", "GLOBAL"];

function portableUnique(a) { return a.filter(function (v, i) { return a.indexOf(v) === i; }); }
function portableObj(x) { return x && typeof x === "object" && !Array.isArray(x); }
function portableHas(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function portableSet(list) {
  var m = Object.create(null);
  (list || []).forEach(function (k) { m[k] = true; });
  return m;
}
function portableCloneObj(o) {
  var copy = {};
  Object.keys(o).forEach(function (k) { copy[k] = o[k]; });
  return copy;
}
// 全部正则均为 Rust regex 兼容写法（无环视）；脚本预筛选仅去除开头 (?i) 后以 i 标志匹配，与写入配置的表达式等价。
function portableMatch(s, pat) {
  return new RegExp(pat.replace(/^\(\?i\)/, ""), "i").test(s);
}
function portableExcluded(name) {
  return PORTABLE_EXCLUSIONS.some(function (p) { return portableMatch(name, p); });
}
function portableSelection(name, members, use, options, defaultSelected) {
  var uniqueMembers = portableUnique(members || []);
  var hasUse = Array.isArray(use) && use.length > 0;
  var obj = { name: name, type: "select" };
  if (uniqueMembers.length) obj.proxies = uniqueMembers;
  if (hasUse) obj.use = use.slice();
  if (options) Object.keys(options).forEach(function (k) { obj[k] = options[k]; });
  if (!uniqueMembers.length && !hasUse) obj.proxies = ["REJECT"];
  if (obj.proxies && obj.proxies.length) obj["default-selected"] =
    obj.proxies.indexOf(defaultSelected) >= 0 ? defaultSelected : obj.proxies[0];
  return obj;
}
function portableAutomatic(name, members, use) {
  // 自动选择：标准 url-test（不用 Smart），全有效节点，900s 懒测速，tolerance 50；
  // 动态节点经 exclude-filter 排除伪节点；无符合条件的成员时 empty-fallback 为 REJECT，
  // 不自动回退 DIRECT（DIRECT 仅供用户在默认代理中主动选择）；有成员但测速全失败时行为由内核决定。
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
    // 补充核心域名（每服务 1–3 条主域名/CDN 域名，作为远程规则缺失时的本地保底）。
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
// 解析单条分流规则的目标策略与 RULE-SET 名称（兼容 no-resolve、AND/OR/NOT、MATCH）。
function portableRuleInfo(rule) {
  if (typeof rule !== "string" || !rule.trim()) throw Error("分流规则必须是非空字符串");
  var body = rule.replace(/,no-resolve$/, "");
  var depth = 0, lastComma = -1;
  for (var i = 0; i < body.length; i++) {
    var ch = body.charAt(i);
    if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      if (depth < 0) throw Error("分流规则括号不匹配：" + rule);
    } else if (ch === "," && depth === 0) lastComma = i;
  }
  if (depth !== 0) throw Error("分流规则括号不匹配：" + rule);
  if (lastComma < 0) throw Error("分流规则格式无效：" + rule);
  var target = body.slice(lastComma + 1);
  if (!target) throw Error("分流规则缺少目标策略：" + rule);
  var ruleSet = null;
  if (body.indexOf("RULE-SET,") === 0) {
    var parts = body.split(",");
    if (parts.length < 3 || !parts[1]) throw Error("RULE-SET 规则格式无效：" + rule);
    ruleSet = parts[1];
  }
  return { target: target, ruleSet: ruleSet };
}
// 统一运行时引用完整性与循环依赖校验（全部在写回 config 前完成，失败不留下部分覆写）。
function portableValidate(groups, ruleProviders, rules, dns, nodes, proxyProviders, everyName, oldGroupMap) {
  var builtinMap = portableSet(PORTABLE_BUILTIN);
  var everyNameMap = portableSet(everyName);
  var providerNames = Object.keys(proxyProviders);
  var providerMap = portableSet(providerNames);
  var ruleProviderMap = portableSet(Object.keys(ruleProviders));
  var groupMap = Object.create(null);
  var groupByName = Object.create(null);

  // 1. 策略组重名 & 2. 节点与策略组重名检查。
  groups.forEach(function (g) {
    if (!portableObj(g) || typeof g.name !== "string" || !g.name.trim())
      throw Error("生成的策略组缺少有效名称");
    if (groupMap[g.name]) throw Error("策略组名称重复：" + g.name);
    groupMap[g.name] = true;
    groupByName[g.name] = g;
  });
  everyName.forEach(function (n) {
    if (groupMap[n])
      throw Error("机场存在与模板策略组重名的节点：" + n + "；请在机场配置中改名后再导入");
  });

  function isLegalTarget(name) {
    return !!(everyNameMap[name] || groupMap[name] || builtinMap[name]);
  }
  function isGroupOrBuiltin(name) {
    return !!(groupMap[name] || builtinMap[name]);
  }
  function formatInvalidRef(ownerLabel, field, target) {
    if (oldGroupMap && oldGroupMap[target]) {
      return ownerLabel + "的 " + field + " 引用了已被覆写移除的策略组「" + target + "」，请检查原始订阅配置";
    }
    return ownerLabel + "的 " + field + " 引用了不存在的节点或策略组「" + target + "」，请检查原始订阅配置";
  }

  // 3–8. 策略组成员、自引用、default-selected、empty-fallback 与 use 校验。
  groups.forEach(function (g) {
    var members = Array.isArray(g.proxies) ? g.proxies : [];
    members.forEach(function (m) {
      if (m === g.name)
        throw Error("策略组「" + g.name + "」直接引用了自身");
      if (!isLegalTarget(m))
        throw Error("策略组「" + g.name + "」引用了不存在的成员：" + m);
    });
    if (portableHas(g, "default-selected")) {
      if (!members.length || members.indexOf(g["default-selected"]) < 0)
        throw Error("策略组「" + g.name + "」的 default-selected 不是合法候选项：" + g["default-selected"]);
    }
    if (g["empty-fallback"] && !isLegalTarget(g["empty-fallback"]))
      throw Error("策略组「" + g.name + "」的 empty-fallback 不存在：" + g["empty-fallback"]);
    (Array.isArray(g.use) ? g.use : []).forEach(function (u) {
      if (typeof u !== "string" || !providerMap[u])
        throw Error("策略组「" + g.name + "」的 use 引用了不存在的 proxy-provider：" + u);
    });
  });

  // 9–11. 规则目标与 RULE-SET 引用校验。
  rules.forEach(function (r) {
    var info = portableRuleInfo(r);
    if (!isGroupOrBuiltin(info.target))
      throw Error("规则目标不存在：" + r);
    if (info.ruleSet !== null && !ruleProviderMap[info.ruleSet])
      throw Error("规则引用了不存在的规则集：" + r);
  });

  // 12. rule-providers.*.proxy 校验。
  Object.keys(ruleProviders).forEach(function (n) {
    var px = ruleProviders[n] && ruleProviders[n].proxy;
    if (typeof px !== "string" || !isGroupOrBuiltin(px))
      throw Error("规则集「" + n + "」的 proxy 不存在：" + px);
  });

  // 14. DNS nameserver-policy 中 rule-set 引用校验。
  var nsPolicy = portableObj(dns) && portableObj(dns["nameserver-policy"]) ? dns["nameserver-policy"] : {};
  Object.keys(nsPolicy).forEach(function (k) {
    if (k.indexOf("rule-set:") === 0) {
      k.slice(9).split(",").forEach(function (rawName) {
        var setName = rawName.trim();
        if (!setName || !ruleProviderMap[setName])
          throw Error("DNS nameserver-policy 引用了不存在的规则集：" + setName);
      });
    }
  });

  // 15. 静态节点 dialer-proxy 校验与空值标记（不直接修改原始节点对象）。
  var nodeDialer = Object.create(null);
  var strippedNodeIndexes = Object.create(null);
  var hasStrippedNode = false;
  nodes.forEach(function (p, idx) {
    if (!portableObj(p)) return;
    var nodeName = (typeof p.name === "string" && p.name.trim()) ? p.name : null;
    var label = nodeName ? "节点「" + nodeName + "」" : "节点[" + idx + "]";
    if (!portableHas(p, "dialer-proxy") || p["dialer-proxy"] === undefined) return;
    var raw = p["dialer-proxy"];
    if (typeof raw !== "string")
      throw Error(label + "的 dialer-proxy 必须是字符串");
    if (!raw.trim()) {
      strippedNodeIndexes[idx] = true;
      hasStrippedNode = true;
      return;
    }
    if (!isLegalTarget(raw))
      throw Error(formatInvalidRef(label, "dialer-proxy", raw));
    if (nodeName && (everyNameMap[raw] || groupMap[raw])) nodeDialer[nodeName] = raw;
  });

  // 13. 动态订阅 proxy-providers.*.proxy 与 override.dialer-proxy 校验与空值标记。
  var providerProxy = Object.create(null);
  var providerDialer = Object.create(null);
  var strippedProviderProxy = Object.create(null);
  var strippedProviderDialer = Object.create(null);
  var hasProviderCopy = false;
  providerNames.forEach(function (pname) {
    var pv = proxyProviders[pname];
    if (!portableObj(pv)) return;
    var label = "动态订阅「" + pname + "」";
    if (portableHas(pv, "proxy") && pv.proxy !== undefined) {
      if (typeof pv.proxy !== "string")
        throw Error(label + "的 proxy 必须是字符串");
      if (!pv.proxy.trim()) {
        strippedProviderProxy[pname] = true;
        hasProviderCopy = true;
      } else if (!isLegalTarget(pv.proxy)) {
        throw Error(formatInvalidRef(label, "proxy", pv.proxy));
      } else {
        providerProxy[pname] = pv.proxy;
      }
    }
    if (portableObj(pv.override) && portableHas(pv.override, "dialer-proxy") && pv.override["dialer-proxy"] !== undefined) {
      var od = pv.override["dialer-proxy"];
      if (typeof od !== "string")
        throw Error(label + "的 override.dialer-proxy 必须是字符串");
      if (!od.trim()) {
        strippedProviderDialer[pname] = true;
        hasProviderCopy = true;
      } else if (!isLegalTarget(od)) {
        throw Error(formatInvalidRef(label, "override.dialer-proxy", od));
      } else {
        providerDialer[pname] = od;
      }
    }
  });

  // 16. 策略组与静态链式代理循环检测（无原型映射 + 迭代式 DFS，避免原型污染与递归溢出）。
  (function () {
    var graph = Object.create(null);
    groups.forEach(function (g) {
      graph[g.name] = (Array.isArray(g.proxies) ? g.proxies : []).filter(function (m) {
        return everyNameMap[m] || groupMap[m];
      });
    });
    everyName.forEach(function (n) {
      graph[n] = nodeDialer[n] ? [nodeDialer[n]] : [];
    });
    var WHITE = 0, GRAY = 1, BLACK = 2, color = Object.create(null), stack = [];
    Object.keys(graph).forEach(function (n) { color[n] = WHITE; });
    function visit(start) {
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

  // Provider 确定性下载依赖 / override.dialer-proxy 循环检测：
  // 仅在目标没有任何独立于该 Provider 的有效出口（含 DIRECT、独立静态节点、独立 Provider）
  // 且确实可抵达该 Provider 时才判定为确定循环；存在其他有效出口时视为潜在依赖，不误报。
  function nodeKey(n) { return "N:" + n; }
  function groupKey(g) { return "G:" + g; }
  function provKey(p) { return "P:" + p; }
  function targetToKey(t) {
    if (groupMap[t]) return groupKey(t);
    if (everyNameMap[t]) return nodeKey(t);
    return null;
  }
  function findProviderPath(startKey, targetProv) {
    var goal = provKey(targetProv);
    var visited = Object.create(null);
    var parent = Object.create(null);
    var queue = [startKey];
    visited[startKey] = true;
    parent[startKey] = null;
    var head = 0;
    while (head < queue.length) {
      var cur = queue[head++];
      var nexts = [];
      if (cur.indexOf("G:") === 0) {
        var g = groupByName[cur.slice(2)];
        (Array.isArray(g.proxies) ? g.proxies : []).forEach(function (m) {
          var mk = targetToKey(m);
          if (mk) nexts.push(mk);
        });
        (Array.isArray(g.use) ? g.use : []).forEach(function (u) {
          nexts.push(provKey(u));
        });
      } else if (cur.indexOf("N:") === 0) {
        var nd = nodeDialer[cur.slice(2)];
        var nk = nd ? targetToKey(nd) : null;
        if (nk) nexts.push(nk);
      } else if (cur.indexOf("P:") === 0) {
        var pn = cur.slice(2);
        var ppk = providerProxy[pn] ? targetToKey(providerProxy[pn]) : null;
        var pdk = providerDialer[pn] ? targetToKey(providerDialer[pn]) : null;
        if (ppk) nexts.push(ppk);
        if (pdk) nexts.push(pdk);
      }
      for (var i = 0; i < nexts.length; i++) {
        var nx = nexts[i];
        if (nx === goal) {
          var path = [targetProv, cur.slice(2), targetProv];
          var p = parent[cur];
          while (p !== null) {
            path.splice(1, 0, p.slice(2));
            p = parent[p];
          }
          return path;
        }
        if (!visited[nx]) {
          visited[nx] = true;
          parent[nx] = cur;
          queue.push(nx);
        }
      }
    }
    return null;
  }
  function canTargetEscape(targetName, targetProv) {
    var canEscape = Object.create(null);
    ["DIRECT", "PASS", "COMPATIBLE", "GLOBAL"].forEach(function (b) { canEscape[b] = true; });
    function isEscaped(name) {
      if (canEscape[name]) return true;
      var k = targetToKey(name);
      return !!(k && canEscape[k]);
    }
    var changed = true;
    while (changed) {
      changed = false;
      everyName.forEach(function (n) {
        var k = nodeKey(n);
        if (canEscape[k]) return;
        var d = nodeDialer[n];
        if (!d || isEscaped(d)) {
          canEscape[k] = true;
          changed = true;
        }
      });
      providerNames.forEach(function (pn) {
        if (pn === targetProv) return;
        var k = provKey(pn);
        if (canEscape[k]) return;
        var px = providerProxy[pn];
        var dl = providerDialer[pn];
        var pxOk = !px || isEscaped(px);
        var dlOk = !dl || isEscaped(dl);
        if (pxOk && dlOk) {
          canEscape[k] = true;
          changed = true;
        }
      });
      groups.forEach(function (g) {
        var k = groupKey(g.name);
        if (canEscape[k]) return;
        var ok = (Array.isArray(g.proxies) ? g.proxies : []).some(function (m) {
          return isEscaped(m);
        }) || (Array.isArray(g.use) ? g.use : []).some(function (u) {
          return canEscape[provKey(u)];
        });
        if (ok) {
          canEscape[k] = true;
          changed = true;
        }
      });
    }
    return isEscaped(targetName);
  }
  providerNames.forEach(function (pname) {
    var checks = [
      { field: "proxy", target: providerProxy[pname] },
      { field: "override.dialer-proxy", target: providerDialer[pname] }
    ];
    checks.forEach(function (item) {
      if (!item.target) return;
      if (canTargetEscape(item.target, pname)) return;
      var tk = targetToKey(item.target);
      var cycle = tk ? findProviderPath(tk, pname) : null;
      if (cycle) {
        throw Error("检测到动态订阅「" + pname + "」的 " + item.field +
          " 存在确定的依赖循环：" + cycle.join(" → ") + "；请检查原始订阅配置");
      }
    });
  });

  // 仅在全部校验通过后才构造需要规范化的浅拷贝（不修改原始节点或 Provider 对象）。
  var cleanProxies = null;
  if (hasStrippedNode) {
    cleanProxies = nodes.map(function (p, idx) {
      if (!strippedNodeIndexes[idx]) return p;
      var copy = portableCloneObj(p);
      delete copy["dialer-proxy"];
      return copy;
    });
  }
  var cleanProviders = null;
  if (hasProviderCopy) {
    cleanProviders = {};
    Object.keys(proxyProviders).forEach(function (pname) {
      var pv = proxyProviders[pname];
      if (!strippedProviderProxy[pname] && !strippedProviderDialer[pname]) {
        cleanProviders[pname] = pv;
        return;
      }
      var copy = portableCloneObj(pv);
      if (strippedProviderProxy[pname]) delete copy.proxy;
      if (strippedProviderDialer[pname]) {
        var ov = portableCloneObj(copy.override);
        delete ov["dialer-proxy"];
        copy.override = ov;
      }
      cleanProviders[pname] = copy;
    });
  }
  return { cleanProxies: cleanProxies, cleanProviders: cleanProviders };
}

function main(config) {
  if (!portableObj(config)) throw Error("机场配置必须是一个对象");
  var nodes = Array.isArray(config.proxies) ? config.proxies : [];
  var providers = portableObj(config["proxy-providers"]) ? config["proxy-providers"] : {};
  var providerNames = Object.keys(providers);
  var builtinMap = portableSet(PORTABLE_BUILTIN);
  var oldGroupMap = Object.create(null);
  if (Array.isArray(config["proxy-groups"])) {
    config["proxy-groups"].forEach(function (og) {
      if (portableObj(og) && typeof og.name === "string" && og.name.trim()) oldGroupMap[og.name] = true;
    });
  }
  var everyName = nodes.filter(function (p) {
    return portableObj(p) && typeof p.name === "string" && p.name.trim();
  }).map(function (p) { return p.name; });
  if (everyName.length !== portableUnique(everyName).length)
    throw Error("机场配置的节点名称有重复，请先处理原订阅");
  everyName.forEach(function (n) {
    if (builtinMap[n])
      throw Error("机场存在与内置保留策略重名的节点：" + n + "；请在机场配置中改名后再导入");
  });
  // 有效节点：排除通知/伪节点（剩余流量、到期、公告等）与内置名；不限地区与总数，
  // 中转多地区歧义节点同样保留在手动/自动选择中可用（Lite 无地区分类，不推断出口）。
  var real = portableUnique(everyName.filter(function (n) {
    return !portableExcluded(n) && !builtinMap[n];
  }));
  if (!real.length && !providerNames.length)
    throw Error("机场配置中没有可供选择的真实节点或 proxy-providers");

  var groups = [];
  // 1 默认代理：总入口，默认自动选择；DIRECT 仅供用户主动选择，不作故障自动回退。
  groups.push(portableSelection("默认代理", ["自动选择", "手动选择", "DIRECT"], null, null, "自动选择"));
  // 2 手动选择：全有效节点（静态 + 动态 Provider），默认首个有效节点；
  //    纯动态时脚本阶段拿不到远端列表，省略空 proxies 与无效 default-selected，由内核按 Provider 顺序决定。
  groups.push(portableSelection("手动选择", real, providerNames,
    { "empty-fallback": "REJECT", "exclude-filter": PORTABLE_NOTICE }, real[0]));
  // 3 自动选择：url-test 全有效节点。
  groups.push(portableAutomatic("自动选择", real, providerNames));
  groups.forEach(function (g) {
    if (PORTABLE_ICONS[g.name]) g.icon = PORTABLE_ICONS[g.name];
  });

  var dns = portableDNS();
  var sniffer = portableSniffer();
  var ruleProviders = portableProviders();
  var rules = portableRules();
  var normalized = portableValidate(groups, ruleProviders, rules, dns, nodes, providers, everyName, oldGroupMap);

  // 全部校验通过后才写回策略、规则、规则源、DNS 及 sniffer；保留 proxies、proxy-providers、hosts、端口等其余原始参数。
  config.mode = "rule";
  config.dns = dns;
  config.sniffer = sniffer;
  config["find-process-mode"] = "strict";
  config["proxy-groups"] = groups;
  config["rule-providers"] = ruleProviders;
  config.rules = rules;
  if (normalized.cleanProxies) config.proxies = normalized.cleanProxies;
  if (normalized.cleanProviders) config["proxy-providers"] = normalized.cleanProviders;
  return config;
}
