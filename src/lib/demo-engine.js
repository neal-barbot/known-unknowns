/**
 * Demo engine ported from legacy/index.html.
 * Generates per-entry sandboxes and AI prompt templates.
 */
'use strict';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}

const DEMO_CAT_ARCH={'前端与交互':'ui','后端与架构':'backend','数据库':'db','网络与协议':'net','算法与数据结构':'algo','语言与运行时':'lang','工程与测试':'devops','云原生与运维':'devops','Agent 开发':'agent','检索与评测':'rag','模型与训练':'llm','推理与部署':'llm','芯片设计':'chip','制造与封测':'fab','嵌入式与应用':'embedded','半导体业务':'fab'};
const DEMO_RULES=[
 ['state',/(\bhook|react|vue\b|props?\b|state management|lifting state|controlled component|uncontrolled|hydrat|reconcil|virtual dom|context api|redux|pinia|vuex|computed|watcher|\bwatch\b|effect\b|render prop|slot|jsx|svelte|angular|signal|响应式|状态管理|钩子|注水|水合|调和|虚拟 ?dom|插槽)/i],
 ['perf',/(\bperf|bundl|webpack|vite\b|rollup|code split|tree shak|minif|service worker|web worker|\bhmr\b|hot module|\blcp\b|\bfcp\b|\bcls\b|\binp\b|\bttfb\b|web vital|preload|prefetch|critical rendering|main thread|long task|compress|gzip|brotli|http cache|browser cach|\bcdn\b|image optim|webassembly|性能|打包|构建|分包|代码分割|摇树|压缩|预加载|首屏|缓存)/i],
 ['layout',/(\bcss|layout|flex|grid|box model|stacking|z-index|\bdom\b|cssom|reflow|repaint|media quer|responsive|viewport|\bsvg\b|canvas|webgl|shadow dom|web component|\brtl\b|right to left|left to right|selector|pseudo|specificity|cascade|inherit|position|float|margin|padding|animation|transition|transform|typograph|\bfont|dark mode|theme|样式|布局|盒模型|层叠|选择器|视口|响应式|重排|重绘|动画|字体|画布)/i]
];
function demoArchetype(t){
 if(t.cat==='前端与交互'){
  const s=[t.en,t.zh,t.abbr||'',...(t.aliases||[])].join(' | ');
  for(const [k,re] of DEMO_RULES)if(re.test(s))return k;
  return 'ui';
 }
 return DEMO_CAT_ARCH[t.cat]||'backend';
}
function demoClip(s,n){s=String(s||'').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1)+'…':s}
function demoUnquote(s){return String(s||'').replace(/^[“"「『]+|[”"」』]+$/g,'').trim()}
function demoHash(s){let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0}
function demoSafe(s){return String(s==null?'':s).replace(/<\//g,'<\\/')}
const demoCache=new Map();
function getDemoForEntry(t){
 if(!t)return null;
 if(t.liveDemo&&t.liveDemo.proCode)return t.liveDemo;
 if(demoCache.has(t.id))return demoCache.get(t.id);
 const d=compileDemo(t);demoCache.set(t.id,d);return d;
}
function isFeaturedDemo(t){return !!(t&&t.liveDemo&&t.liveDemo.proCode)}
function demoData(t){
 const ec=t.effectCompare||{};
 const term=(t.zh&&t.zh.toLowerCase()!==t.en.toLowerCase())?t.zh:t.en;
 return {
  en:t.en,zh:t.zh,abbr:t.abbr||'',cat:t.cat,term,
  brief:demoClip(t.brief,90),detail:demoClip(t.detail,150),example:demoClip(t.example,150),contrast:demoClip(t.contrast,120),
  effect:demoClip(t.effect,110),
  plainAsk:demoClip(demoUnquote(ec.plainAsk),110),plainResult:demoClip(ec.plainResult,130),
  proAsk:demoClip(demoUnquote(ec.proAsk),110),proResult:demoClip(ec.proResult,130),
  code:t.code?demoClip(t.code,260):'',
  seed:demoHash(t.id||t.en)%1000
 };
}
function demoEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const DEMO_SUBTYPES={
 chain:{name:'LCEL / 链式流水线',labels:['接收输入','填入组件','传递中间结果','解析输出'],plain:['收到场景描述','合并处理需求','未指定中间结果'],run:'运行调用链'},
 parallel:{name:'并行分支与汇合',labels:['接收同一输入','并行分支处理','汇集各分支结果'],plain:['收到场景描述','混合处理全部需求','结果缺少分支说明'],run:'运行并行分支'},
 graph:{name:'LangGraph 状态图与检查点',labels:['初始化状态','执行图节点','保存检查点并判断','完成或恢复'],plain:['接收任务','直接推进流程','未保存可恢复状态'],run:'运行状态图'},
 trace:{name:'调用追踪与评测',labels:['创建追踪记录','记录内部执行','核对执行详情','评估与反馈'],plain:['收到评测需求','收集最终答复','缺少分步追踪'],run:'记录追踪并评测'},
 retrieval:{name:'检索与证据生成',labels:['提出检索需求','查找相关资料','筛选证据','依据证据作答'],plain:['收到查询','直接理解问题','给出未限定依据的回答'],run:'检索并回答'},
 tools:{name:'工具调用与回执',labels:['接收用户需求','模型提出工具调用','宿主执行工具','工具回执返回模型'],plain:['收到用户需求','描述可能的处理方式','未取得明确工具回执'],run:'发起工具调用'},
 memory:{name:'记忆与上下文管理',labels:['读取当前场景','筛选上下文','保存或整理信息','带入后续会话'],plain:['读取当前场景','暂存本轮信息','未指定后续保留方式'],run:'管理记忆与上下文'},
 guard:{name:'护栏与人工审批',labels:['接收待处理请求','检查约束','等待人工确认','根据审批继续或停止'],plain:['接收待处理请求','按笼统描述处理','跳过明确的审批节点'],run:'提交检查与审批'},
 multi:{name:'多智能体路由与协作',labels:['主控接收任务','分派协作任务','接收协作结果','主控汇总决定'],plain:['接收协作需求','由单一处理者承担','汇总时角色不明确'],run:'分派并协作'},
 stream:{name:'流式事件输出',labels:['建立输入','产生流式片段','累积增量内容','结束并汇总'],plain:['建立输入','等待整体处理','一次性返回内容'],run:'开始流式传输'},
 loop:{name:'智能体决策循环',labels:['观察任务场景','选择处理动作','根据反馈调整','判断停止条件'],plain:['收到任务目标','给出一次性建议','缺少反馈调整规则'],run:'运行决策循环'},
 ui:{name:'前端组件',labels:['进入使用场景','触发组件交互','检查组件行为','确认界面反馈'],plain:['进入使用场景','采用未指定的交互方式','界面反馈不明确'],run:'演示组件交互'},
 layout:{name:'布局与渲染',labels:['读取布局场景','计算布局规则','调整可用空间','检查渲染结果'],plain:['读取布局场景','使用笼统布局要求','检查未指定规则的结果'],run:'演示布局变化'},
 state:{name:'状态与响应式',labels:['读取初始场景','更新相关状态','传递状态变化','核对组件一致性'],plain:['读取初始场景','笼统更新界面','状态范围不明确'],run:'更新并追踪状态'},
 perf:{name:'性能与加载',labels:['确定加载场景','定位处理环节','应用性能策略','核对性能边界'],plain:['确定加载场景','笼统要求加快','缺少具体优化依据'],run:'分析加载过程'},
 backend:{name:'后端与分布式',labels:['接收业务场景','分派服务处理','核对服务协作','返回处理结论'],plain:['接收业务场景','笼统交给后台','服务边界不明确'],run:'演示服务协作'},
 db:{name:'数据库与查询',labels:['确定数据场景','应用数据规则','核对数据变化','确认数据结果'],plain:['确定数据场景','笼统处理数据','未指定数据检查依据'],run:'演示数据处理'},
 net:{name:'网络与安全',labels:['发起通信场景','应用协议或规则','检查通信条件','确认通信结果'],plain:['发起通信场景','使用笼统通信要求','未明确检查条件'],run:'演示通信过程'},
 algo:{name:'算法与数据结构',labels:['读取问题与输入','选择数据结构或算法','推演处理过程','核对推演结果'],plain:['读取问题与输入','提出笼统解法','推演规则不明确'],run:'推演算法过程'},
 lang:{name:'语言与运行时',labels:['读取代码场景','进入执行上下文','追踪运行时变化','返回并核对结果'],plain:['读取代码场景','笼统解释执行过程','运行时行为不明确'],run:'追踪代码执行'},
 devops:{name:'部署与测试',labels:['确定工程场景','执行对应检查','核对检查依据','形成检查结论'],plain:['确定工程场景','提出笼统检查要求','缺少明确验收依据'],run:'执行检查流程'},
 llm:{name:'模型与推理',labels:['读取模型场景','应用模型概念','分析模型处理过程','核对结果与边界'],plain:['读取模型场景','笼统解释模型行为','缺少具体分析依据'],run:'分析模型过程'},
 chip:{name:'芯片设计流程',labels:['读取设计场景','应用设计概念','检查设计约束','确认设计结论'],plain:['读取设计场景','提出笼统设计要求','设计约束不明确'],run:'分析芯片设计'},
 fab:{name:'制造与业务分析',labels:['读取生产或业务场景','应用对应概念','核对环节信息','形成分析结论'],plain:['读取生产或业务场景','笼统分析相关环节','缺少明确核对依据'],run:'分析环节与依据'},
 embedded:{name:'嵌入式与硬件',labels:['读取设备场景','应用硬件或固件概念','追踪设备行为','核对设备结果'],plain:['读取设备场景','笼统描述设备行为','软硬件边界不明确'],run:'追踪设备行为'}
};

function demoSubArchetype(t,arch){
 const ai=t.cat==='Agent 开发'||t.cat==='检索与评测';
 const lc=!!(t.official&&t.official.langchain);
 if(!ai&&!lc)return arch;
 if(!ai&&lc&&!['Trace','Span','Model Routing','Dataset'].includes(t.en))return arch;
 const s=[t.en,t.zh,t.abbr||''].join(' ').toLowerCase();
 const id=t.id||'';
 const overrides={"modelcontextprotocol":"tools","agentharness":"chain","agentsoftwaredevelopmentkit":"chain","claudecode":"loop","codexcli":"loop","proceduralmemory":"memory","developermessage":"memory","claudeprojectinstructions":"memory","claudescopedrules":"memory","agentsmd":"memory","claudeskillfrontmatter":"tools","toolorchestration":"tools","reciprocalrankfusion":"retrieval","citationprecision":"retrieval","filecitationannotation":"retrieval","addmessages":"graph","pendingwrites":"graph","modelrequest":"chain","createagent":"loop","structuredresponsestate":"graph","hallucination":"trace","aibias":"trace","aisycophancy":"trace","generalization":"trace","turingtest":"trace","explainability":"trace","claudefilecheckpointing":"memory","claudesessionstarthook":"chain"};
 if(Object.prototype.hasOwnProperty.call(overrides,id))return overrides[id];
 if(/langsmith|trac(e|ing)|\bspan\b|evaluat|benchmark|judge|grader|grading|annotation|rubric|confusion|accuracy|precision|f1|recall$|perplexity|\belo\b|bilingual|ablation|pass@|success rate|\broc\b|operating characteristic|absolute error|squared error|reciprocal rank|discounted|dataset|评测|评估|追踪|溯源|调用链|准确率|召回率|精确率|基准|评分|消融/.test(s))return 'trace';
 if(/memory|context|session|conversation|previousresponse|previous response|compaction|checkpoint.*store|langgraphstore|langgraph store|storenamespace|store namespace|fileid|记忆|上下文|会话|对话|跨线程存储/.test(s)){
   if(!/langgraphtracethread/.test(id))return 'memory';
 }
 if(/guardrail|human|approval|approve|permission|sandbox|allowlist|tripwire|refusal|护栏|人工|审批|授权|权限|沙箱|白名单|拒绝/.test(s))return 'guard';
 if(/parallel|fanout|fan-out|langgraphsend|langgraph send|并行|分发与结果汇合/.test(s))return 'parallel';
 if(/langgraph|stategraph|state graph|checkpoint|conditional edge|state reducer|stateschema|state schema|subgraph|super-step|workflow|interrupt|resume|replay|stop condition|stopcondition|recursion|agent state|agentstate|plan|reflection|reasoning and acting|tree of thoughts|状态图|检查点|工作流|中断|恢复|重放|停止条件|规划/.test(s)){
   if(/stream/.test(s))return 'stream';
   return 'graph';
 }
 if(/stream|chunkdelta|delta|流式|增量内容/.test(s))return 'stream';
 if(/multi.?agent|subagent|supervisor|orchestrat|handoff|routing|router|delegat|agent2agent|agent card|agentteam|agent team|role.?playing|多智能体|子智能体|主管|交接|路由|委派|角色设定|智能体团队/.test(s))return 'multi';
 if(/retriev|retrieval|rag|embedding|vector|search|chunk|rerank|document|knowledge|citation|ground|index|encoder|bm25|rank fusion|query|cosine|nearest|navigable|召回|检索|嵌入|向量|搜索|切分|重排序|文档|知识库|引用|索引|元数据/.test(s))return 'retrieval';
 if(/tool|function calling|model context protocol|\bmcp|connector|computer use|skill|plugin|工具|函数调用|连接器|智能体技能|插件/.test(s))return 'tools';
 if(/langchain|runnable|prompt|structured|json|schema|chain of thought|chain|chat model|init_chat|modelprofile|model profile|middleware|hook|content block|contentblock|playbook|提示|链式|中间件|钩子|结构化/.test(s))return 'chain';
 if(t.cat==='检索与评测')return 'retrieval';
 return 'loop';
}


function demoScenario(t,sub){
 const ec=t.effectCompare||{};
 const S=DEMO_SUBTYPES[sub];
 const txt=v=>String(v||'').trim();
 const brief=txt(t.brief),example=txt(t.example)||brief,detail=txt(t.detail)||brief;
 const contrast=txt(t.contrast),code=txt(t.code);
 const term=t.zh||t.en;
 const step=(title,text,extra)=>Object.assign({title,text:txt(text)},extra||{});
 let pro;
 const labels=S.labels;
 if(sub==='parallel'){
   pro=[step(labels[0],example),step(labels[1],brief,{second:detail}),step(labels[2],ec.proResult||t.effect,{second:contrast})];
 }else{
   pro=[
    step(labels[0],example),
    step(labels[1],brief),
    step(labels[2],detail,code?{code}:{}),
    step(labels[3],ec.proResult||t.effect,{second:contrast&&!(ec.proResult||'').includes(contrast)?contrast:''})
   ];
 }
 if(code&&sub==='parallel')pro[1].code=code;
 const plain=[
   step(S.plain[0],example),
   step(S.plain[1],contrast||detail),
   step(S.plain[2],ec.plainResult||contrast||detail)
 ];
 // Store the original request inside the executable scenario, on its own side.
 pro[0].request=demoUnquote(ec.proAsk||brief);
 plain[0].request=demoUnquote(ec.plainAsk||example);
 return {
  id:t.id,sub,name:S.name,en:t.en,zh:t.zh,term,brief,example,detail,contrast,code,
  plainAsk:demoUnquote(ec.plainAsk),proAsk:demoUnquote(ec.proAsk),
  plainResult:txt(ec.plainResult),proResult:txt(ec.proResult),
  run:S.run,plain,pro
 };
}

function termDemoRuntime(){
 const X=D.scenario,P=D.plain,S=P?X.plain:X.pro;
 const root=document.getElementById('stage');
 const e=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]||'&#39;'));
 const get=id=>document.getElementById(id);
 let cursor=0,timer=null,running=false,selected=-1,approval=null,custom=X.example;
 const sub=X.sub;
 root.innerHTML=
  '<div class="tx-top"><span class="tx-kind">'+e(X.name)+'</span><span id="tx-progress" class="tx-progress"></span></div>'
  +'<div class="tx-scene"><span>'+(P?'本次场景':'本次场景')+'</span><div id="tx-scene">'+e(X.example)+'</div></div>'
  +'<div class="tx-controls"><button class="primary" id="tx-run"></button><button id="tx-next">单步</button><button id="tx-reset">重置</button></div>'
  +'<div id="tx-map" class="tx-map"></div>'
  +'<div id="tx-approval" class="tx-approval" hidden></div>'
  +'<div id="tx-extra" class="tx-extra"></div>'
  +'<div id="tx-log" class="tx-log" aria-live="polite"></div>'
  +'<details class="tx-detail"><summary>查看请求与修改场景</summary><p><b>'+(P?'普通提问':'专业提问')+'</b></p><p>'+e(P?X.plainAsk:X.proAsk)+'</p>'
  +'<label class="tx-edit">尝试修改本次场景<textarea id="tx-input" rows="3"></textarea></label><button id="tx-apply">使用修改后的场景</button></details>';

 function stop(){if(timer!==null){clearTimeout(timer);timer=null}running=false;}
 function textOf(i){
   if(i===0&&custom!==X.example)return custom;
   return S[i].text;
 }
 function state(i){
   if(sub==='guard'&&!P&&i===2&&cursor===3&&!approval)return 'waiting';
   if(sub==='guard'&&!P&&approval==='reject'&&i===3&&cursor>3)return 'rejected';
   if(i===cursor-1)return P&&i===S.length-1?'warn':'active';
   if(i<cursor)return P?'plain-done':'done';
   return 'pending';
 }
 function short(s,n){s=String(s||'');return s.length>n?s.slice(0,n-1)+'…':s}
 function node(i,opts){
   if(!S[i])return '';
   const o=opts||{};
   return '<button type="button" class="tx-node '+state(i)+'" data-i="'+i+'"'+(o.style?' style="'+o.style+'"':'')+' aria-label="查看步骤 '+(i+1)+'：'+e(S[i].title)+'"><span class="tx-num">'+(i<cursor?'✓':String(i+1))+'</span><span class="tx-node-title">'+e(S[i].title)+'</span>'+(o.body?'<span class="tx-node-body">'+e(o.body)+'</span>':'')+'</button>';
 }
 const arrow='<span class="tx-arrow" aria-hidden="true">→</span>';
 function chain(){return '<div class="tx-chain">'+S.map((s,i)=>(i?arrow:'')+node(i)).join('')+'</div>'}
 function rows(kind){
   return '<div class="tx-rows tx-'+kind+'">'+S.map((s,i)=>'<div class="tx-line '+(i<cursor?'visited':'')+'"><span class="tx-meta">'+e(meta(i))+'</span>'+node(i)+'</div>').join('')+'</div>';
 }
 function meta(i){
   const maps={
    trace:['根运行','↳ 子运行','↳ 子运行','↳ 评测'],
    tools:['用户','模型 → 宿主','宿主 → 工具','工具 → 模型'],
    memory:['当前会话','筛选信息','记忆存储','后续会话'],
    net:['发送端','传输过程','接收端','返回结果'],
    lang:['调用','入栈','栈内变化','返回'],
    db:['场景','规则','数据','结果'],
    perf:['准备','分析','处理','检查'],
    embedded:['设备','控制器','事件','反馈'],
    state:['初始','更新','传递','同步'],
    stream:['开始','片段 1','片段 2','结束'],
    guard:['输入','规则检查','人工确认','放行 / 停止']
   };
   if(P)return ['输入','处理','结果'][i]||String(i+1);
   return (maps[sub]||['阶段 1','阶段 2','阶段 3','阶段 4'])[i];
 }
 function graph(){
   if(P)return chain();
   return '<div class="tx-graph">'+node(0)+node(1)+node(2)+node(3)+'</div>'
    +'<div class="tx-graph-loop">1 → 2 → 3　↻ 需要时从 3 返回 2　→ 4</div>'
    +'<div class="tx-checkpoints"><b>检查点</b><div>'+(cursor<2?'<span class="tx-empty">尚未保存状态</span>':S.slice(1,cursor).map((s,j)=>'<button type="button" data-i="'+(j+1)+'" class="tx-chip">cp-'+(j+1)+' · '+e(s.title)+'</button>').join(''))+'</div></div>';
 }
 function branches(){
   if(P)return chain();
   return '<div class="tx-branches"><div class="tx-center">'+node(0)+'</div><div class="tx-down">↓</div><div class="tx-branch-grid">'
    +(sub==='multi'
      ?'<div class="tx-branch"><span class="tx-role">概念分析</span>'+node(1,{body:short(X.brief,48)})+'</div><div class="tx-branch"><span class="tx-role">细节核查</span>'+node(2,{body:short(X.detail,48)})+'</div>'
      :'<div class="tx-branch"><span class="tx-role">分支 A · 概念</span><div class="tx-packet '+(cursor>1?'filled':'')+'">'+e(cursor>1?X.brief:'等待同一输入')+'</div></div><div class="tx-branch"><span class="tx-role">分支 B · 执行细节</span><div class="tx-packet '+(cursor>1?'filled':'')+'">'+e(cursor>1?X.detail:'等待同一输入')+'</div></div>')
    +'</div><div class="tx-down">'+(sub==='multi'?'↓ 返回主控':'↓ 合并结果')+'</div><div class="tx-center">'+(sub==='multi'?node(3):node(1)+'<span class="tx-arrow">→</span>'+node(2))+'</div></div>';
 }
 function retrieval(){
   const docs=[['概念说明',X.brief],['执行细节',X.detail],['适用边界',X.contrast]].filter(x=>x[1]);
   return chain()+'<div class="tx-docs"><div class="tx-query"><b>查询场景</b><span>'+e(short(custom,90))+'</span></div>'
    +(P?(cursor>1?'<div class="tx-absent">本侧未引用词条中的资料，直接给出初步解释。</div>':'<div class="tx-empty">等待执行</div>')
      :docs.map((d,i)=>'<button type="button" class="tx-doc '+(cursor>1?'found':'')+'" data-doc="'+i+'"><span class="tx-doc-no">'+(i+1)+'</span><span><b>'+e(d[0])+'</b><span>'+e(cursor>1?d[1]:'待检索')+'</span></span></button>').join(''))
    +'</div>';
 }
 function memory(){
   return '<div class="tx-memory"><div class="tx-mem"><div class="tx-role">当前上下文</div>'+node(0,{body:cursor>0?short(textOf(0),100):'等待读取'})+(P?node(1,{body:cursor>1?short(S[1].text,100):'等待处理'}):node(1,{body:cursor>1?short(S[1].text,100):'等待筛选'}))+'</div>'
    +'<div class="tx-mem tx-store"><div class="tx-role">'+(P?'后续会话':'可复用信息')+'</div>'
    +(P?node(2,{body:cursor>2?short(S[2].text,120):'尚未指定'}):node(2,{body:cursor>2?short(S[2].text,120):'尚未保存'})+node(3,{body:cursor>3?short(S[3].text,120):'等待下一轮'}))+'</div></div>';
 }
 function trace(){
   return '<div class="tx-trace">'+S.map((s,i)=>{
    const max=S.length;
    return '<div class="tx-span '+(i?'child':'')+' '+state(i)+'"><button type="button" data-i="'+i+'"><span class="tx-span-title">'+e(s.title)+'</span><span class="tx-track"><i style="left:'+(i*100/max)+'%;width:'+(i<cursor?100/max:0)+'%"></i></span></button></div>';
   }).join('')+'</div><div class="tx-caption">'+(P?'仅记录笼统处理过程':'按执行顺序展示，不代表实测耗时')+'</div>'
   +(!P&&cursor===S.length?'<div class="tx-eval"><div><b>评测依据</b><span>'+e(X.en)+'</span></div><div><b>场景记录</b><span>已记录</span></div><div><b>边界核对</b><span>已列出词条说明</span></div></div>':'');
 }
 function streamed(){
   let out='<div class="tx-stream">';
   if(!cursor)out+='<div class="tx-empty">等待内容流入…</div>';
   else for(let i=0;i<cursor;i++)out+='<div class="tx-chunk"><span>'+e(P?'最终输出':'事件 '+(i+1))+'</span><div>'+e(textOf(i))+'</div></div>';
   return out+'</div><div class="tx-mini">'+S.map((s,i)=>node(i)).join('')+'</div>';
 }
 function generic(){
   if(sub==='db'||sub==='net'||sub==='tools'||sub==='guard'||sub==='embedded'){
     if(sub==='guard'&&!P)return rows('guard');
     return rows(sub);
   }
   if(sub==='lang')return '<div class="tx-stack">'+S.map((s,i)=>node(i)).join('')+'</div>';
   if(sub==='state'||sub==='ui'||sub==='layout'){
      return '<div class="tx-window"><div class="tx-window-bar"><i></i><i></i><i></i><span>'+e(X.term)+'</span></div>'
       +(sub==='layout'?'<label class="tx-width">预览宽度 <input type="range" id="tx-width" min="45" max="100" value="'+width+'"></label>':'')
       +'<div class="tx-grid '+(sub==='state'?'tx-tree':'')+'" id="tx-grid" style="width:'+width+'%">'+S.map((s,i)=>node(i,{body:i<cursor?short(textOf(i),65):'等待执行'})).join('')+'</div></div>';
   }
   if(sub==='perf'||sub==='fab'||sub==='chip'||sub==='algo'||sub==='llm')return rows(sub);
   if(sub==='loop'&&!P){
      return '<div class="tx-loop">'+S.map((s,i)=>node(i)).join('')+'<div class="tx-loop-note">观察 → 行动 → 反馈 → 再判断</div></div>';
   }
   return chain();
 }
 let width=100,doc=-1;
 function renderMap(){
   let html;
   if(sub==='graph')html=graph();
   else if(sub==='multi'||sub==='parallel')html=branches();
   else if(sub==='retrieval')html=retrieval();
   else if(sub==='memory')html=memory();
   else if(sub==='trace')html=trace();
   else if(sub==='stream')html=streamed();
   else if(sub==='chain')html=chain();
   else html=generic();
   get('tx-map').innerHTML=html;
   const w=get('tx-width');
   if(w)w.oninput=()=>{width=+w.value;get('tx-grid').style.width=width+'%'};
 }
 function blocked(){return sub==='guard'&&!P&&cursor===3&&!approval}
 function advance(){
   if(cursor>=S.length||blocked())return false;
   cursor++;selected=cursor-1;
   render();
   return true;
 }
 function render(){
   renderMap();
   get('tx-progress').textContent=cursor+' / '+S.length;
   get('tx-run').textContent=running?'暂停':cursor>=S.length?'重新运行':cursor?'继续运行':X.run;
   if(P&&cursor===0&&!running)get('tx-run').textContent='按普通描述运行';
   get('tx-next').disabled=blocked()||cursor>=S.length;
   const ap=get('tx-approval');
   ap.hidden=!(sub==='guard'&&!P&&cursor>=3);
   if(!ap.hidden){
    ap.innerHTML=approval
      ?'<b>'+(approval==='approve'?'已批准':'已拒绝')+'</b><span>'+(approval==='approve'?'允许继续执行后续步骤。':'本次操作已停止，不执行后续动作。')+'</span>'
      :'<b>等待你的决定</b><span>'+e(X.contrast||X.brief)+'</span><div class="tx-controls"><button class="primary" id="tx-approve">批准并继续</button><button id="tx-reject">拒绝</button></div>';
    if(!approval){
      get('tx-approve').onclick=()=>{approval='approve';cursor=4;selected=3;render()};
      get('tx-reject').onclick=()=>{approval='reject';cursor=4;selected=3;render()};
    }
   }
   let log='';
   if(cursor===0){
      log='<div class="tx-intro"><b>'+e(P?'不指定专业方法':X.term+' · '+X.en)+'</b><p>'+e(P?'点击上方按钮，查看仅凭场景描述进行处理的过程。':X.brief)+'</p></div>';
   }else{
      const i=selected>=0?selected:cursor-1;
      const s=S[i];
      const rejected=sub==='guard'&&!P&&approval==='reject'&&i===3;
      log='<div class="tx-current '+(P&&i===S.length-1?'warn':'')+'"><div class="tx-current-head"><b>'+e((i+1)+'. '+s.title)+'</b><span>'+e(i===cursor-1?'当前步骤':'历史步骤')+'</span></div>'
       +'<p>'+e(rejected?'用户拒绝了本次操作。保留已记录的检查信息，流程在此停止。':textOf(i))+'</p>'
       +(s.code?'<pre class="tx-code">'+e(s.code)+'</pre>':'')
       +(s.second&&!rejected&&sub!=='parallel'?'<div class="tx-second"><b>需要区分</b>'+e(s.second)+'</div>':'')
       +'</div>';
      log+='<div class="tx-history">'+S.slice(0,cursor).map((x,j)=>j===i?'':'<button type="button" data-i="'+j+'"><b>'+(j+1)+' · '+e(x.title)+'</b><span>'+e(textOf(j))+'</span></button>').join('')+'</div>';
   }
   if(doc>=0&&!P){
      const docs=[['概念说明',X.brief],['执行细节',X.detail],['适用边界',X.contrast]].filter(x=>x[1]);
      get('tx-extra').innerHTML='<div class="tx-second"><b>'+e(docs[doc][0])+'</b>'+e(docs[doc][1])+'</div>';
   }else get('tx-extra').innerHTML='';
   get('tx-log').innerHTML=log;
   if(blocked()){get('tx-run').disabled=true;get('tx-run').textContent='等待审批'}else get('tx-run').disabled=false;
 }
 function reset(){
   stop();cursor=0;selected=-1;approval=null;doc=-1;render();
 }
 function tick(){
   if(!running)return;
   if(!advance()){stop();render();return}
   if(cursor>=S.length||blocked()){stop();render();return}
   timer=setTimeout(tick,650);
 }
 get('tx-run').onclick=()=>{
   if(running){stop();render();return}
   if(cursor>=S.length)reset();
   running=true;tick();
 };
 get('tx-next').onclick=()=>{stop();advance();render()};
 get('tx-reset').onclick=reset;
 root.addEventListener('click',ev=>{
   const b=ev.target.closest('[data-i]');
   if(b){
     const i=+b.dataset.i;
     if(i<cursor){stop();selected=i;doc=-1;render()}
     else if(i===cursor){stop();advance();render()}
     return;
   }
   const d=ev.target.closest('[data-doc]');
   if(d&&cursor>1){doc=+d.dataset.doc;render()}
 });
 get('tx-input').value=X.example;
 get('tx-apply').onclick=()=>{
   custom=get('tx-input').value.trim()||X.example;
   get('tx-scene').textContent=custom;
   get('tx-input').value=custom;
   reset();
 };
 root.dataset.sub=sub;
 render();
}


const TERM_DEMO_CSS=
':root{--bg:#fafafa;--fg:#18181b;--muted:#52525b;--card:#fff;--line:#e4e4e7;--accent:#3f3f9f;--accent2:#f1f0fa;--warn:#92540a;--amber:#fff8eb;--bad:#b42318;--badbg:#fff1f0;--good:#18704c;--goodbg:#eff8f3;--chip:#f4f4f5}'
+'html.night{--bg:#09090b;--fg:#f4f4f5;--muted:#b4b4be;--card:#111114;--line:#303036;--accent:#b9b5ff;--accent2:#23213d;--warn:#f0c27a;--amber:#302719;--bad:#ffaaa3;--badbg:#391e1e;--good:#8bd9b5;--goodbg:#142b23;--chip:#1c1c20}'
+'*{box-sizing:border-box}body{padding:12px!important;overflow-wrap:anywhere}.tx{display:flex;flex-direction:column;gap:10px;max-width:900px;margin:auto}'
+'.tx-head{display:flex;justify-content:space-between;align-items:center;gap:8px}.tx-head h1{font-size:15px;line-height:1.35;margin:0;font-weight:600;letter-spacing:-.01em}.tx-head small{display:block;font-size:11px;font-weight:400;color:var(--muted);margin-top:2px}'
+'.tx-side{font-size:11px;border:1px solid var(--line);border-radius:99px;padding:3px 8px;color:var(--muted);white-space:nowrap}.side-pro .tx-side{color:var(--accent);background:var(--accent2);border-color:transparent}'
+'.tx-stage{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;box-shadow:0 1px 3px #00000008}'
+'.tx-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px}.tx-kind{font-size:12px;font-weight:600}.tx-progress{font:11px ui-monospace,monospace;color:var(--muted);font-variant-numeric:tabular-nums}'
+'.tx-scene{font-size:12px;line-height:1.5;background:var(--chip);border-radius:8px;padding:8px 10px;margin-bottom:10px}.tx-scene>span{display:block;font-size:10px;color:var(--muted);margin-bottom:2px}'
+'.tx-controls{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px}.tx button{font:inherit;font-size:12px;cursor:pointer;border:1px solid var(--line);background:var(--card);color:var(--fg);border-radius:7px;padding:5px 10px}'
+'.tx button.primary{background:#18181b;color:#fff;border-color:#18181b}html.night .tx button.primary{background:#f4f4f5;color:#18181b;border-color:#f4f4f5}'
+'.tx button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.tx button:disabled{cursor:default;opacity:.55}'
+'.tx .tx-node{display:flex;align-items:center;gap:6px;text-align:left;min-width:0;padding:7px 8px;border-radius:8px;transition:background .2s,border-color .2s;line-height:1.35;width:100%;background:var(--bg)}'
+'.tx-num{display:inline-flex;align-items:center;justify-content:center;flex:none;width:19px;height:19px;border-radius:50%;background:var(--chip);color:var(--muted);font:10px ui-monospace,monospace}'
+'.tx-node-title{font-weight:500}.tx-node-body{display:block;font-size:11px;color:var(--muted);margin-top:3px;font-weight:400}'
+'.tx .tx-node.active{border-color:var(--accent);background:var(--accent2);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 12%,transparent)}.tx .active .tx-num{background:var(--accent);color:var(--card)}'
+'.tx .tx-node.done{border-color:var(--line)}.tx .done .tx-num{background:var(--goodbg);color:var(--good)}.tx .tx-node.warn,.tx .tx-node.waiting{background:var(--amber);border-color:var(--warn)}.tx .tx-node.rejected{background:var(--badbg);border-color:var(--bad)}'
+'.tx-chain{display:grid;grid-template-columns:1fr;gap:5px}.tx-chain .tx-arrow{display:none}'
+'.tx-chain{grid-template-columns:repeat(2,minmax(0,1fr))}'
+'@media(min-width:560px){.tx-chain{display:flex;align-items:stretch}.tx-chain .tx-arrow{display:flex;align-items:center;color:var(--muted);font-size:11px}.tx-chain .tx-node{flex-direction:column;text-align:center;justify-content:center;flex:1}}'
+'.tx-graph{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:4px 0 7px}.tx .tx-graph .tx-node{min-height:44px;padding:6px}.tx-graph-loop{font-size:11px;color:var(--muted);text-align:center;padding:5px;background:var(--chip);border-radius:6px;margin-bottom:9px}'
+'.tx-checkpoints{display:flex;align-items:flex-start;gap:7px;border-top:1px solid var(--line);padding-top:9px;font-size:11px}.tx-checkpoints>b{padding-top:3px;white-space:nowrap}.tx-checkpoints>div{display:flex;gap:4px;flex-wrap:wrap}.tx .tx-chip{padding:2px 6px;font:10px ui-monospace,monospace;background:var(--chip)}'
+'.tx-branches{display:flex;flex-direction:column;align-items:stretch}.tx-center{display:flex;gap:6px;justify-content:center;align-items:center}.tx-center:has(>.tx-node:only-child)>.tx-node{width:65%}.tx-down{text-align:center;color:var(--muted);font-size:11px;line-height:20px}.tx-branch-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.tx-branch{border:1px solid var(--line);padding:7px;border-radius:9px;background:var(--bg);display:flex;flex-direction:column;gap:5px}.tx-role{font-size:10px;color:var(--muted);font-weight:600;margin-bottom:2px}.tx-packet{font-size:11px;line-height:1.5;color:var(--muted)}.tx-packet.filled{color:var(--fg)}'
+'.tx-rows{display:flex;flex-direction:column;gap:5px}.tx-line{display:grid;grid-template-columns:76px minmax(0,1fr);gap:7px;align-items:center}.tx-meta{font-size:10px;color:var(--muted);text-align:right}'
+'.tx-db,.tx-net{border:1px solid var(--line);border-radius:8px;overflow:hidden;gap:0}.tx-db .tx-line,.tx-net .tx-line{padding:3px 6px;border-bottom:1px solid var(--line)}.tx-db .tx-line:last-child,.tx-net .tx-line:last-child{border-bottom:0}'
+'.tx-lang{border-left:3px solid var(--accent);padding-left:8px}.tx-stack{display:flex;flex-direction:column-reverse;gap:4px;padding:0 0 0 8px;border-left:2px solid var(--line)}'
+'.tx-trace{display:flex;flex-direction:column;gap:5px}.tx .tx-trace button{width:100%;display:grid;grid-template-columns:minmax(85px,1fr) 1fr;gap:8px;align-items:center;text-align:left;padding:7px 8px}.tx-span.child{padding-left:13px;border-left:1px solid var(--line);margin-left:6px}.tx-span-title{font-size:11px}.tx-track{height:9px;background:var(--chip);border-radius:4px;position:relative;overflow:hidden}.tx-track i{position:absolute;top:0;bottom:0;background:var(--accent);border-radius:4px;transition:width .25s}.tx-span.active button{border-color:var(--accent)!important;background:var(--accent2)!important}.side-plain .tx-track i{background:var(--warn)}'
+'.tx-caption{font-size:10px;color:var(--muted);margin-top:6px}.tx-eval{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-top:8px}.tx-eval div{padding:6px;background:var(--chip);border-radius:6px;font-size:10px}.tx-eval b,.tx-eval span{display:block}.tx-eval span{color:var(--muted);margin-top:2px}'
+'.tx-docs{margin-top:9px;display:flex;flex-direction:column;gap:5px}.tx-query{font-size:11px;padding:6px 8px;border:1px solid var(--line);border-radius:7px;display:flex;gap:7px}.tx-query b{white-space:nowrap}.tx-query span{color:var(--muted)}.tx .tx-doc{display:flex;gap:7px;text-align:left;width:100%;padding:6px 8px;background:var(--bg);font-size:11px;line-height:1.4}.tx-doc b,.tx-doc>span:last-child>span{display:block}.tx-doc>span:last-child>span{color:var(--muted)}.tx-doc-no{font:10px/1.5 ui-monospace,monospace;color:var(--accent)}.tx-empty,.tx-absent{font-size:11px;color:var(--muted);padding:4px 0}.tx-absent{padding:9px;background:var(--amber);border-radius:7px;color:var(--warn)}'
+'.tx-memory{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.tx-mem{padding:8px;border-radius:9px;background:var(--chip);display:flex;flex-direction:column;gap:6px}.tx-store{background:var(--accent2)}.side-plain .tx-store{background:var(--chip)}.tx .tx-mem .tx-node,.tx .tx-grid .tx-node{flex-wrap:wrap;align-content:flex-start}.tx-mem .tx-node-body,.tx-grid .tx-node-body{flex-basis:100%}'
+'.tx-loop{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.tx-loop-note{grid-column:1/-1;text-align:center;color:var(--muted);font-size:11px;padding-top:3px;border-top:1px solid var(--line)}'
+'.tx-stream{display:flex;flex-direction:column;gap:5px;padding:8px;background:var(--chip);border-radius:8px;max-height:190px;overflow:auto}.tx-chunk{display:grid;grid-template-columns:42px 1fr;gap:6px;font-size:11px;line-height:1.5;animation:txin .2s ease}.tx-chunk>span{color:var(--accent);font-size:10px}.tx-mini{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:7px}'
+'.tx-window{border:1px solid var(--line);border-radius:9px;overflow:hidden}.tx-window-bar{display:flex;align-items:center;gap:4px;padding:6px 8px;background:var(--chip);border-bottom:1px solid var(--line)}.tx-window-bar i{width:6px;height:6px;border-radius:50%;background:var(--line)}.tx-window-bar span{margin-left:4px;font-size:10px;color:var(--muted)}.tx-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:8px;max-width:calc(100% - 16px)}.tx-tree{display:flex;flex-direction:column}.tx-tree>.tx-node:not(:first-child){width:calc(100% - 14px);margin-left:14px}.tx-tree>.tx-node:last-child{width:calc(100% - 28px);margin-left:28px}.tx-width{display:flex;align-items:center;gap:8px;padding:7px 8px 0;font-size:11px;color:var(--muted)}.tx-width input{flex:1}'
+'.tx-log{margin-top:11px}.tx-current,.tx-intro{border:1px solid var(--line);border-radius:8px;padding:9px 10px;font-size:12px;line-height:1.55}.tx-current p,.tx-intro p{margin:4px 0 0}.tx-current-head{display:flex;justify-content:space-between;gap:8px;font-size:11px}.tx-current-head span{color:var(--muted);font-weight:400}.tx-current.warn{background:var(--amber);border-color:transparent}.tx-second{font-size:11px;line-height:1.5;margin-top:7px;padding-top:7px;border-top:1px solid var(--line);color:var(--muted)}.tx-second b{margin-right:6px;color:var(--fg)}'
+'.tx-code{white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.5 ui-monospace,monospace;background:var(--chip);padding:7px 8px;border-radius:6px;margin:7px 0 0;max-height:150px;overflow:auto}'
+'.tx-history{display:flex;flex-direction:column;gap:3px;margin-top:6px}.tx .tx-history button{display:block;text-align:left;width:100%;border:0;background:transparent;padding:4px 6px;font-size:11px;line-height:1.45;color:var(--muted)}.tx .tx-history button:hover{background:var(--chip)}.tx-history b{font-weight:500;color:var(--fg);margin-right:6px}'
+'.tx-detail{font-size:11px;color:var(--muted);margin-top:10px;border-top:1px solid var(--line);padding-top:8px}.tx-detail summary{cursor:pointer}.tx-detail p{line-height:1.5}.tx-edit{display:block;margin-bottom:6px}.tx-edit textarea{display:block;width:100%;margin-top:4px;resize:vertical;font:inherit;padding:7px;color:var(--fg);background:var(--bg);border:1px solid var(--line);border-radius:7px}'
+'.tx-approval{margin-top:10px;padding:9px 10px;border-radius:8px;background:var(--amber);color:var(--warn);font-size:12px;line-height:1.5}.tx-approval[hidden]{display:none}.tx-approval b,.tx-approval span{display:block}.tx-approval .tx-controls{margin:8px 0 0}@keyframes txin{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:none}}'
+'@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}@media(max-width:340px){.tx-line{grid-template-columns:54px minmax(0,1fr)}.tx-stage{padding:9px}}';

function termDemoDoc(X,plain){
 const data={plain,scenario:plain?Object.assign({},X,{pro:undefined}):Object.assign({},X,{plain:undefined})};
 const json=JSON.stringify(data).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 const title=X.en+(X.zh&&X.zh.toLowerCase()!==X.en.toLowerCase()?' · '+X.zh:'');
 return '<!doctype html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>'+demoEsc(title)+'</title>\n<style>'+TERM_DEMO_CSS+'</style>\n</head>\n'
 +'<body class="side-'+(plain?'plain':'pro')+'"><main class="tx"><div class="tx-head"><h1>'+demoEsc(X.en)+(X.zh&&X.zh!==X.en?'<small>'+demoEsc(X.zh)+'</small>':'')+'</h1><span class="tx-side">'+(plain?'普通描述':'明确使用术语')+'</span></div>'
 +'<section class="tx-stage" id="stage"></section></main>\n<script>\nconst D='+json+';\n('+termDemoRuntime.toString()+')();\n<\/script></body>\n</html>';
}
function compileDemo(t){
 const arch=demoArchetype(t),sub=demoSubArchetype(t,arch),X=demoScenario(t,sub);
 return {
  generated:true,archetype:arch,subArchetype:sub,archetypeName:X.name,
  hint:'两边从同一场景出发，点击运行或单步，比较普通描述与使用「'+X.term+'」时的处理过程',
  plainLabel:'仅提供场景',proLabel:X.name,
  plainCode:termDemoDoc(X,true),proCode:termDemoDoc(X,false)
 };
}

/* ---- 实时代码对比沙盒 ---- */
const SANDBOX_BASE_CSS = '<style id="sandbox-base">'
 + ':root{color-scheme:light;--bg:#f7faf8;--fg:#1b2c28;--muted:#5c6f6a;--card:#ffffff;--line:#d7e2dd;--accent:#0c7a63;--accent2:#e5f5ef;--warn:#a15c12;--amber:#fff4e4;--bad:#c23b34;--badbg:#fdecea;--good:#0d7a52;--goodbg:#e5f7ee;--chip:#eef3f1}'
 + 'html.night{color-scheme:dark;--bg:#182421;--fg:#e8f3ef;--muted:#a7bbb4;--card:#21312d;--line:#354943;--accent:#7adcb9;--accent2:#1e3d34;--warn:#f0c27a;--amber:#3a3122;--bad:#ff9a90;--badbg:#3d2624;--good:#79e0b4;--goodbg:#1c3b30;--chip:#2a3c37}'
 + '*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--fg)}'
 + 'body{padding:12px;font:13px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Segoe UI",sans-serif}'
 + 'button{font:inherit;cursor:pointer;border:1px solid var(--line);background:var(--card);color:var(--fg);border-radius:8px;padding:6px 10px}'
 + 'button.primary{background:var(--accent);color:#fff;border-color:transparent}html.night button.primary{color:#10211c}'
 + 'button[disabled]{opacity:.5;cursor:default}'
 + 'input,select,textarea{font:inherit;color:var(--fg);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:6px 8px;max-width:100%}'
 + 'input[type=range]{padding:0;accent-color:var(--accent)}input[type=checkbox]{accent-color:var(--accent)}'
 + '</style>';
let sandboxCodeOpen=false;
const sandboxEdits=new Map();
const SANDBOX_STORAGE_GUARD =
  '<script>(function(){try{void localStorage.length}catch(e){var mem={},stub={getItem:function(k){return Object.prototype.hasOwnProperty.call(mem,k)?mem[k]:null},setItem:function(k,v){mem[k]=String(v)},removeItem:function(k){delete mem[k]},clear:function(){mem={}},key:function(i){return Object.keys(mem)[i]||null}};Object.defineProperty(stub,"length",{get:function(){return Object.keys(mem).length}});try{Object.defineProperty(window,"localStorage",{value:stub,configurable:true})}catch(_e){window.localStorage=stub}}}())</script>';

function sandboxDoc(code,night){
 let html=String(code||'');
 if(/<html[\s>]/i.test(html)){
  html=html.replace(/<html([^>]*)>/i,(m,attrs)=>{
   if(!night)return m;
   if(/\sclass\s*=\s*(["'])/i.test(attrs))attrs=attrs.replace(/(\sclass\s*=\s*["'])/i,'$1night ');
   else attrs+=' class="night"';
   return '<html'+attrs+'>';
  });
  if(/<head[\s>]/i.test(html))html=html.replace(/<head([^>]*)>/i,'<head$1>'+SANDBOX_BASE_CSS+SANDBOX_STORAGE_GUARD);
  else html=html.replace(/<html[^>]*>/i,m=>m+'<head>'+SANDBOX_BASE_CSS+SANDBOX_STORAGE_GUARD+'</head>');
 }else{
  html='<!doctype html><html'+(night?' class="night"':'')+'><head>'+SANDBOX_BASE_CSS+SANDBOX_STORAGE_GUARD+'</head><body>'+html+'</body></html>';
 }
 return html;
}
function sandboxDefaults(t,d){d=d||getDemoForEntry(t);return {plain:d.plainCode,pro:d.proCode}}
function sandboxCurrent(t,d){return sandboxEdits.get(t.id)||sandboxDefaults(t,d)}



const galleryIsFrontend = (t) => t.cat === '前端与交互';
const galleryTerm = (t) =>
  t.zh && t.zh.toLowerCase() !== t.en.toLowerCase() ? t.zh : t.en;
const galleryFwChoice = {};


function galleryFrameworks(t){return galleryIsFrontend(t)?['HTML / CSS / JS','React','Vue']:['TypeScript / Node.js','Python','通用架构']}
function galleryFramework(t){return galleryFwChoice[t.id]||galleryFrameworks(t)[0]}
/*
 * 软件开发与AI术语词典.html 的 Prompt 生成补丁
 *
 * 替换以下两个函数，函数名、参数和返回值不变：
 *   1. galleryPrompt(t, fw)   原文件第 1807–1872 行
 *   2. xPromptText(x, fw)     原文件第 2192–2197 行
 *
 * 集成方式：
 *   - 用本文件全部内容替换整个 galleryPrompt 函数，连同下面的内部辅助函数一起粘贴。
 *   - 删除原来的 xPromptText 函数，保留紧随其后的 xFrameworks 和 xFramework。
 * 所有现有调用方（弹窗预览、切换技术栈、卡片复制、弹窗复制）无需修改。
 * 本补丁不修改 db，也不依赖 getDemoForEntry。
 */
const PP_FINAL = '实现完成后列出所有你自行拍板的设计取舍及备选方案，并给出可验证的测试步骤。';

function ppText(v) {
  if (v == null) return '';
  return String(v).replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, ' ').trim();
}
function ppUnquote(v) {
  return ppText(v).replace(/^[“"「『]+|[”"」』]+$/gu, '').trim();
}
function ppSentence(v) {
  const s = ppText(v);
  if (!s) return '';
  return /[。！？.!?；;]$/.test(s) ? s : s + '。';
}
function ppNorm(v) {
  return ppText(v).toLowerCase()
    .replace(/[\s，。；：、！？,.!?;:“”"'「」『』（）()]/g, '');
}
function ppContains(a, b) {
  const x = ppNorm(a), y = ppNorm(b);
  return !!y && x.includes(y);
}
function ppPlainTemplate(v) {
  return /^(?:AI ?|对方)只能按(?:字面猜做法|表面现象猜原因)，|^(?:需求没点明具体机制|实现方式全凭对方理解|好坏全凭感觉|没有统一口径|排查没有明确方向|对方难以判断是哪一类问题)[，,]|^只能得到[“「"]还行[”」"][“「"]不错[”」"]这类主观判断[，,]/.test(ppText(v));
}
function ppProTemplate(v) {
  return /^(?:做法明确、边界清楚|实现直接落到这一机制|对方会按这一机制实现|排查直接对准成因|能按成因定位并修复|原因和处理都有明确依据|好坏有了统一、可复算的口径|各方案能在同一口径下比较|结果可量化、可追踪)[，,]/.test(ppText(v));
}
function ppAskTemplate(v, t) {
  const ec = t.effectCompare || {};
  return ppPlainTemplate(ec.plainResult) || ppProTemplate(ec.proResult);
}

function ppSpecValue(v) {
  if (v == null) return '';
  if (Array.isArray(v)) return v.map(ppSpecValue).filter(s => s !== '').join('；');
  if (typeof v === 'object') {
    return Object.entries(v)
      .filter(([, x]) => x != null && x !== '')
      .map(([k, x]) => k + '=' + ppSpecValue(x))
      .join('；');
  }
  return ppText(v);
}
function ppSpecRows(spec, prefix) {
  if (spec == null || spec === '') return [];
  const pre = prefix ? prefix + '.' : '';
  if (Array.isArray(spec)) {
    const rows = [];
    for (const item of spec) {
      if (item == null || item === '') continue;
      if (Array.isArray(item)) {
        const k = ppText(item[0]), val = ppSpecValue(item[1]);
        if (val !== '') rows.push([pre + k, val]);
      } else if (typeof item === 'object') {
        const key = item.key ?? item.label ?? item.name;
        if (key != null && Object.prototype.hasOwnProperty.call(item, 'value')) {
          const val = ppSpecValue(item.value);
          if (val !== '') rows.push([pre + ppText(key), val]);
        } else {
          rows.push(...ppSpecRows(item, prefix));
        }
      } else {
        rows.push([prefix || '', ppSpecValue(item)]);
      }
    }
    return rows;
  }
  if (typeof spec === 'object') {
    const rows = [];
    for (const [k, v] of Object.entries(spec)) {
      if (v == null || v === '') continue;
      if (typeof v === 'object' && !Array.isArray(v)) rows.push(...ppSpecRows(v, pre + k));
      else {
        const val = ppSpecValue(v);
        if (val !== '') rows.push([pre + k, val]);
      }
    }
    return rows;
  }
  return [[prefix || '', ppSpecValue(spec)]];
}
function ppAppendSpec(lines, spec, front) {
  if (!spec) return;
  const rows = ppSpecRows(spec, '');
  if (!rows.length) return;
  lines.push('参数约束（与上文示例数值不同时，以这里为准）：');
  for (const [k, v] of rows) lines.push('- ' + (k ? k + '：' : '') + v);
  const hasReduced = rows.some(([k, v]) => /reduced.?motion|减少动[态效]|减弱动[态效]|降低动[态效]/i.test(k + ' ' + v));
  const hasMotion = rows.some(([k, v]) => /durat|timing|easing|spring|keyframe|transition|animation|motion|时长|动画|动效|缓动|关键帧|过渡/i.test(k + ' ' + v));
  if (hasReduced && !rows.some(([k, v]) => (k + ' ' + v).includes('prefers-reduced-motion')) && (front || hasMotion)) {
    lines.push('- 上述减少动态效果的约束，通过 @media (prefers-reduced-motion: reduce) 应用。');
  }
  if (!hasReduced && (front || hasMotion)) {
    lines.push('- prefers-reduced-motion: reduce：取消位移、缩放和循环动画，直接切换到最终状态；交互时机和功能保持不变。');
  }
}

const PP_STACKS = {
  html: {
    name: 'HTML/CSS/JS',
    detail: '交付单个可直接打开的 HTML 文件，使用原生 CSS 和 DOM API，不引入框架或构建工具。',
    layout: '交付单个 HTML 文件，布局只用 CSS 实现，不添加 JavaScript。'
  },
  react: {
    name: 'React',
    detail: '使用 React 18+ 和 TypeScript 编写函数组件或 Hook；卸载时清理组件创建的监听器、观察器和定时器。',
    layout: '使用 React 函数组件和 CSS，布局只由 CSS 控制，不引入 JavaScript 尺寸监听。'
  },
  vue: {
    name: 'Vue',
    detail: "使用 Vue 3 和 TypeScript，编写单个 SFC 组件或 composable，采用 Composition API 的 " + '<' + "script setup> 写法；卸载时清理组件创建的监听器、观察器和定时器。",
    layout: "使用 Vue 3 的 " + '<' + "script setup> 单文件组件和 CSS，布局只由 CSS 控制，不引入 JavaScript 尺寸监听。"
  },
  node: {
    name: 'TypeScript/Node.js',
    detail: '定义输入、输出和错误的 TypeScript 类型，将核心逻辑单独放在一个模块中，并附可运行的 Node.js 测试。',
  },
  python: {
    name: 'Python',
    detail: '使用 Python 3，为核心函数添加类型标注，优先使用标准库，并附可直接运行的 unittest 测试。'
  },
  arch: {
    name: '通用架构',
    detail: '给出各组件职责、数据结构、接口约定、正常与失败路径的调用顺序，以及伪代码。'
  }
};

function ppStack(t, fw) {
  const raw = ppText(fw) || (t.cat === '前端与交互' ? 'HTML / CSS / JS' : 'TypeScript / Node.js');
  const k = raw.toLowerCase().replace(/[\s/_-]/g, '');
  if (k === 'htmlcssjs' || k === 'htmlcssjavascript' || k === '原生htmlcssjavascript') return PP_STACKS.html;
  if (k === 'react' || k === 'reactjs') return PP_STACKS.react;
  if (k === 'vue' || k === 'vue3' || k === 'vuejs') return PP_STACKS.vue;
  if (k === 'typescriptnode.js' || k === 'typescriptnode' || k === 'nodejs' || k === 'typescript') return PP_STACKS.node;
  if (k === 'python' || k === 'python3') return PP_STACKS.python;
  if (k === '通用架构') return PP_STACKS.arch;
  return { name: raw, detail: '沿用当前项目在该技术栈下的实现约定。' };
}

function ppKind(t) {
  const ask = ppUnquote((t.effectCompare || {}).proAsk);
  if (/^请排查是否存在|^检查是不是|^按.+来定位这个问题|^请按.+排查/.test(ask)) return 'problem';
  if (/来衡量|统计并写清口径|对比这几个方案|衡量，并写清计算口径/.test(ask)) return 'metric';
  return 'tech';
}

const PP_FEATURED_CHECKS = {
  debounce: '连续输入多个字符，再停止输入，检查停止前没有发出请求，等待结束后只以最后一次内容请求一次',
  throttle: '连续触发事件，检查每个限流时间窗口内的实际执行次数不超过设定上限',
  skeletonscreen: '分别模拟加载中和加载完成，检查加载中显示等高骨架，完成后骨架被实际内容替换且页面无明显跳动',
  optimisticui: '分别模拟服务端成功和失败，检查成功前界面已更新，失败后恢复原状态并显示失败信息',
  virtuallist: '渲染 5,000 条数据并滚动到开头、中间和末尾，检查 DOM 行数只随视口大小变化，且首尾数据正确',
  lazyloading: '打开页面检查首屏图片立即加载，向下滚动检查其余图片在接近可视区域时才发起请求',
  flexibleboxlayout: '分别在宽屏和 375 px 窄屏下打开页面，检查子元素对齐、剩余空间分配和横向溢出',
  cssgridlayout: '分别在宽屏和 375 px 窄屏下打开页面，检查行列位置、间距以及是否出现横向溢出',
  boxmodel: '增加元素的 padding 和 border，读取元素最终宽度，检查是否符合所选 box-sizing 且没有撑破容器',
  stackingcontext: '打开菜单并检查其与相邻卡片重叠处的显示顺序，确认菜单可见且可点击',
  eventdelegation: '动态新增一个子元素并点击它，检查点击事件能被父元素处理，且新增子元素没有单独绑定监听器',
  toast: '触发提示后继续操作页面，检查提示不抢夺焦点、不阻止输入，并在设定时间后消失',
  modal: '打开弹窗后连续按 Tab 和 Shift+Tab，检查焦点留在弹窗内；按 Esc 关闭后检查焦点回到触发元素',
  pagination: '切换到首页、中间页和末页，检查每页数据不重复、不遗漏，越界页码不会报错',
  tokenbucket: '使用可控时钟测试满桶突发、超过容量的请求和等待补充后的请求，核对放行数与拒绝数',
  captheorem: '模拟网络分区及恢复，分别记录两个节点的读写结果，并核对它们是否符合选定的 CP 或 AP 策略',
  consistenthashing: '固定一组键，增加和删除一个节点，统计映射发生变化的键，并检查剩余节点之间的键是否被无故迁移',
  streaming: '模拟分三次返回内容，检查第一段到达时即可读取，所有片段按顺序拼接，中断时能结束读取',
  promptcaching: '发送两次前缀相同的请求和一次前缀不同的请求，比较缓存命中情况及输入 token 记录',
  idempotency: '先串行、再并发提交同一个幂等键，检查只产生一次业务写入，换用新键时产生另一条结果'
};

function ppVerify(t, kind, hasSpec) {
  let check;
  if (PP_FEATURED_CHECKS[t.id]) {
    check = PP_FEATURED_CHECKS[t.id];
  } else {
    const ex = ppSentence(t.example);
    const scene = ex ? '复现上方场景，' : '';
    if (kind === 'problem') {
      check = scene + '准备一个存在该问题的用例和一个正常用例，检查前者能被定位并修复，后者不误报';
    } else if (kind === 'metric') {
      check = scene + '写出完整计算口径，用一组已知输入核对计算结果与手工计算是否一致';
    } else {
      const byCat = {
        '前端与交互': '在浏览器中记录操作前后的界面状态，并检查上述边界条件',
        '数据库': '准备满足条件和不满足条件的两组数据，运行查询或事务，核对返回结果和上述边界条件',
        '后端与架构': '分别运行正常请求和一次失败或重复请求，核对输出、状态变化及上述边界条件',
        '网络与协议': '分别运行正常请求和一次异常请求，记录请求与响应，核对是否满足上述目标',
        '算法与数据结构': '使用上述场景的数据及空输入运行实现，核对输出与上述机制是否一致',
        '语言与运行时': '再加一组边界输入，核对实际输出与上述机制是否一致',
        'Agent 开发': '固定模型或工具的返回值运行一次正常流程和一次失败流程，核对调用记录和最终结果',
        '检索与评测': '使用固定样本运行一次，记录输入、检索或评测结果，并核对是否满足上述目标',
        '模型与训练': '使用小型固定数据集运行，记录输入、输出和相关数值，核对是否符合上述机制',
        '推理与部署': '再发送一次异常请求，记录两次请求的返回结果、耗时和状态，核对是否符合上述机制',
        '云原生与运维': '在本地或测试环境运行正常流程并模拟一次故障，核对状态变化和恢复结果',
        '工程与测试': '准备一个满足要求的用例和一个违反约束的用例，运行检查并核对两者结果',
        '芯片设计': '建立仿真测试，输入上述场景的数据，核对输出及上述边界条件',
        '制造与封测': '选取一组正常数据和一组异常数据，按上述机制检查判断结果',
        '嵌入式与应用': '运行仿真或硬件测试，输入正常值和边界值，核对输出状态',
        '半导体业务': '用上述场景构造一组示例数据，核对计算或判断结果及上述边界条件'
      };
      check = (ex ? '以上方示例为输入，' : '') + (byCat[t.cat] || '核对实际结果与上述机制及边界条件是否一致');
    }
  }
  if (hasSpec) check += '；同时核对上述各项参数' + (t.cat === '前端与交互' ? '，并开启减少动态效果再测一次' : '');
  return check + '。';
}

function galleryPrompt(t, fw) {
  if (!t) return '';
  if (t.xcard) return xPromptText(t, fw || '通用 Prompt');

  const ec = t.effectCompare || {};
  const demo = t.liveDemo && (t.liveDemo.proCode || t.liveDemo.proLabel) ? t.liveDemo : null;
  const stack = ppStack(t, fw);
  const en = ppText(t.en), zh = ppText(t.zh), abbr = ppText(t.abbr);
  const term = en && zh && en !== zh
    ? en + ' / ' + zh
    : (en || zh);
  const termWithAbbr = term + (abbr && abbr.toLowerCase() !== en.toLowerCase() && abbr.toLowerCase() !== zh.toLowerCase() ? '，简称 ' + abbr : '');
  const front = [PP_STACKS.html, PP_STACKS.react, PP_STACKS.vue].includes(stack);
  const kind = ppKind(t);
  const brief = ppSentence(t.brief);
  const detail = ppSentence(t.detail);
  const example = ppSentence(t.example);
  const contrast = ppSentence(t.contrast);
  const spec = t.liveDemo && t.liveDemo.spec;
  const hasSpec = !!spec && ppSpecRows(spec, '').length > 0;

  let action = '实现';
  if (kind === 'problem') action = '定位并修复';
  if (kind === 'metric') action = '计算或评估';
  if (stack === PP_STACKS.arch) action = kind === 'problem' ? '分析并设计修复方案，处理' : kind === 'metric' ? '设计评估方案，计算' : '设计';

  const lines = [];
  lines.push('使用' + (stack === PP_STACKS.arch ? stack.name : ' ' + stack.name) + '，在当前项目中' + action + ' ' + termWithAbbr + '。');

  let goal = brief;
  if (example) goal += '应用场景：' + example;
  const ask = ppUnquote(ec.proAsk);
  const customAsk = ask && !(ppProTemplate(ec.proResult) || ppAskTemplate(ask, t));
  if (goal) lines.push('目标：' + goal);
  if (customAsk) lines.push('具体要求：' + ppSentence(ask));
  if (detail) lines.push('机制：' + detail);
  else if (brief && !goal) lines.push('机制：' + brief);

  const layout = ['flexibleboxlayout', 'cssgridlayout', 'boxmodel'].includes(t.id);
  lines.push('交付方式：' + (layout && front && stack.layout ? stack.layout : stack.detail));

  const rawPlain = ppSentence(ec.plainResult || t.plainResult);
  const rawPro = ppSentence(ec.proResult || t.proResult);
  const plainIsTemplate = ppPlainTemplate(rawPlain);
  const proIsTemplate = ppProTemplate(rawPro);

  let plain = rawPlain;
  if (!plain || plainIsTemplate) {
    if (demo && demo.plainLabel) plain = ppSentence(demo.plainLabel);
    else if (kind === 'problem') plain = '只修改表面现象，没有确认问题是否由上述机制引起。' + contrast;
    else if (kind === 'metric') plain = '不写明计算口径，直接凭主观判断给出结论。' + contrast;
    else if (contrast) plain = '忽略' + (zh || en) + '的适用条件：' + contrast;
    else plain = '省略上述机制，改用只在表面上相似的实现。';
  }

  let pro = rawPro;
  if (!pro || proIsTemplate) {
    const m = pro.match(/^[^，]+，(即\s*|例如：|并注意：|同时分清：)([\s\S]+)$/);
    const extracted = m ? ppSentence(m[2]) : '';
    const relation = m ? m[1].trim() : '';
    if (kind === 'problem') {
      pro = '给出复现' + (zh || en) + '的用例、根因位置和修复结果，并分别运行修复前后的用例。';
    } else if (kind === 'metric') {
      pro = '给出' + (zh || en) + '的计算结果和计算口径，相同输入重复计算得到相同结果。';
    } else if (extracted) {
      // 去掉批量模板的前缀，并恢复原文中被截短的内容。
      if (relation === '例如：') {
        const first = ppSentence(example.split('。')[0]);
        pro = first || extracted;
      } else if (relation === '并注意：' || relation === '同时分清：') {
        pro = '应用场景按上述机制运行，同时区分以下情况：' + extracted;
      } else {
        pro = brief || extracted;
      }
    } else {
      pro = brief;
    }

    // 精选演示可以作为补充，但词典正文中的场景和数值优先。
    if (demo && demo.proLabel) {
      const compatible = {
        flexibleboxlayout: '导航两端的图标分别位于两侧，中间搜索框占满剩余宽度；容器变窄时仍保持对齐。',
        cssgridlayout: '左栏宽 240 像素，中间列为词条列表，右侧阅读区占满剩余宽度。',
        modal: '弹窗打开期间焦点留在弹窗内，按 Esc 可以关闭弹窗。',
        toast: '屏幕角落显示短时提示，提示自动消失，用户可以继续操作页面。',
        skeletonscreen: '加载时先显示与实际内容同形状的占位内容，数据返回后在原位置替换。',
        eventdelegation: '父容器上的一个监听器同时处理已有子元素和之后新增子元素的事件。',
        boxmodel: '使用 border-box 时，padding 和边框包含在元素设定的宽度内。',
        stackingcontext: '菜单显示在相邻卡片上方，用户可以看到并点击菜单项。',
        pagination: '每次只返回当前页的数据，用户可以通过页码切换页面。',
        streaming: '数据到达时分批推送给调用方，全部完成后发送结束事件。',
        throttle: '连续触发期间按设定的时间间隔处理事件，不超过规定的处理频率。'
      };
      if (Object.prototype.hasOwnProperty.call(compatible, t.id)) pro = compatible[t.id];
    }
  }

  if (pro) {
    const gi = lines.findIndex(l => l.startsWith('目标：'));
    if (gi >= 0) {
      if (brief && example && ppNorm(pro) === ppNorm(brief)) {
        lines[gi] = '目标：按下面的机制处理这个场景：' + example;
      } else if (example && ppNorm(pro) === ppNorm(ppSentence(example.split('。')[0]))) {
        const rest = example.split('。').slice(1).join('。').trim();
        lines[gi] = '目标：' + brief + (rest ? '场景补充：' + rest : '');
      }
    }
    if (pro.startsWith('应用场景按上述机制运行，同时区分以下情况：') && !example) {
      pro = pro.replace('应用场景按上述机制运行，同时区分以下情况：', '实现结果须区分以下情况：');
    }
  }

  lines.push('避免：' + plain);
  if (contrast && !ppContains(plain, contrast) && !ppContains(pro, contrast)) {
    lines.push('边界：' + contrast);
  }
  lines.push('目标效果：' + pro);

  const code = typeof t.code === 'string' ? t.code.trim() : '';
  if (code) {
    const tick = String.fromCharCode(96);
    if (!code.includes('\n') && !code.includes(tick) && code.length <= 140) {
      lines.push('词典参考：' + tick + code + tick);
    } else {
      let fence = tick.repeat(3);
      while (code.includes(fence)) fence += tick;
      lines.push('词典参考：', fence, code, fence);
    }
  }

  if (hasSpec) ppAppendSpec(lines, spec, front);

  lines.push('');
  lines.push('验证：' + ppVerify(t, kind, hasSpec));
  lines.push(PP_FINAL);
  return lines.join('\n');
}

const PP_X = {
  'x-trq-slop': {
    body: '实现本次需求时，持续记录提示词中没有指定、由你自行做出的审美与设计决定。结束时逐项列出这些决定，以及每项决定你考虑过的其他方案。',
    target: '我能逐项审查配色、圆角、间距和动效的决定，并指定替代方案。',
    check: '对照最终实现和清单，逐项检查配色、圆角、间距和动效决定，确认每项都写明了当前选择及备选方案。'
  },
  'x-trq-spec': {
    body: '先不要写代码。采访我当前项目的需求，每次只问一组问题，覆盖目标用户、核心流程、边界情况、技术约束和验收标准。\n需求清楚后，把答案整理成规格说明交给我确认。我确认后，做一个覆盖核心流程的可交互 HTML 原型，与我一起修改。原型确认后，依据规格说明和原型拆分实现任务，每完成一块就停下来等我检查。如果实现偏离规格说明太多，列出原因和已获得的信息，提出重新实现的方案。',
    target: '每一阶段都有我确认过的规格说明或原型，功能按小块交付。',
    check: '第一轮回复应只有采访问题，没有实现代码；后续每次交付都能对应到已确认规格说明中的条目。'
  },
  'x-boris-routines': {
    body: '为每周一上午设置一次仓库维护任务：\n1. 找出并删除确认没有引用的死代码。\n2. 修复不稳定的测试，并说明根因。\n3. 更新与当前代码不一致的文档。\n4. 报告包体积和 CI 耗时的变化。\n每项改动单独列出并附验证结果。只提交供审查的改动，不要合并。',
    target: '每周一的维护任务提交一份可审查的改动清单、测试结果，以及包体积和 CI 耗时的前后对比。',
    check: '检查定时任务的日期和时区，运行维护分支上的测试，并确认改动尚未合并。'
  },
  'x-boris-highlevel': {
    body: '用 CI 数据找出我们所有不稳定的测试，修复全部根因，不要遗漏。每周执行一次。做法由你根据 CI 数据决定。',
    target: 'CI 数据中发现的不稳定测试都得到根因修复，并每周重复检查。',
    check: '列出 CI 数据中发现的全部不稳定测试，重复运行这些测试，并报告每次结果。'
  },
  'x-boris-principles': {
    body: '完成下面的任务前，阅读 docs/PRODUCT.md、docs/DESIGN.md 和 docs/SECURITY.md，遵守其中的产品原则、设计原则和威胁模型。若你的决定与这些文档冲突，指出冲突和你的处理方式。\n如果缺少其中任一文件，根据现有代码和文档起草缺失文件，保持简短，只写产品实际面临的安全风险；列出需要我确认的原则，确认前不要修改代码。\n\n任务：[填写本次任务]',
    target: '实现遵循仓库中的产品、设计和安全文档，冲突之处有明确说明。',
    check: '逐项对照三份文档中与本次任务有关的原则，指出对应的实现位置或尚未解决的冲突。'
  },
  'x-boris-mcp': {
    body: '开始前，列出完成当前任务所需、但你还没有读到的上下文，例如 GitHub PR 和 issue、监控日志、团队讨论、数据查询或设计文档，并说明每项会影响哪个判断。优先通过已接入的 MCP 读取这些资料，再给出方案。只读取当前任务需要的内容，不扩大工具权限，不把密钥写入上下文或输出。仍缺少访问权限时，告诉我缺哪一项。',
    target: '方案中的判断引用实际读取到的 PR、日志、文档或数据，缺少的资料单独列出。',
    check: '列出实际读取的资料名称，并将每个关键结论对应到其中一份资料或一个尚未获得的数据项。'
  },
  'x-wuyi-skills': {
    body: '阅读我提供的设计 Skill（SKILL.md）及其效果演示，先确认许可证是否允许本次使用。提取它的配色、文字层级、布局间距和动效参数，用于实现页面：[描述页面和内容]。\n沿用 Skill 中的这些参数和规则，不改用默认渐变、发光效果或通用卡片。完成后列出沿用和修改过的规则。',
    target: '页面的配色、文字层级、间距和动效能逐项对应到所提供的设计 Skill。',
    check: '并排查看演示和实现页面，对照配色、字体、间距和动效时长，标出所有差异及其原因。'
  },
  'x-mlee-personal': {
    body: '阅读我附上的文章。如果你不了解我的工作、技能和常用工具，先问我这三项。\n1. 从文章的 70 条技巧中选出最适合我的 5 条，不补凑用不上的条目。\n2. 指出我使用 AI 和处理工作时最浪费时间的 2 个习惯，并说明用哪条技巧替换。\n3. 把这 5 条技巧写成适用于我的工作场景、可以直接复制的提示词，并给出今天就能执行的第一步。\n不要总结全文。',
    target: '得到 5 条针对我的工作场景的可复制提示词，以及 2 个需要改变的习惯和对应做法。',
    check: '逐条核对 5 条建议都能在原文中找到依据，且对应我提供的工作、技能或工具；数量不符时说明原因。'
  },
  'x-valrok-wiki': {
    body: '把我提供的资料整理进 Markdown Wiki：\n1. 为每个核心概念新建或更新页面，写入定义、要点、原始资料来源和相关概念链接。\n2. 新资料与已有页面冲突时，保留两种说法及其来源，标出冲突和更新时间。\n3. 更新索引页，并追加变更日志。\n之后回答问题时，先读取 Wiki 页面并注明引用。Wiki 缺少相关内容时，再查原始资料，并把补充内容写回对应页面。不要修改原始资料。',
    target: '每个 Wiki 页面都能追溯到原始资料，后续回答能引用已有页面。',
    check: '从索引打开新建或更新的页面，检查页面链接有效、每条关键结论都有来源，且变更日志记录了本次改动。'
  },
  'x-maya-claudemd': {
    body: '审查当前仓库，起草一份简短的 CLAUDE.md，只包含项目用途和使用对象、主要目录与关键文件、允许和禁止的做法、构建与测试命令，以及常见工作的完成流程。\n可复用的操作流程建议放入 .claude/skills/，必须每次执行的检查建议实现为 .claude/hooks/，详细背景放入 docs/。指出哪些容易出错或影响较大的目录需要单独的 CLAUDE.md。先给我看草稿，不要写入文件。',
    target: '根目录 CLAUDE.md 只保留每次工作都需要的信息，其余内容有明确的存放位置。',
    check: '逐项核对草稿中的目录路径和构建、测试命令是否与仓库一致，并删除能从代码直接看出的冗余说明。'
  },
  'x-awe-shared': {
    body: '使用 Shared Element Transition（共享元素转场）实现卡片到详情页的转场。点击卡片时，对应元素的位置、尺寸和圆角在 400ms 内同步过渡到详情页状态；关闭时沿原路径恢复为卡片。',
    target: '点击卡片后，卡片中的共享元素连续过渡到详情页；关闭后恢复原位置、尺寸和圆角。',
    check: '点击卡片并关闭详情页，检查共享元素的起止位置、尺寸和圆角，测量动画时长为 400ms；再开启 prefers-reduced-motion 重复一次。'
  },
  'x-shiraha-opusplan': {
    body: '调整我的 Claude Code 模型配置：\n1. 阅读 [填入官方模型配置文档链接] 和 /sub-agents，检查当前版本是否不低于 2.1.345。\n2. 在 ~/.claude/settings.json 中将 model 设为 opusplan，保留其他设置。\n3. 检查 ~/.claude/agents/；仅在不存在侦察子智能体时，起草一个使用 model: haiku 的只读侦察子智能体。\n4. 查找会覆盖这些设置的配置，包括 CLAUDE_CODE_SUBAGENT_MODEL 和项目设置；只报告，不修改这些覆盖项。\n5. 在 CLAUDE.md 中添加一条规则：查找资料交给侦察子智能体，制定计划交给 Opus。\n先用 diff 展示所有改动，等我确认后再写入。',
    target: '得到一份保留现有其他设置的配置 diff，写明计划、实现和查找任务分别使用哪个模型。',
    check: '运行 Claude Code 版本检查，核对 diff 中的设置，并确认报告列出了所有会覆盖该配置的项目设置和环境变量。'
  },
  'x-yeemio-compact': {
    body: '将当前任务写入磁盘上的 HANDOFF.md，供新会话继续工作。内容包括已修改的文件、失败过的尝试、仍然有效的接口约束、尚未完成的事项和下一步。读取 packages/billing/CLAUDE.md，在交接文件中保留与当前任务有关的全部规则及其来源。写完后重读该文件，确认内容完整，然后停止并告诉我。',
    target: '新会话读取磁盘上的 HANDOFF.md 后，可以继续当前任务并遵守原子目录规则。',
    check: '重读 HANDOFF.md，逐项对照当前工作区的改动和 packages/billing/CLAUDE.md，检查没有遗漏改动文件或仍然有效的约束。'
  },
  'x-awefar-audit': {
    body: '只读审查当前代码库和构建配置，排查三类问题：\n1. 硬编码密钥、service_role 凭证，以及误加 NEXT_PUBLIC_ 或 VITE_ 前缀而进入前端产物的敏感凭证。\n2. 缺少身份验证的后端接口，以及缺失或允许所有访问的数据库 RLS 规则。\n3. 只检查用户是否登录、没有检查资源归属的读写接口，即 IDOR 越权。\n每项输出风险等级、文件路径、可验证的影响说明和修复建议。报告中隐藏真实密钥。不要修改代码。说明本次检查范围，不把这份清单当作完整的安全测试。',
    target: '得到一份按位置列出三类问题的只读报告，每项都有代码依据和修复建议。',
    check: '逐项复核报告中的文件和配置位置，运行 git status 确认没有修改文件，并确认报告未包含真实密钥。'
  },
  'x-wind-cleanup': {
    body: '根据我附上的官方指南、当前模型能力和我的使用习惯，审查全局指令、项目配置、Skills 和工作流。找出过时、重复、相互冲突或限制模型自主规划、并行处理、纠错和验证结果的规则。\n逐项标注保留、删除或重写，给出原文、修改方案和理由。保留现有的安全限制。先提交方案，未经我确认不要修改文件。',
    target: '得到一份逐条审查表，列出原规则和修改方案，并保留现有安全限制。',
    check: '核对每条建议都能对应到原文，检查保留下来的安全规则，并确认审查前后的配置文件没有变化。'
  }
};

function xPromptText(x, fw) {
  if (!x) return '';
  const tool = ppText(fw) || '通用 Prompt';
  const custom = Object.prototype.hasOwnProperty.call(PP_X, x.id) ? PP_X[x.id] : null;
  const original = typeof x.prompt === 'string' ? x.prompt.trim() : '';
  // 若未来的每日更新改写了原条目正文，以新正文为准，避免旧改写覆盖新内容。
  const useCustom = custom && (!original || ppHash(original) === PP_X_HASH[x.id]);
  let body = useCustom ? custom.body : original.replace(/\n*\s*[（(](?:原帖英文|思路来自|文件结构来自|资源信息来自|建议来自|结构来自|任务类型来自|根据\s*@)[^\n]*[）)]\s*$/u, '').trim();
  if (!body) return '';

  const lines = [];
  const title = ppText(x.title);
  lines.push((tool === '通用 Prompt' ? '任务' : '使用 ' + tool + ' 完成任务') + (title ? '：' + title : ''));

  const nonCode = x.id === 'x-mlee-personal' || x.id === 'x-trq-slop';
  if (!nonCode && (tool === 'Cursor' || tool === 'Claude Code') && x.id !== 'x-boris-highlevel') {
    if (x.id !== 'x-yeemio-compact' && x.id !== 'x-trq-spec') {
      lines.push(tool === 'Claude Code'
        ? '先读取与任务有关的文件和 CLAUDE.md，沿用其中仍然有效的项目约定。'
        : '先读取与任务有关的文件和 .cursor/rules 中的项目规则，沿用其中仍然有效的约定。');
    }
  }

  lines.push('', body, '');
  const plain = ppSentence(x.plainResult);
  if (plain) lines.push('避免：' + plain);

  const spec = Array.isArray(x.spec) ? x.spec : [];
  const boundary = spec.find(r => Array.isArray(r) && r[0] === '避坑边界');
  if (boundary && boundary[1] && !ppContains(body, boundary[1]) && !useCustom) {
    lines.push('边界：' + ppSentence(boundary[1]));
  }

  const target = useCustom ? ppSentence(custom.target) : ppSentence(x.proResult || x.takeaway);
  if (target) lines.push('目标效果：' + target);

  if (x.id === 'x-awe-shared') {
    const motion = spec.filter(r => Array.isArray(r) && /Duration|时长|过渡属性|Trigger|Accessibility/i.test(r[0]));
    if (motion.length) {
      lines.push('参数约束：');
      for (const [k, v] of motion) {
        if (/Accessibility/i.test(k)) lines.push('- prefers-reduced-motion: reduce：直接显示目标页面，不播放位置、尺寸和圆角动画。');
        else if (/Duration|时长/i.test(k)) lines.push('- ' + k + '：' + ppText(v).replace(/（原帖指定）/g, ''));
      }
    } else {
      lines.push('参数约束：Duration 400ms。prefers-reduced-motion: reduce 时直接显示目标页面。');
    }
  } else if (x.liveDemo && x.liveDemo.spec) {
    ppAppendSpec(lines, x.liveDemo.spec, false);
  }

  lines.push('');
  const check = useCustom
    ? custom.check
    : '对照上述避免事项和目标效果检查输出，' + (plain ? '确认没有出现“避免”一行中的问题。' : '记录实际结果。');
  lines.push('验证：' + ppSentence(check));
  lines.push(PP_FINAL);
  return lines.join('\n');
}

function ppHash(s) {
  let h = 2166136261;
  for (const c of String(s)) {
    h ^= c.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}
const PP_X_HASH = {
  "x-trq-slop": "49e2140d",
  "x-trq-spec": "71fab3ad",
  "x-boris-routines": "3f3e22f2",
  "x-boris-highlevel": "ae9f7b88",
  "x-boris-principles": "c842ff65",
  "x-boris-mcp": "cb74ae3c",
  "x-wuyi-skills": "1d333ecd",
  "x-mlee-personal": "a69030c2",
  "x-valrok-wiki": "d6656213",
  "x-maya-claudemd": "5591af98",
  "x-awe-shared": "3cd34652",
  "x-shiraha-opusplan": "d4cb2d80",
  "x-yeemio-compact": "a7facd88",
  "x-awefar-audit": "2f9c0e88",
  "x-wind-cleanup": "6027fccb"
};

/* ---- 灵感画廊：覆盖全部词条（精选精修 + 编译生成） ---- */


const GALLERY_ORDER=['debounce','throttle','skeletonscreen','lazyloading','virtuallist','optimisticui','toast','modal','eventdelegation','pagination','flexibleboxlayout','cssgridlayout','boxmodel','stackingcontext','idempotency','tokenbucket','captheorem','consistenthashing','streaming','promptcaching'];

export function setGalleryFramework(entryId, fw) {
  galleryFwChoice[entryId] = fw;
}

export {
  getDemoForEntry,
  isFeaturedDemo,
  compileDemo,
  sandboxDoc,
  sandboxDefaults,
  sandboxCurrent,
  sandboxEdits,
  demoCache,
  galleryFrameworks,
  galleryFramework,
  galleryPrompt,
  galleryIsFrontend,
  galleryTerm,
  GALLERY_ORDER,
};
