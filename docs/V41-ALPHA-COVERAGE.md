# V4.1 Alpha 17 位覆盖清单（内部）

**发布版本基线：`138635306fe1a26dbaa324809390373aa2682ad8`，另计 Marshall `500855` 冷却和 Lucius 团队护盾期限。 ** 这是发布代码中可用的预测规则，不是每场都生效、更不是英雄或实战验证完成。V4 仍默认，两版共用 Fit。整战独立验证另计。

| 口径 | 基线数量 |
|---|---:|
| 审核范围 | 17 位金色配置，718 个 compact 变体（含被动、星级、专武） |
| 有至少一条专门修正 | 10 位，16 个改动组、17 条验收条目 |
| 有新增表推普攻 | 6 位，7 个技能组、33 个变体；4 位亦有专门修正 |
| 有任一种 Alpha 新规则 | **12/17**：10 位有专门修正，另 2 位只有表推普攻 |
| 仅继承 V4 行为 | **5/17**，既无专门修正，也无这 33 个普攻估算 |

## 已上线的专门修正

一行按独立的可验收机制或精确分支计数。Scarlett 的两条非自身限制使用同一个 guard，所以合为一个改动组，但保留两条检查。Lucius 的两套专武携带使用同一寿命规则，不按技能或两个标记乘算。

| 英雄 ID | 英雄 | 验收条目 | 上线的范围与边界 |
|---:|---|---|---|
| 50007 | Williams | `williams-front` | `500755/5007100→500710`：仅保留抽到的前排普通英雄（槽 1/2），不补抽；不改基础或专武 30 的其他分支。 |
| 50008 | Marshall | `marshall-rapid-start` | `500825/5008250→500825` 的 264 ms 开场增益：原始普通 PvP 阵容吻合时才改给唯一开场最高攻击。换装、换位、并列、缺原记录或已存在活动增益时保留原选取；未实现重置。 |
| 50008 | Marshall | `marshall-observed-tactic-clock` | 仅 `500855/5008550`：原普通 PvP 阵容吻合、开局 `75750` 明确为 +41.2% 或 +42%，且无模拟动态冷却写入时，首发和后续间隔分别为 8498 或 8450 ms。`500815`、目标和效果不变。 |
| 50009 | Kimberly | `kimberly-ew30-inert-timer` | 原始普通 PvP 证明专武 30、确切 `500945` 和 Lv.1 `500960` 时，去掉 `5009600` 对应的空周期计时器。不补真正触发、自身效果或弹幕。此项是排程保护，不代表伤害已改。 |
| 50013 | McGregor | `mcgregor-first-normal` | 专武 1–29 的 `501345` 首次普攻 1000→1350 ms，后续 1350 不变。需要已提供且无 `75650` 的效果列表；符合保存阵容路径时明示开场假设，已提供但不匹配的原战报不算证据。内置演示不另计。 |
| 50013 | McGregor | `mcgregor-ew30-self-window` | 专武 30、Lv.1 `501362/5013620→501334` 自身减伤改为 8000 ms，仅改已有标记期限；施放时机、嘲讽、反击不变。 |
| 50014 | Fiona | `fiona-tactic-repeat` | 基础 `501415/5014150`、明确开场 +10% `75750`：后续间隔 10000→9090 ms；首次 9090 ms 不重算，也不推及武器驱散。 |
| 50017 | DVA | `dva-first-normal` | 确切 `501755` 首次普攻 675→1650 ms，后续 1350 不变。需要已提供且无 `75650` 的开场效果列表；保存阵容无完整性证明时明示假设。不改战技命中或攻击速度。 |
| 50021 | Lucius | `lucius-team-window` | 专武 10–29 `502155/5021550`、专武 30 `502165/5021650` 的 `502115/502119` 团队减伤改为 8000 ms；不改盾、目标、数值或另一个 3 秒裂盾急攻。 |
| 50021 | Lucius | `lucius-team-shield-window` | 专武 10–29 的 `5021550→502120` 或专武 30 的 `5021650→502122`：只把已有团队护盾期限改为 8000 ms。盾量、目标、团队减伤及独立援护不改。 |
| 50022 | Adam | `adam-ew-missile-front` | 已有专武 `502255/5022550→502225` 额外减伤：仅保留抽到的前排普通导弹英雄，不补抽。不同于下条全队防御；实际反击未纳入。 |
| 50022 | Adam | `adam-team-defense-window` | `502255/5022550→502272` 全队防御已有增益期限按核对过的技能等级（26/33/36/37/40）为 8.56–9.40 秒；不改增益额、目标、尖刺护甲或实际反击。 |
| 50026 | Scarlett | `scarlett-nonself-625` | `502625/5026250→502625`：舍弃抽中自身的增益。不改原权重、不补抽，也未重建邻位优先。 |
| 50026 | Scarlett | `scarlett-nonself-635` | `502615/5026150→502635`：同一非自身限制，确切相邻分支不同。独立自身 `502615` 减伤不动。 |
| 50026 | Scarlett | `scarlett-shield-window` | `502615/5026150→502600` 已有护盾改成 9000 ms。护盾额、目标、两个减伤标记和其他盾不动。 |
| 50027 | Sarah | `sarah-aircraft-only` | `502715/5027150→502715`：只保留抽到的普通空军友军，不补抽；不修改 `5027151` 敌伤分支。 |
| 50027 | Sarah | `sarah-aircraft-window` | 同一已应用的空军友军增益窗口改为 10000 ms，不改模拟已有的施放时机、数值或发放条件。 |

## 33 个表推普攻（估算，不计专门修正）

一行是一个技能组。只在同英雄同组的实测模板、当前携带、武器归属和周期等条件匹配时估算，不能替代旧战报未覆盖的 33 个精确变体。

| 英雄 ID | 英雄 | 技能组 | 新排程技能（含首尾） | 模板 | 本英雄的覆盖分类 |
|---:|---|---:|---|---:|---|
| 50010 | Stetmann | 501000 | 501000–501004 | 501005 | 仅表推；5 |
| 50013 | McGregor | 501300 | 501300–501303 | 501304 | 专门修正 + 表推；4 |
| 50020 | Morrison | 502000 | 502000–502004 | 502005 | 仅表推；5 |
| 50021 | Lucius | 502100 | 502100–502103 | 502104 | 专门修正 + 表推；4 |
| 50022 | Adam | 502200 | 502200–502204 | 502205 | 专门修正 + 表推；5 |
| 50022 | Adam | 502240 | 502240–502244 | 502245 | 专武 1–30，同组表推；5 |
| 50027 | Sarah | 502700 | 502700–502704 | 502705 | 专门修正 + 表推；5 |

## 仅继承 V4 的五位

| 英雄 ID | 英雄 |
|---:|---|
| 50006 | Murphy |
| 50015 | Swift |
| 50016 | Tesla |
| 50018 | Schuyler |
| 50019 | Carlie |

“继承”不是说这些英雄不能运行。已有 V4 排程仍可用，待研究、离线 helper、可回放的已知事件和实际预测能力不能互相代替。Mason 50023、Violet 50025、Venom 50028 不在这 17 位；同名紫色配置和隐藏候选亦不在内。

## 本版差额与维护

相较 `4fbbf3a`，本版只新增一条 Adam 的全队防御寿命，专门修正的英雄还是同 10 位，整体仍是 12/17。证据见 [Adam 窄验证](V41-ADAM-TEAM-DEFENSE-WINDOW.md)。

下一次更新先固定部署 commit，再核对 `src/sim41.js`（阵容编译）和 `src/sim41-core.js`（运行时）可到达的规则；只存在于文件、测试或笔记的代码不记为上线。每条保留精确技能、判据和未改变的分支。三类英雄可通过下列 repo 根目录检查复算；不读取战报。更大的研究范围参见 [Alpha 说明](V41-ALPHA.md)。

```bash
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { heroSkills } from './src/dict/heroskills.js'
import { v41BasicStarCandidates } from './src/sim41-basic-star-rules.js'
const doc=readFileSync('docs/V41-ALPHA-COVERAGE.md','utf8')
const rows=heading=>doc.split('## '+heading)[1].split('\n## ')[0].split('\n')
  .filter(s=>/^\| \d{5} \|/.test(s)).map(s=>s.split('|').slice(1,-1).map(x=>x.trim()))
const special=rows('已上线的专门修正'), table=rows('33 个表推普攻'), inherited=rows('仅继承 V4')
assert.ok(special.every(r=>r.length===4)&&table.every(r=>r.length===6)&&inherited.every(r=>r.length===2))
const exact=table.flatMap(([hero,,group,range,peer])=>{
  const [lo,hi]=range.split('–').map(Number)
  return Array.from({length:hi-lo+1},(_,i)=>[+hero,+group,lo+i,+peer].join(':'))
}).sort()
assert.deepEqual(exact,v41BasicStarCandidates().map(x=>[x.heroId,x.groupId,x.skillId,x.donorSkillId].join(':')).sort())
const expected=[50006,50007,50008,50009,50010,50013,50014,50015,50016,50017,50018,50019,50020,50021,50022,50026,50027]
const newer=new Set([...special,...table].map(([hero])=>+hero))
const old=inherited.map(([hero])=>+hero)
assert.deepEqual([...newer,...old].sort((a,b)=>a-b),expected)
const groups=new Set(special.map(([, ,key])=>key.replace(/^\x60scarlett-nonself-\d+\x60$/,'scarlett-nonself')))
assert.deepEqual([groups.size,special.length,new Set(special.map(([hero])=>hero)).size,table.length,exact.length,newer.size,old.length,
  expected.reduce((sum,id)=>sum+heroSkills[id].skills.length,0)],[14,15,10,7,33,12,5,718])
JS
```
