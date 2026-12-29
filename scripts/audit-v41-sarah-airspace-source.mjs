// WL-455: optional independent verification of the Sarah base Airspace Supremacy
// low-star source contract against the pinned 1.0.328 Lua tables. It reads only
// the five pinned tables (SHA-256 checked) and the module's declared constants;
// it opens no report, model fit, database or production resource.
//
// Usage: node scripts/audit-v41-sarah-airspace-source.mjs <LOCAL_LUA_DIR> [--json]
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sarahAirspaceLowStarSource as declared } from '../src/sim41-sarah-airspace-low-star.js'

const DICT = new URL('../tools/dict/', import.meta.url)
const LUA_READER_SHA = 'fc6052c05d89bf1bdf003783a9b145d31cd604266c7a56bfb64d65f36657a19d'
const need = (condition, reason) => { if (!condition) throw Error(reason) }
const sha = data => createHash('sha256').update(data).digest('hex')
need(sha(readFileSync(new URL('parse_skill_lua.py', DICT))) === LUA_READER_SHA, 'Lua table reader drift')

const rawCheckCode = "\nimport hashlib,json,os,sys\nsys.path.insert(0,sys.argv[2])\nfrom parse_skill_lua import load_table\nroot=sys.argv[1]\npins={'lw_hero':'aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05','lw_hero_skill':'8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5','lw_hero_skill_effect_pvp':'5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a','lw_buff':'9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8','lw_hero_unique_weapon':'edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc'}\ntables={}\nfor n,s in pins.items():\n p=os.path.join(root,n+'.lua');assert hashlib.sha256(open(p,'rb').read()).hexdigest()==s,n+' pin mismatch'\n tables[n]=load_table(p)\ndef field(n,i,f):\n t=tables[n];c=t['index'][f]; v=t['data'][i].get(c[1])\n return t.get('vExt',{}).get(v) if c.get(3) is True else v\nh='lw_hero';s='lw_hero_skill';p='lw_hero_skill_effect_pvp';b='lw_buff';w='lw_hero_unique_weapon'\nhero=50027\nassert field(h,hero,'type')==1 and field(h,hero,'army_type')==3\nassert field(h,hero,'skills')=={1:502700,2:502710,3:502720,4:502730}\nassert not field(h,hero,'unique_weapon_open')\nassert not [k for k,v in tables[w]['data'].items() if isinstance(v,dict) and v.get(tables[w]['index']['hero'][1])==hero]\nout=[]\nfor t in json.loads(sys.argv[3]):\n sid=t['skillId']\n assert field(s,sid,'group')==502710 and field(s,sid,'star')==t['star']\n assert field(s,sid,'maxLevel')==t['ml'] and field(s,sid,'need_rank')==str(t['nr'])\n assert field(s,sid,'damage_ratio')==t['dr']\n assert field(s,sid,'pre_cd')=='10000' and field(s,sid,'attack_interval')=='10000'\n assert field(s,sid,'buff')==str(t['buffId']) and field(s,sid,'effect_pvp')=={1:t['allyEffectId'],2:t['enemyEffectId']}\n assert field(s,sid,'is_normal_attack')=='0' and not field(s,sid,'triggerType')\n assert [field(p,t['allyEffectId'],x) for x in ('target_type','pvp_actionType','pvp_troop_condition','pvp_buff_ID')]==[{1:4},2,'3',str(t['buffId'])]\n assert [field(p,t['enemyEffectId'],x) for x in ('target_type','pvp_actionType','pvp_troop_condition','pvp_buff_ID','pvp_bullet')]==[{1:0},1,'0',None,t['enemyBulletId']]\n assert field(b,t['buffId'],'buff_time')=={1:10000,2:0}\n para=field(b,t['buffId'],'para').split(';');assert para[0]=='75151' and float(para[1])==t['buffBase'] and float(para[2])==0.001\n assert field(b,t['buffId'],'group')==502710\n out.append({'skillId':sid,'buffId':t['buffId'],'buffPara':field(b,t['buffId'],'para'),'buffTime':field(b,t['buffId'],'buff_time'),'enemyBullet':t['enemyBulletId']})\nprint(json.dumps({'snapshot':'1.0.328','exactSourcePinsVerified':len(pins),'heroSkills':field(h,hero,'skills'),'tiers':out},separators=(',',':'),sort_keys=True))\n"

const args = process.argv.slice(2)
need(args.length >= 1 && args.length <= 2 && (args.length === 1 || args[1] === '--json'),
  'Usage: node scripts/audit-v41-sarah-airspace-source.mjs LOCAL_LUA_DIR [--json]')
need(typeof args[0] === 'string' && args[0].trim() !== '', 'Explicit pinned Lua table directory required')

// The pinned tables must agree with the module's declared contract, tier by
// tier: ids, ranks, caps, declared dr, the dp0 base and the lw_buff.para base.
const tiers = declared.tiers.map(t => ({
  ...t
}))
const observed = JSON.parse(execFileSync('python3', ['-B', '-c', rawCheckCode, resolve(args[0]),
  fileURLToPath(DICT), JSON.stringify(tiers)], {
  encoding: 'utf8', maxBuffer: 128 * 1024,
  // Preserve the installed interpreter and local settings, not user Python imports.
  env: { ...process.env, PYTHONPATH: '', PYTHONNOUSERSITE: '1', PYTHONOPTIMIZE: '' }
}))
need(observed.snapshot === declared.sourceVersion, 'Source version mismatch')
need(observed.exactSourcePinsVerified === 5, 'Not every pinned table was verified')
need(observed.tiers.length === declared.tiers.length, 'Tier count mismatch')
for (const [k, tier] of observed.tiers.entries()) {
  const local = declared.tiers[k]
  need(tier.skillId === local.skillId && tier.buffId === local.buffId, 'Tier order mismatch')
  need(tier.enemyBullet === local.enemyBulletId, 'Enemy bullet mismatch for ' + tier.skillId)
  need(tier.buffTime[1] === declared.buffDurationMs && tier.buffTime[2] === 0, 'Buff duration mismatch')
  need(Number(tier.buffPara.split(';')[1]) === local.buffBase, 'lw_buff.para base mismatch for ' + tier.skillId)
  need(tier.buffPara.split(';')[0] === String(declared.buffStat), 'Buff stat mismatch')
}
const result = { schema: 'warlog-sarah-airspace-low-star-source-v1', source: declared, observed,
  policy: 'read-only verification of five pinned 1.0.328 tables against the declared module constants',
  limitations: ['not a battle-report verification', 'does not establish in-game damage, buff application or total skill damage'] }
process.stdout.write(JSON.stringify(result) + '\n')
