/**
 * Nico Flow v2.0.1
 * 日期：2026-12-27
 * 独立并行版本：与 v1.2.6（Nico-Flow.js / flclash.js）并存，互不覆盖；入口仍为 main(config)，直接绑定到机场订阅配置，不含任何机场地址或节点凭据。
 * 适配 FlClash（Concord Rust 内核）：全部 filter / exclude-filter 正则不使用前后向环视，改用 Rust regex 兼容的非捕获边界写法；保留 smart 类型、default-selected 与 empty-fallback（实机已验证生效）。
 * 精简选项架构：保留全部 36 个策略组及原有名称，20 个业务组仅保留与业务相关的出口选项；规则集缓存路径与 v1 隔离（./ruleset/nico-flow-v2/）。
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
    "pattern": "(?i)🇭🇰|港|hong\\s*kong|(?:^|[^a-z])(?:hkg?|hkt|hkbn)(?:[^a-z]|$)"
  },
  {
    "name": "🇸🇬 Singapore",
    "pattern": "(?i)🇸🇬|新加坡|狮城|獅城|singapore|(?:^|[^a-z])(?:sgp?|sin)(?:[^a-z]|$)"
  },
  {
    "name": "🇯🇵 Japan",
    "pattern": "(?i)🇯🇵|日本|东京|東京|大阪|埼玉|软银|軟銀|japan|tokyo|osaka|softbank|(?:^|[^a-z])(?:jpn?|tyo|nrt|kix|iij)(?:[^a-z]|$)"
  },
  {
    "name": "🇺🇸 United States",
    "pattern": "(?i)🇺🇸|美国|美國|美西|美东|美東|洛杉矶|洛杉磯|圣何塞|聖何塞|西雅图|西雅圖|硅谷|矽谷|纽约|紐約|芝加哥|达拉斯|達拉斯|阿什本|俄勒冈|俄勒岡|迈阿密|邁阿密|华盛顿|華盛頓|united\\s*states|los\\s*angeles|san\\s*jose|seattle|new\\s*york|(?:^|[^a-z])(?:usa?|lax|sjc|sea|nyc|sfo)(?:[^a-z]|$)"
  },
  {
    "name": "🇨🇳 Taiwan",
    "pattern": "(?i)🇹🇼|台湾|台灣|台北|臺北|新北|彰化|高雄|台中|臺中|taiwan|hinet|(?:^|[^a-z])(?:twn?|tpe)(?:[^a-z]|$)"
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
// AI 专线静态取样偏好：名称含专线/优化/精品/高速优先，倍率越低越优先；同分保持订阅顺序。
function portableAiPick(list,limit) {
  function score(n) {
    var v=0;
    if(/专线|專線|优化|優化|精品|高速|直连|直連/.test(n))v-=2;
    var m=n.match(/(?:倍率\s*[:：]?\s*|x|×)(\d+(?:\.\d+)?)/i);
    if(m)v+=parseFloat(m[1]);
    return v;
  }
  return list.map(function(n,i){return {n:n,i:i,s:score(n)};})
    .sort(function(a,b){return a.s-b.s||a.i-b.i;})
    .slice(0,limit).map(function(x){return x.n;});
}
function portableExcluded(name) {
  return PORTABLE_EXCLUSIONS.some(function(p){return portableMatch(name,p);});
}
function portableRegionList(nodes, idx) {
  return nodes.filter(function(n){
    if(!portableMatch(n,PORTABLE_REGIONS[idx].pattern))return false;
    // 中转防串台：名称含“深港/广港/沪港/京港/莞港/苏港/粤港”等中转字样且同时命中其他地区的节点，
    // 实际出口在其他地区，不归入香港静态列表（动态 Provider 的 filter 仍由内核按香港正则筛选）。
    if(idx===0&&/[深广沪京莞苏粤]港/.test(n)&&
       PORTABLE_REGIONS.some(function(r,i){return i!==0&&portableMatch(n,r.pattern);}))return false;
    return true;
  });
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
function portableNodeSelection(name,members,use,filter) {
  var options={"empty-fallback":"REJECT","exclude-filter":PORTABLE_NOTICE};
  if(filter)options.filter=filter;
  return portableSelection(name,members,use,options);
}
function portableAutomatic(name,type,members,use,filter,interval,lazy,url,expectedStatus) {
  var obj={name:name,type:type,interval:interval,timeout:5000,lazy:lazy,"max-failed-times":2,url:url||PORTABLE_HEALTH,"expected-status":expectedStatus||"204",
    "empty-fallback":"REJECT","exclude-filter":PORTABLE_NOTICE};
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

  // Provider-only 客户端无法在脚本执行阶段取得远端节点列表，交由内核过滤。
  // 对动态 provider 使用 use+filter；不从它的 URL 下载或读取凭据。
  var has=function(i){return by[i].length>0||providerNames.length>0;};
  function region(i) {return rn[i];}
  function regionalDefault(i, fallbacks) {
    var primary=has(i)?region(i):null;
    for(var j=0;!primary&&j<fallbacks.length;j++){if(has(fallbacks[j]))primary=region(fallbacks[j]);}
    return primary||"默认代理";
  }
  // 通用组选项排列固定；业务组仅保留与业务相关的出口（v2 精简选项架构）。
  var common=["默认代理","手动选择","延迟优选","故障转移","智能优选"];
  var orderedRegions=PORTABLE_REGION_ORDER.map(region);
  var orderedOptions=common.concat(orderedRegions);
  var HK=region(0),SG=region(1),JP=region(2),US=region(3),TW=region(4);
  // 主地区缺失时依次按备选地区回落，全部缺失取 fallbackName；动态 Provider 视为各地区均可能有节点。
  function pickDefault(primaryIdx,fallbackIdxs,fallbackName) {
    if(has(primaryIdx))return region(primaryIdx);
    for(var j=0;j<fallbackIdxs.length;j++){if(has(fallbackIdxs[j]))return region(fallbackIdxs[j]);}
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
  business("Netflix",[HK,SG,JP,TW,US,"手动选择"],pickDefault(1,[0,2,4,3],"手动选择"));
  business("Disney",[HK,SG,JP,TW,US,"手动选择"],pickDefault(0,[1,2,4,3],"手动选择"));
  business("TikTok",[SG,JP,TW,US,"手动选择"],pickDefault(2,[1,4,3],"手动选择"));
  business("Spotify",["默认代理",HK,SG,JP,US],"默认代理");
  business("BiliBili",["DIRECT",HK,TW],"DIRECT");
  business("Github",["默认代理",HK,SG,JP],pickDefault(0,[1,2],"默认代理"));
  business("GooglePlay",["默认代理",HK,JP,TW,US],pickDefault(0,[2,4,3],"默认代理"));
  business("Google",["默认代理",HK,SG,JP,US],pickDefault(0,[1,2,3],"默认代理"));
  business("Apple",["DIRECT","默认代理",HK,US],"DIRECT");
  business("Microsoft",["DIRECT","默认代理",HK,US],"DIRECT");
  business("SteamCN",["DIRECT","默认代理"],"DIRECT");
  business("Steam",["默认代理",HK,JP,US,"DIRECT"],pickDefault(0,[2,3],"默认代理"));
  business("PayPal",[HK,US,"DIRECT","手动选择"],pickDefault(0,[3],"手动选择"));
  business("GlobalMedia",["默认代理",HK,SG,JP,US],pickDefault(0,[1,2,3],"默认代理"));

  // 地区均为 Selector；实际节点来自机场订阅并按指定表达式筛选。
  PORTABLE_REGION_ORDER.forEach(function(i){
    var r=PORTABLE_REGIONS[i];
    groups.push(portableNodeSelection(r.name,by[i],providerNames,r.pattern));
  });
  // AI 专线本身是底层节点组，不能引用自身或上层 AI 服务组，避免循环。
  groups.push(portableAutomatic(PORTABLE_AI,"fallback",aiNodes,providerNames,aiFilter,600,true,PORTABLE_AI_HEALTH,"200"));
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
