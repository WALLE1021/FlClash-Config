/**
 * FlClash Portable Profile v1.0.0
 * 日期：2026-12-26
 * 入口：main(config)；直接绑定到机场订阅配置，不含任何机场地址/节点凭据/策略组图标。
 * 规则与组名称以提供的截图为准；Smart 类型针对截图中支持 Smart 的 FlClash 内核。
 * DNS 参考 xiaolin-007/clash-verge-script（采用其国内/国外 DoH、fake-ip、分流解析架构）。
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
  {name:"🇭🇰 Hong Kong", pattern:"香港|香港特别行政区|🇭🇰|Hong[ _.-]*Kong|(^|[^A-Za-z])(?:HK|HKG)([^A-Za-z]|$)"},
  {name:"🇸🇬 Singapore", pattern:"新加坡|狮城|獅城|🇸🇬|Singapore|(^|[^A-Za-z])(?:SG|SGP|SIN)([^A-Za-z]|$)"},
  {name:"🇯🇵 Japan", pattern:"日本|东京|東京|大阪|名古屋|埼玉|福冈|福岡|🇯🇵|Japan|Tokyo|Osaka|Nagoya|(^|[^A-Za-z])(?:JP|JPN|NRT|HND|KIX)([^A-Za-z]|$)"},
  {name:"🇺🇸 United States", pattern:"美国|美國|美西|美东|美東|洛杉矶|洛杉磯|纽约|紐約|西雅图|西雅圖|圣何塞|舊金山|旧金山|🇺🇸|United[ _.-]*States|America|Los[ _.-]*Angeles|San[ _.-]*Francisco|San[ _.-]*Jose|Seattle|New[ _.-]*York|(^|[^A-Za-z])(?:US|USA|LAX|SFO|SJC|SEA|JFK)([^A-Za-z]|$)"},
  {name:"🇹🇼 Taiwan", pattern:"台湾|台灣|臺灣|台北|臺北|高雄|🇹🇼|Taiwan|Taipei|(^|[^A-Za-z])(?:TW|TWN|TPE)([^A-Za-z]|$)"}
];
var PORTABLE_AI = "⭐ AI专线";
// 提示/套餐节点仅从生成的策略组排除，原机场节点定义保留。
var PORTABLE_NOTICE = "剩余流量|剩餘流量|剩余|剩餘|流量重置|到期|过期|過期|有效期|订阅信息|訂閱資訊|套餐|官网|官網|官方网站|客服|公告|通知|请更新|請更新|请勿|請勿|维护公告|維護公告|群组|群組|expire|expiration|remaining|traffic[ _.-]*left|reset[ _.-]*date|subscription[ _.-]*(?:info|status)|official[ _.-]*website";
var PORTABLE_HEALTH = "https://www.gstatic.com/generate_204";
var PORTABLE_AI_HEALTH = "https://chatgpt.com/cdn-cgi/trace";

// 如果在不支持 Smart 的旧 Mihomo 内核使用，手动改成 "url-test"。
// 截图所示客户端已经提供 Smart 策略，因此本版保留 smart。
var PORTABLE_SMART_TYPE = "smart";

function portableUnique(a) { return a.filter(function(v,i){return a.indexOf(v)===i;}); }
function portableObj(x) { return x && typeof x === "object" && !Array.isArray(x); }
function portableMatch(s, pat) { return new RegExp(pat,"i").test(s); }
function portableRegionList(nodes, idx) {
  return nodes.filter(function(n){return portableMatch(n,PORTABLE_REGIONS[idx].pattern);});
}
// 代表节点：地区交错取样；不做未经用户授权的主动测速。
function portableInterleave(lists, limit) {
  var a=[], i=0;
  while(a.length<limit && lists.some(function(x){return x.length>i;})) {
    lists.forEach(function(x){if(x.length>i && a.length<limit && a.indexOf(x[i])<0) a.push(x[i]);});
    i++;
  }
  return a;
}
function portableSelection(name, members, use, options) {
  var obj={name:name,type:"select",proxies:portableUnique(members)};
  if(use && use.length) obj.use=use.slice();
  if(options) Object.keys(options).forEach(function(k){obj[k]=options[k];});
  if(!obj.proxies.length && !(obj.use&&obj.use.length))obj.proxies=["REJECT"];
  if(obj.proxies.length)obj["default-selected"]=obj.proxies[0];
  return obj;
}
function portableAutomatic(name,type,members,use,filter,interval,lazy,url) {
  var obj={name:name,type:type,interval:interval,timeout:8000,lazy:lazy,"max-failed-times":2,url:url||PORTABLE_HEALTH,
    "empty-fallback":"REJECT"};
  if(members.length)obj.proxies=portableUnique(members);
  if(use.length){obj.use=use.slice();obj["exclude-filter"]="(?i)"+PORTABLE_NOTICE;if(filter)obj.filter="(?i)"+filter;}
  if(!members.length)obj.proxies=["REJECT"];
  if(type==="url-test")obj.tolerance=50;
  return obj;
}

function portableDNS() {
  var domestic=["https://223.5.5.5/dns-query","https://doh.pub/dns-query"];
  // 使用公共 DoH 的服务商标准 HTTPS 地址；保留参考脚本的四个境外 DNS 服务商。
  var foreign=["https://doh.opendns.com/dns-query","https://common.dot.dns.yandex.net/dns-query",
    "https://1.1.1.1/dns-query","https://dns.google/dns-query"];
  return {
    enable:true,listen:"127.0.0.1:1053",ipv6:false,"prefer-h3":false,"respect-rules":true,
    "use-system-hosts":false,"cache-algorithm":"arc","enhanced-mode":"fake-ip",
    "fake-ip-range":"198.18.0.1/16",
    "fake-ip-filter":["+.lan","+.local","+.msftconnecttest.com","+.msftncsi.com",
      "localhost.ptlogin2.qq.com","localhost.sec.qq.com","+.in-addr.arpa","+.ip6.arpa",
      "time.*.com","time.*.gov","pool.ntp.org","localhost.work.weixin.qq.com"],
    "default-nameserver":["223.5.5.5","1.2.4.8"],
    nameserver:foreign,"proxy-server-nameserver":domestic.slice(),
    "direct-nameserver":domestic.slice(),"nameserver-policy":{"geosite:private,cn":domestic.slice()}
  };
}
function portableProviders() {
  // 进程规则内嵌，无需另行下载；API/站点规则仍由独立公开源每日刷新。
  var p={
    ChatGPT_Process:{type:"inline",behavior:"classical",payload:["PROCESS-NAME,com.openai.chatgpt"]},
    Claude_Process:{type:"inline",behavior:"classical",payload:["PROCESS-NAME,com.anthropic.claude"]},
    Muse_Process:{type:"inline",behavior:"classical",payload:["PROCESS-NAME,com.facebook.aura"]},
    Gemini_Process:{type:"inline",behavior:"classical",payload:["PROCESS-NAME,com.google.android.apps.bard"]}
  };
  Object.keys(PORTABLE_SOURCES).forEach(function(n,i){
    p[n]={type:"http",behavior:"classical",format:"yaml",interval:86400,
      url:PORTABLE_SOURCES[n],path:"./ruleset/flclash-portable/"+("0"+(i+1)).slice(-2)+".yaml",
      proxy:"Proxy"};
  });
  return p;
}
function portableRules() {
  var rules=[
    "IP-CIDR,127.0.0.0/8,REJECT,no-resolve","IP-CIDR,0.0.0.0/32,REJECT,no-resolve",
    "IP-CIDR6,::1/128,REJECT,no-resolve","IP-CIDR6,::/128,REJECT,no-resolve",
    "AND,((IN-TYPE,TUN),(DST-PORT,853)),REJECT",
    "RULE-SET,Lan,DIRECT",
    "RULE-SET,ChatGPT_Process,ChatGPT","RULE-SET,Claude_Process,Claude",
    "RULE-SET,Muse_Process,Muse","RULE-SET,Gemini_Process,Gemini",
    // 两个社交应用须先匹配进程，以免 Meta 共用域名抢占策略。
    "PROCESS-NAME,com.instagram.barcelona,Threads","PROCESS-NAME,com.instagram.android,instagram",
    // 内置基础服务域名，远程规则缓存失效时仍有明确归属。
    "DOMAIN-SUFFIX,chatgpt.com,ChatGPT","DOMAIN-SUFFIX,openai.com,ChatGPT",
    "DOMAIN-SUFFIX,oaistatic.com,ChatGPT","DOMAIN-SUFFIX,oaiusercontent.com,ChatGPT",
    "DOMAIN-SUFFIX,sora.com,ChatGPT","DOMAIN-SUFFIX,claude.ai,Claude",
    "DOMAIN-SUFFIX,claude.com,Claude","DOMAIN-SUFFIX,anthropic.com,Claude",
    "DOMAIN-SUFFIX,claudeusercontent.com,Claude","DOMAIN-SUFFIX,muse.ai,Muse",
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
    "MATCH,Proxy"
  ];
  return rules;
}

function main(config) {
  if(!portableObj(config)) throw Error("机场配置必须是一个对象");
  var nodes=Array.isArray(config.proxies)?config.proxies:[];
  var providers=portableObj(config["proxy-providers"])?config["proxy-providers"]:{};
  var providerNames=Object.keys(providers);
  var everyName=nodes.filter(function(p){return portableObj(p)&&typeof p.name==="string"&&p.name.trim();}).map(function(p){return p.name;});
  var real=portableUnique(everyName.filter(function(n){return !portableMatch(n,PORTABLE_NOTICE)&&["DIRECT","REJECT","REJECT-DROP","PASS","COMPATIBLE","GLOBAL"].indexOf(n)<0;}));
  if(!real.length&&!providerNames.length)throw Error("机场配置中没有可供选择的真实节点或 proxy-providers");
  if(everyName.length!==portableUnique(everyName).length)throw Error("机场配置的节点名称有重复，请先处理原订阅");
  var groups=[];
  var rn=PORTABLE_REGIONS.map(function(x){return x.name;});
  var by=PORTABLE_REGIONS.map(function(x,i){return portableRegionList(real,i);});
  var covered=portableUnique([].concat.apply([],by));
  var other=real.filter(function(n){return covered.indexOf(n)<0;});
  var aiOrder=[3,2,1]; // US > JP > SG
  var aiFilter=aiOrder.map(function(i){return "(?:"+PORTABLE_REGIONS[i].pattern+")";}).join("|");
  var aiNodes=portableUnique(by[3].slice(0,5).concat(by[2].slice(0,3),by[1].slice(0,2)));
  var failNodes=portableInterleave(by.concat([other]),12);

  // Provider-only 客户端无法在脚本执行阶段取得远端节点列表，交由内核过滤。
  // 对动态 provider 使用 use+filter；不从它的 URL 下载或读取凭据。
  var has=function(i){return by[i].length>0||providerNames.length>0;};
  function region(i) {return rn[i];}
  function regionalDefault(i, fallbacks) {
    var primary=has(i)?region(i):null;
    for(var j=0;!primary&&j<fallbacks.length;j++){if(has(fallbacks[j]))primary=region(fallbacks[j]);}
    return primary||"Proxy";
  }
  function business(name,first,direct) {
    var choices=[first,"Proxy","Selector","Auto","Fallback","Smart"].concat(rn);
    if(direct)choices.push("DIRECT");
    groups.push(portableSelection(name,choices));
  }
  function aiBusiness(name,firstIndex) {
    var preferred=[firstIndex].concat(aiOrder.filter(function(i){return i!==firstIndex;}));
    var valid=preferred.filter(has).map(region);
    // AI 不自动切换到港、台或通用策略。缺失可用地区时保持 REJECT。
    var choices=(valid.length?valid:[PORTABLE_AI]).concat([PORTABLE_AI],preferred.map(region),aiNodes);
    groups.push(portableSelection(name,choices));
  }

  // 截图的前五组；仅 Proxy 引用其余通用组，避免循环。
  groups.push(portableSelection("Proxy",["Smart","Selector","Auto","Fallback"]));
  groups.push(portableSelection("Selector",real,providerNames,
    {"empty-fallback":"REJECT","exclude-filter":"(?i)"+PORTABLE_NOTICE}));
  groups.push(portableAutomatic("Auto","url-test",real,providerNames,"",900,true));
  groups.push(portableAutomatic("Fallback","fallback",failNodes,providerNames,"",1200,true));
  groups.push(portableAutomatic("Smart",PORTABLE_SMART_TYPE,real,providerNames,"",900,true));

  aiBusiness("ChatGPT",3);
  aiBusiness("Claude",3);
  aiBusiness("Muse",2);
  aiBusiness("Gemini",3);
  groups.push(portableSelection("AI服务",[PORTABLE_AI].concat(aiOrder.map(region),aiNodes)));

  // 业务组：首选项取自截图；常规服务可手动改变默认地区，地区限制服务不自动跨区。
  var hk=regionalDefault(0,[1,2,3,4]);
  var sg=regionalDefault(1,[0,2,3,4]);
  business("Threads",hk,false);
  business("instagram",hk,false);
  business("X",hk,false);
  business("Reddit",hk,false);
  business("Telegram",sg,false);
  business("Youtube",hk,false);
  business("Netflix",region(1),false);
  business("Disney",region(0),false);
  business("TikTok",region(2),false);
  business("Spotify","Proxy",false);
  business("BiliBili","DIRECT",true);
  business("Github",hk,false);
  business("GooglePlay",hk,false);
  business("Google",hk,false);
  business("Apple","DIRECT",true);
  business("Microsoft",hk,true);
  // 截图有 SteamCN 的规则，策略列表没有独立显示该组。补齐目标，默认直连。
  business("SteamCN","DIRECT",true);
  business("Steam",hk,true);
  business("PayPal",hk,true);
  business("GlobalMedia",hk,false);

  PORTABLE_REGIONS.forEach(function(r,i){
    groups.push(portableAutomatic(r.name,"fallback",by[i],providerNames,r.pattern,1200,true));
  });
  groups.push(portableAutomatic(PORTABLE_AI,"fallback",aiNodes,providerNames,aiFilter,600,true,PORTABLE_AI_HEALTH));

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
  // 仅覆盖用户要求的策略、规则、规则源及 DNS；保留 proxies、proxy-providers、hosts、sniffer、端口等配置。
  config.mode="rule";
  config.dns=portableDNS();
  config["find-process-mode"]="strict";
  config["proxy-groups"]=groups;
  config["rule-providers"]=portableProviders();
  config.rules=portableRules();
  return config;
}
