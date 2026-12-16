import { describe, it, expect } from 'vitest'
import { init, playerCard, playerOptions, simPlayerPicker } from '../src/player-card.js'
import { portraits } from '../src/dict/portraits.js'

const hero=(id,name)=>({id,name,level:50,star:5,hp:1000,weapon:20,wp:100,skills:[],gear:[]})
const player={
 reportId:'1447880387786606626',side:0,name:'Test',server:123,power:3200000,tech:1000,science:[],
 chips:[],components:[],soldiers:1000000,chip:10,drone:180,decor:0,form:0,
 heroes:[hero(1,'A'),hero(2,'B'),hero(3,'C'),hero(4,'D'),hero(5,'E')],
 gorilla:{id:1000000,name:'Mooncake',hp:12449978,power:6529838,rankLv:43,skills:[{skillId:800014,skillLv:25,slot:3}],train:{bond:{level:40,grade:10,tier:4},jointAttack:250,defenseSupport:250,survivalTraining:219}}
}

describe('the player card', () => {
  it('is the same card on every page, and only the extras differ', () => {
    const sim = playerCard({state:init(player),index:0,mode:'sim'})
    const analysis = playerCard({state:init(player),index:0,mode:'analysis'})
    const squad = playerCard({state:init(player),index:0,mode:'squad'})
    // The simulator lets the line-up be changed; the other pages only show it.
    expect(sim).toContain('choose(0,0)')
    expect(sim).toContain('removePlayer(0)')
    expect(sim).not.toContain('playerSelect')
    expect(analysis).not.toContain('searchPlayer(0,this.value)')
    expect(analysis).toContain('进攻方')
    expect(squad).toContain('阵容')
    // The squad page adds the data behind the tiles.
    expect(squad).toContain('英雄数据')
    expect(sim).not.toContain('英雄数据')
  })

  it('hides the CDN link on both simulator cards only', () => {
    const link = 'CDN 下载直链'
    for (const index of [0, 1]) {
      expect(playerCard({state:init(player),index,mode:'sim'})).not.toContain(link)
      for (const mode of ['analysis', 'squad']) {
        expect(playerCard({state:init(player),index,mode})).toContain(link)
      }
    }
  })

  it('carries the Overlord inside the Gorilla section', () => {
    const html = playerCard({state:init(player),index:0,mode:'sim'})
    expect(html).toContain('<summary>Gorilla · 无人机与辅助单位</summary>')
    expect(html).toContain('Reliable Partner')
    expect(html).toContain('Joint Attack')
    expect(html).toContain('Lv.219')
    // The badge is part of the Gorilla block, not a block of its own.
    expect(html).not.toContain('class=overlord')
  })

  it('draws the Gorilla with the portrait of its rank', () => {
    const html = playerCard({state:init(player),index:0,mode:'sim'})
    expect(html).toContain(portraits.zxl_zhuzai_touxiang_03)
  })

  it('says so when a saved player has no Overlord data', () => {
    const stale = { ...player, gorilla: { ...player.gorilla, train: undefined } }
    const html = playerCard({state:init(stale),index:0,mode:'squad'})
    expect(html).toContain('没有主宰训练数据')
    expect(html).not.toContain('Reliable Partner')
  })

  it('starts both simulator sides empty and gives their dock controls unique IDs', () => {
    expect(init()).toMatchObject({ player: null, h: [], query: '' })
    const a=simPlayerPicker(0),b=simPlayerPicker(1)
    expect(a).toContain('id="playerSearch0"')
    expect(a).toContain('id="playerSelect0"')
    expect(b).toContain('id="playerSearch1"')
    expect(b).toContain('id="playerSelect1"')
    expect(a).not.toContain('id="playerSelect1"')
  })

  it('lists the saved players and filters them by the search', () => {
    const rows = [player, { ...player, name: 'Other' }]
    const options = playerOptions(rows, p => p.key || p.name, player.name, '')
    expect(options).toContain('Test')
    expect(options).toContain('Other')
    const filtered=playerOptions(rows, p => p.key || p.name, '', 'Other', '选择玩家')
    expect(filtered).toMatch(/^<option value="">选择玩家<\/option>/)
    expect(filtered).toContain('value="Other"')
    expect(filtered).not.toContain('value="Test"')
    expect(filtered).not.toContain(' selected')
  })
})