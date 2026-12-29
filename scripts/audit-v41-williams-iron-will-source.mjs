// WL-WILLIAMS-500713-500714: optional independent verification of the Williams
// base Iron Will three-/four-star source contract against the pinned 1.0.328
// Lua tables. It reads only the five pinned tables (SHA-256 checked) and the
// module's declared constants; it opens no report, model fit, database or
// production resource.
//
// Usage: node scripts/audit-v41-williams-iron-will-source.mjs <LOCAL_LUA_DIR> [--json]
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { williamsBaseIronWillLowStarSource as declared } from '../src/sim41-williams-base-iron-will-low-star.js'

const DICT = new URL('../tools/dict/', import.meta.url)
const LUA_READER_SHA = 'fc6052c05d89bf1bdf003783a9b145d31cd604266c7a56bfb64d65f36657a19d'
const need = (condition, reason) => { if (!condition) throw Error(reason) }
const sha = data => createHash('sha256').update(data).digest('hex')
need(sha(readFileSync(new URL('parse_skill_lua.py', DICT))) === LUA_READER_SHA, 'Lua table reader drift')

const rawCheckCode = "\nimport hashlib,json,os,sys\nsys.path.insert(0,sys.argv[2])\nfrom parse_skill_lua import load_table\nroot=sys.argv[1]\npins={'lw_hero':'aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05','lw_hero_skill':'8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5','lw_hero_skill_effect_pvp':'5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a','lw_buff':'9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8','lw_hero_unique_weapon':'edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc'}\ntables={}\nfor n,s in pins.items():\n p=os.path.join(root,n+'.lua');assert hashlib.sha256(open(p,'rb').read()).hexdigest()==s,n+' pin mismatch'\n tables[n]=load_table(p)\ndef field(n,i,f):\n t=tables[n];c=t['index'][f]; v=t['data'][i].get(c[1])\n return t.get('vExt',{}).get(v) if c.get(3) is True else v\nh='lw_hero';s='lw_hero_skill';p='lw_hero_skill_effect_pvp';b='lw_buff';w='lw_hero_unique_weapon'\nhero=50007\nassert field(h,hero,'type')==1 and field(h,hero,'army_type')==1\nassert field(h,hero,'skills')=={1:500700,2:500710,3:500720,4:500730}\ndef change(lv):\n c=field(w,50007000+lv,'skill_change')\n return c if isinstance(c,dict) else {}\nfor lv in range(1,31):\n lst=str(field(w,50007000+lv,'skillist') or '').split(';')\n if lv<=9: assert '500710' in lst,lv\n else: assert '500710' not in lst and ('500750' in lst or '500770' in lst),lv\nassert change(10)=={500710:500750}\nassert change(30)=={500750:500770}\nout=[]\nfor t in json.loads(sys.argv[3]):\n sid=t['skillId']\n assert field(s,sid,'group')==500710 and field(s,sid,'star')==t['star']\n assert field(s,sid,'maxLevel')==t['ml'] and field(s,sid,'need_rank')==str(t['nr'])\n assert field(s,sid,'damage_ratio')==t['dr']\n assert field(s,sid,'pre_cd')=='10000' and field(s,sid,'attack_interval')=='10000'\n assert field(s,sid,'actionType')==2 and field(s,sid,'target_type')=='4'\n assert field(s,sid,'buff')==str(t['buffId']) and field(s,sid,'effect_pvp')=={1:t['allyEffectId']}\n assert field(s,sid,'is_normal_attack')=='0' and not field(s,sid,'triggerType')\n assert field(s,sid,'pos_condition')=='0' and field(s,sid,'pos_num') is None\n assert [field(p,t['allyEffectId'],x) for x in ('target_type','pvp_actionType','pvp_troop_condition','pvp_buff_ID','pvp_cast_count','pvp_pos_condition','pvp_pos_num','pvp_bullet')]==[{1:4},2,'0',str(t['buffId']),1,'0',None,0]\n assert field(b,t['buffId'],'buff_time')=={1:t['dur']*1000,2:0}\n para=field(b,t['buffId'],'para').split(';')\n assert para[0]=='75251' and abs(float(para[1])-t['dp0'])<1e-12 and abs(float(para[2])-t['dp0Step'])<1e-12\n assert field(b,t['buffId'],'group')==500710 and field(b,t['buffId'],'type')==1 and field(b,t['buffId'],'sub_type')==1\n out.append({'skillId':sid,'buffId':t['buffId'],'buffPara':field(b,t['buffId'],'para'),'buffTime':field(b,t['buffId'],'buff_time')})\nprint(json.dumps({'snapshot':'1.0.328','exactSourcePinsVerified':len(pins),'heroSkills':field(h,hero,'skills'),'ew10Change':change(10),'ew30Change':change(30),'tiers':out},separators=(',',':'),sort_keys=True))\n"

const args = process.argv.slice(2)
need(args.length >= 1 && args.length <= 2 && (args.length === 1 || args[1] === '--json'),
  'Usage: node scripts/audit-v41-williams-iron-will-source.mjs LOCAL_LUA_DIR [--json]')
need(typeof args[0] === 'string' && args[0].trim() !== '', 'Explicit pinned Lua table directory required')

// The pinned tables must agree with the module's declared contract, tier by
// tier: ids, ranks, caps, the declared dr, the para intercept/growth and the
// buff duration, plus the exclusive-weapon replacement stages.
const observed = JSON.parse(execFileSync('python3', ['-B', '-c', rawCheckCode, resolve(args[0]),
  fileURLToPath(DICT), JSON.stringify(declared.tiers)], {
  encoding: 'utf8', maxBuffer: 128 * 1024,
  // Preserve the installed interpreter and local settings, not user Python imports.
  env: { ...process.env, PYTHONPATH: '', PYTHONNOUSERSITE: '1', PYTHONOPTIMIZE: '' }
}))
need(observed.snapshot === declared.sourceVersion, 'Source version mismatch')
need(observed.exactSourcePinsVerified === 5, 'Not every pinned table was verified')
need(observed.tiers.length === declared.tiers.length, 'Tier count mismatch')
need(observed.ew10Change[500710] === declared.replacedGroups[0], 'EW10 replacement mismatch')
need(observed.ew30Change[declared.replacedGroups[0]] === declared.replacedGroups[1], 'EW30 replacement mismatch')
for (const [k, tier] of observed.tiers.entries()) {
  const local = declared.tiers[k]
  need(tier.skillId === local.skillId && tier.buffId === local.buffId, 'Tier order mismatch')
  need(tier.buffTime[1] === declared.buffDurationMs && tier.buffTime[2] === 0, 'Buff duration mismatch')
  const [stat, base, growth] = tier.buffPara.split(';')
  need(stat === String(declared.buffStat), 'Buff stat mismatch')
  need(Number(base) === local.dp0, 'lw_buff.para intercept mismatch for ' + tier.skillId)
  need(Number(growth) * 10000 === declared.growthBps, 'lw_buff.para growth mismatch for ' + tier.skillId)
  need(local.baseBps === Math.round(local.dp0 * 10000), 'Declared baseBps mismatch for ' + tier.skillId)
  need(local.dur * 1000 === declared.buffDurationMs, 'Declared duration mismatch for ' + tier.skillId)
}
const result = { schema: 'warlog-williams-base-iron-will-low-star-source-v1', source: declared, observed,
  policy: 'read-only verification of five pinned 1.0.328 tables against the declared module constants',
  limitations: ['not a battle-report verification', 'does not establish in-game buff application, recipients or amounts'] }
process.stdout.write(JSON.stringify(result) + '\n')
