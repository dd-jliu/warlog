import { esc } from './format.js'
import { skillName } from './dict/skillnames.js'

const stages = ['goal', 'done', 'developing', 'plan']

const releaseGroups = {
  timing: [
    ['marshall-500855-cadence', 'marshallCadence'],
    ['fiona-tactic-cadence', 'fiona'],
    ['tesla-tactic-repeat-estimate', 'teslaRepeat'],
    ['kimberly-periodic', 'kimberly']
  ],
  protection: [
    ['murphy-barrier-window', 'murphyWindow'],
    ['lucius-window', 'luciusWindow'],
    ['lucius-team-shield-window', 'luciusShieldWindow'],
    ['lucius-aid-shield-window', 'luciusAidWindow'],
    ['mcgregor-self-window', 'mcgregorSelfWindow'],
    ['scarlett-shield-window', 'scarlettWindow'],
    ['adam-ew-mitigation', 'adamEwMitigation']
  ],
  recipients: [
    ['lucius-aircraft', 'luciusAircraft'],
    ['williams-front', 'williams'],
    ['marshall-rapid-start', 'marshall'],
    ['adam-team-defense-window', 'adamTeamDefense'],
    ['sarah-aircraft-window', 'sarahWindow'],
    ['williams-top-defense-window', 'williamsTopDefenseWindow'],
    ['marshall-base-attack-window', 'marshallBaseAttackWindow'],
    ['marshall-first-team-attack-window', 'marshallFirstTeamAttackWindow']
  ]
}

const copy = {
  zh: {
    compatibility: {
      title: '兼容性与施放统计修正',
      rows: [
        ['卢修斯 · V4 / V4.1 援护护盾', '默认 V4 恢复已拟合的援护护盾时长：专武 1–29 级为 21.2 秒，30 级为 18.715 秒。V4.1 Alpha 保留 3 秒估算；本项时长兼容修复本身不改变护盾的触发、对象和护盾量。'],
        ["墨菲 · 专武 30 级后续效果", "核实原普通 PvP 阵容后，只有墨菲本人在模拟中施放战技且为本方存活常规英雄施加防护时，计一次后续触发，修正模拟次数与顺序；无对应战技时不独立计数。这是技能表估算（1.0.328），未经实战战报验证。未模拟该充能的实际施加或消耗，不改变伤害。"]
      ]
    },
    corrections: {
      title: '技能何时触发：本版三项修正',
      rows: [
        ['DVA · 超速启动', '五星、专武 30 级，敌方两名前排英雄都存活时，模型按技能说明把这次战技记在开场。若攻击命中，仍在约 1.14 秒结算伤害。这项开场计数修正不会增加伤害，也不保证打中猩猩。另有一项基于技能表和说明的 Alpha 实验估算，仅适用于五飞机阵容：须核实显示战报与缓存原始战报完整一致、无其他已知攻速来源，且开局攻速未记录（假定无加成）。模拟的超速启动须实际命中两名原始前排；之后 DVA 后续普攻仅在保守的共同有效窗口 4 秒内以 675 毫秒间隔继续。首次普攻不变；游戏中的实际 4/5 秒持续时间、刷新及不足五名飞机的情况尚未验证，不符合条件的阵容保留原规则。'],
        ['卡莉 · 炽焰弥漫II型', '五星、专武 10–30 级：已携带的追加射击只跟随卡莉自己的战技，不再独立计时。没放战技就不追加。每发仍用原伤害公式和选敌规则；时机变化可能影响实际目标、总伤害和战果。'],
        ['马歇尔 · 指挥：极限重启', '若原战报显示专武未满 30 级却携带了 30 级才解锁的后续效果，模拟器本场不安排这些效果。原有的 30 级规则不变。']
      ],
      scope: '只有原普通 PvP 战报能核对双方是玩家、选中哪一方以及携带的技能时，才启用这些修正。记录缺失或相互矛盾时，不启用对应修正。默认 V4 不变。',
      diagnosticTitle: '仅供诊断：斯威夫特的灼烧',
      diagnostic: '离线启用详细记录时，只标记首场保留记录中可能施加灼烧的目标。标记不代表实际施加了灼烧，不增加伤害，也不是整批模拟的统计。'
    },
    focus: {
      title: "本版新增的技能规则",
      rows: [
        ['墨菲 · 基础战技（无专武）', '按 2026-12-29 固定公式裁决，零至四星的钢铁壁垒现在为仅表值投影：不需要已打开战报、开场证明或战技速度证明。每 10 秒为存活前排（0–3 星）或全体普通英雄（4 星）施加物理防护标记，持续 5–7 秒，数值按星级基数加每级 30 bps 计算；专武 0–9 级。本方开场已存在该防护标记时不投影。五星行仍沿用原有的战报门禁路径。仅部分物理技能应用校准后的减伤；能量/未知伤害、重叠标记和 Gorilla 不变。此为技能表估算，不是已通过战报验证的完整技能。'],
        ['Williams · 基础战技（零至二星）', '按固定公式裁决，零至二星的钢铁之心现在为仅表值投影：不需要已打开战报、对手或开场速度证明。每 10 秒为友方前排英雄（位置 1 和 2）提供防御加成，持续 6 秒（零至一星）或 8 秒（二星），数值按星级基数加每级 0.5 个百分点计算；专武 0–9 级。原始阵容角色携带明确的 +10% 战技速度增益时使用确定性的 9.09 秒时钟，否则使用声明的 10 秒时钟。此为技能表估算，未经战报确认。'],
        ['Marshall · 基础战技（零至四星）', '按固定公式裁决，零至四星的战术指挥现在为仅表值投影：不需要已打开战报、对手或安全战报证明。每 12 秒为全部五名友方英雄提供攻击加成，持续 6–8 秒，数值按星级基数加每级 15 bps 计算；专武 0–9 级。二至四星独立的 +10% 暴击率加成未模拟。任一方已有其他实时攻击标记或战技速度写入，或已有同系列技能被编译时，本投影不生效。此为技能表估算，未经战报确认。'],
        ['Scarlett · 火焰壁垒（零至四星，自身分支）', '按固定公式裁决，零至四星的自身减伤现在为仅表值投影：不需要已打开战报或速度证明。每 10 秒为 Scarlett 自身施加减伤标记，持续 9 秒，数值按星级基数加每级 0.2 个百分点计算。仅模拟自身分支：相邻友军减伤与护盾未投影，其受体分支仍未建模。此为技能表估算，未经战报确认。'],
        ["Scarlett · 基础战技（零至四星）", "按固定公式裁决，零至四星的锻钢装甲现在为仅表值投影：不需要已打开战报。为一名友军投影一次防御加成，数值按星级基数 5/10/15/20/25% 加每级 0.25 个百分点计算，按 EW 五星 502625 拟合的 264 毫秒偏移安排一次，不重复，持续取该 donor 的哨兵生命周期；友军位置权重 4:24、5:6 是拟合学到的位置，不是相邻性证明。Scarlett 自身的 10/20/30/40/50% 加每级 0.5 个百分点按开场静态属性处理：本估算假定其已包含在给定的开场属性总和中，这一假定未经战报核实，因此不再另行安排施放。本系列无专武覆盖，仅限专武 0 级；同系列任一行已被编译时本投影不生效。真实触发与时钟、相邻选择、并列与耗尽回退、到期与叠加均未建模。此为技能表估算，未经战报确认。"],
        ['Adam · 基础战技（零至四星）', '按 2026-12-29 固定公式裁决，零至四星的防守反击为纯表格投影：无需已打开战报。每 10 秒施放一次，0–3 星在施放者自身、4 星在前排（上限 3）与施放者自身写入防守反击状态标记与 Spike Armor 减伤标记。携带状态标记的单位在受到伤害时以自身普攻反击，伤害为其普攻伤害的 0.7（零星与一星）或 0.85（二至四星）：无冷却门控，目标为 1500 ms 内最早的攻击者，其次为自身上一个目标，再次为任意攻击者，并使用独立随机流。4 星时绝大多数反击来自前排友军，而非 Adam。专武 10 级起该系列被 502250 取代。'],
        ["低星技能表估算（条件规则）", "保留主分支已有的条件估算：卡莉 4 个基础普攻、斯威夫特 5 个基础普攻（定点打击 501500–501504），斯威夫特 5 个基础战技（弱点追踪 501510–501514），卡莉 5 个基础战技（炽焰弥漫 501910–501914），威廉姆斯、卢修斯、斯威夫特、墨菲和麦格雷戈的 25 个变体，特斯拉 5 个基础战技（501610–501614），特斯拉 5 个基础普攻（闪电链接 501600–501604），卢修斯 5 个基础战技（骑士精神 502110–502114），金伯利 5 个基础普攻（500900–500904），以及菲欧娜 5 个基础战技（核爆轰炸 501410–501414），莫里森 5 个基础战技（穿甲射击 502010–502014），以及斯凯勒 5 个基础普攻（能量炮轰 501800–501802、501804–501805），斯台特曼 5 个基础战技（闪电奔涌 501010–501014），以及斯凯勒 5 个基础战技（轰炸天际 501810–501814），DVA 5 个基础战技（钢铁雨帘 501710–501714），Sarah 5 个基础战技（空域压制 502710–502714），Williams 2 个基础战技（钢铁之心 500713–500714），Fiona 4 个基础普攻（双重弹道 501400–501403），Williams 5 个基础普攻（震爆弹 500700–500704），Murphy 5 个基础普攻（坦克炮击 500600–500604），DVA 5 个基础普攻（涡流飞弹 501700–501704），金伯利 5 个基础战技（弹幕轰炸 500910–500914），Scarlett 5 个基础战技（锻钢装甲 502620–502624），Marshall 5 个基础普攻（三重奏 500800–500804），Marshall 5 个基础战技（快速启动 500820–500824），以及麦格雷戈 5 个基础战技（矢志不渝 501310–501314），以及 Adam 5 个基础战技（防守反击 502210–502214）。合计 150 个变体（68 个普攻、82 个战技），不是实战验证或专武解锁证明。"],
        ["亚当 · 五星前专武", "5 个未解锁专武变体不再由通用估算安排施放；保存的装备、现有常规施放和五星技能保留。"],
        ["五星专武修正规则", "金伯利的弹幕、麦克雷戈和亚当的减伤/防御及 DVA 首次普攻需明确五星和适用专武阶段。若已有战报，阶位与携带技能必须可核对；未知或矛盾时沿用原来的模拟数值，不删除原始技能。"],
        ["斯威夫特 · 乘胜追击", "在可核对的原始阵容中，已携带的自身增益和追加攻击跟随斯威夫特本人的「弱点追踪Ⅱ型」，不再各按一个计时器释放。自身增益需专武 10 级，追加攻击需 30 级。"],
        ["斯威夫特 · 五星攻击叠层", "符合条件时，「弱点追踪Ⅱ型」每次实际给自己加成，攻击再加 10%，持续到战斗结束。Alpha 按游戏说明不设上限；旧技能表标为 4 层，实战上限尚未确认。"],
        ["马歇尔 · 战术指挥（二至四星）", "符合条件时给队友增加攻击；技能说明中的暴击率加成还没有模拟。"],
        ["驱散 · 增益移除（默认开启）", "本版默认执行已声明的增益移除，显式关闭才不执行；默认 V4 不受影响。声明恰好 61 条：同侧净化 59 条、DVA 自身层数消耗 2 条。异侧 Murphy 壁垒充能（500640 / 500641）未建模：语料只见与格挡命中重合，备选解释是充能被格挡消耗（ASSUMPTION）。同侧净化目前仍是惰性的：501820 / 501821 从不被授予，501921 携带的效果也不被读取。"],
      ],
      inventoryTitle: "源数据清单，不是已实现的技能数",
      inventory: "17 位金色英雄共 168 个技能系列、718 条定义。已核对 450 条中英文升星说明：基础技能 255 条，专武相关技能 195 条。DVA 的「超速启动」有 6 个效果相同的内部阶位，没有独立的逐星说明。",
      eligibilityTitle: "技能适用范围（不代表覆盖率）",
      eligibilityItems: ["依据固定的 1.0.328 源表及五星专武解锁说明，200 条低星专武定义不会处于激活状态。", "按已知的 S4 至 S5 赛季情况，另有 17 条专武定义暂缓；32 条属于特殊、辅助或待确认范围。", "剩余待分类的 469 条定义中包括 102 条超级感应开战属性定义、6 条仅对怪物生效的定义。"],
      eligibilityScope: "718 条源定义全部保留。这不是当前服务器的实测、可施放技能总数或已实现覆盖率。"
    },
    coverage: {
      title: '合成测试测到了什么',
      rows: [
        ['V4：69 个变体', '引擎为这些技能变体计算了效果。'],
        ['仅 V4.1：另有 46 个变体触发', '在符合条件的测试阵容中，只有 Alpha 触发了上面提到的 33 个星级普攻和 13 个仅实现部分效果的辅助技能变体。其中 3 个是 Marshall 的二至四星战技：已计入攻击加成，未模拟暴击率。']
      ],
      scope: '两组合计 115 个不同变体，涉及 65 个技能系列，不是 115 个完整技能。这次测试没有使用真实战报，结果不能推广到所有阵容。此通用审计不包含上述十七位英雄的独立低星估算系列。'
    },
    included: {
      title: '更多本版改动及适用条件',
      heroesTitle: '英雄技能',
      scope: '只适用于已打开且阵容未修改的特定普通 PvP 战报；不改变默认 V4。',
      heroes: [
        ['麦格雷戈（专武 30 级，3 号位，40 级普攻）', '首次普攻从开场后 1.00 秒改为 1.35 秒发起，后续间隔仍是 1.35 秒。这里指发起攻击，不是命中。'],
        ['卢修斯（无专武，30 级基础战技）', '主减伤生效后，模拟时长从 17.49 秒改为 8 秒。这是技能表估算，不是护盾时长，也不是战报实测的失效时间。'],
        ['卢修斯（无专武，30 级基础战技）：额外保护', '按技能表，额外保护仅限空军。模拟抽到已核实的坦克或导弹英雄时，不给这份保护，也不重抽；主减伤不变。这不是战报证实的选人规则。'],
        ['墨菲（专武 30 级，技能槽 2 的 40 级钢铁壁垒Ⅱ型）', '减伤标记的名义值从 0.311 改为 0.320，持续时间仍是 8 秒。不代表每次实际受到的伤害都减少 32%。'],
        ['金色 Scarlett：火焰壁垒', '仅限阶位 26、无专武、技能槽 2 的 30 级战技。按技能表，自身减伤每次从 27.18 秒改为 9 秒；该阶位的实战时长未验证。队友减伤和护盾不变。'],
        ["DVA · 钢铁雨帘Ⅱ型（专武10–29级）", "技能表估算（1.0.328，非战报实测），仅限阶位26、专武10–29级DVA。核对未改动的原始普通PvP：双方开场各5名不同且存活的常规英雄（初始生命值大于零），均未觉醒、等级至少31，开场身份、装备、携带技能和属性一致。DVA一方必须正好为DVA、斯凯勒、卡莉、莫里森和金色萨拉；双方均无卢修斯，对方无另一名DVA，无召唤物或额外战斗单位。开场攻速未观测到（不代表已核实为零），无竞争攻速或标记来源。钢铁雨帘Ⅱ型的实际模拟伤害须对敌方5个位置各有一次正伤害（吸收前），且增益时10名英雄均存活；只用来源描述的DVA自身5层估算普攻间隔，不模拟独立增益或层数状态。首次及已排定的普攻不受本规则影响。完成一次普攻后，只有原间隔1350毫秒及缩短后675毫秒的到期时刻均严格早于4秒共同窗口结束，才可缩短下一次间隔：须在增益后2650毫秒之前开始。后续每次结算必须10名英雄均存活才可继续；任一英雄阵亡、DVA身上竞争的攻速增益已生效或存活单位有同一时刻的竞争动作，均撤回尚未释放的缩短普攻，恢复原定释放时刻，并停止此次增益继续缩短。已完成的缩短普攻仍计数，即使该攻击造成阵亡。原始表为5秒，只模拟分离的增益（间隔超过5秒且无待释放的缩短普攻），不模拟刷新、较少层数或实际命中时间。 不满足准入则沿用原模拟时序。 专武10–19级：原始五组技能组合，技能槽1–3为涡流飞弹Ⅱ型普攻、钢铁雨帘Ⅱ型和武装升级（各1级至上限30＋专武等级每满3级加1），槽4为1级超级感应、槽5为1–30级附加涡流飞弹Ⅱ型。 专武20–29级保留相同五组技能和等级限制，另外仅携带一个原始1级飞机专家（记录技能槽5或6），附加涡流飞弹Ⅱ型占另一个槽；不因此新增专家施放或开场增益。专武30级、低星和较少层数不在本规则内。"],
      ],
      interfaceTitle: '模拟结果与玩家存档',
      interfaceRows: [
        ['无人机：未计算不等于零伤害', '普通模拟器仅在无人机已有可攻击目标，却因缺少自身攻击力而跳过已支持的直接攻击时提示。伤害公式不变。'],
        ['Gorilla：区分开战数据与战后统计', '新保存的玩家阵容不再携带上一场的 Gorilla 技能结算统计。原始战报和历史存档保留。模拟器目前只计算 Gorilla 承受的伤害，尚未实现其伤害输出和防御技能。'],
      ],
    },
    murphyWindow: '仅在原普通 PvP 阵容核实、墨菲的专武和战技分别为 15 级／35 级或 30 级／40 级时，钢铁壁垒Ⅱ型的原有减伤生效后持续 8 秒。当时只调整了时长，没有调整目标、减伤量、护盾或施放间隔。专武 30 级的实战中，首次减伤晚于施放；本次不调整模拟中的减伤生效时点，专武的其他效果也不变。',
    luciusAircraft: '原普通 PvP 阵容核实后，卢修斯「骑士精神Ⅱ」的额外空军减伤不再发给已确认的坦克或导弹英雄。主减伤、护盾和持续时间不变；未核实的阵容沿用原规则。',
    luciusShieldWindow: '卢修斯的「骑士精神Ⅱ型」团队护盾生效后持续 8 秒。只调整团队护盾时长，不改变护盾量或对象。',
    luciusAidWindow: '卢修斯专武 1–30 级、1 级「裂盾急攻」的已有援护护盾，生效后持续 3 秒。原战报核实后，若卢修斯是唯一存活常规受益英雄且无存活可被攻击的支援单位，他每完成两次自身五星普攻触发一次。多人存活时保留原估算；护盾量不变。专武30级、无支援单位、已核实开局攻速为零且自己是唯一存活持有者时，自有孤立护盾被敌方伤害扣尽后，Alpha仅估算单层5秒攻速窗内的后续完整普攻间隔（943毫秒）；重叠/多层及其他持有者的破盾攻速尚未模拟。压缩齐射扣盾或同钟已发/待发盾也不授权新攻速。',
    marshallCadence: (fullAssault, commandStrategy) => `Marshall 的「${fullAssault}」战技：开场战技冷却速度增益为 +41.2% 时，首次释放等待时间和之后的间隔均为 8.498 秒；为 +42% 时，两者均为 8.450 秒。适用条件：匹配原始普通 PvP，战斗中无其他模拟冷却速度变化；开场必须明确记录唯一一条 +41.2% 或 +42% 的战技冷却速度增益，且只携带这一战技（无同组或替代战技及槽位冲突），原始携带记录已知时须一致。已知阶位须为 26、已知非零专武阶段须一致且为 10–30 级，技能等级上限为 30 + 专武等级每满 3 级加 1（最高 40 级），阶位、专武阶段或原始携带记录已知时须为技能槽 2。专武阶段有矛盾时沿用原时序：已知完整原始记录中的专武阶段时，各视图已知且在可靠整数范围内的整数阶段值须与之相同；若选中阵容的专武值为 0、原始来源却明确为非零正值，亦排除。小数、超出可靠整数范围或格式不合法的阶段记录不算已知阶段，也不能证明已解锁。仅凭零值排除时，必须有可核实的原始零值：完整原始记录，或独立原始战报中同一英雄的明确零值及未改动的唯一战技携带；后一种情况须与各视图一致。缺失或歧义的零值本身不证明无专武；若其余条件满足仍可能沿用旧估算，不代表确认已解锁。此时序规则不改变「${commandStrategy}」的施放时机。`,
    adamTeamDefense: 'Adam 专武的团队防御增益持续时间按已核对的技能等级计算。这项团队防御规则中，尖刺护甲和反击触发不变。',
    adamEwMitigation: '未觉醒、等级至少31、五星亚当专武10–30级：原始普通PvP且本方5名常规英雄开场存活、原始位置和属性一致；对方阵容可不同。技能槽2/3的防守反击Ⅱ型、尖刺装甲Ⅱ型等级相同（26、33、36、37、40级且不超过专武上限30＋专武等级每满3级加1；仅可选原普攻及1级超级感应）。仅对前排常规导弹友军已有减伤标记的数值和持续时间按技能表估算（非实战战报验证，37级仅持续时间）。同一施法者刷新，无竞争减伤来源；来源不明、冲突或不符合准入沿用原模拟。不新增技能施放、目标或时钟，非最终承伤的直接百分比，反击和其他标记不变。',
    scarlettWindow: '金色 Scarlett 的战技护盾生效后持续 9 秒；护盾量、目标和减伤不变。',
    sarahWindow: '金色 Sarah 的空军友军攻击增益在生效后持续 10 秒；不改变谁获得增益或她的战技伤害。',
    williamsTopDefenseWindow: "威廉姆斯「钢铁之心」：仅在匹配原普通 PvP 阵容、阶位 26、无专武、明确未觉醒且技能槽 2 的 30 级战技已解锁、未观测到开场战技冷却速度时，按技能表把已有防御加成每次持续时间从 19.390 秒改为 10 秒。施放者阵亡后仍按该时间到期；目标、数值和施放不变，实战时长未验证。",
    marshallBaseAttackWindow: "马歇尔「战术指挥」：匹配原普通 PvP 阵容、阶位 26、无专武、觉醒字段缺失或明确为 0（缺失按 0 处理；各视图均缺失或为 0）、技能槽 2 的 30 级战技已解锁且未观测到开场战技冷却速度时，按技能表将每次攻击加成持续时间从 16.971 秒改为 8 秒。该阶段的实战时长未验证；暴击加成、数值、目标与施放不变。",
    marshallFirstTeamAttackWindow: "马歇尔「指挥：齐攻」：匹配原普通 PvP 及完整原始携带记录，阶位 26，技能槽 2 的专武／战技须分别为 20／36 级或 30／40 级。仅首次施放时，本方存活常规英雄（包括被选中的马歇尔自己）获得的已有攻击加成，从各自获得时起算 8 秒（原估算 25.148 秒）；依据历史记录的名义到期时间，实际移除及重叠刷新尚未确定。后续施放、暴击加成及专武 30 级追加效果不变。",
    fiona: "Fiona 的原版战技后续约每 9.09 秒释放；第一次不变。适用条件：开场必须明确记录唯一一条 +10% 的战技冷却速度增益；仅限该原生战技，已知专武须为 0–9 级。若携带普通攻击系列，仅能有一个；已知无专武时须为原版，专武 1–9 级时须为专武替换版；专武 20 级的导弹专家不在此范围。已知阶位 1–25，或明确无专武但技能超过 30 级时保留原间隔。缺失或未知数据仍可沿用旧估算，不代表确认符合解锁条件。",
    teslaRepeat: skill => `特斯拉五星「${skill}」在明确记录开场冷却速度 +10% 时，后续施放间隔估算为 9.09 秒。首次施放不变。仅适用于明确标注专武 0–9 级的非战报输入；导入战报仍用原间隔。`,
    kimberly: 'Kimberly 专武 30 级只在原普通 PvP 记录匹配时取消无证据的周期施放；还不模拟真实触发。',
    marshall: 'Marshall 的快速启动仅在原普通 PvP 阵容匹配、开局攻击最高者唯一时调整目标；无战报、换装备或换站位时沿用原规则。',
    mcgregorSelfWindow: '麦格雷戈专武 30 级的「乘胜追击」仅把已有的自身减伤持续时间改为 8 秒。施放时机、嘲讽和反击不变。',
    title: 'V4.1 Alpha 开发进度',
    version: 'V4 是默认版；V4.1 Alpha 是实验版，两版共用 Fit 模型参数。',
    tableBasic: ['新增 38 个星级普攻变体', '依据技能表估算；此前的 67 份战报未验证这 38 项。'],
    detailsTitle: '查看英雄技能改动明细',
    groupTitles: { timing: '施放时机与触发', protection: '减伤与护盾', recipients: '增益目标与持续时间' },
    williams: 'Williams 的钢铁之心只保留抽中的前排英雄；不补选，其他团队增益不变。',
    luciusWindow: '卢修斯已接入：专武等级和技能匹配时，把「骑士精神Ⅱ型」的两项团队减伤持续时间缩短为 8 秒。这两项效果不包括「裂盾急攻」援护护盾。',
    stages: [
      ['目标', '对照两版引擎，检验有实战依据的英雄机制。'],
      ['本版已接入', ['已接入：DVA 和 McGregor 的首次普攻、Adam 专武的增益目标修正、Sarah 对空军友军的增益、Scarlett 的两项友军增益不加给自己。', '任意阵容按所选引擎运行，引擎和模型数据版本分别显示。', '首攻若依据不完整的开场记录，会标明是假设。']],
      ['开发中', ['首批审核覆盖 17 位英雄、718 个技能变体，不代表全部已支持。', '未满足条件的机制沿用旧规则，尚无证据的仍标为未知。', '独立 PvP 整战验证尚未完成，Alpha 不保证预测准确。']],
      ['计划', ['用同一模型和随机种子逐条做 A/B，核对首攻、开局生命、伤害、时长和胜负。', '逐条验证更多规则；独立验证通过后才考虑改默认版。']]
    ],
    history: '下方历史评估仅对应 V4。',
    issuesTitle: '已知问题',
    limits: {
      confirmedLabel: '已确认的限制',
      confirmed: [
        '部分临时减伤会同时作用在物理和能量两种伤害上，可能与游戏内的表现不一致。',
        '卢修斯两个团队技能的五星/原始战报准入修正尚待协调（WL496）。目前沿用主分支已有的盾与减伤估算，可能在阶位或来源有矛盾的阵容中仍生效；不代表游戏允许该技能。',
        '换装会影响装备评分，但不会重算最终抗性或受击暴击减免。',
        '模拟不给出经验证的幸存或不可用兵力数。'
      ],
      openLabel: '仍在调查的问题',
      open: [
        '在部分坦克对空军的模拟中，前排 Kimberly 可能过早倒下；游戏内的原因尚未确认。'
      ],
      deferredLabel: '按赛季暂缓验证',
      deferred: [
        '优先验证基础技能和当前赛季已解锁的专武技能。',
        '如果某个服务器还没解锁 Morrison、Fiona 或 Stetmann 的专武，暂缓验证对应专武的技能，确认解锁后再继续。模拟规则不变。'
      ]
    }
  },
  en: {
    compatibility: {
      title: 'Compatibility and cast-count corrections',
      rows: [
        ['Lucius · V4 / V4.1 aid shield', 'Default V4 restores the previously fitted aid-shield lifetimes: 21.2 s for weapon Lv. 1–29 and 18.715 s at Lv. 30. V4.1 Alpha retains the 3-second estimate. Within this lifetime-only compatibility fix, the shield trigger, recipients and amount are unchanged.'],
        ["Murphy · weapon Lv. 30 follow-up", "With a matching original ordinary PvP lineup, one follow-up is counted only when Murphy’s own simulated tactic cast grants protection to a living regular hero on his side, correcting simulated counts and ordering; without its parent tactic no independent follow-up is counted. Skill-table estimate (1.0.328), not verified in battle reports. Charge application and consumption are not simulated, and damage is unchanged."]
      ]
    },
    corrections: {
      title: 'Three corrections to when skills trigger',
      rows: [
        ['DVA · Overdrive', 'With five stars, a Lv. 30 weapon and two living enemy front heroes, the model counts one tactic cast at battle start, as the tooltip suggests. If it hits, damage still resolves at about 1.14 s. The opening-count correction adds no damage and does not guarantee a Gorilla hit. Separately, this is a source-based experimental Alpha estimate for five Aircraft only: it requires matching original-source views, no known competing speed writer and an unrecorded opening speed value (assumed absent). The modeled Overdrive must actually hit both original front heroes. Later basic attacks can recur at 675 ms only inside the conservative common 4-second window. The first basic attack is unchanged. Actual effect duration in the game (4/5 seconds), refresh and smaller Aircraft lineups remain unverified; unsupported selections keep stock behavior.'],
        ['Carlie · Inferno Blaze II', 'At five stars and weapon Lv. 10–30, a carried follow-up fires only after Carlie’s own tactic. No tactic cast means no follow-up. Each shot uses the same damage formula and targeting rules, but its timing can change the target hit, total damage and the outcome.'],
        ['Marshall · Command: Ultimate Reset', 'If the original report lists a Lv. 30 follow-up on a weapon below Lv. 30, that effect is excluded for the entire simulated battle. Existing Lv. 30 behavior is unchanged.']
      ],
      scope: 'These corrections require an original ordinary PvP report that confirms two player sides, the selected side and the carried skills. A correction stays off if its records are missing or conflict. The default V4 engine is unchanged.',
      diagnosticTitle: 'Diagnostic only: Swift’s Burn',
      diagnostic: 'An optional offline trace marks possible Burn targets in the first retained fight only. It adds no Burn, damage or skill and is not a total for the batch.'
    },
    focus: {
      title: "New skill rules in this build",
      rows: [
        ['Murphy · base tactic (no exclusive weapon)', 'Under the 2026-12-29 fixed-formula ruling the zero- to four-star rows are table-only projections: no opened report, opening proof or tactic-speed proof is required. Every 10 seconds the estimate grants a 5–7-second physical protection marker to living front heroes at 0–3 stars or all regular allies at 4 stars, with the amount as the star base plus 30 bps per carried skill level, at exclusive weapon Lv. 0–9. An explicit opening marker of this kind anywhere on the side vetoes the projection. The five-star row keeps its existing report-gated path. Only selected exact physical skill IDs use the calibrated modifier; energy/unknown damage, overlapping markers and Gorilla are unchanged. This is a skill-table estimate, not a report-verified full skill.'],
        ['Williams · base tactic (zero to two stars)', 'Under the fixed-formula ruling the zero- to two-star rows are table-only projections: no opened report, peer or opening-speed proof is required. Every 10 seconds the estimate grants allied front-row heroes (slots 1 and 2) a defense bonus for 6 seconds (zero and one star) or 8 seconds (two stars), with the amount as the star base plus 0.5 percentage points per carried skill level, at exclusive weapon Lv. 0–9. The deterministic 9.09-second clock is used when the original roster actor carries an explicit +10% tactic-speed bonus; otherwise the declared 10-second clock applies. This is a skill-table estimate, not report-confirmed.'],
        ['Marshall · base tactic (zero to four stars)', 'Under the fixed-formula ruling the zero- to four-star rows are table-only projections: no opened report, peer or safe-report proof is required. Every 12 seconds the estimate grants all five allied heroes an attack bonus for 6–8 seconds, with the amount as the star base plus 15 bps per carried skill level, at exclusive weapon Lv. 0–9. The separate +10% crit-rate bonus of the two- to four-star tiers is not simulated. The projection abstains when either side already has another live attack-marker or tactic-speed writer, or when a row of the same family is already compiled. This is a skill-table estimate, not report-confirmed.'],
        ['Scarlett · Flame Barrier (zero to four stars, self branch)', 'Under the fixed-formula ruling the zero- to four-star self reduction is a table-only projection: no opened report or speed proof is required. Every 10 seconds the estimate grants Scarlett herself a damage-reduction marker for 9 seconds, with the amount as the star base plus 0.2 percentage points per carried skill level. Only the self branch is modeled: the adjacent-ally reduction and the shield are not projected and their recipient branches remain unmodeled. This is a skill-table estimate, not report-confirmed.'],
        ["Scarlett · base tactic (zero to four stars)", "Under the fixed-formula ruling the zero- to four-star Armored Shell rows are table-only projections: no opened report is required. One allied hero gains defense from the star base 5/10/15/20/25% plus 0.25 points per skill level, projected once at the fitted five-star 502625 offset of 264 ms without repeat and with that donor's sentinel lifetime; the ally slot weights 4:24 and 5:6 are learned positions of the fitted donor, not adjacency proof. Scarlett's own 10/20/30/40/50% plus 0.5 points per level is treated as a static opening property that is assumed to be already counted in the supplied opening totals; that assumption is not verified from a report, so it is never scheduled as a second cast. Weapon 0 only: this family has no exclusive-weapon override, and the projection abstains when any row of the family is already compiled. The true trigger and clock, adjacency, tie and depletion fallback, expiry and stacking remain unmodeled. This is a skill-table estimate, not report-confirmed."],
        ['Adam · base tactic (zero to four stars)', 'Under the 2026-12-29 fixed-formula ruling the zero- to four-star Counter Defense rows are table-only projections: no opened report is required. Every 10 seconds the estimate writes a Counter Defense state marker and a Spike Armor damage-reduction marker on the caster at 0–3 stars, and on the front row (capped at 3) plus the caster at 4 stars. A unit carrying a state marker counters with its own normal attack when it takes damage, at 0.7 (zero and one star) or 0.85 (two to four stars) of its normal-attack damage: no cooldown gate, the earliest attacker within 1500 ms, else its own last target, else any attacker, on a dedicated random stream. At 4 stars the front-row allies carry most of the counters, not Adam. From exclusive weapon Lv. 10 the family is replaced by 502250.'],
        ["Guarded low-star table estimates", "The existing guarded estimates are retained: four Carlie base attacks, five Swift base Targeted Strike attacks (501500–501504), five Swift base Weakness Targeting tactics (501510–501514), five Carlie base Inferno Blaze tactics (501910–501914), 25 variants for Williams, Lucius, Swift, Murphy and McGregor, five Tesla base tactics (501610–501614), five Tesla base Lightning Chain attacks (501600–501604), five Lucius base Knight's Spirit tactics (502110–502114), five Kimberly base attacks (500900–500904), five Fiona base Atomic Blast tactics (501410–501414), and five Morrison base Armor-Piercing Shot tactics (502010–502014), and five Schuyler base Power Barrage attacks (501800–501802, 501804–501805), and five Stetmann base Lightning Rush tactics (501010–501014), and five Schuyler base Blast Frenzy tactics (501810–501814), and five DVA base Steel Barrage tactics (501710–501714), and five Sarah base Airspace Supremacy tactics (502710–502714), and two Williams base Iron Will tactics (500713–500714), and four Fiona base Double Trajectory attacks (501400–501403), and five Williams base Stun Bomb attacks (500700–500704), and five Murphy base Cannon Fire attacks (500600–500604), and five DVA base Vortex Missile attacks (501700–501704), five Kimberly base Barrage Strike tactics (500910–500914) and five Scarlett base Armored Shell tactics (502620–502624), five Marshall base Triad Harmony attacks (500800–500804) and five Marshall base Rapid Start tactics (500820–500824), and five McGregor base Unyielding Heart tactics (501310–501314), and five Adam base Counter Defense tactics (502210–502214). These 150 variants (68 normals, 82 tactics) are not game-confirmed effects or proof of an exclusive-weapon unlock."],
        ["Adam · exclusive weapon before five stars", "Five locked exclusive-weapon variants are excluded from generic scheduling. Saved equipment, existing stock casts and five-star skills are retained."],
        ["Five-star EW correction eligibility", "Kimberly’s volley, McGregor’s self-protection, DVA’s opener and Adam’s team defense require an explicit five-star rank and the correct exclusive-weapon stage. If an original report is offered, the rank and carried skill must agree; otherwise the original modeled behavior remains."],
        ["Swift · Winning Pursuit", "In matching original lineups, the carried self-buff and bonus shot follow Swift’s own Weakness Targeting II instead of running on separate timers. The self-buff unlocks at weapon Lv. 10; the shot at Lv. 30."],
        ["Swift · five-star attack stacks", "When eligible, each self-grant from Weakness Targeting II adds 10% ATK until battle end. Alpha follows the current tooltip with no cap; the archived table lists four stacks. The in-game cap remains unverified."],
        ["Marshall · Command Strategy (two to four stars)", "Eligible allies gain attack. The crit-rate bonus in the skill description is not simulated."],
        ["Dispel · buff removal (on by default)", "This build performs the declared buff removals by default; only an explicit off turns them off. The default V4 engine is unaffected. Exactly 61 clauses are declared: 59 own-side purifications and 2 DVA stack consumptions. Murphy’s barrier charges on the other side (500640 / 500641) are not modeled: the corpus only shows them coinciding with a blocked hit, and the alternative reading is that the charge is consumed by that block (ASSUMPTION). Own-side purification is still inert: 501820 / 501821 are never granted and the effect 501921 carries is never read."],
      ],
      inventoryTitle: "Source inventory, not implemented skills",
      inventory: "The 17 gold heroes have 168 skill families and 718 definitions. We matched 450 star-upgrade descriptions in English and Chinese: 255 for base skills and 195 for weapon skills. DVA’s Overdrive has six internal ranks with the same effect and no separate per-star descriptions.",
      eligibilityTitle: "Eligibility review (not coverage)",
      eligibilityItems: ["Under the pinned 1.0.328 source tables and five-star exclusive-weapon unlock rule, 200 lower-star weapon definitions are inactive.", "17 additional weapon definitions are deferred for the reported S4-to-S5 season; 32 are special, auxiliary or unresolved.", "The 469 residual definitions include 102 Super Sensing opening-stat definitions and 6 monster-only definitions."],
      eligibilityScope: "All 718 source definitions remain in the catalog. This is not current-server verification, a count of legally cast skills or implementation coverage."
    },
    coverage: {
      title: 'What the synthetic tests show',
      rows: [
        ['V4: 69 modeled variants', 'V4 calculates an effect for each of these skill variants.'],
        ['V4.1 only: 46 additional variants cast', 'In eligible test lineups, only Alpha cast the 33 basic-attack star variants noted above and 13 partially modeled support variants. Three are Marshall\u2019s two- to four-star tactics: attack is applied, crit rate is not simulated.']
      ],
      scope: 'These 115 distinct variants belong to 65 skill families. They are not 115 complete skills. This check used no real battle reports and does not establish behavior for every lineup. This generic audit does not enumerate the seventeen heroes with separately guarded low-star families above.'
    },
    included: {
      title: 'More changes in this build and when they apply',
      heroesTitle: 'Hero skills',
      scope: 'Only for specific already-opened, unedited regular PvP lineups. Default V4 is unchanged.',
      heroes: [
        ['McGregor (exclusive weapon Lv. 30, position 3, Lv. 40 basic attack)', 'The first basic attack starts at 1.35 s instead of 1.00 s. Later attacks are still spaced 1.35 s apart. This is the start of the attack, not the hit.'],
        ['Lucius (no exclusive weapon, Lv. 30 base tactic)', 'Once the primary damage reduction is granted, its modeled duration changes from 17.49 s to 8 s. This skill-table estimate is neither a shield duration nor an expiry observed in a battle report.'],
        ['Lucius (no exclusive weapon, Lv. 30 base tactic): extra protection', 'The skill table limits extra protection to Aircraft. If the draw picks a verified Tank or Missile ally, the simulator skips the extra protection without drawing again. Primary protection is unchanged. Battle reports have not confirmed this selection rule.'],
        ['Murphy (exclusive weapon Lv. 30, Lv. 40 Ironclad Barrier II in skill slot 2)', 'The reduction marker uses 0.320 instead of 0.311 for the same 8 seconds. That is its nominal value, not a flat 32% cut to final damage.'],
        ['Gold Scarlett: Flame Barrier', 'Rank 26 only, no exclusive weapon, Lv. 30 tactic in skill slot 2. The skill table gives her own damage reduction 9 s per grant instead of 27.18 s. That duration is unverified in battles at this rank. Ally protection and shields are unchanged.'],
        ["DVA · Steel Barrage II (exclusive weapon Lv. 10–29)", "Source-table estimate (1.0.328; not battle-report-verified), DVA rank 26, EW Lv. 10–29 only. Matching original ordinary PvP: five distinct living regular, unawakened Lv. 31+ heroes per side at opening (positive HP), with opening identities, equipment, carries and attributes matched. DVA’s side must be exactly DVA, Schuyler, Carlie, Morrison and Gold Sarah. No Lucius on either side, no opposing DVA, no summon or extra combat unit; opening attack speed is unobserved (not verified zero), with no competing speed or marker source. Steel Barrage II must make one positive gross damage hit on each of the five enemy slots with all ten heroes alive; The clock estimate uses DVA’s five source-described self stacks, not a separately modeled buff or stack state. This rule leaves the first and already pending normal unchanged. A completed basic attack can propose its next 675 ms interval (stock 1350 ms) only if both due times are strictly before the common 4-second window expires: start before 2650 ms after the grant. All ten must remain alive at each settlement to continue. Any death, a competing active attack-speed buff on DVA or an equal-time competing live action withdraws pending shortening, restores its stock due and stops shortening from that grant. Completed shortening is still counted, even if that hit causes a death. Raw source lists 5 s; only separated grants more than 5 s apart with no pending shortened repeat, not refresh, smaller stack counts or real impact timing. Opening conditions not met retain stock timing. EW Lv. 10–19: exact original five-family carry, including Vortex Missile II basic attack, Steel Barrage II and Precision Upgrade in skill slots 1–3 (each Lv. 1 to cap 30 + 1 per complete 3 weapon levels), Super Sensing Lv. 1 in slot 4, supplemental Vortex Missile II Lv. 1–30 in slot 5. EW Lv. 20–29 additionally requires exactly one original Lv. 1 Aircraft Specialist in recorded skill slot 5 or 6, with the supplemental Vortex Missile II in the other slot. No new Specialist cast or opening bonus is added. EW Lv. 30, lower stars and lesser stacks are excluded."],
      ],
      interfaceTitle: 'Simulation results and saved lineups',
      interfaceRows: [
        ['Drone: not calculated is not zero damage', 'The regular Simulator shows a notice only when a supported direct attack has a target but is skipped because the drone’s own attack power is missing. The damage formula is unchanged.'],
        ['Gorilla: keep post-battle totals out of starting data', 'Newly saved lineups omit the Gorilla’s per-skill totals from the finished fight. Raw reports and previous saves are retained. The simulator currently only models the damage the Gorilla takes. Its damage output and defensive skills are not implemented.'],
      ],
    },
    murphyWindow: 'With a matching original ordinary PvP lineup and Murphy’s exclusive weapon and tactic at levels 15/35 or 30/40, Ironclad Barrier II’s existing damage reduction lasts 8 seconds after application. At weapon level 30, the first observed grant followed the cast declaration. This change does not adjust the modeled application time or separate exclusive-weapon effects. That earlier duration change did not alter recipients, strength, shields or cast timing.',
    luciusAircraft: 'Only with an authenticated original ordinary PvP lineup, Lucius’s extra Knight’s Spirit II protection no longer applies to known Tank or Missile allies. The main reduction, shields and durations are unchanged.',
    luciusShieldWindow: 'The Knight’s Spirit II team shield lasts 8 seconds after application. Its amount and recipients are unchanged.',
    luciusAidWindow: 'The existing aid shield lasts 3 seconds after application. With an authenticated original report and matching exclusive weapon Lv. 1–30, Lucius grants it after every second completed five-star normal attack when he is the sole living regular holder and no targetable support remains. With multiple holders, the existing estimate remains; shield amount is unchanged. Alpha estimates only full subsequent normal intervals (943 ms) within one 5-second shield-break speed window when EW30 Lucius is the sole living holder with no support units and verified zero opening speed and an isolated own shield is exhausted by hostile damage. Overlap, multiple layers and other holders remain unmodeled. Compressed volley debits or same-clock shield grants (issued or pending) do not authorize a new speed window.',
    marshallCadence: (fullAssault, commandStrategy) => `Marshall’s “${fullAssault}” tactic: At +41.2% opening tactic-cooldown speed, both the first-use wait and every subsequent interval are 8.498 s; at +42%, both are 8.450 s. Scope: matched original ordinary PvP, no other modeled cooldown-speed changes; exactly one explicitly recorded opening tactic-cooldown bonus of +41.2% or +42%, with this sole tactic (no competing tactic family or carry-slot conflict) and matching original carries when known. Known rank must be 26; known nonzero exclusive-weapon stages must agree at Lv. 10–30; skill cap 30 plus 1 per complete 3 weapon levels (max. Lv. 40), skill slot 2 when rank, stage or original typed carry is known. Contradictory stages keep the stock clock: all known whole-number stage values within the safe integer range must agree with a known typed original stage, and a selected zero is rejected if the original source shows a known positive stage. Fractional or malformed values, or values outside the safe integer range, are unknown stage metadata and do not establish an unlock. An EW 0 veto based on zero alone requires verified original zero: a typed original opening, or an unambiguous standalone original actor with explicit zero and its unchanged matching sole tactic, with matching selected and original views in the standalone case. Missing or ambiguous zero does not establish EW 0; when other conditions pass, the legacy estimate may remain, not unlock verification. The cast timing of “${commandStrategy}” is unchanged by this clock rule.`,
    adamTeamDefense: 'The duration of Adam’s exclusive-weapon team defense buff now uses verified skill levels. With this team defense adjustment, Spike Armor and counterattack triggers are unchanged.',
    adamEwMitigation: 'Eligible unawakened five-star Adam Lv. 31+, EW Lv. 10–30: original ordinary PvP with all five original allied regular slots living and matched at opening; enemy lineup may differ. Counter Defense II and Spike Armor II in skill slots 2/3 must match Lv. 26, 33, 36, 37 or 40 within the weapon cap (30 + 1 per complete 3 weapon levels; only optional original normal and Super Sensing Lv. 1). Estimate the existing front-row regular Missile ally mitigation modifier and window from the skill table, only when already granted (not battle-report-verified; Lv. 37 window only). Same-owner refresh, no competing mitigation writer; unknown, conflicting or ineligible inputs retain stock. No new scheduled cast, recipient, clock or flat damage cut; other markers and counter triggers unchanged.',
    scarlettWindow: 'Gold Scarlett’s tactic shield lasts 9 seconds after it is applied. Shield amount, recipients and damage reduction are unchanged.',
    sarahWindow: 'Gold Sarah’s Aircraft ally attack buff lasts 10 seconds after it is applied. Who receives it and her tactic damage are unchanged.',
    williamsTopDefenseWindow: "Williams’s Iron Will: for a matching original ordinary PvP lineup, rank 26, no exclusive weapon, explicitly unawakened, unlocked Lv. 30 tactic in skill slot 2 and unobserved opening tactic speed, the skill-table estimate changes each existing defense grant from 19.390 s to 10 s. It still expires on time if Williams falls; recipients, amount and casts are unchanged. Duration unverified in battles.",
    marshallBaseAttackWindow: "Marshall’s Command Strategy: for a matching original ordinary PvP lineup, rank 26, no exclusive weapon, awakening absent or explicitly 0 (absent treated as 0; all views absent or 0), unlocked Lv. 30 tactic in skill slot 2 and unobserved opening tactic speed, the skill-table estimate changes each attack grant from 16.971 s to 8 s. Duration unverified in battles at this stage; crit buff, amounts, recipients and casts unchanged.",
    marshallFirstTeamAttackWindow: "Marshall’s Command: Full Assault: matching original ordinary PvP with verified rank 26 and exact weapon/tactic pairs Lv. 20/36 or Lv. 30/40 in skill slot 2. Only existing attack grants on the first cast to living regular heroes on Marshall's side (including Marshall himself if selected) use a nominal 8 s from each grant (stock 25.148 s), based on recorded nominal expiries, not actual removal or overlapping refresh. Later casts, the crit buff and the EW30 follow-up are unchanged.",
    fiona: "Fiona’s base tactic repeats about every 9.09 seconds. Its first cast is unchanged. Scope: exactly one explicitly recorded +10% opening tactic-cooldown bonus; only this native tactic, known exclusive weapon Lv. 0–9. If a normal-attack family is carried, there may be only one: the base family for known EW 0, or its replacement for EW 1–9. The EW20 Missile Specialist carry is excluded. Known ranks 1–25 or explicit EW 0 with skill above Lv. 30 keep the stock interval. Missing or unknown metadata may retain the legacy estimate, not unlock verification.",
    teslaRepeat: skill => `For five-star Tesla’s base ${skill}, the estimated repeat interval is 9.09 seconds at explicit +10% opening cooldown speed. The first cast is unchanged. Only non-report inputs with an explicit exclusive-weapon level of 0–9 qualify. Imported reports retain the existing cadence.`,
    kimberly: 'With matching original ordinary PvP evidence, Kimberly’s level-30 exclusive weapon no longer schedules an unsupported periodic cast. Its real trigger is not simulated.',
    marshall: 'Marshall’s Rapid Start uses the unique highest opening attack only for a matching original ordinary PvP lineup. Missing reports or gear or position edits keep the old rule.',
    mcgregorSelfWindow: 'With McGregor’s level-30 exclusive weapon, Winning Pursuit’s existing self damage reduction now lasts 8 seconds. Cast timing, taunt and counters are unchanged.',
    title: 'V4.1 Alpha progress',
    version: 'V4 is the default. V4.1 Alpha is experimental; both use the same Fit model parameters.',
    tableBasic: ['38 more basic-attack star variants', 'Estimates from skill tables; not covered by the earlier 67-report check.'],
    detailsTitle: 'See hero skill changes',
    groupTitles: { timing: 'Timing and triggers', protection: 'Damage reduction and shields', recipients: 'Buff targets and durations' },
    williams: 'Williams’s Iron Will now retains only drawn front-row heroes. No replacement is drawn, and his other team buffs are unchanged.',
    luciusWindow: 'Lucius is in: with the matching exclusive-weapon level and skill, two team damage-reduction effects from Knight’s Spirit II now last 8 seconds. These two effects are separate from the Shield Breaker aid shield.',
    stages: [
      ['Goal', 'Compare both engines and test hero mechanics supported by battle evidence.'],
      ['Included in this build', ['Included so far: DVA and McGregor’s first basic attacks, corrected targets for Adam’s exclusive weapon buff, Sarah’s buff for Aircraft allies, and two Scarlett ally buffs that no longer apply to herself.', 'Any lineup uses the selected engine; results show engine and model data versions separately.', 'First-attack changes based on incomplete opening records are marked as assumptions.']],
      ['In development', ['The first review covers 17 heroes and 718 skill variants; that does not mean they are all supported.', 'Mechanics that do not meet the conditions use the old rules; those without evidence remain unknown.', 'Independent full-battle PvP validation is pending, so Alpha prediction accuracy is not established.']],
      ['Plan', ['A/B test one rule at a time with the same model and random seeds.', 'Compare first basic attacks, starting HP, damage, battle length and outcomes.', 'Validate more rules one at a time; consider changing the default only after independent validation.']]
    ],
    history: 'The historical evaluation below applies only to V4.',
    issuesTitle: 'Known issues',
    limits: {
      confirmedLabel: 'Confirmed limits',
      confirmed: [
        'Some temporary damage reduction applies to both physical and energy damage, which can differ from the game.',
        'The five-star/original-report gate for Lucius’s two team variants is pending reconciliation (WL496). The existing main-branch shield and mitigation estimates are retained and can still apply on contradictory rank or source; that is not proof of game eligibility.',
        'Swapping gear changes the gear score but does not recalculate final resistances or received crit reduction.',
        'The simulation gives no validated survivor or unavailable troop counts.'
      ],
      openLabel: 'Open investigations',
      open: [
        'In some Tank-versus-Air simulations a front-row Kimberly can fall too early. The in-game cause is unconfirmed.'
      ],
      deferredLabel: 'Deferred by season',
      deferred: [
        'Base skills and already unlocked exclusive weapons take priority in the season being tested.',
        'Where an exclusive weapon for Morrison, Fiona or Stetmann is not yet available, verification of that weapon’s skills waits until its unlock is confirmed on that server. Simulation rules are unchanged.'
      ]
    }
  },
  de: {
    compatibility: {
      title: 'Kompatibilität und Einsatzstatistik',
      rows: [
        ['Lucius · Unterstützungsschild in V4 / V4.1', 'V4 stellt die zuvor angepasste Schilddauer wieder her: 21,2 s bei Waffenstufe 1–29 und 18,715 s bei Stufe 30. V4.1 Alpha behält die Schätzung von 3 Sekunden bei. Bei dieser reinen Dauer-Korrektur gilt: Auslöser, Empfänger und Schildmenge bleiben unverändert.'],
        ["Murphy · Folgeeffekt auf Waffenstufe 30", "Bei bestätigter Originalaufstellung eines normalen PvP-Kampfs zählt ein Folgeeffekt nur, wenn Murphys eigener simulierter Taktikeinsatz einem lebenden regulären Helden auf seiner Seite Schutz gewährt; Anzahl und Reihenfolge im Modell werden korrigiert. Ohne die zugehörige Taktik wird kein eigenständiger Folgeeffekt gezählt. Fertigkeitstabellen-Schätzung (1.0.328), nicht durch Kampfberichte bestätigt. Vergabe und Verbrauch von Ladungen werden nicht simuliert; der Schaden bleibt unverändert."]
      ]
    },
    corrections: {
      title: 'Drei Korrekturen zur Auslösung von Fertigkeiten',
      rows: [
        ['DVA · Overdrive', 'Bei fünf Sternen, Waffenstufe 30 und zwei lebenden gegnerischen Fronthelden zählt das Modell den Einsatz laut Fertigkeitsbeschreibung zu Kampfbeginn. Trifft der Angriff, wird der Schaden wie bisher nach etwa 1,14 s verrechnet. Für die Korrektur der Startzählung: Kein zusätzlicher Schaden, kein garantierter Treffer auf den Gorilla. Separat gilt eine experimentelle Alpha-Schätzung auf Basis der Quelle, ausschließlich für fünf Lufteinheiten: Voraussetzungen sind übereinstimmende Originalansichten, kein bekannter konkurrierender Angriffstempo-Effekt und nicht erfasstes Anfangstempo (ohne Bonus angenommen). Der modellierte Overdrive muss beide ursprünglichen Fronthelden tatsächlich treffen. Weitere Normalangriffe können nur im konservativen gemeinsamen Zeitfenster von 4 Sekunden alle 675 ms erfolgen. Der erste Normalangriff bleibt unverändert. Tatsächliche Effektdauer im Spiel (4/5 Sekunden), Erneuerung und Aufstellungen mit weniger Lufteinheiten sind unbestätigt; andere Aufstellungen behalten die bisherigen Regeln.'],
        ['Carlie · Pyro-Chaos II', 'Bei fünf Sternen und Waffenstufe 10–30 folgt der mitgeführte Folgeschuss nur auf Carlies eigene Taktik. Ohne diese Taktik entfällt der Folgeschuss. Schadensformel und Zielauswahlregeln pro Schuss bleiben gleich. Der Zeitpunkt kann das tatsächliche Ziel, den Gesamtschaden und den Kampfausgang ändern.'],
        ['Marshall · Befehl: Ultimatives Zurücksetzen', 'Führt der Originalbericht bei einer Waffe unter Stufe 30 einen Folgeeffekt auf, der erst mit Stufe 30 freigeschaltet wird, bleibt er im gesamten simulierten Kampf aus. Für Waffenstufe 30 ändert sich nichts.']
      ],
      scope: 'Diese Korrekturen gelten nur, wenn der Originalbericht eines normalen PvP-Kampfs beide Spielerseiten, die gewählte Seite und die ausgerüsteten Fertigkeiten bestätigt. Fehlen Angaben oder widersprechen sie sich, greift die jeweilige Korrektur nicht. Die Standard-Engine V4 bleibt unverändert.',
      diagnosticTitle: 'Nur zur Diagnose: Swifts Brandeffekt',
      diagnostic: 'Ein optionales Offline-Protokoll markiert mögliche Brandziele nur im ersten aufgezeichneten Kampf. Es fügt weder Brandeffekte, Schaden noch Fertigkeiten hinzu und ist keine Gesamtstatistik der Simulation.'
    },
    focus: {
      title: "Neue Fertigkeitsregeln in dieser Version",
      rows: [
        ['Murphy · Basistaktik (ohne Spezialwaffe)', 'Nach der Festformel-Entscheidung vom 2026-12-29 sind die Zeilen mit null bis vier Sternen reine Tabellenschätzungen: kein geöffneter Bericht, kein Anfangs- und kein Taktik-Tempo-Nachweis ist erforderlich. Alle 10 Sekunden gewährt die Schätzung 5–7 Sekunden lang physischen Schutz: bei 0–3 Sternen für lebende Fronthelden, bei 4 Sternen für alle regulären Verbündeten, mit dem Wert aus Sternbasis plus 30 bps je getragener Skill-Stufe, bei Spezialwaffe Stufe 0–9. Ein ausdrücklicher Anfangsmarker dieser Art irgendwo auf der Seite schließt die Projektion aus. Die Fünf-Sterne-Zeile behält ihren bisherigen berichtsgeprüften Pfad. Nur ausgewählte eindeutige physische Fähigkeiten nutzen den kalibrierten Faktor; Energie-/unbekannter Schaden, überlappende Marker und Gorilla bleiben unverändert. Dies ist eine Schätzung aus der Fähigkeitstabelle, keine durch Kampfberichte bestätigte vollständige Fähigkeit.'],
        ['Williams · Basistaktik (null bis zwei Sterne)', 'Nach der Festformel-Entscheidung sind die Zeilen mit null bis zwei Sternen reine Tabellenschätzungen: kein geöffneter Bericht, Peer- oder Anfangstempo-Nachweis ist erforderlich. Alle 10 Sekunden gewährt die Schätzung verbündeten Helden der vorderen Reihe (Plätze 1 und 2) einen Verteidigungsbonus für 6 Sekunden (null und ein Stern) oder 8 Sekunden (zwei Sterne), mit dem Wert aus Sternbasis plus 0,5 Prozentpunkten je getragener Skill-Stufe, bei Spezialwaffe Stufe 0–9. Der deterministische Takt von 9,09 Sekunden wird verwendet, wenn der ursprüngliche Aufstellungs-Akteur einen ausdrücklichen +10 %-Taktik-Tempo-Bonus trägt; sonst gilt der deklarierte Takt von 10 Sekunden. Schätzung aus der Fähigkeitstabelle, nicht durch Kampfberichte bestätigt.'],
        ['Marshall · Basistaktik (null bis vier Sterne)', 'Nach der Festformel-Entscheidung sind die Zeilen mit null bis vier Sternen reine Tabellenschätzungen: kein geöffneter Bericht, Peer- oder Sicherheitsbericht-Nachweis ist erforderlich. Alle 12 Sekunden gewährt die Schätzung allen fünf verbündeten Helden einen Angriffsbonus für 6–8 Sekunden, mit dem Wert aus Sternbasis plus 15 bps je getragener Skill-Stufe, bei Spezialwaffe Stufe 0–9. Der separate +10 %-Krit-Chancen-Bonus der Stufen mit zwei bis vier Sternen wird nicht simuliert. Die Projektion verzichtet, wenn eine Seite bereits einen anderen Live-Angriffsmarker- oder Taktik-Tempo-Schreiber hat oder wenn bereits eine Zeile derselben Familie kompiliert ist. Schätzung aus der Fähigkeitstabelle, nicht durch Kampfberichte bestätigt.'],
        ['Scarlett · Flammenbarriere (null bis vier Sterne, Eigenzweig)', 'Nach der Festformel-Entscheidung ist die eigene Schadensreduktion mit null bis vier Sternen eine reine Tabellenschätzung: kein geöffneter Bericht oder Tempo-Nachweis ist erforderlich. Alle 10 Sekunden gewährt die Schätzung Scarlett selbst 9 Sekunden lang einen Schadensreduktionsmarker, mit dem Wert aus Sternbasis plus 0,2 Prozentpunkten je getragener Skill-Stufe. Nur der Eigenzweig wird modelliert: die Reduktion für den benachbarten Verbündeten und der Schild werden nicht projiziert und ihre Empfängerzweige bleiben unmodelliert. Schätzung aus der Fähigkeitstabelle, nicht durch Kampfberichte bestätigt.'],
        ["Scarlett · Basistaktik (null bis vier Sterne)", "Nach der Festformel-Entscheidung sind die Null- bis Vier-Sterne-Zeilen „Gepanzerte Hülle“ reine Tabellenprojektionen: kein geöffneter Bericht erforderlich. Ein verbündeter Held erhält Verteidigung aus der Sternbasis 5/10/15/20/25 % plus 0,25 Punkten je Skill-Stufe, projiziert einmal um den angepassten Versatz von 264 ms der Fünf-Sterne-Zeile 502625, ohne Wiederholung und mit der Sentinel-Lebensdauer dieses Donors; die Verbündeten-Gewichte 4:24 und 5:6 sind gelernte Positionen des angepassten Donors, kein Nachweis der Nachbarschaft. Scarlets eigene 10/20/30/40/50 % plus 0,5 Punkte je Stufe werden als statische Anfangseigenschaft behandelt, die nach der Annahme bereits in den übergebenen Anfangswerten enthalten ist; diese Annahme ist nicht durch einen Kampfbericht verifiziert, daher werden sie nie als zweiter Einsatz eingeplant. Nur Waffe 0: diese Familie hat keine Spezialwaffen-Übersteuerung, und die Projektion entfällt, wenn eine Zeile der Familie bereits kompiliert ist. Tatsächlicher Auslöser und Takt, Nachbarschaft, Gleichstand- und Erschöpft-Auswahl, Ablauf und Stapelung bleiben unmodelliert. Schätzung aus der Fähigkeitstabelle, nicht durch Kampfberichte bestätigt."],
        ['Adam · Basistaktik (null bis vier Sterne)', 'Nach der Festformel-Entscheidung vom 2026-12-29 sind die Zeilen „Gegenangriff“ mit null bis vier Sternen reine Tabellenschätzungen: kein geöffneter Bericht erforderlich. Alle 10 Sekunden schreibt die Schätzung bei 0–3 Sternen einen Gegenangriffszustandsmarker und einen Spike-Armor-Schadensreduktionsmarker auf den Wirkenden, bei 4 Sternen auf die vordere Reihe (begrenzt auf 3) und den Wirkenden. Eine Einheit mit einem Zustandsmarker kontert mit ihrem eigenen Normalangriff, wenn sie Schaden erleidet, mit 0,7 (null und ein Stern) oder 0,85 (zwei bis vier Sterne) ihres Normalangriffsschadens: keine Abklingzeit-Schranke, der früheste Angreifer innerhalb von 1500 ms, sonst das eigene letzte Ziel, sonst ein beliebiger Angreifer, auf einem eigenen Zufallsstrom. Bei 4 Sternen tragen die Verbündeten der vorderen Reihe den Großteil der Gegenangriffe, nicht Adam. Ab Spezialwaffe Stufe 10 wird die Familie durch 502250 ersetzt.'],
        ["Bedingte Schätzungen niedriger Sternstufen", "Die bestehenden abgesicherten Schätzungen bleiben erhalten: vier Carlie-Basisangriffe, fünf Swift-Basisangriffe „Präzisionsschlag“ (501500–501504), fünf Swift-Basistaktiken „Schwachstellenangriff“ (501510–501514), fünf Carlie-Basistaktiken „Pyro-Chaos“ (501910–501914), 25 Varianten von Williams, Lucius, Swift, Murphy und McGregor, fünf Tesla-Basistaktiken (501610–501614), fünf Tesla-Basisangriffe „Kettenblitz“ (501600–501604), fünf Lucius-Basistaktiken „Ritterlichkeit“ (502110–502114), fünf Kimberly-Basisangriffe (500900–500904) sowie fünf Fiona-Basistaktiken Atomic Blast (501410–501414) und fünf Morrison-Basistaktiken „Panzerbrechender Schuss“ (502010–502014) sowie fünf Schuyler-Basisangriffe „Energiebeschuss“ (501800–501802, 501804–501805) sowie fünf Stetmann-Basistaktiken „Kugelblitzsturm“ (501010–501014) sowie fünf Schuyler-Basistaktiken „Ultra Bombardierung“ (501810–501814) sowie fünf DVA-Basistaktiken „Stahlhagel“ (501710–501714) sowie fünf Sarah-Basistaktiken „Luftüberlegenheit“ (502710–502714) sowie zwei Williams-Basistaktiken „Erhöht die Verteidigung der Vorderreihe“ (500713–500714) sowie vier Fiona-Basisangriffe „Doppelkuss“ (501400–501403) sowie fünf Williams-Basisangriffe „Schockgranate“ (500700–500704) sowie fünf Murphy-Basisangriffe „Panzerbeschuss“ (500600–500604) sowie fünf DVA-Basisangriffe „Hurrikan-Raketen“ (501700–501704) sowie fünf Kimberly-Basistaktiken „Raketenhagel“ (500910–500914) sowie fünf Scarlett-Basistaktiken „Gepanzerte Hülle“ (502620–502624), fünf Marshall-Basisangriffe „Trio-Schlag“ (500800–500804) sowie fünf Marshall-Basistaktiken „Schnell starten“ (500820–500824) sowie fünf McGregor-Basistaktiken „Standhaftigkeit“ (501310–501314) sowie fünf Adam-Basistaktiken „Gegenangriff“ (502210–502214). Diese 150 Varianten (68 Standardangriffe, 82 Taktiken) sind weder im Spiel bestätigte Wirkungen noch ein Nachweis einer Waffenfreischaltung."],
        ["Adam · Exklusivwaffe vor fünf Sternen", "Fünf gesperrte Exklusivvarianten werden nicht mehr generisch eingeplant. Gespeicherte Ausrüstung, reguläre Auslösungen und Fünf-Sterne-Fähigkeiten bleiben erhalten."],
        ["Voraussetzungen für Exklusivkorrekturen", "Kimberlys Salve, McGregors Eigenschutz, DVAs erster Angriff und Adams Teamverteidigung setzen fünf Sterne sowie die passende Waffenstufe voraus. Bei einem vorhandenen Originalbericht müssen Rang und Fertigkeit übereinstimmen; andernfalls bleibt das bisherige Modellverhalten erhalten."],
        ["Swift · Nachsetzen", "Bei passenden Originalaufstellungen folgen der mitgeführte Eigenbonus und der Zusatzschuss Swifts eigenen Schwachpunkt-Angriffen II. Sie haben keinen separaten Timer. Der Eigenbonus wird auf Waffenstufe 10 freigeschaltet, der Schuss auf Stufe 30."],
        ["Swift · Angriffsbonus auf fünf Sternen", "Wenn die Bedingungen erfüllt sind, erhöht jeder durch die eigene Taktik gewährte Bonus den Angriff bis Kampfende um weitere 10 %. Die Alpha folgt der aktuellen Spielbeschreibung ohne Obergrenze; in der älteren Tabelle stehen vier Stapel. Das tatsächliche Limit ist nicht bestätigt."],
        ["Marshall · Befehlsstrategie (zwei bis vier Sterne)", "Berechtigte Verbündete erhalten einen Angriffsbonus. Der in der Beschreibung genannte Bonus auf die kritische Trefferchance wird noch nicht simuliert."],
        ["Bann · Buff-Entfernung (standardmäßig aktiv)", "Diese Version führt die deklarierten Buff-Entfernungen standardmäßig aus; nur ein ausdrückliches Ausschalten verhindert sie. Die Standard-Engine V4 ist nicht betroffen. Es sind genau 61 Klauseln deklariert: 59 eigene Reinigungen und 2 DVA-Stapelverbräuche. Murphys Barrierenladungen der Gegenseite (500640 / 500641) sind nicht modelliert: Im Korpus fallen sie nur mit einem geblockten Treffer zusammen, die alternative Lesart ist, dass die Ladung durch diesen Block verbraucht wird (ASSUMPTION). Die eigene Reinigung ist weiterhin inert: 501820 / 501821 werden nie vergeben, und der Effekt von 501921 wird nie gelesen."],
      ],
      inventoryTitle: "Quellbestand, nicht die Anzahl umgesetzter Fertigkeiten",
      inventory: "Die 17 goldenen Helden haben 168 Fertigkeitsfamilien und 718 Definitionen. 450 Sternaufwertungen sind sowohl auf Englisch als auch auf Chinesisch beschrieben: 255 für Basisfertigkeiten und 195 für Waffenfertigkeiten. DVAs Overdrive hat sechs interne Ränge mit gleicher Wirkung und ohne eigene Sternbeschreibungen.",
      eligibilityTitle: "Prüfung der Einsatzvoraussetzungen (keine Abdeckung)",
      eligibilityItems: ["Nach den festgehaltenen Quelltabellen 1.0.328 und der Fünf-Sterne-Freischaltregel für exklusive Waffen sind 200 Waffendefinitionen niedrigerer Sternstufen inaktiv.", "17 weitere Waffendefinitionen sind für den gemeldeten Saisonwechsel S4–S5 zurückgestellt; 32 sind speziell, Hilfsdefinitionen oder ungeklärt.", "Die 469 verbleibenden Definitionen enthalten 102 Super-Sensing-Startattributdefinitionen und 6 ausschließlich gegen Monster wirksame Definitionen."],
      eligibilityScope: "Alle 718 Quelldefinitionen bleiben erhalten. Dies ist weder eine Prüfung des aktuellen Servers noch die Anzahl zulässiger Fertigkeitsauslösungen oder die Umsetzungsabdeckung."
    },
    coverage: {
      title: 'Was die synthetischen Tests zeigen',
      rows: [
        ['V4: 69 modellierte Varianten', 'V4 berechnet für jede dieser Fertigkeitsvarianten einen Effekt.'],
        ['Nur V4.1: 46 weitere Varianten ausgelöst', 'In passenden Testaufstellungen löste nur die Alpha die oben genannten 33 Sternvarianten von Standardangriffen und 13 teilweise modellierte Unterstützungsvarianten aus. Bei Marshalls drei Taktikvarianten (2–4 Sterne) wird der Angriff berücksichtigt, die Krit-Chance nicht.']
      ],
      scope: 'Das sind 115 verschiedene Varianten aus 65 Fertigkeitsfamilien, nicht 115 vollständig umgesetzte Fertigkeiten. Für diesen Test wurden keine echten Kampfberichte verwendet. Ob das Ergebnis auf jede Aufstellung übertragbar ist, bleibt offen. Diese generische Prüfung umfasst die siebzehn oben genannten Helden mit separat abgesicherten Niedrigstern-Familien nicht.'
    },
    included: {
      title: 'Weitere Änderungen in dieser Version und ihre Bedingungen',
      heroesTitle: 'Heldenfähigkeiten',
      scope: 'Nur für bestimmte bereits geöffnete, unveränderte Aufstellungen aus regulären PvP-Berichten. V4 bleibt unverändert.',
      heroes: [
        ['McGregor (Spezialwaffe Stufe 30, Position 3, Standardangriff Stufe 40)', 'Der erste Standardangriff startet nach 1,35 s statt nach 1,00 s. Der Abstand zwischen späteren Angriffen bleibt bei 1,35 s. Gemeint ist der Angriffsbeginn, nicht der Treffer.'],
        ['Lucius (ohne Spezialwaffe, Basistaktik Stufe 30)', 'Sobald die primäre Schadensminderung greift, beträgt ihre modellierte Dauer 8 s statt 17,49 s. Diese Schätzung aus der Fertigkeitstabelle ist weder eine Schilddauer noch ein im Kampfbericht beobachtetes Ende.'],
        ['Lucius (ohne Spezialwaffe, Basistaktik Stufe 30): Zusatzschutz', 'Laut Fertigkeitstabelle ist der Zusatzschutz nur für Flugzeuge vorgesehen. Fällt die Wahl auf einen bestätigten Panzer- oder Raketenhelden, vergibt die Simulation den Zusatzschutz nicht und zieht kein Ersatzziel. Der Hauptschutz bleibt unverändert. Kampfberichte bestätigen diese Zielwahl nicht.'],
        ['Murphy (Spezialwaffe Stufe 30, Eiserne Festung II Stufe 40 in Fertigkeitsplatz 2)', 'Der Nennwert der Schadensminderung steigt von 0,311 auf 0,320. Die Dauer bleibt bei 8 Sekunden. Der erlittene Schaden sinkt dadurch nicht pauschal um 32 %.'],
        ['Goldene Scarlett: Flammenbarriere', 'Nur Rang 26, ohne Spezialwaffe, Taktik auf Stufe 30 in Fertigkeitsplatz 2. Laut Fertigkeitstabelle hält die eigene Schadensreduktion je Anwendung 9 s statt 27,18 s. Für diesen Rang ist die Dauer im Kampf nicht bestätigt. Schutz für Verbündete und Schilde bleiben unverändert.'],
        ["DVA · Stahlhagel II (Spezialwaffe Stufe 10–29)", "Tabellenschätzung (1.0.328; nicht durch Kampfberichte bestätigt), DVA Rang 26, nur Spezialwaffe Stufe 10–29. Passende ursprüngliche reguläre PvP-Aufstellungen: je fünf verschiedene lebende reguläre, nicht erweckte Helden ab Stufe 31 bei Kampfbeginn (positive LP); Identitäten, Ausrüstung, getragene Fertigkeiten und Startwerte stimmen überein. DVAs Seite muss genau aus DVA, Schuyler, Carlie, Morrison und goldener Sarah bestehen. Auf keiner Seite Lucius, keine gegnerische DVA, keine Beschwörung oder zusätzliche Kampfeinheit. Start-Angriffstempo nicht beobachtet (kein belegter Nullwert), keine konkurrierende Tempo- oder Markerquelle. Stahlhagel II muss je einen positiven Bruttoschadenstreffer auf allen fünf Gegnerplätzen erzielen, während alle zehn Helden bei der Gewährung leben; Die Zeitschätzung nutzt fünf in der Quelle beschriebene eigene Stapel von DVA, keinen separat modellierten Bonus oder Stapelzustand. Der erste und bereits eingeplante Standardangriff bleiben unverändert. Ein abgeschlossener Standardangriff kann den nächsten Abstand auf 675 ms (bisher 1350 ms) verkürzen, wenn beide Fälligkeiten strikt vor Ablauf des gemeinsamen 4-Sekunden-Fensters liegen: Beginn vor 2650 ms nach Gewährung. Für die Fortsetzung müssen bei jeder Abrechnung alle zehn leben. Jeder Tod, ein aktiver konkurrierender Angriffstempobonus auf DVA oder eine zeitgleiche konkurrierende Aktion eines lebenden Helden zieht eine ausstehende Verkürzung zurück, stellt den ursprünglichen Termin wieder her und beendet die Verkürzung aus dieser Gewährung. Abgeschlossene Verkürzungen zählen weiter, auch wenn der Treffer einen Tod verursacht. Die Quelldaten nennen 5 s; nur getrennte Effekte im Abstand von mehr als 5 s ohne ausstehenden verkürzten Angriff, keine Erneuerung, geringeren Stapel oder tatsächlichen Trefferzeiten. Sind die Startbedingungen nicht erfüllt, bleibt das bisherige Timing erhalten. Spezialwaffe Stufe 10–19: ursprüngliche fünf Fähigkeitsfamilien, Hurrikan-Raketen II als Standardangriff, Stahlhagel II und Upgrade der Bewaffnung auf Fertigkeitsplätzen 1–3 (je Stufe 1 bis Limit 30 plus 1 je volle 3 Waffenstufen), Supersinn Stufe 1 auf Platz 4 und ergänzende Hurrikan-Raketen II Stufe 1–30 auf Platz 5. Spezialwaffe Stufe 20–29 benötigt zusätzlich genau einen ursprünglichen Flugzeug-Experten Stufe 1 auf erfasstem Fertigkeitsplatz 5 oder 6, mit den ergänzenden Hurrikan-Raketen II auf dem anderen Platz. Kein neuer Spezialisten-Einsatz oder Anfangsbonus. Stufe 30, niedrigere Sterne und geringere Stapelzahl sind ausgeschlossen."],
      ],
      interfaceTitle: 'Simulationsergebnisse und gespeicherte Aufstellungen',
      interfaceRows: [
        ['Drohne: nicht berechnet bedeutet nicht null Schaden', 'Der reguläre Simulator zeigt den Hinweis nur, wenn ein unterstützter Direktangriff ein Ziel hat, aber wegen des fehlenden eigenen Angriffswerts der Drohne ausfällt. Die Schadensformel bleibt unverändert.'],
        ['Gorilla: Kampfstatistiken gehören nicht zu den Startwerten', 'Neu gespeicherte Aufstellungen enthalten keine Fertigkeitsstatistik des Gorillas aus dem abgeschlossenen Kampf. Originalberichte und frühere Speicherstände bleiben erhalten. Der Simulator modelliert bisher nur den erlittenen Schaden des Gorillas. Sein eigener Schadensausstoß und seine Defensivfertigkeiten sind noch nicht implementiert.'],
      ],
    },
    murphyWindow: 'Bei passender Originalaufstellung eines normalen PvP-Kampfs und Murphys Spezialwaffe und Taktik auf den Stufen 15/35 oder 30/40 hält die bestehende Schadensreduktion von Eiserne Festung II nach der Anwendung 8 Sekunden. Bei Spezialwaffenstufe 30 setzte die erstmals beobachtete Reduktion nach dem Einsatz ein. Der modellierte Anwendungszeitpunkt und separate Spezialwaffeneffekte bleiben unverändert. Die damalige Änderung der Dauer betraf weder Empfänger noch Stärke, Schilde oder Einsatzzeitpunkt.',
    luciusAircraft: 'Nur bei passender Originalaufstellung eines normalen PvP-Kampfs wirkt Lucius’ zusätzlicher Schutz von Ritterlichkeit II nicht mehr auf bestätigte Panzer- oder Raketenhelden. Hauptreduktion, Schilde und Dauer bleiben unverändert.',
    luciusShieldWindow: 'Der Teamschild von Ritterlichkeit II hält nach der Anwendung 8 Sekunden. Schildstärke und Empfänger bleiben unverändert.',
    luciusAidWindow: 'Bei Lucius hält der bestehende Unterstützungsschild nach der Anwendung 3 Sekunden. Bei bestätigtem Originalbericht und passender Spezialwaffe auf Stufe 1–30 gewährt er ihn nach jedem zweiten ausgeführten Fünf-Sterne-Standardangriff, wenn er der einzige lebende reguläre Empfänger ohne angreifbare Unterstützungseinheit ist. Bei mehreren Empfängern bleibt die bisherige Schätzung; Schildstärke unverändert. Bei EW30 ohne Unterstützungseinheiten und mit geprüftem anfänglichem Angriffstempo von null gilt: Ist Lucius der einzige lebende reguläre Empfänger und verbraucht ein gegnerischer Treffer seinen isolierten eigenen Schild vollständig, schätzt Alpha spätere vollständige Standardangriffsintervalle in einem einzelnen 5-Sekunden-Tempofenster auf 943 ms. Überlappung, mehrere Stapel und andere Empfänger bleiben unmodelliert. Komprimierte Salventreffer oder zeitgleiche bereits erfolgte oder ausstehende Schildgaben lösen kein neues Tempofenster aus.',
    marshallCadence: (fullAssault, commandStrategy) => `Marshalls Taktik „${fullAssault}“: Bei +41,2 % betragen die Wartezeit bis zum ersten Einsatz und alle Folgeintervalle jeweils 8,498 s; bei +42 % jeweils 8,450 s. Geltungsbereich: passender ursprünglicher regulärer PvP-Kampf, keine weiteren modellierten Änderungen der Abklinggeschwindigkeit; genau ein ausdrücklich erfasster Startbonus fürs Taktik-Abklingtempo von +41,2 % oder +42 %, nur diese Taktik (keine konkurrierende Taktikfamilie oder Platzkollision), Übereinstimmung mit bekannten ursprünglichen Fähigkeitsdaten. Bekannter Rang muss 26 sein; bekannte Spezialwaffenstufen ungleich null müssen übereinstimmend bei Stufe 10–30 liegen; Fertigkeitslimit 30 plus 1 je volle 3 Spezialwaffenstufen (max. Stufe 40), Fertigkeitsplatz 2 bei bekanntem Rang, Stufe oder typisiertem ursprünglichem Fähigkeitsdatensatz. Widersprüchliche Waffenstufen behalten den bisherigen Takt: Ist die typisierte ursprüngliche Stufe bekannt, müssen alle bekannten ganzzahligen Stufenangaben im zuverlässig darstellbaren Ganzzahlbereich damit übereinstimmen; eine gewählte Null wird bei bekannter positiver ursprünglicher Stufe ebenfalls ausgeschlossen. Bruchzahlen, fehlerhafte Angaben oder Werte außerhalb des zuverlässigen Ganzzahlbereichs gelten nicht als bekannte Stufe und belegen keine Freischaltung. Der Ausschluss allein wegen Waffenstufe 0 setzt einen belegten ursprünglichen Nullwert voraus: typisierte Originaldaten oder einen eindeutig identifizierten Helden im eigenständigen Originalbericht mit ausdrücklicher Null und unverändert passender einziger Taktik; im zweiten Fall müssen alle Ansichten übereinstimmen. Fehlende oder mehrdeutige Nullwerte belegen Waffenstufe 0 nicht; sind die übrigen Bedingungen erfüllt, kann die bisherige Schätzung bestehen bleiben, ohne Nachweis der Freischaltung. Der Einsatzzeitpunkt von „${commandStrategy}“ bleibt durch diese Taktik-Zeitregel unverändert.`,
    adamTeamDefense: 'Die Dauer von Adams Team-Verteidigungsbonus mit Spezialwaffe richtet sich nach den geprüften Fertigkeitsstufen. Bei dieser Team-Verteidigungsregel: Stachelpanzer und Konterauslösung bleiben unverändert.',
    adamEwMitigation: 'Nicht erweckter Fünf-Sterne-Adam ab Stufe 31, Spezialwaffe Stufe 10–30: ursprüngliches reguläres PvP mit allen fünf lebenden und übereinstimmenden eigenen regulären Plätzen bei Kampfbeginn; gegnerische Aufstellung darf abweichen. Defensiver Konter II und Stachelpanzer II in Fertigkeitsplätzen 2/3 auf gleicher Stufe 26, 33, 36, 37 oder 40 innerhalb des Waffenlimits (30 plus 1 je volle 3 Waffenstufen; nur optional ursprünglicher Standardangriff und Supersinn Stufe 1). Vorhandenen Minderungswert und Dauer für reguläre Raketenverbündete in der ersten Reihe aus der Fähigkeitstabelle schätzen, nur bei bereits gewährtem Effekt (nicht durch Kampfberichte bestätigt; Stufe 37 nur Dauer). Erneuerung durch denselben Besitzer, keine konkurrierende Minderungsquelle; unbekannte, widersprüchliche oder unzulässige Eingaben behalten die bisherige Simulation bei. Kein zusätzlicher Einsatz, Empfänger, Timer oder pauschaler Schadensabzug; andere Markierungen und Konterauslösung unverändert.',
    scarlettWindow: 'Der Taktikschild der goldenen Scarlett hält nach der Anwendung 9 Sekunden. Schildstärke, Empfänger und Schadensreduktion bleiben unverändert.',
    sarahWindow: 'Der Angriffsbonus der goldenen Sarah für Luftwaffen-Verbündete hält nach der Anwendung 10 Sekunden. Empfänger und Taktikschaden bleiben unverändert.',
    williamsTopDefenseWindow: "Williams’ Verteidigungstaktik: bei passender Originalaufstellung eines regulären PvP-Kampfs, Rang 26, ohne Spezialwaffe, ausdrücklich nicht erweckt, freigeschalteter Taktik auf Stufe 30 in Fertigkeitsplatz 2 und nicht beobachtetem Start-Taktiktempo ändert die Fertigkeitstabellen-Schätzung jeden bestehenden Verteidigungsbonus von 19,390 s auf 10 s. Er läuft auch nach Williams’ Tod planmäßig ab; Empfänger, Höhe und Einsätze bleiben unverändert. Dauer im Kampf nicht bestätigt.",
    marshallBaseAttackWindow: "Marshalls Befehlsstrategie: bei passender Originalaufstellung eines regulären PvP-Kampfs, Rang 26, ohne Spezialwaffe, Erweckungsangabe fehlt oder ist ausdrücklich 0 (fehlend als 0 behandelt; Angaben in allen Ansichten fehlen oder sind 0), freigeschalteter Taktik auf Stufe 30 in Fertigkeitsplatz 2 und nicht beobachtetem Start-Taktiktempo ändert die Fertigkeitstabellen-Schätzung jeden Angriffsbonus von 16,971 s auf 8 s. Die Dauer ist für diese Stufe im Kampf nicht bestätigt; Krit-Bonus, Höhe, Empfänger und Einsätze bleiben unverändert.",
    marshallFirstTeamAttackWindow: "Marshalls Befehl: Voller Angriff: bei passender Originalaufstellung eines regulären PvP-Kampfs, belegtem Rang 26 und den exakten Waffen-/Taktikstufen 20/36 oder 30/40 in Fertigkeitsplatz 2. Nur bestehende Angriffsboni beim ersten Einsatz für lebende reguläre Helden auf Marshalls Seite (einschließlich Marshall selbst, falls ausgewählt) gelten nominell 8 s je Gewährung (bisher 25,148 s), gemäß dokumentierten Soll-Ablaufzeiten; tatsächliche Entfernung und überlappende Erneuerung sind damit nicht belegt. Spätere Einsätze, Krit-Bonus und Folgeeffekt auf Waffenstufe 30 bleiben unverändert.",
    fiona: "Fionas Basistaktik wiederholt sich ungefähr alle 9,09 Sekunden. Der erste Einsatz bleibt gleich. Geltungsbereich: genau ein ausdrücklich erfasster Startbonus fürs Taktik-Abklingtempo von +10 %; nur diese Basistaktik, bekannte Spezialwaffe Stufe 0–9. Wird eine Standardangriffsfamilie mitgeführt, darf es nur eine sein: bei bekannter Waffenstufe 0 die Basisvariante, bei Stufe 1–9 ihre Exklusiv-Ersatzvariante. Der Raketen-Experten-Effekt von Waffenstufe 20 ist ausgeschlossen. Bekannte Ränge 1–25 oder explizit erfasste Spezialwaffe Stufe 0 mit Fertigkeit über Stufe 30 behalten den bisherigen Takt. Fehlende oder unbekannte Daten können die bisherige Schätzung beibehalten, sind aber kein Freischaltungsnachweis.",
    teslaRepeat: skill => `Für Teslas „${skill}“ auf fünf Sternen beträgt das geschätzte Folgeintervall bei ausdrücklich erfassten +10 % Abklingtempo zu Beginn 9,09 Sekunden. Der erste Einsatz bleibt gleich. Dies gilt nur für Eingaben ohne Bericht mit ausdrücklich angegebener Spezialwaffenstufe 0–9. Importierte Berichte behalten den bisherigen Takt.`,
    kimberly: 'Bei passendem Originalbericht aus normalem PvP wird bei Kimberlys Spezialwaffe der Stufe 30 keine unbelegte periodische Auslösung mehr eingeplant. Der tatsächliche Auslöser wird noch nicht simuliert.',
    marshall: 'Marshalls Schnellstart nutzt den eindeutig höchsten Startangriff nur bei passender Originalaufstellung eines normalen PvP-Kampfs. Fehlt der Bericht oder wurden Ausrüstung oder Position geändert, bleibt die alte Regel.',
    mcgregorSelfWindow: 'Mit McGregors Spezialwaffe der Stufe 30 hält die bestehende eigene Schadensreduktion von Nachsetzen jetzt 8 Sekunden. Einsatzzeitpunkt, Verspotten und Konter bleiben unverändert.',
    title: 'V4.1 Alpha: Entwicklungsstand',
    version: 'V4 ist der Standard. V4.1 Alpha ist experimentell; beide verwenden dieselben Fit-Modellparameter.',
    tableBasic: ['38 weitere Sternvarianten für Standardangriffe', 'Aus Fertigkeitstabellen geschätzt; die frühere Prüfung mit 67 Kampfberichten deckte sie nicht ab.'],
    detailsTitle: 'Heldenänderungen im Detail',
    groupTitles: { timing: 'Einsatzzeit und Auslöser', protection: 'Schadensreduktion und Schilde', recipients: 'Empfänger und Dauer von Boni' },
    williams: 'Williams’ Schutzbonus bleibt nur bei ausgelosten Helden der vorderen Reihe. Es wird kein Ersatz ausgelost; seine anderen Teamboni bleiben unverändert.',
    luciusWindow: 'Lucius ist integriert: Bei passender Spezialwaffenstufe und Fertigkeit halten zwei Effekte zur Team-Schadensreduktion von Ritterlichkeit II jetzt 8 Sekunden. Diese beiden Effekte sind vom Unterstützungsschild des Schildbrechers getrennt.',
    stages: [
      ['Ziel', 'Beide Engines vergleichen und Heldenmechaniken anhand von Kampfberichten prüfen.'],
      ['In dieser Version enthalten', ['Bereits enthalten: der erste normale Angriff von DVA und McGregor, korrigierte Ziele für den Buff von Adams exklusiver Waffe, Sarahs Buff für Luftwaffen-Verbündete und zwei Buffs von Scarlett, die nicht mehr auf sie selbst wirken.', 'Jede Aufstellung nutzt die gewählte Engine; Engine- und Modelldatenversion werden getrennt angezeigt.', 'Änderungen am ersten Angriff auf Basis unvollständiger Startdaten sind als Annahmen gekennzeichnet.']],
      ['In Arbeit', ['Die erste Prüfung umfasst 17 Helden und 718 Fertigkeitsvarianten; nicht alle sind bereits unterstützt.', 'Sind die Bedingungen nicht erfüllt, gelten die alten Regeln. Mechaniken ohne Belege bleiben offen.', 'Unabhängige PvP-Tests über ganze Kämpfe stehen noch aus; die Vorhersagegenauigkeit der Alpha ist nicht bestätigt.']],
      ['Plan', ['Regeln einzeln im A/B-Test mit demselben Modell und denselben Zufalls-Startwerten prüfen.', 'Ersten normalen Angriff, Start-LP, Schaden, Kampfdauer und Ausgang vergleichen.', 'Weitere Regeln einzeln prüfen; den Standard erst nach unabhängiger Bestätigung ändern.']]
    ],
    history: 'Die bisherige Auswertung unten gilt nur für V4.',
    issuesTitle: 'Bekannte Probleme',
    limits: {
      confirmedLabel: 'Bestätigte Grenzen',
      confirmed: [
        'Einige vorübergehende Schadensreduktionen wirken auf physischen und energetischen Schaden zugleich, was vom Spiel abweichen kann.',
        'Die Fünf-Sterne-/Originalbericht-Prüfung für Lucius’ zwei Teamvarianten ist noch in Abstimmung (WL496). Die bestehenden Schild- und Schadensreduktionsschätzungen bleiben erhalten und können bei widersprüchlichem Rang oder Quelle noch wirken; das belegt keine Zulässigkeit im Spiel.',
        'Ein Ausrüstungstausch ändert den Ausrüstungswert, berechnet endgültige Resistenzen und erhaltene Krit-Reduktion aber nicht neu.',
        'Die Simulation liefert keine bestätigten Zahlen für Überlebende oder nicht verfügbare Truppen.'
      ],
      openLabel: 'Offene Untersuchungen',
      open: [
        'In einigen Panzer-gegen-Luft-Simulationen kann eine Kimberly in der vorderen Reihe zu früh fallen. Die Ursache im Spiel ist unbestätigt.'
      ],
      deferredLabel: 'Je nach Saison zurückgestellt',
      deferred: [
        'Vorrang haben Basisfertigkeiten und bereits freigeschaltete Spezialwaffen der jeweiligen Saison.',
        'Ist die Spezialwaffe von Morrison, Fiona oder Stetmann auf einem Server noch nicht verfügbar, prüfen wir die Fertigkeiten dieser Waffe erst nach bestätigter Freischaltung auf diesem Server. Die Simulationsregeln bleiben unverändert.'
      ]
    }
  }
}

export function progressEngineHtml(language) {
  const locale = language === 'zh' || language === 'de' ? language : 'en'
  const c = copy[locale]
  const stage = index => {
    const key = stages[index]
    const [label, detail] = c.stages[index]
    const paragraphs = (Array.isArray(detail) ? detail : [detail]).map(text => "<p>" + esc(text) + "</p>").join('\n')
    return `<ul class="progress-stage-list" role="list"><li data-progress-stage="${key}"><h3 id="progress-stage-${key}">${esc(label)}</h3><div class="progress-stage-copy">${paragraphs}</div></li></ul>`
  }
  const limits = (key, label) => `<div data-progress-limits="${key}"><h4>${esc(label)}</h4><ul class="notes">${c.limits[key].map(t => `<li data-progress-limit="${key}">${esc(t)}</li>`).join('')}</ul></div>`
  const noteList = rows => `<ul class="notes">${rows.map(([label, note]) => `<li><strong>${esc(label)}</strong><p>${esc(note)}</p></li>`).join('')}</ul>`
  const heroChanges = Object.entries(releaseGroups).map(([group, entries]) => `<div class="progress-release-group" data-progress-release-group="${group}">
      <h4>${esc(c.groupTitles[group])}</h4>
      <ul class="notes">${entries.map(([key, name]) => {
        const detail = name === 'marshallCadence' ? c.marshallCadence(skillName(500855, locale), skillName(500815, locale)) :
          name === 'teslaRepeat' ? c.teslaRepeat(skillName(501615, locale)) : c[name]
        return `<li><p data-progress-${key}>${esc(detail)}</p></li>`
      }).join('')}</ul>
    </div>`).join('\n')
  return `<section class="card progress-release" id="progress-engine-versions" lang="${locale}" translate="no" aria-labelledby="progress-engine-versions-title">
    <h2 id="progress-engine-versions-title">${esc(c.title)}</h2>
    <p class="progress-version">${esc(c.version)}</p>
    <div class="progress-summary">${stage(0)}</div>
    <section class="known-issues" data-progress-known-issues aria-labelledby="progress-known-issues-title">
      <h3 id="progress-known-issues-title">${esc(c.issuesTitle)}</h3>
      ${limits('confirmed', c.limits.confirmedLabel)}
      ${limits('open', c.limits.openLabel)}
      ${limits('deferred', c.limits.deferredLabel)}
    </section>
    <section class="progress-block" aria-labelledby="progress-stage-done">
      ${stage(1)}
      <div class="progress-release-group" data-progress-skill-corrections>
        <h4>${esc(c.corrections.title)}</h4>
        ${noteList(c.corrections.rows)}
        <p data-progress-correction-scope>${esc(c.corrections.scope)}</p>
        <details data-progress-offline-diagnostic>
          <summary>${esc(c.corrections.diagnosticTitle)}</summary>
          <p>${esc(c.corrections.diagnostic)}</p>
        </details>
      </div>
      <div class="progress-release-group" data-progress-compatibility-corrections>
        <h4>${esc(c.compatibility.title)}</h4>
        ${noteList(c.compatibility.rows)}
      </div>
      <div class="progress-release-group" data-progress-current-rules>
        <h4>${esc(c.focus.title)}</h4>
        ${noteList(c.focus.rows)}
      </div>
      <div class="progress-estimate" data-progress-basic-star>
        <h4><strong>${esc(c.tableBasic[0])}</strong></h4>
        <p>${esc(c.tableBasic[1])}</p>
      </div>
      <details class="progress-hero-details">
        <summary>${esc(c.detailsTitle)}</summary>
        ${heroChanges}
      </details>
      <details class="progress-hero-details" data-progress-included>
        <summary>${esc(c.included.title)}</summary>
        <div class="progress-release-group">
          <h4>${esc(c.included.heroesTitle)}</h4>
          <p>${esc(c.included.scope)}</p>
          ${noteList(c.included.heroes)}
          <h4>${esc(c.included.interfaceTitle)}</h4>
          ${noteList(c.included.interfaceRows)}
        </div>
      </details>
    </section>
    <div class="progress-block progress-followup">
      <section aria-labelledby="progress-stage-developing">
        ${stage(2)}
        <div class="progress-release-group" data-progress-runtime-coverage>
          <h4>${esc(c.coverage.title)}</h4>
          <ul class="notes">${c.coverage.rows.map(([label, text]) => `<li><strong>${esc(label)}</strong><p>${esc(text)}</p></li>`).join('')}</ul>
          <p>${esc(c.coverage.scope)}</p>
          <h5 data-progress-source-inventory>${esc(c.focus.inventoryTitle)}</h5>
          <p>${esc(c.focus.inventory)}</p>
          <h5 data-progress-legal-carry-title>${esc(c.focus.eligibilityTitle)}</h5>
          <ul class="notes" data-progress-legal-carry>${c.focus.eligibilityItems.map(text => `<li>${esc(text)}</li>`).join('')}</ul>
          <p data-progress-legal-carry-scope>${esc(c.focus.eligibilityScope)}</p>
        </div>

      </section>
      <section aria-labelledby="progress-stage-plan">${stage(3)}</section>
    </div>
    <p class="progress-history">${esc(c.history)}</p>
  </section>`
}
