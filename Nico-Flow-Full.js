/**
 * NicoFlow Full v2.0.6 · 2026-12-30
 * 基于 a01f800。通过 main(config) 处理单机场、动态订阅及混合配置。
 * 28 个可见策略组，含动态订阅时另建 6 个隐藏的 AI 档位。保留 27 个远程规则集。
 * 共享验证与支付域名按应用优先分流，国内应用仅对指定共享域名直连。
 * 国外 DoH 固定走故障转移组。直连订阅的主机、代理节点及国内域名使用独立加密解析。
 * 私有名称优先使用 hosts，未找到时不向公共 DNS 查询。客户端 DNS 覆写可能改变运行时行为。
 * 脚本自身不发起网络请求，不包含真实订阅或节点凭据。
 * Developed-by: ChatGPT (OpenAI Codex, GPT-6)
 * Delivered-by: Muse
 */

var PORTABLE_SOURCES = {
  "Lan": "https://raw.githubusercontent.com/Amnesiash/ladder_rules_script/main/rules/mihomo/lan.yaml",
  "OpenAI": "https://raw.githubusercontent.com/VPSDance/ai-proxy-rules/main/rules/clash/openai.yaml",
  "Claude": "https://raw.githubusercontent.com/bgpeer/rules/main/clash/anthropic.yaml",
  "MuseAI": "https://raw.githubusercontent.com/hbs1313/surgerule/main/muse.yaml",
  "Gemini": "https://raw.githubusercontent.com/VPSDance/ai-proxy-rules/main/rules/clash/google-ai.yaml",
  "AI规则": "https://raw.githubusercontent.com/heimian0722-hash/clashrule/main/AI-Domain.yaml",
  "Apple": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Apple/Apple_No_Resolve.yaml",
  "BiliBili": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/BiliBili/BiliBili_No_Resolve.yaml",
  "Netflix": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Netflix/Netflix_No_Resolve.yaml",
  "Disney": "https://raw.githubusercontent.com/Valiumlove/MultiClientProxyCore/main/rules/Mihomo/Disney.yaml",
  "TikTok": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/TikTok/TikTok.yaml",
  "Spotify": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Spotify/Spotify_No_Resolve.yaml",
  "Google": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Google/Google_No_Resolve.yaml",
  "SteamCN": "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/steam@cn.yaml",
  "Steam": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Steam/Steam_No_Resolve.yaml",
  "Microsoft": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Microsoft/Microsoft.yaml",
  "PayPal": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/PayPal/PayPal.yaml",
  "Telegram": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Telegram/Telegram_No_Resolve.yaml",
  "GlobalMedia": "https://raw.githubusercontent.com/LM-Firefly/Rules/master/Clash-RuleSet-Classical/GlobalMedia.yaml",
  "ChinaMax": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/ChinaMax/ChinaMax.yaml",
  "threads": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Threads/Threads.yaml",
  "instagram": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Instagram/Instagram.yaml",
  "twitter": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Twitter/Twitter.yaml",
  "reddit": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/Reddit/Reddit.yaml",
  "youtube": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/YouTube/YouTube.yaml",
  "github": "https://raw.githubusercontent.com/SynlenceLab/SynlenceRule/main/Rules/Clash/GitHub/GitHub.yaml",
  "google-play": "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/classical/google-play.yaml"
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
    weak: ["(?:^|[^南小空鹿雄隆中])港", "(?:^|[^台臺])中港"]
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
    cities: ["洛杉矶", "洛杉磯", "圣何塞", "聖何塞", "西雅图", "西雅圖", "硅谷", "矽谷", "纽约", "紐約", "芝加哥", "达拉斯", "達拉斯", "阿什本", "俄勒冈", "俄勒岡", "迈阿密", "邁阿密", "华盛顿", "華盛頓", "凤凰城", "鳳凰城", "休斯顿", "休斯頓", "亚特兰大", "亞特蘭大", "丹佛", "波特兰", "波特蘭", "拉斯维加斯", "底特律", "波士顿", "波士頓", "费城", "費城", "盐湖城", "鹽湖城", "檀香山", "安克雷奇", "los\\s*angeles", "san\\s*jose", "旧金山", "舊金山", "san\\s*francisco", "拉斯維加斯", "miami", "washington", "ashburn", "oregon", "silicon\\s*valley", "salt\\s*lake", "seattle", "new\\s*york", "chicago", "dallas", "phoenix", "houston", "atlanta", "denver", "portland", "las\\s*vegas", "detroit", "boston", "philadelphia", "honolulu", "anchorage"],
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
// AI 专线筛选：美/日/新且含家宽。地区词由 PORTABLE_REGION_DEFS 同源生成（含城市、机场代码、运营商），
// 英文缩写带字母边界（避免 Australia / Russia 误中 us）；代码与「家宽」紧邻的写法单独匹配。
function portableHomeRegionFilter(def){
  var home="家[宽寬]";
  var region=portableBuildRegionPattern(def).replace(/^\(\?i\)/,"");
  var code=portableRegionCodeExpr(def);
  return "(?i)(?:"+region+").*"+home+"|"+home+".*(?:"+region+")"+
    "|(?:^|[^a-z])(?:"+code+")"+home+"|"+home+"(?:"+code+")(?:[^a-z]|$)";
}
var PORTABLE_REGION_ORDER = [0,1,2,4,3];
var PORTABLE_AI = "⭐ AI专线";
var PORTABLE_HOME = "🏠 家宽节点";
// 家宽节点筛选：名称含「家宽」或「家寬」即入组（动态 filter 与静态筛选同口径）。
var PORTABLE_HOME_FILTER = "家[宽寬]";
// 多条表达式在 Mihomo / Concord 配置中以反引号分隔；逗号只用于用户输入分隔。
// 流量/容量、reset、expir、telegram/tg 均结合严格边界或公告语境，避免误删真实节点。
var PORTABLE_EXCLUSIONS = [
  "(?i)剩余|剩餘|已用|流量\\s*[:：]|^\\s*\\d+(?:\\.\\d+)?\\s*(?:GB|TB)\\s*$|\\d+(?:\\.\\d+)?\\s*(?:GB|TB)\\s*/\\s*\\d+(?:\\.\\d+)?\\s*(?:GB|TB)(?:[^a-z]|$)|(?:流量|可用|余额|餘額|用量|消耗|(?:^|[^a-z])(?:quota|data|used|left))\\s*[:：]?\\s*\\d+(?:\\.\\d+)?\\s*(?:GB|TB)(?:[^a-z]|$)|\\d+(?:\\.\\d+)?\\s*(?:GB|TB)\\s*(?:可用|剩余|剩餘|已用|left|used|remaining|total)|(?:^|[^a-z])(?:traffic|remaining)(?:[^a-z]|$)",
  "(?i)到期|过期|過期|有效期|(?:^|[^a-z])expir(?:e|ed|es|ing|y|ation)?(?:[^a-z]|$)",
  "(?i)重置|(?:^|[^a-z])reset(?:[^a-z]|$)",
  "(?i)官网|官網|网址|網址|域名|公告|套餐|客服|群组|群組|频道|頻道|说明|說明|教程|失联|失聯|测试节点|測試節點|失效节点|失效節點|(?:^|[^a-z])website(?:[^a-z]|$)|(?:^|[^a-z])(?:telegram|tg)\\s*(?:群|群组|群組|频道|頻道|客服|公告|通知|bot|group|channel|support|official|link|t\\.me|https?://|@|[:：])|(?:群|群组|群組|频道|頻道|客服|公告|通知|联系|聯繫|关注|關注|加入|官网|官網|官方|防失联|防失聯)\\s*[:：]?\\s*(?:telegram|tg)(?:[^a-z]|$)|^\\s*(?:https?://|t\\.me/)\\S*\\s*$"
];
var PORTABLE_NOTICE = PORTABLE_EXCLUSIONS.join("`");
var PORTABLE_ICONS = {
  "默认代理": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Direct.png",
  "手动选择": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Available.png",
  "延迟优选": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Auto.svg",
  "故障转移": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Loop.svg",
  "智能优选": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/ULB.png",
  "ChatGPT": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/ChatGPT%281%29.svg",
  "Claude": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Claude.svg",
  "AI服务": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg",
  "Telegram": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Telegram.svg",
  "Youtube": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/YouTube.svg",
  "Netflix": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Netflix.svg",
  "Disney": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Disney%2B.svg",
  "TikTok": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/TikTok.png",
  "Spotify": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Spotify.svg",
  "BiliBili": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Bilibili.svg",
  "Google": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Google.svg",
  "Apple": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Apple.svg",
  "Microsoft": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Microsoft.svg",
  "Steam": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Steam.svg",
  "PayPal": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/PayPal.png",
  "GlobalMedia": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Media.svg",
  "🇭🇰 Hong Kong": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Hong_Kong.svg",
  "🇸🇬 Singapore": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Singapore.svg",
  "🇯🇵 Japan": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Japan.svg",
  "🇺🇸 United States": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_United_States.svg",
  "🇨🇳 Taiwan": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_China_Taiwan.svg",
  "⭐ AI专线": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg",
  "🏠 家宽节点": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Home.svg"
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
// 地区交错排序：保留原故障转移优先级，不限制有效节点总数，也不主动测速。
function portableInterleave(lists, limit) {
  var a=[], i=0;
  while(a.length<limit && lists.some(function(x){return x.length>i;})) {
    lists.forEach(function(x){if(x.length>i && a.length<limit && a.indexOf(x[i])<0) a.push(x[i]);});
    i++;
  }
  return a;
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

// 共享域名只在已知应用内使用专属出口。普通浏览器无法从域名反推它所属的标签页。
var PORTABLE_STRIPE = ["stripe.com","stripe.network","stripecdn.com"];
var PORTABLE_CHALLENGE = "challenges.cloudflare.com";
var PORTABLE_CN_APPS = ["com.ss.android.ugc.aweme","com.ss.android.article.news","com.lemon.lv","com.larus.nova"];
var PORTABLE_BYTE_SHARED = ["snssdk.com","bytedapm.com","ttwebview.com","tik-tokapi.com",
  "tiktokd.net","tiktokd.org","tiktokrow-cdn.com"];
var PORTABLE_DNS_EXIT = "故障转移";
var PORTABLE_DNS_DENY_TYPES = "direct|compatible|pass|reject|reject-drop|dns";
var PORTABLE_DNS_SAFE = ["chatgpt.com","openai.com","oaistatic.com","oaiusercontent.com","sora.com",
  "claude.ai","claude.com","anthropic.com","claudeusercontent.com","muse.ai","meta.ai","metaaiusercontent.com",
  "google.com","googleapis.com","googleusercontent.com","gstatic.com","github.com","githubusercontent.com",
  "youtube.com","netflix.com","disneyplus.com","tiktok.com","instagram.com","threads.com","threads.net",
  PORTABLE_CHALLENGE].concat(PORTABLE_STRIPE,PORTABLE_BYTE_SHARED);
var PORTABLE_LOCAL_NAMES = ["lan","local","localdomain","internal","home.arpa","localhost"];

function portableLocalReverse(){
  // 只隔离私有、链路本地、回环和共享地址的反查，保留公网 PTR 查询。
  var v4=["0","10","127","168.192","254.169"], i;
  for(i=16;i<=31;i++)v4.push(i+".172");
  for(i=64;i<=127;i++)v4.push(i+".100");
  return v4.map(function(s){return s+".in-addr.arpa";}).concat([
    "c.f.ip6.arpa","d.f.ip6.arpa","8.e.f.ip6.arpa","9.e.f.ip6.arpa","a.e.f.ip6.arpa","b.e.f.ip6.arpa",
    "1.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.ip6.arpa"]);
}
function portableSuffixKeys(domains){
  return domains.map(function(d){return "+."+d;}).join(",");
}
// YAML 的简单键有长度上限，按批写入私有反查区。
function portablePrivateKeys(){
  var reverse=portableLocalReverse(), keys=[portableSuffixKeys(PORTABLE_LOCAL_NAMES)];
  for(var i=0;i<reverse.length;i+=20)keys.push(portableSuffixKeys(reverse.slice(i,i+20)));
  return keys;
}
// 订阅尚未加载时不能依赖它自己的节点。只取直连下载地址中的主机名，不复制路径、查询参数或认证信息。
function portableSourceHost(provider){
  if(!portableObj(provider)||provider.type!=="http"||typeof provider.url!=="string")return "";
  if(typeof provider.proxy==="string"&&provider.proxy.trim()&&provider.proxy.trim()!=="DIRECT")return "";
  var m=/^https?:\/\/(?:[^\/?#@\s]*@)?([a-z0-9.-]+)(?::[0-9]+)?(?:[\/?#]|$)/i.exec(provider.url.trim());
  if(!m)return "";
  var host=m[1].toLowerCase().replace(/\.$/,"");
  if(!host||host.length>253||host.indexOf(".")<1||/^[0-9.]+$/.test(host))return "";
  if(host.split(".").some(function(l){return !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l);}))return "";
  if(PORTABLE_LOCAL_NAMES.concat(PORTABLE_DNS_SAFE,["in-addr.arpa","ip6.arpa"]).some(function(d){
    return host===d||host.slice(-(d.length+1))==="."+d;
  }))return "";
  return host;
}
function portableDNS(providers) {
  // 引导解析不依赖代理或上游域名。上游证书由内核按正常 TLS 规则校验。
  var bootstrap=["https://223.5.5.5/dns-query","https://223.6.6.6/dns-query"];
  var domestic=[bootstrap[0],"https://doh.pub/dns-query"];
  var localDoH=domestic.map(function(u){return u+"#DIRECT";});
  var foreign=["https://1.1.1.1/dns-query","https://8.8.8.8/dns-query"].map(function(u){
    return u+"#"+PORTABLE_DNS_EXIT;
  });
  var nodePolicy={}, policy={};
  // 已有 hosts 映射优先。没有内网解析器时在本地结束查询，不向公网递交私有名称。
  portablePrivateKeys().forEach(function(key){
    policy[key]=["rcode://name_error"];
    nodePolicy[key]=["rcode://name_error"];
  });
  policy[portableSuffixKeys(PORTABLE_DNS_SAFE)]=foreign.slice();
  Object.keys(providers||{}).forEach(function(name){
    var host=portableSourceHost(providers[name]);
    if(host)policy[host]=localDoH.slice();
  });
  // 对跨境业务与国内列表重叠的主机优先保护查询。DNS 没有应用进程上下文。
  policy["rule-set:youtube,Netflix,Disney,TikTok,Spotify,Telegram,GlobalMedia,threads,instagram,twitter,reddit,github,google-play,Google"]=foreign.slice();
  policy["rule-set:ChinaMax"]=localDoH.slice();
  return {
    enable:true,listen:"127.0.0.1:1053",ipv6:false,"prefer-h3":false,"respect-rules":true,
    "use-hosts":true,"use-system-hosts":false,"cache-algorithm":"arc","enhanced-mode":"fake-ip",
    "fake-ip-range":"198.18.0.1/16",
    "fake-ip-filter":["+.lan","+.local","+.localdomain","+.internal","+.home.arpa","+.localhost",
      "+.msftconnecttest.com","+.msftncsi.com",
      "localhost.ptlogin2.qq.com","localhost.sec.qq.com","+.in-addr.arpa","+.ip6.arpa",
      "time.*.com","time.*.gov","pool.ntp.org","localhost.work.weixin.qq.com",
      "captive.apple.com","connect.rom.miui.com","+.pool.ntp.org",
      "+.stun.*.*","+.stun.*.*.*","+.stun.*.*.*.*","stun.l.google.com","*.mcdn.bilivideo.cn"],
    "default-nameserver":bootstrap,"proxy-server-nameserver":domestic,
    "proxy-server-nameserver-policy":nodePolicy,
    nameserver:foreign,"nameserver-policy":policy,
    "direct-nameserver":foreign.slice(),"direct-nameserver-follow-policy":true
  };
}
function portableTun(original){
  // 保留客户端的启用状态、路由和其他选项。Concord 的 any:53 同时接管进入 TUN 的 TCP、UDP。
  var tun=portableObj(original)?portableCloneObj(original):{};
  var old=tun["dns-hijack"];
  var entries=Array.isArray(old)?old:(typeof old==="string"&&old.trim()?[old]:[]);
  tun["dns-hijack"]=portableUnique(["any:53"].concat(entries));
  return tun;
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
  // 缓存路径独立隔离并使用稳定英文文件名，避免与 Standard / Lite 版互相覆盖缓存。
  var p={};
  Object.keys(PORTABLE_SOURCES).forEach(function(n){
    var slug=n==="AI规则"?"ai-general":n.toLowerCase();
    p[n]={type:"http",behavior:"classical",format:"yaml",interval:86400,
      url:PORTABLE_SOURCES[n],path:"./ruleset/nico-flow-v2/"+slug+".yaml",
      proxy:"默认代理"};
  });
  return p;
}
// 在远程规则集之前处理跨应用共享的主机。条件先检查域名，避免对无关请求做进程查找。
function portableAnyRule(type,items){
  return "OR,("+items.map(function(v){return "("+type+","+v+")";}).join(",")+")";
}
function portableSharedRules(){
  var cnTargets=portableAnyRule("DOMAIN-SUFFIX",PORTABLE_BYTE_SHARED);
  var cnApps=portableAnyRule("PROCESS-NAME",PORTABLE_CN_APPS);
  var payment=portableAnyRule("DOMAIN-SUFFIX",PORTABLE_STRIPE);
  var shared="OR,((DOMAIN,"+PORTABLE_CHALLENGE+"),("+payment+"))";
  // Android 专属应用由前面的进程规则识别。桌面客户端的共享请求也跟随所属应用。
  function app(names,group){
    return "AND,(("+shared+"),("+portableAnyRule("PROCESS-NAME",names)+")),"+group;
  }
  return [
    "AND,(("+cnTargets+"),("+cnApps+")),DIRECT",
    app(["ChatGPT","ChatGPT.exe","Codex","Codex.exe"],"ChatGPT"),
    app(["Claude","Claude.exe","Claude Code","claude-code","claude-desktop","claude-desktop.exe"],"Claude"),
    "DOMAIN,"+PORTABLE_CHALLENGE+",默认代理"
  ].concat(PORTABLE_STRIPE.map(function(d){return "DOMAIN-SUFFIX,"+d+",默认代理";}));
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
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve","IP-CIDR6,::1/128,DIRECT,no-resolve",
    "RULE-SET,Lan,DIRECT",
    // 应用进程规则直接内嵌（无 inline 提供器）；社交应用须先匹配进程，以免 Meta 共用域名抢占策略。
    "PROCESS-NAME,com.openai.chatgpt,ChatGPT","PROCESS-NAME,com.anthropic.claude,Claude",
    "PROCESS-NAME,com.facebook.aura,AI服务","PROCESS-NAME,com.google.android.apps.bard,AI服务",
    "PROCESS-NAME,com.instagram.barcelona,默认代理","PROCESS-NAME,com.instagram.android,默认代理",
  ].concat(portableSharedRules(),[
    // 内置基础服务域名，远程规则缓存失效时仍有明确归属。
    "DOMAIN-SUFFIX,chatgpt.com,ChatGPT","DOMAIN-SUFFIX,openai.com,ChatGPT",
    "DOMAIN-SUFFIX,oaistatic.com,ChatGPT","DOMAIN-SUFFIX,oaiusercontent.com,ChatGPT",
    "DOMAIN-SUFFIX,sora.com,ChatGPT","DOMAIN-SUFFIX,claude.ai,Claude",
    "DOMAIN-SUFFIX,claude.com,Claude","DOMAIN-SUFFIX,anthropic.com,Claude",
    "DOMAIN-SUFFIX,claudeusercontent.com,Claude",
    "DOMAIN-SUFFIX,gemini.google.com,AI服务","DOMAIN-SUFFIX,aistudio.google.com,AI服务",
    "DOMAIN-SUFFIX,generativelanguage.googleapis.com,AI服务",
    // Muse 本地核心域名保底：远程 MuseAI 集失效时仍明确归属 AI服务 组（v2.0.2 按需求加回 muse.ai）。
    "DOMAIN-SUFFIX,muse.ai,AI服务","DOMAIN-SUFFIX,meta.ai,AI服务",
    "DOMAIN-SUFFIX,metaaiusercontent.com,AI服务",
    // Threads / Instagram 本地核心域名保底，优先于远程集与宽泛 Meta 域名，避免共享域名抢占；
    // 不内嵌 fbcdn.net 等 Meta 共享 CDN，以免误伤其他 Meta 服务。
    "DOMAIN-SUFFIX,threads.net,默认代理","DOMAIN-SUFFIX,threads.com,默认代理",
    "DOMAIN-SUFFIX,instagram.com,默认代理","DOMAIN-SUFFIX,cdninstagram.com,默认代理",
    "DOMAIN-SUFFIX,ig.me,默认代理",
    "RULE-SET,OpenAI,ChatGPT",
    // Claude 规则源包含过宽的 stripe 关键词。支付服务已在上面处理，其他同名域名交给后续规则。
    "AND,((NOT,((DOMAIN-KEYWORD,stripe))),(RULE-SET,Claude)),Claude",
    "RULE-SET,MuseAI,AI服务",
    "RULE-SET,Gemini,AI服务","RULE-SET,AI规则,AI服务",
    "RULE-SET,threads,默认代理","RULE-SET,instagram,默认代理","RULE-SET,twitter,默认代理",
    "RULE-SET,reddit,默认代理","RULE-SET,Telegram,Telegram","RULE-SET,youtube,Youtube",
    "RULE-SET,Netflix,Netflix","RULE-SET,Disney,Disney","RULE-SET,TikTok,TikTok",
    "RULE-SET,Spotify,Spotify","RULE-SET,BiliBili,BiliBili","RULE-SET,github,默认代理",
    "RULE-SET,google-play,Google","RULE-SET,Google,Google","RULE-SET,Apple,Apple",
    "RULE-SET,Microsoft,Microsoft","RULE-SET,SteamCN,DIRECT","RULE-SET,Steam,Steam",
    "RULE-SET,PayPal,PayPal","RULE-SET,GlobalMedia,GlobalMedia","RULE-SET,ChinaMax,DIRECT",
    "GEOIP,CN,DIRECT",
    "MATCH,默认代理"
  ]);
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
// 仅在构建本版的完整 DNS 配置时调用。避免不存在的组名被内核当作接口名处理。
function portableValidateDNS(dns,groups,sets){
  var group=groups[PORTABLE_DNS_EXIT];
  if(!group||group.type!=="fallback"||group["empty-fallback"]!=="REJECT"||
     group["exclude-type"]!==PORTABLE_DNS_DENY_TYPES||
     (group.proxies||[]).some(function(n){return n!=="REJECT"&&(groups[n]||PORTABLE_BUILTIN.indexOf(n)>=0);}))
    throw Error("DNS 需要只包含代理节点的故障转移组，空组必须拒绝连接");
  if(!dns.enable||!dns["respect-rules"]||!dns["direct-nameserver-follow-policy"]||
     dns["use-system-hosts"]!==false||(dns.fallback||[]).length)
    throw Error("DNS 策略禁止关闭解析保护或添加后备解析");
  function validateList(list,mode){
    if(!Array.isArray(list)||!list.length)throw Error("DNS 上游不能为空");
    list.forEach(function(s){
      if(mode==="private"&&s==="rcode://name_error")return;
      if(typeof s!=="string"||!/^https:\/\/[a-z0-9.-]+\/dns-query(?:#[^#&\s]+)?$/i.test(s))
        throw Error("DNS 仅允许经过证书校验的 HTTPS 上游");
      var parts=s.split("#"), exit=parts[1]||"";
      if(mode==="private")throw Error("内网名称不得提交到公网");
      if(mode==="bootstrap"&&!/^https:\/\/(?:\d{1,3}\.){3}\d{1,3}\//.test(s))
        throw Error("引导 DNS 不得依赖另一个域名");
      if((mode==="bootstrap"||mode==="node")&&exit)
        throw Error("引导或节点 DNS 不得依赖代理组");
      if(mode==="foreign"&&exit!==PORTABLE_DNS_EXIT)throw Error("国外 DNS 必须经过故障转移组");
      if(mode==="domestic"&&exit!=="DIRECT")throw Error("国内 DNS 必须使用直连的加密上游");
    });
  }
  validateList(dns["default-nameserver"],"bootstrap");
  validateList(dns["proxy-server-nameserver"],"node");
  validateList(dns.nameserver,"foreign");
  validateList(dns["direct-nameserver"],"foreign");
  var local=portablePrivateKeys();
  var protect=portableSuffixKeys(PORTABLE_DNS_SAFE);
  var normal=dns["nameserver-policy"]||{},node=dns["proxy-server-nameserver-policy"]||{};
  if(local.some(function(k){return !portableHas(normal,k)||!portableHas(node,k);})||!portableHas(normal,protect)||
      !portableHas(normal,"rule-set:ChinaMax"))throw Error("DNS 分流或私有名称隔离规则缺失");
  Object.keys(node).forEach(function(k){validateList(node[k],"private");});
  Object.keys(normal).forEach(function(k){
    if(local.indexOf(k)>=0){validateList(normal[k],"private");return;}
    if(k.indexOf("rule-set:")===0){
      k.slice(9).split(",").forEach(function(n){
        if(!sets[n])throw Error("DNS 引用了不存在的规则集");
      });
    }
    validateList(normal[k],k==="rule-set:ChinaMax"||(k.indexOf("+.")!==0&&k.indexOf("rule-set:")!==0)?"domestic":"foreign");
  });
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
    // 包括 AND / OR / NOT 内嵌的 RULE-SET。
    var re=/(?:^|\()RULE-SET,([^,()]+)/g, m;
    while((m=re.exec(r))!==null){
      if(!ruleProviderMap[m[1]])throw Error("规则引用了不存在的规则集："+m[1]);
    }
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

  if(dns&&dns.enable===true)portableValidateDNS(dns,groupByName,ruleProviderMap);

  // 15. 静态节点 dialer-proxy 校验与空值标记（不直接修改原始节点对象）。
  var nodeDialer = Object.create(null);
  var strippedNodeIndexes = Object.create(null);
  var hasStrippedNode = false;
  nodes.forEach(function (p, idx) {
    if (!portableObj(p)) return;
    var nodeName = (typeof p.name === "string" && p.name.trim()) ? p.name : null;
    var label = nodeName ? "节点「" + nodeName + "」" : "节点[" + idx + "]";
    if (!portableHas(p, "dialer-proxy") || p["dialer-proxy"] === undefined) return;
    var raw = p["dialer-proxy"] === null ? "" : p["dialer-proxy"];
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
    if(!pname.trim()||!portableObj(pv))throw Error("动态订阅必须有有效名称和配置对象");
    var label = "动态订阅「" + pname + "」";
    if (portableHas(pv, "proxy") && pv.proxy !== undefined) {
      if (pv.proxy !== null && typeof pv.proxy !== "string")
        throw Error(label + "的 proxy 必须是字符串");
      if (pv.proxy === null || !pv.proxy.trim()) {
        strippedProviderProxy[pname] = true;
        hasProviderCopy = true;
      } else if (!isLegalTarget(pv.proxy)) {
        throw Error(formatInvalidRef(label, "proxy", pv.proxy));
      } else {
        providerProxy[pname] = pv.proxy;
      }
    }
    // 仅在没有生效的 override 时采用顶层拨号代理，避免遗漏节点依赖循环。
    var nested=portableObj(pv.override)?pv.override["dialer-proxy"]:null;
    if(!(typeof nested==="string"&&nested.trim())&&portableHas(pv,"dialer-proxy")&&pv["dialer-proxy"]!=null){
      var top=pv["dialer-proxy"];
      if(typeof top!=="string")throw Error(label+"的 dialer-proxy 必须是字符串");
      if(top.trim()){
        if(!isLegalTarget(top))throw Error(formatInvalidRef(label,"dialer-proxy",top));
        providerDialer[pname]=top;
      }
    }
    if (portableObj(pv.override) && portableHas(pv.override, "dialer-proxy") && pv.override["dialer-proxy"] !== undefined) {
      var od = pv.override["dialer-proxy"] === null ? "" : pv.override["dialer-proxy"];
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
      { field: portableObj(proxyProviders[pname].override)&&proxyProviders[pname].override["dialer-proxy"]?
          "override.dialer-proxy":"dialer-proxy", target: providerDialer[pname] }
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
    cleanProviders = Object.create(null);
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
  var covered=portableUnique([].concat.apply([],by));
  var other=real.filter(function(n){return covered.indexOf(n)<0;});
  // AI 专线（Full 版）：家宽（美→日→新）在前，常规（美→日→新）兜底；不取样，多地区歧义节点仍排除。
  function isHome(n){return portableMatch(n,PORTABLE_HOME_FILTER);}
  var aiTiers=[];
  [true,false].forEach(function(home){
    [3,2,1].forEach(function(i){
      aiTiers.push({home:home,idx:i,nodes:by[i].filter(function(n){return isHome(n)===home;})});
    });
  });
  var aiNodes=[].concat.apply([],aiTiers.map(function(t){return t.nodes;}));
  // 家宽节点：名称含「家宽」的全部静态节点，保持原订阅顺序。
  var homeNodes=real.filter(function(n){return portableMatch(n,PORTABLE_HOME_FILTER);});
  // 全量故障转移：地区组及未归类节点取并集，覆盖全部通过排除筛选的真实节点。
  var failNodes=portableInterleave(by.concat([other]),real.length);

  // 地区存在性三态：静态节点可确认「已存在」；无静态且无 Provider 为「已缺失」；
  // 无静态但有动态 Provider 为「未确认」（脚本阶段拿不到远端列表，不默认全地区存在）。
  var regionState=by.map(function(list){
    if(list.length>0)return "present";
    return providerNames.length>0?"unknown":"missing";
  });
  function region(i) {return rn[i];}
  // 通用组选项排列固定；业务组仅保留与业务相关的出口（精简选项架构）。
  var common=["默认代理","手动选择","延迟优选","故障转移","智能优选"];
  var orderedRegions=PORTABLE_REGION_ORDER.map(region);
  var orderedOptions=common.concat(orderedRegions);
  var HK=region(0),SG=region(1),JP=region(2),US=region(3),TW=region(4);
  // 默认地区选择：优先已确认存在的地区（主地区→备选顺序）。
  // 普通业务在地区未确认时回退通用策略（fallbackName，通常为默认代理），不盲选可能为空的地区组；
  // 地区受限业务（restricted）则保留首选未确认地区，由内核 filter + empty-fallback REJECT 兜底，
  // 绝不回退到不符合地区要求的出口，也不直连。
  function pickDefault(primaryIdx,fallbackIdxs,fallbackName,restricted) {
    var order=[primaryIdx].concat(fallbackIdxs);
    for(var j=0;j<order.length;j++){if(regionState[order[j]]==="present")return region(order[j]);}
    if(restricted){
      // 未确认（动态未加载）：保留顺序中首个未确认地区，由内核 filter 决定实际成员。
      for(var k=0;k<order.length;k++){if(regionState[order[k]]==="unknown")return region(order[k]);}
      // 全部指定地区确认缺失：默认指向首选空地区组，走 REJECT。
      // 禁止自动回退手动选择/通用代理/DIRECT 误用非指定地区；手动选择仍在选项中供用户主动选择。
      return region(primaryIdx);
    }
    return fallbackName;
  }
  function business(name,choices,defaultSelected) {
    groups.push(portableSelection(name,choices,null,null,defaultSelected));
  }
  function aiBusiness(name) {
    // 每个 AI 服务组只引用 AI 专线和新、日、美三个地区 Selector，禁止混入裸节点或港、台。
    // 默认走 AI 专线（fallback 自动切换），地区组作手动备选，避免默认选中单个节点后故障不切换。
    var choices=[PORTABLE_AI,region(3),region(1),region(2)];
    groups.push(portableSelection(name,choices,null,null,PORTABLE_AI));
  }

  // 默认代理是总入口，不允许引用自身；子组依次为通用策略、五个地区组、AI 专线与家宽节点，DIRECT 末尾。
  groups.push(portableSelection("默认代理",orderedOptions.filter(function(n){return n!=="默认代理";}).concat([PORTABLE_AI,PORTABLE_HOME,"DIRECT"]),null,null,"智能优选"));
  groups.push(portableNodeSelection("手动选择",real,providerNames,""));
  groups.push(portableAutomatic("延迟优选","url-test",real,providerNames,"",900,true));
  // 复用现有组，禁止订阅伪装成普通节点的直连、内置 DNS 及跳过策略成为 DNS 出口。
  var blockedTypes=portableSet(PORTABLE_DNS_DENY_TYPES.split("|"));
  var nonProxy=portableSet(nodes.filter(function(p){
    return portableObj(p)&&typeof p.type==="string"&&blockedTypes[p.type.toLowerCase()];
  }).map(function(p){return p.name;}));
  var fail=portableAutomatic(PORTABLE_DNS_EXIT,"fallback",failNodes.filter(function(n){
    return !nonProxy[n];
  }),providerNames,"",1200,true);
  fail["exclude-type"]=PORTABLE_DNS_DENY_TYPES;
  groups.push(fail);
  groups.push(portableAutomatic("智能优选",PORTABLE_SMART_TYPE,real,providerNames,"",900,true));

  aiBusiness("ChatGPT");
  aiBusiness("Claude");
  aiBusiness("AI服务");

  // 业务组（13 个）：选项按业务精简，默认项用 default-selected 表达，不打乱选项顺序。
  business("Telegram",["默认代理",HK,SG,"手动选择"],pickDefault(1,[0],"默认代理"));
  business("Youtube",["默认代理",HK,SG,JP,TW,US],pickDefault(0,[1,2,4,3],"默认代理"));
  business("Netflix",[HK,SG,JP,TW,US,"手动选择"],pickDefault(1,[0,2,4,3],"手动选择",true));
  business("Disney",[HK,SG,JP,TW,US,"手动选择"],pickDefault(0,[1,2,4,3],"手动选择",true));
  business("TikTok",[SG,JP,TW,US,"手动选择"],pickDefault(2,[1,4,3],"手动选择",true));
  business("Spotify",["默认代理",HK,SG,JP,US],"默认代理");
  business("BiliBili",["DIRECT",HK,TW],"DIRECT");
  business("Google",["默认代理",HK,SG,JP,US],pickDefault(0,[1,2,3],"默认代理"));
  business("Apple",["DIRECT","默认代理",HK,US],"DIRECT");
  business("Microsoft",["DIRECT","默认代理",HK,US],"DIRECT");
  business("Steam",["默认代理",HK,JP,US,"DIRECT"],pickDefault(0,[2,3],"默认代理"));
  business("PayPal",[HK,US,"DIRECT","手动选择"],pickDefault(0,[3],"手动选择",true));
  business("GlobalMedia",["默认代理",HK,SG,JP,US],pickDefault(0,[1,2,3],"默认代理"));

  // 地区均为 Selector；实际节点来自机场订阅并按指定表达式筛选，纯动态时省略空 proxies。
  PORTABLE_REGION_ORDER.forEach(function(i){
    var r=PORTABLE_REGIONS[i];
    groups.push(portableNodeSelection(r.name,by[i],providerNames,r.pattern,portableRegionExclude(i)));
  });
  // 家宽优先，常规节点兜底。每一档按美国、日本、新加坡排序，排除歧义地区。
  // 动态和混合订阅通过隐藏子组保证档位顺序，空子组使用 REJECT。
  var aiExclude=[PORTABLE_NOTICE,PORTABLE_REGIONS[0].pattern,PORTABLE_REGIONS[4].pattern,portableAiAmbiguityExclude()].join("`");
  if(!providerNames.length){
    // 纯静态订阅：单个 Fallback 组按列表顺序即可，不加 filter。
    groups.push(portableAutomatic(PORTABLE_AI,"fallback",aiNodes,[],"",600,true,PORTABLE_AI_HEALTH,"200",aiExclude));
  }else{
    // 动态订阅：节点名在脚本阶段不可见，拆成 6 个隐藏子组，由外层 Fallback 保证档位顺序。
    var tierNames=aiTiers.map(function(t){
      var name="AI"+(t.home?"家宽":"常规")+" "+region(t.idx);
      var filter=PORTABLE_REGIONS[t.idx].pattern;
      if(t.home){
        // 地区与家宽需同时命中，使用无环视的组合正则。
        filter=portableHomeRegionFilter(PORTABLE_REGION_DEFS[t.idx]);
      }
      var exclude=t.home?aiExclude:aiExclude+"`"+PORTABLE_HOME_FILTER;
      var g=portableAutomatic(name,"fallback",t.nodes,providerNames,filter,600,true,PORTABLE_AI_HEALTH,"200",exclude);
      g.hidden=true;
      groups.push(g);
      return name;
    });
    groups.push({name:PORTABLE_AI,type:"fallback",proxies:tierNames,interval:600,timeout:5000,lazy:true,
      "max-failed-times":2,url:PORTABLE_AI_HEALTH,"expected-status":"200"});
  }
  // 家宽节点：Selector，静态成员为名称含「家宽」的全部节点，动态 filter 同口径；空组 REJECT。
  groups.push(portableNodeSelection(PORTABLE_HOME,homeNodes,providerNames,PORTABLE_HOME_FILTER));
  groups.forEach(function(g){
    if(PORTABLE_ICONS[g.name])g.icon=PORTABLE_ICONS[g.name];
  });

  var dns=portableDNS(providers);
  var tun=portableTun(config.tun);
  var sniffer=portableSniffer();
  var ruleProviders=portableProviders();
  var rules=portableRules();
  var normalized=portableValidate(groups,ruleProviders,rules,dns,nodes,providers,everyName,oldGroupMap);

  // 全部校验通过后才写回策略、规则、规则源、DNS 及 sniffer；保留 proxies、proxy-providers、hosts、端口等其余配置。
  config.mode="rule";
  config.dns=dns;
  config.tun=tun;
  config.sniffer=sniffer;
  config["find-process-mode"]="strict";
  config["proxy-groups"]=groups;
  config["rule-providers"]=ruleProviders;
  config.rules=rules;
  if(normalized.cleanProxies) config.proxies=normalized.cleanProxies;
  if(normalized.cleanProviders) config["proxy-providers"]=normalized.cleanProviders;
  return config;
}
