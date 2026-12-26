/**
 * NicoFlow v2.0.4
 * 日期：2026-12-27
 * 独立并行版本：与 v1.2.6（Nico-Flow.js / flclash.js）并存，互不覆盖；入口仍为 main(config)，直接绑定到机场订阅配置，不含任何机场地址或节点凭据。
 * 适配 FlClash（Concord Rust 内核）：全部 filter / exclude-filter 正则不使用前后向环视，改用 Rust regex 兼容的非捕获边界写法；保留 smart 类型、default-selected 与 empty-fallback（实机已验证生效）。
 * 精简选项架构：保留全部 36 个策略组及原有名称，20 个业务组仅保留与业务相关的出口选项；规则集缓存路径与 v1 隔离（./ruleset/nico-flow-v2/）。
 * v2.0.4 最终修复：AI 专线动态歧义排除恢复地区缩写严格边界（日本-PLUS、USDT 日本01
 * 等正常节点不再误排，相邻缩写 US-JP 由独立严格分支处理）；
 * 链式循环检测映射改无原型对象（__proto__ 等特殊节点名正确检测）；
 * 中文「倍率」分支补齐数值结束边界（倍率：1.5ms、倍率：1TB 不再误判）。
 * v2.0.3：地区受限业务指定地区全缺失默认空地区组 REJECT，不自动回退手动选择；
 * AI 动态双地区歧义排除；链式代理循环检测；倍率完整边界匹配。
 * v2.0.2：地区存在性三态；中转多地区歧义节点保守分类；营销词仅作同倍率 tie-break；
 * Muse / Threads / Instagram 本地核心域名保底规则。
 * DNS 参考 xiaolin-007/clash-verge-script（采用其国内/国外 DoH、fake-ip、分流解析架构）；新增 sniffer 覆盖。
 * 不调用外部 JS、不传输用户配置；规则由客户端从固定公开 URL 更新。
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

var PORTABLE_REGIONS = [
  {
    "name": "🇭🇰 Hong Kong",
    "pattern": "(?i)🇭🇰|港|九龙|九龍|新界|沙田|荃湾|荃灣|观塘|觀塘|hong\\s*kong|kowloon|(?:^|[^a-z])(?:hkg?|hkt|hkbn|hkix)(?:[^a-z]|$)"
  },
  {
    "name": "🇸🇬 Singapore",
    "pattern": "(?i)🇸🇬|新加坡|狮城|獅城|樟宜|singapore|changi|(?:^|[^a-z])(?:sgp?|sin)(?:[^a-z]|$)"
  },
  {
    "name": "🇯🇵 Japan",
    "pattern": "(?i)🇯🇵|日本|东京|東京|大阪|埼玉|名古屋|福冈|福岡|札幌|神户|神戶|京都|横滨|橫濱|仙台|软银|軟銀|japan|tokyo|osaka|nagoya|fukuoka|sapporo|kobe|kyoto|yokohama|sendai|softbank|(?:^|[^a-z])(?:jpn?|tyo|nrt|kix|ngo|fuk|cts|iij)(?:[^a-z]|$)"
  },
  {
    "name": "🇺🇸 United States",
    "pattern": "(?i)🇺🇸|美国|美國|美西|美东|美東|洛杉矶|洛杉磯|圣何塞|聖何塞|西雅图|西雅圖|硅谷|矽谷|纽约|紐約|芝加哥|达拉斯|達拉斯|阿什本|俄勒冈|俄勒岡|迈阿密|邁阿密|华盛顿|華盛頓|凤凰城|鳳凰城|休斯顿|休斯頓|亚特兰大|亞特蘭大|丹佛|波特兰|波特蘭|拉斯维加斯|拉斯維加斯|底特律|波士顿|波士頓|费城|費城|盐湖城|鹽湖城|檀香山|安克雷奇|united\\s*states|los\\s*angeles|san\\s*jose|seattle|new\\s*york|chicago|dallas|phoenix|houston|atlanta|denver|portland|las\\s*vegas|detroit|boston|philadelphia|honolulu|anchorage|(?:^|[^a-z])(?:usa?|lax|sjc|sea|nyc|sfo|ord|dfw|iad|atl|den|bos|mia|iah|phx|las|dtw|msp|slc|pdx|hnl|anc|ewr|lga|phl|pit|bwi|dca|clt|mci|stl|bna)(?:[^a-z]|$)"
  },
  {
    "name": "🇨🇳 Taiwan",
    "pattern": "(?i)🇹🇼|台湾|台灣|台北|臺北|新北|彰化|高雄|台中|臺中|台南|臺南|桃园|桃園|新竹|基隆|嘉义|嘉義|花莲|花蓮|宜兰|宜蘭|屏东|屏東|taiwan|kaohsiung|taichung|tainan|hinet|(?:^|[^a-z])(?:twn?|tpe|khh|rmq)(?:[^a-z]|$)"
  }
];
// 策略组顺序：港、新、日、台、美；内部地区索引保留旧版以兼容默认策略。
var PORTABLE_REGION_ORDER = [0,1,2,4,3];
var PORTABLE_AI = "⭐ AI专线";
// 多条表达式在 Mihomo / Concord 配置中以反引号分隔；逗号只用于用户输入分隔。
var PORTABLE_EXCLUSIONS = [
  "(?i)剩余|剩餘|已用|\\d+(?:\\.\\d+)?\\s*(?:GB|TB)(?:[^a-z]|$)|流量\\s*[:：]|traffic|remaining",
  "(?i)到期|过期|過期|有效期|expir",
  "(?i)重置|reset",
  "(?i)官网|官網|网址|網址|域名|公告|套餐|客服|群组|群組|频道|頻道|说明|說明|教程|失联|失聯|测试节点|測試節點|失效节点|失效節點|website|telegram|(?:^|[^a-z])tg(?:[^a-z]|$)"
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
  "Muse": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Muse.svg",
  "Gemini": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Gemini.svg",
  "AI服务": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg",
  "Threads": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Threads.svg",
  "instagram": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Instagram.svg",
  "X": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/X.svg",
  "Reddit": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Reddit.svg",
  "Telegram": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Telegram.svg",
  "Youtube": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/YouTube.svg",
  "Netflix": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Netflix.svg",
  "Disney": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Disney%2B.svg",
  "TikTok": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/TikTok.png",
  "Spotify": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Spotify.svg",
  "BiliBili": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Bilibili.svg",
  "Github": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/GitHub.svg",
  "GooglePlay": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/GooglePlay.svg",
  "Google": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Google.svg",
  "Apple": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Apple.svg",
  "Microsoft": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Microsoft.svg",
  "SteamCN": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Steam.svg",
  "Steam": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Steam.svg",
  "PayPal": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/PayPal.png",
  "GlobalMedia": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Media.svg",
  "🇭🇰 Hong Kong": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Hong_Kong.svg",
  "🇸🇬 Singapore": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Singapore.svg",
  "🇯🇵 Japan": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Japan.svg",
  "🇺🇸 United States": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_United_States.svg",
  "🇨🇳 Taiwan": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_China_Taiwan.svg",
  "⭐ AI专线": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg"
};
var PORTABLE_HEALTH = "https://www.gstatic.com/generate_204";
var PORTABLE_AI_HEALTH = "https://chatgpt.com/cdn-cgi/trace";

// 如果在不支持 Smart 的旧 Mihomo 内核使用，手动改成 "url-test"。
// 截图所示客户端已经提供 Smart 策略，因此本版保留 smart。
var PORTABLE_SMART_TYPE = "smart";

function portableUnique(a) { return a.filter(function(v,i){return a.indexOf(v)===i;}); }
function portableObj(x) { return x && typeof x === "object" && !Array.isArray(x); }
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
// AI 专线动态歧义排除：名称同时含美/日/新中两个地区的核心词（如「美国-日本」「US-JP」）时排除，
// 与静态多地区歧义排除口径趋近。仅用核心词成对组合（Rust regex 兼容、无环视），
// 不做完整正则拼接；城市/机场代码组合（如 LAX-TYO）仍可能漏检，残余差异见报告。
function portableAiAmbiguityExclude() {
  // 缩写边界必须严格：US/JP/SG/USA/JPN/SGP 前后不得紧跟英文字母，
  // 普通英文单词内的局部字符（PLUS、ASUS、USDT 中的 US）不算地区缩写，
  // 正常节点（日本-PLUS、USDT 日本01）不得误排。宁可保留已知差异，不误排正常节点。
  var core=[
    "🇺🇸|美国|美國|美西|美东|美東|united\\s*states|(?:^|[^a-z])usa?(?:[^a-z]|$)",
    "🇯🇵|日本|东京|東京|大阪|japan|tokyo|osaka|(?:^|[^a-z])jpn?(?:[^a-z]|$)",
    "🇸🇬|新加坡|狮城|獅城|singapore|(?:^|[^a-z])sgp?(?:[^a-z]|$)"
  ];
  var pairs=[];
  for(var a=0;a<3;a++)for(var b=0;b<3;b++){
    if(a!==b)pairs.push("(?i)(?:"+core[a]+").*(?:"+core[b]+")");
  }
  // 相邻缩写只隔单个分隔符时（如 US-JP、JP/SG、SG_US），严格成对式两侧边界
  // 需各消费一个字符而漏检，故用独立严格分支：缩写 + 单个非字母数字分隔符 + 另一地区缩写，
  // 两端边界仍严格，不全局放宽。分隔符可为空格、连字符、下划线、斜杠、括号等。
  var abbr=["usa?","jpn?","sgp?"];
  for(var c=0;c<3;c++){
    var others=abbr.filter(function(x,i){return i!==c;}).join("|");
    pairs.push("(?i)(?:^|[^a-z])(?:"+abbr[c]+")[^a-z0-9](?:"+others+")(?:[^a-z]|$)");
  }
  // 地区词（旗帜/中文/英文全称）与另一地区缩写直接相连或只隔单个分隔符时
  // （如「日本US」「US日本」「🇯🇵US」），严格成对式同样会漏检，用独立严格分支补齐；
  // 缩写一侧边界仍严格，PLUS/USDT 等普通单词不触发。
  var word=[
    "🇺🇸|美国|美國|美西|美东|美東|united\\s*states",
    "🇯🇵|日本|东京|東京|大阪|japan|tokyo|osaka",
    "🇸🇬|新加坡|狮城|獅城|singapore"
  ];
  for(var d=0;d<3;d++){
    var otherAbbr=abbr.filter(function(x,i){return i!==d;}).join("|");
    var otherWord=word.filter(function(x,i){return i!==d;}).join("|");
    pairs.push("(?i)(?:"+word[d]+")[^a-z0-9]?(?:"+otherAbbr+")(?:[^a-z]|$)");
    pairs.push("(?i)(?:^|[^a-z])(?:"+abbr[d]+")[^a-z0-9]?(?:"+otherWord+")");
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
  var obj={name:name,type:"select",proxies:portableUnique(members)};
  if(use && use.length) obj.use=use.slice();
  if(options) Object.keys(options).forEach(function(k){obj[k]=options[k];});
  if(!obj.proxies.length && !(obj.use&&obj.use.length))obj.proxies=["REJECT"];
  if(obj.proxies.length)obj["default-selected"]=obj.proxies.indexOf(defaultSelected)>=0?defaultSelected:obj.proxies[0];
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
    "direct-nameserver":domestic.slice(),"nameserver-policy":{"rule-set:Lan,ChinaMax":domestic.slice()}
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
  // 缓存路径与 v1 隔离并使用稳定英文文件名，避免两版互相覆盖缓存。
  var p={};
  Object.keys(PORTABLE_SOURCES).forEach(function(n){
    var slug=n==="AI规则"?"ai-general":n.toLowerCase();
    p[n]={type:"http",behavior:"classical",format:"yaml",interval:86400,
      url:PORTABLE_SOURCES[n],path:"./ruleset/nico-flow-v2/"+slug+".yaml",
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
    // 应用进程规则直接内嵌（无 inline 提供器）；社交应用须先匹配进程，以免 Meta 共用域名抢占策略。
    "PROCESS-NAME,com.openai.chatgpt,ChatGPT","PROCESS-NAME,com.anthropic.claude,Claude",
    "PROCESS-NAME,com.facebook.aura,Muse","PROCESS-NAME,com.google.android.apps.bard,Gemini",
    "PROCESS-NAME,com.instagram.barcelona,Threads","PROCESS-NAME,com.instagram.android,instagram",
    // 内置基础服务域名，远程规则缓存失效时仍有明确归属。
    "DOMAIN-SUFFIX,chatgpt.com,ChatGPT","DOMAIN-SUFFIX,openai.com,ChatGPT",
    "DOMAIN-SUFFIX,oaistatic.com,ChatGPT","DOMAIN-SUFFIX,oaiusercontent.com,ChatGPT",
    "DOMAIN-SUFFIX,sora.com,ChatGPT","DOMAIN-SUFFIX,claude.ai,Claude",
    "DOMAIN-SUFFIX,claude.com,Claude","DOMAIN-SUFFIX,anthropic.com,Claude",
    "DOMAIN-SUFFIX,claudeusercontent.com,Claude",
    "DOMAIN-SUFFIX,gemini.google.com,Gemini","DOMAIN-SUFFIX,aistudio.google.com,Gemini",
    "DOMAIN-SUFFIX,generativelanguage.googleapis.com,Gemini",
    // Muse 本地核心域名保底：远程 MuseAI 集失效时仍明确归属 Muse 组（v2.0.2 按需求加回 muse.ai）。
    "DOMAIN-SUFFIX,muse.ai,Muse","DOMAIN-SUFFIX,meta.ai,Muse",
    "DOMAIN-SUFFIX,metaaiusercontent.com,Muse",
    // Threads / Instagram 本地核心域名保底，优先于远程集与宽泛 Meta 域名，避免共享域名抢占；
    // 不内嵌 fbcdn.net 等 Meta 共享 CDN，以免误伤其他 Meta 服务。
    "DOMAIN-SUFFIX,threads.net,Threads","DOMAIN-SUFFIX,threads.com,Threads",
    "DOMAIN-SUFFIX,instagram.com,instagram","DOMAIN-SUFFIX,cdninstagram.com,instagram",
    "DOMAIN-SUFFIX,ig.me,instagram",
    "RULE-SET,OpenAI,ChatGPT","RULE-SET,Claude,Claude","RULE-SET,MuseAI,Muse",
    "RULE-SET,Gemini,Gemini","RULE-SET,AI规则,AI服务",
    "RULE-SET,threads,Threads","RULE-SET,instagram,instagram","RULE-SET,twitter,X",
    "RULE-SET,reddit,Reddit","RULE-SET,Telegram,Telegram","RULE-SET,youtube,Youtube",
    "RULE-SET,Netflix,Netflix","RULE-SET,Disney,Disney","RULE-SET,TikTok,TikTok",
    "RULE-SET,Spotify,Spotify","RULE-SET,BiliBili,BiliBili","RULE-SET,github,Github",
    "RULE-SET,google-play,GooglePlay","RULE-SET,Google,Google","RULE-SET,Apple,Apple",
    "RULE-SET,Microsoft,Microsoft","RULE-SET,SteamCN,SteamCN","RULE-SET,Steam,Steam",
    "RULE-SET,PayPal,PayPal","RULE-SET,GlobalMedia,GlobalMedia","RULE-SET,ChinaMax,DIRECT",
    "GEOIP,CN,DIRECT",
    "MATCH,默认代理"
  ];
  return rules;
}

function main(config) {
  if(!portableObj(config)) throw Error("机场配置必须是一个对象");
  var nodes=Array.isArray(config.proxies)?config.proxies:[];
  var providers=portableObj(config["proxy-providers"])?config["proxy-providers"]:{};
  var providerNames=Object.keys(providers);
  var everyName=nodes.filter(function(p){return portableObj(p)&&typeof p.name==="string"&&p.name.trim();}).map(function(p){return p.name;});
  var real=portableUnique(everyName.filter(function(n){return !portableExcluded(n)&&["DIRECT","REJECT","REJECT-DROP","PASS","COMPATIBLE","GLOBAL"].indexOf(n)<0;}));
  if(!real.length&&!providerNames.length)throw Error("机场配置中没有可供选择的真实节点或 proxy-providers");
  if(everyName.length!==portableUnique(everyName).length)throw Error("机场配置的节点名称有重复，请先处理原订阅");
  var groups=[];
  var rn=PORTABLE_REGIONS.map(function(x){return x.name;});
  var by=PORTABLE_REGIONS.map(function(x,i){return portableRegionList(real,i);});
  var covered=portableUnique([].concat.apply([],by));
  var other=real.filter(function(n){return covered.indexOf(n)<0;});
  var aiOrder=[3,2,1]; // US > JP > SG
  var aiFilter=aiOrder.map(function(i){return PORTABLE_REGIONS[i].pattern;}).join("`");
  var aiNodes=portableUnique(portableAiPick(by[3],5).concat(portableAiPick(by[2],3),portableAiPick(by[1],2)));
  // 全量故障转移：地区组及未归类节点取并集，覆盖全部通过排除筛选的真实节点。
  var failNodes=portableInterleave(by.concat([other]),real.length);

  // 地区存在性三态：静态节点可确认「已存在」；无静态且无 Provider 为「已缺失」；
  // 无静态但有动态 Provider 为「未确认」（脚本阶段拿不到远端列表，不默认全地区存在）。
  var regionState=by.map(function(list){
    if(list.length>0)return "present";
    return providerNames.length>0?"unknown":"missing";
  });
  function region(i) {return rn[i];}
  // 通用组选项排列固定；业务组仅保留与业务相关的出口（v2 精简选项架构）。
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

  // 默认代理是总入口，不允许引用自身；其余组依次为通用策略及五个地区组。
  groups.push(portableSelection("默认代理",orderedOptions.filter(function(n){return n!=="默认代理";}).concat(["DIRECT"]),null,null,"智能优选"));
  groups.push(portableNodeSelection("手动选择",real,providerNames,""));
  groups.push(portableAutomatic("延迟优选","url-test",real,providerNames,"",900,true));
  groups.push(portableAutomatic("故障转移","fallback",failNodes,providerNames,"",1200,true));
  groups.push(portableAutomatic("智能优选",PORTABLE_SMART_TYPE,real,providerNames,"",900,true));

  aiBusiness("ChatGPT");
  aiBusiness("Claude");
  aiBusiness("Muse");
  aiBusiness("Gemini");
  groups.push(portableSelection("AI服务",[PORTABLE_AI,region(3),region(1),region(2)],null,null,PORTABLE_AI));

  // 业务组（20 个）：选项按业务精简，默认项用 default-selected 表达，不打乱选项顺序。
  business("Threads",["默认代理",HK,SG,US],pickDefault(0,[1,3],"默认代理"));
  business("instagram",["默认代理",HK,SG,US],pickDefault(0,[1,3],"默认代理"));
  business("X",["默认代理",HK,SG,JP,US],pickDefault(0,[1,2,3],"默认代理"));
  business("Reddit",["默认代理",HK,SG,US],pickDefault(0,[1,3],"默认代理"));
  business("Telegram",["默认代理",HK,SG,"手动选择"],pickDefault(1,[0],"默认代理"));
  business("Youtube",["默认代理",HK,SG,JP,TW,US],pickDefault(0,[1,2,4,3],"默认代理"));
  business("Netflix",[HK,SG,JP,TW,US,"手动选择"],pickDefault(1,[0,2,4,3],"手动选择",true));
  business("Disney",[HK,SG,JP,TW,US,"手动选择"],pickDefault(0,[1,2,4,3],"手动选择",true));
  business("TikTok",[SG,JP,TW,US,"手动选择"],pickDefault(2,[1,4,3],"手动选择",true));
  business("Spotify",["默认代理",HK,SG,JP,US],"默认代理");
  business("BiliBili",["DIRECT",HK,TW],"DIRECT");
  business("Github",["默认代理",HK,SG,JP],pickDefault(0,[1,2],"默认代理"));
  business("GooglePlay",["默认代理",HK,JP,TW,US],pickDefault(0,[2,4,3],"默认代理"));
  business("Google",["默认代理",HK,SG,JP,US],pickDefault(0,[1,2,3],"默认代理"));
  business("Apple",["DIRECT","默认代理",HK,US],"DIRECT");
  business("Microsoft",["DIRECT","默认代理",HK,US],"DIRECT");
  business("SteamCN",["DIRECT","默认代理"],"DIRECT");
  business("Steam",["默认代理",HK,JP,US,"DIRECT"],pickDefault(0,[2,3],"默认代理"));
  business("PayPal",[HK,US,"DIRECT","手动选择"],pickDefault(0,[3],"手动选择",true));
  business("GlobalMedia",["默认代理",HK,SG,JP,US],pickDefault(0,[1,2,3],"默认代理"));

  // 地区均为 Selector；实际节点来自机场订阅并按指定表达式筛选。
  PORTABLE_REGION_ORDER.forEach(function(i){
    var r=PORTABLE_REGIONS[i];
    groups.push(portableNodeSelection(r.name,by[i],providerNames,r.pattern,portableRegionExclude(i)));
  });
  // AI 专线本身是底层节点组，不能引用自身或上层 AI 服务组，避免循环。
  // 动态过滤只允许美/日/新，且排除同时命中港/台的歧义节点；全部不可用时 empty-fallback REJECT，
  // 不回退 DIRECT 或通用代理组。静态节点顺序为美(≤5)→日(≤3)→新(≤2) 的严格 Fallback 顺序；
  // 动态节点由内核按 Provider 顺序追加，严格地区顺序需嵌套隐藏组，Concord 未实机验证前不引入。
  var aiExclude=[PORTABLE_NOTICE,PORTABLE_REGIONS[0].pattern,PORTABLE_REGIONS[4].pattern,portableAiAmbiguityExclude()].join("`");
  groups.push(portableAutomatic(PORTABLE_AI,"fallback",aiNodes,providerNames,aiFilter,600,true,PORTABLE_AI_HEALTH,"200",aiExclude));
  groups.forEach(function(g){
    if(PORTABLE_ICONS[g.name])g.icon=PORTABLE_ICONS[g.name];
  });

  // 避免机场节点与生成组重名导致内核解析错误。不要静默改节点名或节点凭据。
  var groupNames=groups.map(function(g){return g.name;});
  everyName.forEach(function(n){if(groupNames.indexOf(n)>=0)throw Error("机场存在与模板策略组重名的节点："+n+"；请在机场配置中改名后再导入");});
  // 链式代理如果依赖原机场组，不猜测或静默修改其出口；发现缺失时明确报错。
  var builtin=["DIRECT","REJECT","REJECT-DROP","PASS","COMPATIBLE","GLOBAL"];
  nodes.forEach(function(p){
    if(portableObj(p)&&typeof p["dialer-proxy"]==="string"&&
       everyName.concat(groupNames,builtin).indexOf(p["dialer-proxy"])<0)
       throw Error("机场的链式代理依赖了模板未包含的旧策略组，请先保留或改写该链路");
  });
  // 链式代理循环检测：节点与策略组统一有向图（组→成员、节点 dialer-proxy→目标）。
  // 确认循环即中止生成并报告路径（仅名称，不含服务器/凭据）；不静默修改机场参数。
  // 远程 Provider 内部节点的 dialer-proxy 在脚本阶段不可见，无法完整验证（见报告）。
  (function(){
    // 无原型映射：节点名为 __proto__/constructor 等特殊属性名时不被原型机制干扰。
    var graph=Object.create(null);
    groups.forEach(function(g){
      graph[g.name]=(g.proxies||[]).filter(function(m){
        return everyName.indexOf(m)>=0||groupNames.indexOf(m)>=0;
      });
    });
    nodes.forEach(function(p){
      if(portableObj(p)&&typeof p.name==="string"&&p.name.trim()){
        var t=p["dialer-proxy"];
        graph[p.name]=(typeof t==="string"&&(everyName.indexOf(t)>=0||groupNames.indexOf(t)>=0))?[t]:[];
      }
    });
    var WHITE=0,GRAY=1,BLACK=2,color=Object.create(null),stack=[];
    Object.keys(graph).forEach(function(n){color[n]=WHITE;});
    function visit(start){
      // 迭代 DFS，避免长链递归溢出；stack 保存当前路径用于报告循环。
      var work=[[start,0]];
      color[start]=GRAY; stack.push(start);
      while(work.length){
        var frame=work[work.length-1],node=frame[0],edges=graph[node]||[];
        if(frame[1]>=edges.length){color[node]=BLACK;stack.pop();work.pop();continue;}
        var next=edges[frame[1]++];
        if(color[next]===GRAY){
          var cycle=stack.slice(stack.indexOf(next)).concat([next]);
          throw Error("检测到链式代理循环引用："+cycle.join(" → ")+"；请修正机场配置中的 dialer-proxy 链路后重试");
        }
        if(color[next]===WHITE){color[next]=GRAY;stack.push(next);work.push([next,0]);}
      }
    }
    Object.keys(graph).forEach(function(n){if(color[n]===WHITE)visit(n);});
  })();
  // 覆盖策略、规则、规则源、DNS 及 sniffer；保留 proxies、proxy-providers、hosts、端口等其余配置。
  config.mode="rule";
  config.dns=portableDNS();
  config.sniffer=portableSniffer();
  config["find-process-mode"]="strict";
  config["proxy-groups"]=groups;
  config["rule-providers"]=portableProviders();
  config.rules=portableRules();
  return config;
}
