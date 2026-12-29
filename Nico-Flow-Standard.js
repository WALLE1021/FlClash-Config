/**
 * NicoFlow Standard v2.0.5（通用版）
 * 日期：2026-12-29
 * 入口仍为 main(config)，直接绑定到机场订阅配置，不含任何机场地址或节点凭据。
 * 规格：15 个策略组 / 15 个规则集 / 67 条内置规则，独立缓存目录（./ruleset/nico-flow-standard/）。
 * v2.0.5 稳定性修复：
 *   - 统一地区关键词数据源，AI 专线动态歧义排除与静态地区识别同源生成，修复机场代码、城市、
 *     运营商及数字分隔组合（如 US1JP、LAX-TYO、洛杉矶-东京、软银-美国）漏检；
 *   - 台湾补充 taipei / 臺灣，修复台北南港/臺北南港/高雄小港因单字「港」导致的港台双命中；
 *   - 公告节点排除规则补充英文边界与语境判断（避免误删 Preset、Telegram 专线、10GB 专线等）；
 *   - 统一内置运行时引用校验，覆盖 proxy-providers.*.proxy / override.dialer-proxy
 *     失效引用检测与确定性下载依赖循环检测；
 *   - 节点与内置保留名冲突提前报错；空 dialer-proxy 按未设置处理且校验失败不改原配置；
 *   - 纯动态 Provider 模式下 select 组省略空 proxies 数组与无效 default-selected。
 * 策略与限制：
 *   - 合并出口限制：同一合并组只有一个当前出口，无法为组内各应用分别指定地区；
 *     流媒体组默认走默认代理，不保证 Netflix/Disney/TikTok 等全平台地区解锁，
 *     需指定地区时请手动切换流媒体组出口（或改用 Full 版的单应用组）。
 *   - AI 专线动态节点由内核按 Provider 顺序追加，不保证与静态取样完全一致的地区顺序。
 * 适配 FlClash（Concord Rust 内核）：全部 filter / exclude-filter 正则不使用前后向环视与反向引用；
 * 保留 smart 类型、default-selected 与 empty-fallback。
 * DNS/Sniffer/Hosts 保持基准行为，nameserver-policy 国内规则集引用为 ChinaLite。
 * 不调用外部 JS、不传输用户配置；规则由客户端从固定公开 URL 更新。
 */

var PORTABLE_SOURCES = {
  "Lan": "https://raw.githubusercontent.com/Amnesiash/ladder_rules_script/main/rules/mihomo/lan.yaml",
  "AI规则": "https://raw.githubusercontent.com/heimian0722-hash/clashrule/main/AI-Domain.yaml",
  "SocialWorld": "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/category-social-media-!cn.yaml",
  "Telegram": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Telegram/Telegram_No_Resolve.yaml",
  "Reddit": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Reddit/Reddit.yaml",
  "GlobalMedia": "https://raw.githubusercontent.com/LM-Firefly/Rules/master/Clash-RuleSet-Classical/GlobalMedia.yaml",
  "Netflix": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Netflix/Netflix_No_Resolve.yaml",
  "Google": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Google/Google_No_Resolve.yaml",
  "Apple": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Apple/Apple_No_Resolve.yaml",
  "Microsoft": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Microsoft/Microsoft.yaml",
  "SteamCN": "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/steam@cn.yaml",
  "Steam": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Steam/Steam_No_Resolve.yaml",
  "Github": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/GitHub/GitHub.yaml",
  "BiliBili": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/BiliBili/BiliBili_No_Resolve.yaml",
  "ChinaLite": "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo-lite/geosite/classical/cn.yaml"
};

// 统一地区关键词数据源：静态分类与动态 filter / exclude-filter / AI 歧义排除均由本表生成。
// 分类：国名与旗帜（flags/names）、城市名（cities）、缩写（abbrs）、机场代码（airports）、
//       运营商/线路关键词（carriers/asciiCarriers）、易冲突弱识别词（weak）。
var PORTABLE_REGION_DEFS = [
  {
    name: "🇭🇰 Hong Kong",
    flags: ["🇭🇰"],
    names: ["香港", "hong\\s*kong"],
    cities: ["九龙", "九龍", "新界", "沙田", "荃湾", "荃灣", "观塘", "觀塘", "kowloon"],
    abbrs: ["hkg?"],
    airports: [],
    carriers: [],
    asciiCarriers: ["hkt", "hkbn", "hkix"],
    // 保留单字「港」，但排除「南港」「小港」（常见台湾地名台北南港/臺北南港/高雄小港），避免港台双命中。
    weak: ["(?:^|[^南小])港"]
  },
  {
    name: "🇸🇬 Singapore",
    flags: ["🇸🇬"],
    names: ["新加坡", "狮城", "獅城", "singapore"],
    cities: ["樟宜", "changi"],
    abbrs: ["sgp?"],
    airports: ["sin"],
    carriers: [],
    asciiCarriers: [],
    weak: []
  },
  {
    name: "🇯🇵 Japan",
    flags: ["🇯🇵"],
    names: ["日本", "japan"],
    cities: ["东京", "東京", "大阪", "埼玉", "名古屋", "福冈", "福岡", "札幌", "神户", "神戶", "京都", "横滨", "橫濱", "仙台", "tokyo", "osaka", "nagoya", "fukuoka", "sapporo", "kobe", "kyoto", "yokohama", "sendai"],
    abbrs: ["jpn?"],
    airports: ["tyo", "nrt", "kix", "ngo", "fuk", "cts"],
    carriers: ["软银", "軟銀", "softbank"],
    asciiCarriers: ["iij"],
    weak: []
  },
  {
    name: "🇺🇸 United States",
    flags: ["🇺🇸"],
    names: ["美国", "美國", "美西", "美东", "美東", "united\\s*states"],
    cities: ["洛杉矶", "洛杉磯", "圣何塞", "聖何塞", "西雅图", "西雅圖", "硅谷", "矽谷", "纽约", "紐約", "芝加哥", "达拉斯", "達拉斯", "阿什本", "俄勒冈", "俄勒岡", "迈阿密", "邁阿密", "华盛顿", "華盛頓", "凤凰城", "鳳凰城", "休斯顿", "休斯頓", "亚特兰大", "亞特蘭大", "丹佛", "波特兰", "波特蘭", "拉斯维加斯", "底特律", "波士顿", "波士頓", "费城", "費城", "盐湖城", "鹽湖城", "檀香山", "安克雷奇", "los\\s*angeles", "san\\s*jose", "seattle", "new\\s*york", "chicago", "dallas", "phoenix", "houston", "atlanta", "denver", "portland", "las\\s*vegas", "detroit", "boston", "philadelphia", "honolulu", "anchorage"],
    abbrs: ["usa?"],
    airports: ["lax", "sjc", "sea", "nyc", "sfo", "ord", "dfw", "iad", "atl", "den", "bos", "mia", "iah", "phx", "las", "dtw", "msp", "slc", "pdx", "hnl", "anc", "ewr", "lga", "phl", "pit", "bwi", "dca", "clt", "mci", "stl", "bna"],
    carriers: [],
    asciiCarriers: [],
    weak: []
  },
  {
    name: "🇨🇳 Taiwan",
    flags: ["🇹🇼"],
    names: ["台湾", "台灣", "臺灣", "taiwan"],
    cities: ["台北", "臺北", "新北", "彰化", "高雄", "台中", "臺中", "台南", "臺南", "桃园", "桃園", "新竹", "基隆", "嘉义", "嘉義", "花莲", "花蓮", "宜兰", "宜蘭", "屏东", "屏東", "taipei", "kaohsiung", "taichung", "tainan"],
    abbrs: ["twn?"],
    airports: ["tpe", "khh", "rmq"],
    carriers: ["hinet"],
    asciiCarriers: [],
    weak: []
  }
];
function portableRegionWordExpr(def) {
  return def.flags.concat(def.names, def.cities, def.carriers, def.weak).join("|");
}
function portableRegionCodeExpr(def) {
  return def.abbrs.concat(def.airports, def.asciiCarriers).join("|");
}
function portableBuildRegionPattern(def) {
  var word = portableRegionWordExpr(def);
  var code = portableRegionCodeExpr(def);
  return "(?i)" + word + (code ? "|(?:^|[^a-z])(?:" + code + ")(?:[^a-z]|$)" : "");
}
var PORTABLE_REGIONS = PORTABLE_REGION_DEFS.map(function(def){
  return { name: def.name, pattern: portableBuildRegionPattern(def) };
});
// 策略组顺序：港、新、日、台、美；内部地区索引保留旧版以兼容默认策略。
var PORTABLE_REGION_ORDER = [0,1,2,4,3];
var PORTABLE_AI = "⭐ AI专线";
// 多条表达式在 Mihomo / Concord 配置中以反引号分隔；逗号只用于用户输入分隔。
// 流量/容量、reset、expir、telegram/tg 均结合严格边界或公告语境，避免误删真实节点。
var PORTABLE_EXCLUSIONS = [
  "(?i)剩余|剩餘|已用|流量\\s*[:：]|^\\s*\\d+(?:\\.\\d+)?\\s*(?:GB|TB)\\s*$|\\d+(?:\\.\\d+)?\\s*(?:GB|TB)\\s*/\\s*\\d+(?:\\.\\d+)?\\s*(?:GB|TB)(?:[^a-z]|$)|(?:流量|可用|余额|餘額|用量|消耗|quota|data|used|left)\\s*[:：]?\\s*\\d+(?:\\.\\d+)?\\s*(?:GB|TB)(?:[^a-z]|$)|\\d+(?:\\.\\d+)?\\s*(?:GB|TB)\\s*(?:可用|剩余|剩餘|已用|left|used|remaining|total)|(?:^|[^a-z])(?:traffic|remaining)(?:[^a-z]|$)",
  "(?i)到期|过期|過期|有效期|(?:^|[^a-z])expir(?:e|ed|es|ing|y|ation)?(?:[^a-z]|$)",
  "(?i)重置|(?:^|[^a-z])reset(?:[^a-z]|$)",
  "(?i)官网|官網|网址|網址|域名|公告|套餐|客服|群组|群組|频道|頻道|说明|說明|教程|失联|失聯|测试节点|測試節點|失效节点|失效節點|(?:^|[^a-z])website(?:[^a-z]|$)|(?:^|[^a-z])(?:telegram|tg)\\s*(?:群|群组|群組|频道|頻道|客服|公告|通知|bot|group|channel|support|official|link|t\\.me|https?://|@|[:：])|(?:群|群组|群組|频道|頻道|客服|公告|通知|联系|聯繫|关注|關注|加入|官网|官網|官方|防失联|防失聯)\\s*[:：]?\\s*(?:telegram|tg)(?:[^a-z]|$)|^\\s*(?:https?://|t\\.me/)\\S*\\s*$"
];
var PORTABLE_NOTICE = PORTABLE_EXCLUSIONS.join("`");
var PORTABLE_ICONS = {
  "默认代理": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Direct.png",
  "手动选择": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Available.png",
  "智能优选": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/ULB.png",
  "AI服务": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg",
  "社交媒体": "https://raw.githubusercontent.com/Zerolost/VqssLs/main/icon/icons/app/lovekey.png",
  "流媒体": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Media.svg",
  "Google服务": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Google.svg",
  "系统服务": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AppleUpdate.svg",
  "游戏平台": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Game.png",
  "🇭🇰 Hong Kong": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Hong_Kong.svg",
  "🇸🇬 Singapore": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Singapore.svg",
  "🇯🇵 Japan": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Japan.svg",
  "🇨🇳 Taiwan": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_China_Taiwan.svg",
  "🇺🇸 United States": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_United_States.svg",
  "⭐ AI专线": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg"
};
var PORTABLE_HEALTH = "https://www.gstatic.com/generate_204";
var PORTABLE_AI_HEALTH = "https://chatgpt.com/cdn-cgi/trace";
var PORTABLE_BUILTIN = ["DIRECT", "REJECT", "REJECT-DROP", "PASS", "COMPATIBLE", "GLOBAL"];

// 如果在不支持 Smart 的旧 Mihomo 内核使用，手动改成 "url-test"。
// FlClash（Concord 内核）已支持 Smart 策略，本版保留 smart。
var PORTABLE_SMART_TYPE = "smart";

function portableUnique(a) { return a.filter(function(v,i){return a.indexOf(v)===i;}); }
function portableObj(x) { return x && typeof x === "object" && !Array.isArray(x); }
function portableHas(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function portableSet(list) {
  var m = Object.create(null);
  (list || []).forEach(function(k){ m[k] = true; });
  return m;
}
function portableCloneObj(o) {
  var copy = {};
  Object.keys(o).forEach(function(k){ copy[k] = o[k]; });
  return copy;
}
// 全部正则均为 Rust regex 兼容写法（无环视）；脚本预筛选仅去除开头 (?i) 后以 i 标志匹配，与写入配置的表达式等价。
function portableMatch(s, pat) {
  return new RegExp(pat.replace(/^\(\?i\)/,""),"i").test(s);
}
// 倍率识别：支持「倍率：1」「倍率1」「x1」「×1」「1x」「1×」「0.5x」等写法。
// 字母边界严格：LAX01、SJC02 等机场代码中的 x 前后为字母/数字串，不会被误判为倍率。
function portableMultiplier(name) {
  // 完整边界匹配：数值前后不得紧跟字母/数字/小数点，禁止小数截断与部分匹配；
  // 中文「倍率」前缀与英文前后缀统一结束边界。JS 内部正则，不写入配置。
  // 例：x1.5ms、倍率：1.5ms（延迟单位）、倍率：1TB（流量）、2x3（尺寸/编号）、
  // LAX01、SJC02、残缺小数与多重小数点均返回 null；倍率 ≤0 返回 null。
  var m=name.match(/倍率\s*[:：]?\s*(-?\d+(?:\.\d+)?)(?![a-z0-9.])/i);
  if(m)return parseFloat(m[1])>0?parseFloat(m[1]):null;
  // 明确负倍率（如「US -1x」）保守返回 null；连字符作分隔符的「US-1x」仍按 1 倍识别。
  if(/(?:^|[\s(（【])-\d+(?:\.\d+)?\s*[x×](?![a-z0-9.])/i.test(name))return null;
  m=name.match(/(?:^|[^a-z0-9.])(\d+(?:\.\d+)?)\s*[x×](?![a-z0-9.])/i);
  if(m)return parseFloat(m[1])>0?parseFloat(m[1]):null;
  m=name.match(/(?:^|[^a-z0-9.])[x×]\s*(\d+(?:\.\d+)?)(?![a-z0-9.])/i);
  if(m)return parseFloat(m[1])>0?parseFloat(m[1]):null;
  return null;
}
// AI 专线静态取样：倍率低者优先（未标注按 1 倍计，不优于明确低倍率节点）；
// 「专线/优化/精品/高速」等营销词仅作同倍率 tie-break，不压过倍率与订阅顺序，不作为线路质量判定。
function portableAiPick(list,limit) {
  return list.map(function(n,i){
      var mult=portableMultiplier(n);
      return {n:n,i:i,mult:(mult===null?1:mult),
        marketing:/专线|專線|优化|優化|精品|高速|直连|直連/.test(n)?0:1};
    })
    .sort(function(a,b){return a.mult-b.mult||a.marketing-b.marketing||a.i-b.i;})
    .slice(0,limit).map(function(x){return x.n;});
}
function portableExcluded(name) {
  return PORTABLE_EXCLUSIONS.some(function(p){return portableMatch(name,p);});
}
function portableRegionHits(name) {
  var hits=[];
  PORTABLE_REGIONS.forEach(function(r,i){if(portableMatch(name,r.pattern))hits.push(i);});
  return hits;
}
function portableRegionList(nodes, idx) {
  return nodes.filter(function(n){
    // 保守分类：名称同时命中多个地区（如中转节点「深港-美国」「香港-日本专线」）时，
    // 无法确认实际出口，不归入任一地区组；节点仍保留在通用组中可用，不凭空推断出口位置。
    var hits=portableRegionHits(n);
    return hits.length===1&&hits[0]===idx;
  });
}
// 动态 Provider 的地区过滤：filter 命中本地区且 exclude-filter 排除其他地区与通知类节点，
// 与静态保守分类口径一致，避免中转歧义节点被内核分入多个地区组。
function portableRegionExclude(idx) {
  var others=PORTABLE_REGIONS.filter(function(r,i){return i!==idx;}).map(function(r){return r.pattern;});
  return [PORTABLE_NOTICE].concat(others).join("`");
}
// AI 专线动态歧义排除：直接由统一地区词库 PORTABLE_REGION_DEFS 派生，覆盖美/日/新
// 任意两地区的旗帜、国名、城市、缩写、机场代码与运营商关键词组合（Rust regex 兼容、无环视）。
function portableAiAmbiguityExclude() {
  var aiDefs=[PORTABLE_REGION_DEFS[3],PORTABLE_REGION_DEFS[2],PORTABLE_REGION_DEFS[1]]; // US, JP, SG
  var words=aiDefs.map(portableRegionWordExpr);
  var codes=aiDefs.map(portableRegionCodeExpr);
  var fulls=aiDefs.map(function(def){return portableBuildRegionPattern(def).replace(/^\(\?i\)/,"");});
  var pairs=[];
  // 通用有序成对组合（覆盖隔开两个及以上字符、词+词直连等情况）。
  for(var a=0;a<3;a++)for(var b=0;b<3;b++){
    if(a!==b)pairs.push("(?i)(?:"+fulls[a]+").*(?:"+fulls[b]+")");
  }
  // 相邻代码/缩写共用单个非字母分隔符（含数字，如 US-JP、JP/SG、SG_US、US1JP、JP2SG、LAX-TYO、SG-SEA）。
  for(var c=0;c<3;c++){
    var otherCodes=codes.filter(function(x,i){return i!==c;}).join("|");
    pairs.push("(?i)(?:^|[^a-z])(?:"+codes[c]+")[^a-z](?:"+otherCodes+")(?:[^a-z]|$)");
  }
  // 地区词（旗帜/中文/英文全称/城市/运营商）与另一地区代码/缩写直接相连或仅隔单个非字母字符（如 日本US、US日本、🇯🇵US）。
  // 代码一侧字母边界严格，PLUS/USDT/ASUS 等普通英文单词不触发。
  for(var d=0;d<3;d++){
    var oCodes=codes.filter(function(x,i){return i!==d;}).join("|");
    var oWords=words.filter(function(x,i){return i!==d;}).join("|");
    pairs.push("(?i)(?:"+words[d]+")[^a-z]?(?:"+oCodes+")(?:[^a-z]|$)");
    pairs.push("(?i)(?:^|[^a-z])(?:"+codes[d]+")[^a-z]?(?:"+oWords+")");
  }
  return pairs.join("`");
}
function portableSelection(name, members, use, options, defaultSelected) {
  var uniqueMembers=portableUnique(members||[]);
  var hasUse=Array.isArray(use)&&use.length>0;
  var obj={name:name,type:"select"};
  if(uniqueMembers.length) obj.proxies=uniqueMembers;
  if(hasUse) obj.use=use.slice();
  if(options) Object.keys(options).forEach(function(k){obj[k]=options[k];});
  if(!uniqueMembers.length && !hasUse)obj.proxies=["REJECT"];
  if(obj.proxies&&obj.proxies.length)obj["default-selected"]=obj.proxies.indexOf(defaultSelected)>=0?defaultSelected:obj.proxies[0];
  return obj;
}
function portableNodeSelection(name,members,use,filter,excludeFilter) {
  var options={"empty-fallback":"REJECT","exclude-filter":excludeFilter||PORTABLE_NOTICE};
  if(filter)options.filter=filter;
  return portableSelection(name,members,use,options);
}
function portableAutomatic(name,type,members,use,filter,interval,lazy,url,expectedStatus,excludeFilter) {
  var obj={name:name,type:type,interval:interval,timeout:5000,lazy:lazy,"max-failed-times":2,url:url||PORTABLE_HEALTH,"expected-status":expectedStatus||"204",
    "empty-fallback":"REJECT","exclude-filter":excludeFilter||PORTABLE_NOTICE};
  if(filter)obj.filter=filter;
  if(members.length)obj.proxies=portableUnique(members);
  if(use.length)obj.use=use.slice();
  if(!members.length&&!use.length)obj.proxies=["REJECT"];
  if(type==="url-test")obj.tolerance=50;
  return obj;
}

function portableDNS() {
  var domestic=["https://223.5.5.5/dns-query","https://doh.pub/dns-query"];
  // 境外上游仅保留 Cloudflare 与 Google 两家 DoH；国内域名经 nameserver-policy 走国内 DoH。
  var foreign=["https://1.1.1.1/dns-query","https://dns.google/dns-query"];
  return {
    enable:true,listen:"127.0.0.1:1053",ipv6:false,"prefer-h3":false,"respect-rules":true,
    "use-system-hosts":false,"cache-algorithm":"arc","enhanced-mode":"fake-ip",
    "fake-ip-range":"198.18.0.1/16",
    "fake-ip-filter":["+.lan","+.local","+.msftconnecttest.com","+.msftncsi.com",
      "localhost.ptlogin2.qq.com","localhost.sec.qq.com","+.in-addr.arpa","+.ip6.arpa",
      "time.*.com","time.*.gov","pool.ntp.org","localhost.work.weixin.qq.com",
      "captive.apple.com","connect.rom.miui.com","+.pool.ntp.org",
      "+.stun.*.*","+.stun.*.*.*","+.stun.*.*.*.*","stun.l.google.com","*.mcdn.bilivideo.cn"],
    "default-nameserver":["223.5.5.5","119.29.29.29"],
    nameserver:foreign,"proxy-server-nameserver":domestic.slice(),
    "direct-nameserver":domestic.slice(),"nameserver-policy":{"rule-set:Lan,ChinaLite":domestic.slice()}
  };
}
function portableSniffer() {
  return {
    enable:true,"force-dns-mapping":true,"parse-pure-ip":true,"override-destination":false,
    sniff:{
      HTTP:{ports:[80,"8080-8880"],"override-destination":true},
      TLS:{ports:[443,8443]},
      QUIC:{ports:[443,8443]}
    },
    "skip-domain":["Mijia Cloud","+.push.apple.com"]
  };
}
function portableProviders() {
  // 进程规则直接内嵌在 rules 中，不再创建 inline 进程提供器；
  // 缓存路径与 Full 版隔离并使用稳定英文文件名，避免两版互相覆盖缓存。
  var p={};
  Object.keys(PORTABLE_SOURCES).forEach(function(n){
    var slug=n==="AI规则"?"ai-general":n.toLowerCase();
    p[n]={type:"http",behavior:"classical",format:"yaml",interval:86400,
      url:PORTABLE_SOURCES[n],path:"./ruleset/nico-flow-standard/"+slug+".yaml",
      proxy:"默认代理"};
  });
  return p;
}
function portableRules() {
  var rules=[
    "IP-CIDR,0.0.0.0/32,REJECT,no-resolve","IP-CIDR6,::/128,REJECT,no-resolve",
    "AND,((IN-TYPE,TUN),(DST-PORT,853)),REJECT",
    // 私有网段内嵌直连，不依赖远程 Lan 规则集加载成功。
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve","IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve","IP-CIDR,100.64.0.0/10,DIRECT,no-resolve",
    "IP-CIDR,169.254.0.0/16,DIRECT,no-resolve",
    "IP-CIDR6,fc00::/7,DIRECT,no-resolve","IP-CIDR6,fe80::/10,DIRECT,no-resolve",
    "RULE-SET,Lan,DIRECT",
    // 应用进程规则直接内嵌（无 inline 提供器）；AI/社交应用须先匹配进程，
    // 以免 Meta/Google 共用域名抢占策略。合并后统一指向 AI服务 / 社交媒体。
    "PROCESS-NAME,com.openai.chatgpt,AI服务","PROCESS-NAME,com.anthropic.claude,AI服务",
    "PROCESS-NAME,com.facebook.aura,AI服务","PROCESS-NAME,com.google.android.apps.bard,AI服务",
    "PROCESS-NAME,com.instagram.barcelona,社交媒体","PROCESS-NAME,com.instagram.android,社交媒体",
    // AI 本地核心域名保底（继承基准 ChatGPT/Claude/Gemini/Muse 核心域名，合并指向 AI服务）：
    // 远程 AI规则 集失效时仍有明确归属，且优先于社交宽泛集，避免 meta.ai 等被社交集抢占。
    "DOMAIN-SUFFIX,chatgpt.com,AI服务","DOMAIN-SUFFIX,openai.com,AI服务",
    "DOMAIN-SUFFIX,oaistatic.com,AI服务","DOMAIN-SUFFIX,oaiusercontent.com,AI服务",
    "DOMAIN-SUFFIX,sora.com,AI服务","DOMAIN-SUFFIX,claude.ai,AI服务",
    "DOMAIN-SUFFIX,claude.com,AI服务","DOMAIN-SUFFIX,anthropic.com,AI服务",
    "DOMAIN-SUFFIX,claudeusercontent.com,AI服务",
    "DOMAIN-SUFFIX,gemini.google.com,AI服务","DOMAIN-SUFFIX,aistudio.google.com,AI服务",
    "DOMAIN-SUFFIX,generativelanguage.googleapis.com,AI服务",
    "DOMAIN-SUFFIX,muse.ai,AI服务","DOMAIN-SUFFIX,meta.ai,AI服务",
    "DOMAIN-SUFFIX,metaaiusercontent.com,AI服务",
    "RULE-SET,AI规则,AI服务",
    // Threads / Instagram 本地核心域名保底，优先于社交远程集与宽泛 Meta 域名；
    // 不内嵌 fbcdn.net 等 Meta 共享 CDN，以免误伤其他 Meta 服务。
    "DOMAIN-SUFFIX,threads.net,社交媒体","DOMAIN-SUFFIX,threads.com,社交媒体",
    "DOMAIN-SUFFIX,instagram.com,社交媒体","DOMAIN-SUFFIX,cdninstagram.com,社交媒体",
    "DOMAIN-SUFFIX,ig.me,社交媒体",
    // SocialWorld（category-social-media-!cn）实测不含 reddit.com / telegram.org，
    // 故保留 Telegram / Reddit 两集补缺，三集合并指向社交媒体。
    "RULE-SET,SocialWorld,社交媒体","RULE-SET,Telegram,社交媒体","RULE-SET,Reddit,社交媒体",
    // BiliBili 直连须在流媒体宽泛规则之前：GlobalMedia 集内含 bilibili.com，
    // 若流媒体先匹配，国内 B 站会被误送代理。
    "RULE-SET,BiliBili,DIRECT",
    // 流媒体本地核心域名保底：
    // GlobalMedia 已覆盖下列后缀，本地保留使远程集失效时仍明确归属流媒体，
    // 并保证 youtube.com 等优先于其后 Google 集（Google 集内含 youtube.com）不被抢占。
    "DOMAIN-SUFFIX,youtube.com,流媒体","DOMAIN-SUFFIX,googlevideo.com,流媒体",
    "DOMAIN-SUFFIX,ytimg.com,流媒体",
    "DOMAIN-SUFFIX,disneyplus.com,流媒体","DOMAIN-SUFFIX,dssott.com,流媒体",
    "DOMAIN-SUFFIX,bamgrid.com,流媒体",
    "DOMAIN-SUFFIX,tiktok.com,流媒体","DOMAIN-SUFFIX,tiktokcdn.com,流媒体",
    "DOMAIN-SUFFIX,spotify.com,流媒体","DOMAIN-SUFFIX,spotifycdn.com,流媒体",
    "DOMAIN-SUFFIX,scdn.co,流媒体",
    "RULE-SET,GlobalMedia,流媒体","RULE-SET,Netflix,流媒体",
    // Google Play 本地核心域名保底：
    // Google 集以 google.com / googleapis.com 后缀覆盖之，本地明示使 Play 归属不依赖远程集。
    "DOMAIN-SUFFIX,play.google.com,Google服务",
    "DOMAIN-SUFFIX,android.clients.google.com,Google服务",
    "DOMAIN-SUFFIX,play.googleapis.com,Google服务",
    "RULE-SET,Google,Google服务",
    // GitHub 须在 Microsoft 之前：Microsoft 集内含 github.com，
    // 若系统服务先匹配，GitHub 会被误送系统服务出口。
    "RULE-SET,Github,默认代理",
    "RULE-SET,Apple,系统服务","RULE-SET,Microsoft,系统服务",
    // SteamCN（国服）直连须早于 Steam 国际版集，避免国服域名被游戏平台抢占。
    "RULE-SET,SteamCN,DIRECT",
    "RULE-SET,Steam,游戏平台",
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
  if(!portableObj(config)) throw Error("机场配置必须是一个对象");
  var nodes=Array.isArray(config.proxies)?config.proxies:[];
  var providers=portableObj(config["proxy-providers"])?config["proxy-providers"]:{};
  var providerNames=Object.keys(providers);
  var builtinMap=portableSet(PORTABLE_BUILTIN);
  var oldGroupMap=Object.create(null);
  if(Array.isArray(config["proxy-groups"])){
    config["proxy-groups"].forEach(function(og){
      if(portableObj(og)&&typeof og.name==="string"&&og.name.trim())oldGroupMap[og.name]=true;
    });
  }
  var everyName=nodes.filter(function(p){return portableObj(p)&&typeof p.name==="string"&&p.name.trim();}).map(function(p){return p.name;});
  if(everyName.length!==portableUnique(everyName).length)throw Error("机场配置的节点名称有重复，请先处理原订阅");
  everyName.forEach(function(n){
    if(builtinMap[n])throw Error("机场存在与内置保留策略重名的节点："+n+"；请在机场配置中改名后再导入");
  });
  var real=portableUnique(everyName.filter(function(n){return !portableExcluded(n)&&!builtinMap[n];}));
  if(!real.length&&!providerNames.length)throw Error("机场配置中没有可供选择的真实节点或 proxy-providers");
  var groups=[];
  var rn=PORTABLE_REGIONS.map(function(x){return x.name;});
  var by=PORTABLE_REGIONS.map(function(x,i){return portableRegionList(real,i);});
  var aiOrder=[3,2,1]; // US > JP > SG
  var aiFilter=aiOrder.map(function(i){return PORTABLE_REGIONS[i].pattern;}).join("`");
  var aiNodes=portableUnique(portableAiPick(by[3],5).concat(portableAiPick(by[2],3),portableAiPick(by[1],2)));
  function region(i) {return rn[i];}
  var HK=region(0),SG=region(1),JP=region(2),US=region(3),TW=region(4);
  var orderedRegions=PORTABLE_REGION_ORDER.map(region);

  // 1 默认代理：总入口，不允许引用自身；选项固定为手动/智能/五地区，DIRECT 末尾，默认智能优选。
  groups.push(portableSelection("默认代理",["手动选择","智能优选"].concat(orderedRegions,["DIRECT"]),null,null,"智能优选"));
  // 2 手动选择：全部有效节点（静态+动态），纯动态时省略空 proxies 与无效 default-selected。
  groups.push(portableNodeSelection("手动选择",real,providerNames,""));
  // 3 智能优选：Smart 全有效节点，900s，lazy，健康地址沿用基准。
  groups.push(portableAutomatic("智能优选",PORTABLE_SMART_TYPE,real,providerNames,"",900,true));
  // 4 AI服务：只引用 AI 专线与美/新/日地区组，禁止 DIRECT、港、台与通用组；默认 AI 专线。
  groups.push(portableSelection("AI服务",[PORTABLE_AI,US,SG,JP],null,null,PORTABLE_AI));
  // 5 社交媒体（Threads/Instagram/X/Reddit/Telegram 合并）：默认走默认代理。
  groups.push(portableSelection("社交媒体",["默认代理",HK,SG,JP,US],null,null,"默认代理"));
  // 6 流媒体（YouTube/Netflix/Disney/TikTok/Spotify/GlobalMedia 合并）：默认走默认代理；
  // 合并出口不保证各平台地区解锁，需指定地区时手动切换本组（见文件头限制说明）。
  groups.push(portableSelection("流媒体",["默认代理",HK,SG,JP,TW,US,"手动选择"],null,null,"默认代理"));
  // 7 Google服务（Google/GooglePlay 合并）：默认走默认代理。
  groups.push(portableSelection("Google服务",["默认代理",HK,SG,JP,US],null,null,"默认代理"));
  // 8 系统服务（Apple/Microsoft 合并）：默认 DIRECT，可切默认代理/港/美。
  groups.push(portableSelection("系统服务",["DIRECT","默认代理",HK,US],null,null,"DIRECT"));
  // 9 游戏平台（Steam）：默认走默认代理，可切港/日/美/DIRECT。
  groups.push(portableSelection("游戏平台",["默认代理",HK,JP,US,"DIRECT"],null,null,"默认代理"));
  // 10-14 地区均为 Selector（港/新/日/台/美）；实际节点来自机场订阅并按指定表达式筛选，
  // 歧义节点保守排除、空组 REJECT、动态 filter 与静态口径同源；默认首个该地区有效节点。
  PORTABLE_REGION_ORDER.forEach(function(i){
    var r=PORTABLE_REGIONS[i];
    groups.push(portableNodeSelection(r.name,by[i],providerNames,r.pattern,portableRegionExclude(i)));
  });
  // 15 AI 专线本身是底层节点组，不能引用自身或上层 AI服务 组，避免循环。
  // 静态取样美(≤5)→日(≤3)→新(≤2) 严格 Fallback 顺序，600s，lazy；
  // 动态过滤只允许美/日/新，且排除同时命中港/台或双地区的歧义节点；无符合条件的成员时 empty-fallback 为 REJECT，
  // 不回退 DIRECT、通用组或未指定地区；有成员但测速全失败时行为由内核决定。
  // 动态节点由内核按 Provider 顺序追加，不保证与静态取样完全一致的地区顺序。
  var aiExclude=[PORTABLE_NOTICE,PORTABLE_REGIONS[0].pattern,PORTABLE_REGIONS[4].pattern,portableAiAmbiguityExclude()].join("`");
  groups.push(portableAutomatic(PORTABLE_AI,"fallback",aiNodes,providerNames,aiFilter,600,true,PORTABLE_AI_HEALTH,"200",aiExclude));
  groups.forEach(function(g){
    if(PORTABLE_ICONS[g.name])g.icon=PORTABLE_ICONS[g.name];
  });

  var dns=portableDNS();
  var sniffer=portableSniffer();
  var ruleProviders=portableProviders();
  var rules=portableRules();
  var normalized=portableValidate(groups,ruleProviders,rules,dns,nodes,providers,everyName,oldGroupMap);

  // 全部校验通过后才写回策略、规则、规则源、DNS 及 sniffer；保留 proxies、proxy-providers、hosts、端口等其余配置。
  config.mode="rule";
  config.dns=dns;
  config.sniffer=sniffer;
  config["find-process-mode"]="strict";
  config["proxy-groups"]=groups;
  config["rule-providers"]=ruleProviders;
  config.rules=rules;
  if(normalized.cleanProxies) config.proxies=normalized.cleanProxies;
  if(normalized.cleanProviders) config["proxy-providers"]=normalized.cleanProviders;
  return config;
}
