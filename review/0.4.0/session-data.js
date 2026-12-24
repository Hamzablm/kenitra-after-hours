// One explicit test number per person, assigned by the facilitator in the
// order people participate. Do not persist a device identifier or a timestamp.
export const version = '0.4.0'
export const groups = {
  player: ['familiar', 'first', 'device', 'area'],
  recognise: ['guess', 'detail', 'station'],
  handling: ['another'],
  navigation: ['arrived', 'wrong', 'turns', 'journey'],
  return: ['regroup', 'completed', 'reopened'],
  feedback: ['issue', 'notesText'],
}
export const fields = Object.values(groups).flat()
export const textFields = ['guess', 'detail', 'turns', 'notesText']
export const maxLetters = 600
export const maxBytes = 32000
const answer = ['yes', 'no']
const assisted = ['yes', 'help', 'no']
export const choices = {
  familiar: answer,
  first: answer,
  device: ['laptop', 'gaming', 'mac', 'other'],
  area: ['centre', 'river', 'coast', 'neighbourhood', 'several'],
  station: answer,
  another: answer,
  arrived: assisted,
  journey: assisted,
  regroup: assisted,
  completed: answer,
  reopened: answer,
  issue: ['none', 'progress', 'loss', 'blocked', 'speed', 'mapError', 'controls', 'other'],
}

const isObject = object => object && typeof object === 'object' && !Array.isArray(object)
const exact = (object, keys) => isObject(object) && Object.keys(object).length === keys.length &&
  keys.every(key => Object.hasOwn(object, key))

export function parseSheet(input) {
  const json = JSON.parse(input)
  if (!exact(json, ['version', 'order', 'responses']) || json.version !== version ||
      !Number.isInteger(json.order) || json.order < 1 || json.order > 9999 ||
      !exact(json.responses, fields)) throw Error('schema')
  const responses = {}
  for (const key of fields) {
    const value = json.responses[key]
    if (typeof value !== 'string') throw Error('string')
    if (textFields.includes(key)) {
      if (value.length > maxLetters) throw Error('size')
      responses[key] = value.trim()
    } else if (key === 'wrong') {
      if (value !== '' && !/^(0|[1-9]\d{0,2})$/.test(value)) throw Error('integer')
      responses[key] = value
    } else {
      if (value !== '' && !choices[key].includes(value)) throw Error('option')
      responses[key] = value
    }
  }
  if (!fields.some(key => responses[key] !== '')) throw Error('incomplete')
  return { version, order: json.order, responses }
}

// Select just one revision of each run. Exact duplicates count once. If two
// versions disagree, exclude both until the organiser chooses the right file.
export function collect(inputs) {
  const unique = new Map()
  const conflict = new Set()
  let invalid = 0, duplicate = 0
  for (const input of inputs) {
    try {
      const sheet = parseSheet(input)
      const earlier = unique.get(sheet.order)
      if (!earlier) unique.set(sheet.order, sheet)
      else if (JSON.stringify(sheet) === JSON.stringify(earlier)) duplicate++
      else conflict.add(sheet.order)
    } catch {
      invalid++
    }
  }
  for (const key of conflict) unique.delete(key)
  const accepted = [...unique.values()].sort((a, b) => a.order - b.order)
  return { accepted, invalid, duplicate, conflict: [...conflict].sort((a, b) => a - b) }
}

function ratio(sessions, question, predicate = () => true, limit = Infinity) {
  const group = sessions.filter(r => r[question] && predicate(r)).slice(0, limit)
  return { yes: group.filter(r => r[question] === 'yes').length, answered: group.length }
}

// Omit all text, test numbers and combinations of answers in summary files.
// A skipped question is distinct from a negative answer. Recording only the
// initial recognition exercise does not count as having played the game.
export function summarize(accepted) {
  const all = accepted.map(sheet => sheet.responses)
  const local = all.filter(r => r.familiar === 'yes')
  const played = row => ['another', 'arrived', 'journey', 'regroup', 'completed', 'reopened']
    .some(key => row[key] !== '') || (row.issue && row.issue !== 'none')
  const returning = row => row.first === 'yes' && row.completed === 'yes'
  const distribution = key => Object.fromEntries(choices[key].map(value => [
    value, sessions.filter(row => row[key] === value).length,
  ]))
  const sessions = local.filter(played)
  const wrong = sessions.filter(row => row.arrived && row.wrong !== '')
  return {
    version, sheets: all.length, localPlayers: sessions.length,
    firstFive: {
      station: ratio(local, 'station', undefined, 5),
      another: ratio(all, 'another', undefined, 5),
      arrived: ratio(local, 'arrived', undefined, 5),
      regroup: ratio(all, 'regroup', row => row.first === 'yes', 5),
    },
    allLocal: {
      arrived: ratio(sessions, 'arrived'),
      journey: ratio(sessions, 'journey'),
      regroup: ratio(sessions, 'regroup', row => row.first === 'yes'),
      reopened: ratio(sessions, 'reopened', returning),
      wrong: { turns: wrong.reduce((sum, row) => sum + Number(row.wrong), 0), answered: wrong.length },
    },
    device: distribution('device'), area: distribution('area'), issue: distribution('issue'),
  }
}
