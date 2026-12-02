import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Plant } from '../types'
import { describeMonths, isLastChance, monthRuns, nextNewTasks, tasksForMonth } from './calendar'
import { estimateCount, findFreeSpot, fitInGarden } from './garden'
import { matchesSearch, normalizePlant, parseCatalog, plantEmoji, safeUrl, slugify } from './plants'
import { backupText, defaultYear, makeBackup, newPlan, nextPlanName, parseBackup, planLabel, sanitizeUserData } from './userData'

// Liten testkatalog med påhittade butiker, så att testerna inte beror på vad scrapern hittar.
const catalog = parseCatalog(JSON.parse(readFileSync('src/lib/testdata/plants.json', 'utf8')))
const byId = (id: string) => catalog.plants.find((p) => p.id === id)!

describe('testdatan', () => {
  it('har sex giltiga växter, alla med butik', () => {
    expect(catalog.plants).toHaveLength(6)
    for (const p of catalog.plants) expect(p.retailer && p.url).toBeTruthy()
    for (const p of catalog.plants) expect(Object.keys(p.calendar).length).toBeGreaterThan(0)
  })
})

describe('växtkatalogen från scrapern', () => {
  const raw = JSON.parse(readFileSync('public/data/plants.json', 'utf8'))
  const riktig = parseCatalog(raw)

  it('alla växter klarar valideringen och har unika id', () => {
    expect(riktig.plants.length).toBe(raw.plants.length)
    expect(riktig.plants.length).toBeGreaterThan(1000)
  })

  it('har butik, länk och bara kända fält', () => {
    const kanda = new Set([
      'id',
      'name',
      'variety',
      'latinName',
      'category',
      'productType',
      'retailer',
      'productName',
      'url',
      'imageUrl',
      'sun',
      'calendar',
      'spacingCm',
      'rowSpacingCm',
      'heightCm',
      'sowingDepthCm',
      'germinationDays',
      'daysToHarvest',
    ])
    for (const p of raw.plants) {
      for (const k of Object.keys(p)) expect(kanda.has(k), `${p.id}: ${k}`).toBe(true)
    }
    for (const p of riktig.plants) expect(p.retailer && p.url && p.productType, p.id).toBeTruthy()
  })
})

describe('kalender', () => {
  it('delar upp månader i perioder', () => {
    expect(monthRuns([7, 3, 4])).toEqual([
      { start: 3, end: 4 },
      { start: 7, end: 7 },
    ])
  })

  it('vet när det är sista chansen, även över nyår', () => {
    expect(isLastChance([4, 5, 6], 6)).toBe(true)
    expect(isLastChance([4, 5, 6], 5)).toBe(false)
    expect(isLastChance([11, 12, 1], 12)).toBe(false)
    expect(isLastChance([11, 12, 1], 1)).toBe(true)
    expect(isLastChance([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 12)).toBe(false)
  })

  const TOMAT = 'exempelbutiken-tomat-gardeners-delight'
  const all = new Set(catalog.plants.map((p) => p.id))

  it('hittar månadens uppgifter', () => {
    const tasks = tasksForMonth(catalog.plants, 6, all)
    const morot = tasks.find((t) => t.plant.id === 'testfroer-morot-nantes-2-krav' && t.activity === 'sowOutdoors')
    expect(morot?.lastChance).toBe(true)
    expect(tasks.some((t) => t.plant.id === 'exempelbutiken-tomat-gardeners-delight' && t.activity === 'plantOut')).toBe(true)
  })

  it('visar bara skörd för det vi har sått', () => {
    expect(tasksForMonth([byId(TOMAT)], 7, new Set())).toEqual([])
    const sown = tasksForMonth([byId(TOMAT)], 7, new Set([TOMAT]))
    expect(sown.map((t) => t.activity)).toEqual(['harvest'])
  })

  it('bockar av sådden men visar den fortfarande', () => {
    const [t] = tasksForMonth([byId(TOMAT)], 3, new Set([TOMAT]))
    expect(t).toMatchObject({ activity: 'sowIndoors', isStart: true, done: true })
  })

  it('räknar plantering som start för lök och knölar', () => {
    const [t] = tasksForMonth([byId('exempelbutiken-sattlok-sturon')], 4, new Set())
    expect(t).toMatchObject({ activity: 'plantOut', isStart: true, done: false })
  })

  it('hoppar till nästa månad där något nytt händer', () => {
    const plants = [byId(TOMAT), byId('testfroer-krasse')]
    const next = nextNewTasks(plants, 12, new Set(['testfroer-krasse']))
    expect(next?.month).toBe(3)
    expect(next?.tasks.map((t) => t.plant.id)).toEqual([TOMAT])
    // När tomaten är sådd är nästa sak att plantera ut den.
    const after = nextNewTasks([byId(TOMAT)], 4, new Set([TOMAT]))
    expect(after?.month).toBe(5)
    expect(after?.tasks.map((t) => t.activity)).toEqual(['plantOut'])
  })

  it('visar det man har sått tidigt kvar under härnäst, avbockat', () => {
    const MOROT = 'testfroer-morot-nantes-2-krav'
    const next = nextNewTasks([byId(MOROT)], 3, new Set([MOROT]))
    expect(next?.month).toBe(4)
    expect(next?.tasks[0]).toMatchObject({ activity: 'sowOutdoors', done: true })
  })

  it('beskriver månader i klartext', () => {
    expect(describeMonths([3, 4, 7])).toBe('mars–april, juli')
    expect(describeMonths([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])).toBe('hela året')
  })
})

describe('växtdata utifrån', () => {
  it('slänger växter utan id eller namn och städar månader', () => {
    expect(normalizePlant({ name: 'X' })).toBeNull()
    const p = normalizePlant({ id: 'a', name: 'A', category: 'okänd', calendar: { harvest: [9, 9, 13, 0, 8] } })!
    expect(p.category).toBe('övrigt')
    expect(p.calendar.harvest).toEqual([8, 9])
  })

  it('godtar bara http(s)-länkar', () => {
    expect(safeUrl('javascript:alert(1)')).toBeUndefined()
    expect(safeUrl('https://example.com/a')).toBe('https://example.com/a')
    const p = normalizePlant({ id: 'a', name: 'A', url: 'javascript:x', imageUrl: 'data:image/png;base64,x' })!
    expect(p.url).toBeUndefined()
    expect(p.imageUrl).toBeUndefined()
  })

  it('söker på flera ord över namn, sort, latin och butik', () => {
    expect(matchesSearch(byId('exempelbutiken-tomat-gardeners-delight'), 'tomat exempelbutiken')).toBe(true)
    expect(matchesSearch(byId('exempelbutiken-tomat-gardeners-delight'), 'tomat testfröer')).toBe(false)
    expect(matchesSearch(byId('testfroer-morot-nantes-2-krav'), 'krav')).toBe(true)
    expect(matchesSearch(byId('exempelbutiken-tomat-gardeners-delight'), 'GARDENER')).toBe(true)
    expect(matchesSearch(byId('exempelbutiken-tomat-gardeners-delight'), 'solanum')).toBe(true)
    expect(matchesSearch(byId('exempelbutiken-tomat-gardeners-delight'), 'morot')).toBe(false)
  })

  it('väljer rätt emoji', () => {
    expect(plantEmoji({ name: 'Vitlök', category: 'grönsak' })).toBe('🧄')
    expect(plantEmoji({ name: 'Rosenskära', category: 'blomma' })).toBe('🌸')
  })

  it('gör id av namn', () => {
    expect(slugify("Sockerärt 'Norli'")).toBe('sockerart-norli')
  })
})

describe('trädgård', () => {
  it('håller bäddar innanför trädgården och på jämna 10 cm', () => {
    expect(fitInGarden({ x: 795, y: -20, w: 123, h: 80 }, { w: 800, h: 500 })).toEqual({ x: 680, y: 0, w: 120, h: 80 })
  })

  it('hittar en ledig plats bredvid befintliga bäddar', () => {
    const spot = findFreeSpot([{ x: 0, y: 0, w: 120, h: 80 }], { w: 800, h: 500 }, 120, 80)
    expect(spot.y).toBe(0)
    expect(spot.x).toBeGreaterThanOrEqual(160)
  })

  it('uppskattar antal plantor', () => {
    expect(estimateCount({ w: 120, h: 80 }, byId('exempelbutiken-tomat-gardeners-delight'), 1)).toBe(2)
    expect(estimateCount({ w: 120, h: 80 }, byId('testfroer-krasse'), 1)).toBeNull()
  })
})

describe('planer och säkerhetskopior', () => {
  it('planerar nästa år från oktober', () => {
    expect(defaultYear(new Date(2026, 11, 2))).toBe(2027)
    expect(defaultYear(new Date(2026, 3, 2))).toBe(2026)
  })

  it('namnger varianter och visar år', () => {
    const a = newPlan(2027, 'Plan A')
    expect(nextPlanName([a], 2027)).toBe('Plan B')
    expect(planLabel(a, [a])).toBe('2027')
    const b = newPlan(2027, 'Plan B', a)
    expect(planLabel(b, [a, b])).toBe('2027, Plan B')
  })

  it('kopierar en plan utan att dela bäddar med originalet', () => {
    const a = newPlan(2027, 'Plan A')
    a.beds.push({ id: 'b1', name: 'Bädd 1', x: 0, y: 0, w: 120, h: 80, plantIds: ['krasse'] })
    const b = newPlan(2028, 'Plan A', a)
    b.beds[0].plantIds.push('testfroer-morot-nantes-2-krav')
    expect(a.beds[0].plantIds).toEqual(['krasse'])
    expect(b.beds[0].id).not.toBe('b1')
  })

  it('läser tillbaka en exporterad säkerhetskopia', () => {
    const plan = newPlan(2027, 'Plan A')
    const data = {
      plans: [plan],
      activePlanId: plan.id,
      customPlants: [] as Plant[],
      pantry: ['krasse'],
      sowings: [{ id: 's1', plantId: 'krasse', date: '2026-12-02', season: 2027 }],
    }
    expect(parseBackup(JSON.stringify(makeBackup(data)))).toEqual(data)
  })

  it('läser inklistrad text, även med radbrytningar och text runt omkring', () => {
    const plan = newPlan(2027, 'Plan A')
    const data = { plans: [plan], activePlanId: plan.id, customPlants: [] as Plant[], pantry: ['krasse'], sowings: [] }
    const text = backupText(data)
    expect(text).not.toContain('\n')
    expect(parseBackup(text)).toEqual(data)
    // Ett mejl kan bryta den långa raden, och man kan råka få med lite text runt omkring.
    const bruten = text.replace(/(.{60})/g, '$1\r\n')
    expect(parseBackup(`Knopp 2 dec:\n${bruten}\n\nHälsningar`)).toEqual(data)
  })

  it('ger begripliga fel för fel fil', () => {
    expect(() => parseBackup('inte json')).toThrow(/går inte att läsa/)
    expect(() => parseBackup('{"hej":1}')).toThrow(/säkerhetskopia/)
    expect(() => sanitizeUserData({ plans: [] })).toThrow(/inga planer/)
  })

  it('flyttar gamla "årets växter" till förrådet', () => {
    const data = sanitizeUserData({
      plans: [{ id: 'p', year: 2027, plantIds: ['tomat'], beds: [{ x: 0, y: 0, w: 100, h: 100, plantIds: ['krasse'] }] }],
    })
    expect(data.pantry).toEqual(['tomat', 'krasse'])
    expect(data.sowings).toEqual([])
    expect(data.activePlanId).toBe('p')
  })

  it('slänger sådder med trasigt datum', () => {
    const data = sanitizeUserData({
      plans: [{ id: 'p', year: 2027 }],
      pantry: [],
      sowings: [
        { plantId: 'a', date: '2027-03-12' },
        { plantId: 'b', date: 'igår' },
        { plantId: 'c', date: '2027-13-01' },
      ],
    })
    expect(data.sowings.map((s) => [s.plantId, s.season])).toEqual([['a', 2027]])
  })
})
