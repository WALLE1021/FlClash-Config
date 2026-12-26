/**
 * NicoFlow Standard（通用版）
 * 日期：2026-12-27
 * 基准：NicoFlow v2.0.4（36 组 / 65 规则 / 27 规则集，已审计发布版）；本版为独立并行通用版，
 * 入口仍为 main(config)，直接绑定到机场订阅配置，不含任何机场地址或节点凭据。
 * 规格：15 个策略组 / 15 个规则集，严格精简，不得与 Full 版混用缓存（./ruleset/nico-flow-standard/）。
 * 与 Full（v2.0.4）差异要点：
 *   - 删除独立「延迟优选」「故障转移」组；通用出口只保留手动选择 / 智能优选 / 五地区 / DIRECT。
 *   - 应用组合并：AI服务←ChatGPT/Claude/Muse/Gemini/AI服务；社交媒体←Threads/Instagram/X/Reddit/Telegram；
 *     流媒体←YouTube/Netflix/Disney/TikTok/Spotify/GlobalMedia；Google服务←Google/GooglePlay；
 *     系统服务←Apple/Microsoft；游戏平台←Steam。BiliBili、SteamCN 固定 DIRECT，GitHub→默认代理，
 *     PayPal 取消独立组与规则集，走通用分流（MATCH 默认代理）。
 *   - 规则集 27→15：社交以 SocialWorld（category-social-media-!cn）为主集并保留 Telegram/Reddit 集补缺；
 *     国内直连以 ChinaLite（geo-lite cn）替代 ChinaMax；其余来源逐字复用 v2.0.4。
 *   - 合并出口限制：同一合并组只有一个当前出口，无法为组内各应用分别指定地区；
 *     流媒体组默认走默认代理，不保证 Netflix/Disney/TikTok 等全平台地区解锁，
 *     需指定地区时请手动切换流媒体组出口（或改用 Full 版的单应用组）。
 * 继承 v2.0.4：静态/动态/混合订阅、重名检查、伪节点过滤、引用完整性、链式循环检测（无原型映射）、
 * 地区歧义保守分类、空组 REJECT、原始节点参数保护、AI 专线动态歧义排除与港台排除。
 * 适配 FlClash（Concord Rust 内核）：全部 filter / exclude-filter 正则不使用前后向环视；
 * 保留 smart 类型、default-selected 与 empty-fallback（基准版实机已验证生效）。
 * DNS/Sniffer/Hosts 保留基准，仅 nameserver-policy 中 ChinaMax 同步改为 ChinaLite。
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
  "智能优选": "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/ULB.png",
  "AI服务": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/AI.svg",
  "社交媒体": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Threads.svg",
  "流媒体": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Media.svg",
  "Google服务": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Google.svg",
  "系统服务": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Settings.svg",
  "游戏平台": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/common/Steam.svg",
  "🇭🇰 Hong Kong": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Hong_Kong.svg",
  "🇸🇬 Singapore": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Singapore.svg",
  "🇯🇵 Japan": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_Japan.svg",
  "🇨🇳 Taiwan": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_China_Taiwan.svg",
  "🇺🇸 United States": "https://raw.githubusercontent.com/aaANDkk/Qure_Style_SVG/main/icon/svg/flag/Square_United_States.svg",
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
    // 流媒体本地核心域名保底（少量核查补充，依据见 standard-notes.md）：
    // GlobalMedia 实测已覆盖下列后缀，本地保留使远程集失效时仍明确归属流媒体，
    // 并保证 youtube.com 等优先于其后 Google 集（Google 集内含 youtube.com）不被抢占。
    "DOMAIN-SUFFIX,youtube.com,流媒体","DOMAIN-SUFFIX,googlevideo.com,流媒体",
    "DOMAIN-SUFFIX,ytimg.com,流媒体",
    "DOMAIN-SUFFIX,disneyplus.com,流媒体","DOMAIN-SUFFIX,dssott.com,流媒体",
    "DOMAIN-SUFFIX,bamgrid.com,流媒体",
    "DOMAIN-SUFFIX,tiktok.com,流媒体","DOMAIN-SUFFIX,tiktokcdn.com,流媒体",
    "DOMAIN-SUFFIX,spotify.com,流媒体","DOMAIN-SUFFIX,spotifycdn.com,流媒体",
    "DOMAIN-SUFFIX,scdn.co,流媒体",
    "RULE-SET,GlobalMedia,流媒体","RULE-SET,Netflix,流媒体",
    // Google Play 本地核心域名少量补充（依据见 standard-notes.md）：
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
  var aiOrder=[3,2,1]; // US > JP > SG
  var aiFilter=aiOrder.map(function(i){return PORTABLE_REGIONS[i].pattern;}).join("`");
  var aiNodes=portableUnique(portableAiPick(by[3],5).concat(portableAiPick(by[2],3),portableAiPick(by[1],2)));
  function region(i) {return rn[i];}
  var HK=region(0),SG=region(1),JP=region(2),US=region(3),TW=region(4);
  var orderedRegions=PORTABLE_REGION_ORDER.map(region);

  // 1 默认代理：总入口，不允许引用自身；选项固定为手动/智能/五地区，DIRECT 末尾，默认智能优选。
  groups.push(portableSelection("默认代理",["手动选择","智能优选"].concat(orderedRegions,["DIRECT"]),null,null,"智能优选"));
  // 2 手动选择：全部有效节点（静态+动态），默认首个有效节点。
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
  // 歧义节点保守排除、空组 REJECT、动态 filter 逻辑继承基准；默认首个该地区有效节点。
  PORTABLE_REGION_ORDER.forEach(function(i){
    var r=PORTABLE_REGIONS[i];
    groups.push(portableNodeSelection(r.name,by[i],providerNames,r.pattern,portableRegionExclude(i)));
  });
  // 15 AI 专线本身是底层节点组，不能引用自身或上层 AI服务 组，避免循环。
  // 静态取样美(≤5)→日(≤3)→新(≤2) 严格 Fallback 顺序，600s，lazy；
  // 动态过滤只允许美/日/新，且排除同时命中港/台的歧义节点；全部不可用时 empty-fallback REJECT，
  // 不回退 DIRECT、通用组或未指定地区。动态节点由内核按 Provider 顺序追加，
  // 严格地区顺序需嵌套隐藏组，Concord 未实机验证前不引入。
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
