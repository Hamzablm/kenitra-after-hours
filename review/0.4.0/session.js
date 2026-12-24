import { groups, fields, choices, textFields, parseSheet, collect, summarize, maxBytes, maxLetters, version } from './session-data.js'
import { translate } from './session-copy.js'

const get = id => document.getElementById(id)
const create = name => document.createElement(name)
const language = get('lang')
const t = key => translate(language.value, key)
for (const locale of navigator.languages ?? [navigator.language]) {
  const code = locale.split('-')[0].toLowerCase()
  if (['en', 'fr', 'ar'].includes(code)) {
    language.value = code
    break
  }
}

const form = get('sheet')
const order = get('order')
for (const [id, group] of Object.entries(groups)) {
  for (const key of group) {
    const label = create('label')
    const title = create('span')
    title.dataset.t = key
    let input
    if (choices[key]) {
      input = create('select')
      for (const value of ['', ...choices[key]]) {
        const option = create('option')
        option.value = value
        option.dataset.t = value || 'skip'
        input.append(option)
      }
    } else if (textFields.includes(key)) {
      input = create('textarea')
      input.dir = 'auto'
      input.rows = 3
      input.maxLength = maxLetters
    } else {
      input = create('input')
      input.type = 'number'
      input.min = '0'
      input.max = '999'
      input.step = '1'
    }
    input.id = 'answer-' + key
    label.append(title, input)
    get(id).append(label)
  }
}

const control = key => get('answer-' + key)
const notify = (id, key) => {
  const el = get(id)
  el.dataset.t = key
  el.textContent = key ? t(key) : ''
}
function offer(filename, data) {
  const link = create('a')
  const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  link.href = URL.createObjectURL(file)
  link.download = filename + '.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
let dirty = false
form.oninput = () => {
  dirty = true
  notify('state', 'changed')
  notify('load-result', '')
}
function replaceAnswers(sheet) {
  if (dirty && !window.confirm(t('ask'))) return false
  form.reset()
  order.value = sheet?.order ?? ''
  for (const key of fields) control(key).value = sheet?.responses?.[key] ?? ''
  dirty = false
  notify('state', '')
  notify('load-result', sheet ? 'opened' : '')
  resetClock()
  return true
}
get('clear').onclick = () => {
  const next = order.valueAsNumber + 1
  if (!replaceAnswers()) return
  if (Number.isInteger(next) && next > 1 && next <= 9999) order.value = next
  order.focus()
}
form.onsubmit = event => {
  event.preventDefault()
  const responses = Object.fromEntries(fields.map(key => [key, control(key).value]))
  if (responses.wrong) responses.wrong = String(Number(responses.wrong))
  let sheet
  try {
    sheet = parseSheet(JSON.stringify({ version, order: order.valueAsNumber, responses }))
  } catch {
    notify('state', 'incomplete')
    return
  }
  offer('KAH-' + version + '-' + String(sheet.order).padStart(3, '0'), sheet)
  dirty = false
  notify('state', 'saved')
}
async function contents(file) {
  if (!file || file.size > maxBytes) return ''
  try { return await file.text() } catch { return '' }
}
get('load').onchange = async event => {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  try { replaceAnswers(parseSheet(await contents(file))) }
  catch { notify('load-result', 'bad') }
}

// A timer for the observer only. Switching tabs should not add extra minutes.
const duration = 10 * 60 * 1000
let remaining = duration
let deadline = 0
let timer
function refreshClock() {
  if (deadline) remaining = Math.max(0, deadline - performance.now())
  const s = Math.ceil(remaining / 1000)
  if (!s) {
    clearInterval(timer)
    deadline = 0
  }
  get('clock').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
  get('clock').dateTime = 'PT' + s + 'S'
  get('start').disabled = !s
  notify('start', deadline ? 'stop' : remaining === duration || !s ? 'start' : 'continue')
  notify('finished', s ? '' : 'finished')
}
function resetClock() {
  clearInterval(timer)
  deadline = 0
  remaining = duration
  refreshClock()
}
get('start').onclick = () => {
  if (deadline) {
    refreshClock()
    deadline = 0
    clearInterval(timer)
  } else {
    deadline = performance.now() + remaining
    timer = setInterval(refreshClock, 500)
  }
  refreshClock()
}
get('restart').onclick = resetClock

// Keep only counts and conflict numbers after reading the chosen files.
let summary = summarize([])
let notice
let batch = 0
const value = result => result.answered ? result.yes + ' / ' + result.answered : '—'
function renderResults() {
  get('download').disabled = !summary.sheets
  get('total').textContent = summary.localPlayers + ' / 50'
  get('total').dir = 'ltr'
  const gauge = document.querySelector('progress')
  gauge.setAttribute('aria-label', t('total'))
  gauge.value = summary.localPlayers
  const counts = get('counts')
  counts.replaceChildren()
  const section = (key, entries) => {
    const title = create('h4')
    title.textContent = t(key)
    const list = create('dl')
    for (const [label, count] of Object.entries(entries)) {
      const term = create('dt')
      term.textContent = t(label)
      const result = create('dd')
      result.textContent = count
      list.append(term, result)
    }
    counts.append(title, list)
  }
  const { firstFive, allLocal } = summary
  const { turns, answered } = allLocal.wrong
  section('cohort', {
    found: value(firstFive.station),
    replay: value(firstFive.another),
    bank: value(firstFive.arrived),
    regrouped: value(firstFive.regroup),
  })
  section('full', {
    arrived: value(allLocal.arrived),
    misses: answered ? turns + ' / ' + answered : '—',
    trip: value(allLocal.journey),
    followUp: value(allLocal.reopened),
  })
  if (summary.sheets) {
    for (const key of ['device', 'area', 'issue']) section(key, summary[key])
  }
  get('imported').textContent = notice ? Object.entries(notice)
    .filter(([key, n]) => key === 'accepted' || n)
    .map(([key, n]) => t(key) + ' · ' + n).join('\n') : ''
}
get('files').onchange = async event => {
  const files = Array.from(event.target.files)
  event.target.value = ''
  if (!files.length) return
  const current = ++batch
  const texts = []
  for (const file of files) {
    if (batch !== current) return
    texts.push(await contents(file))
  }
  if (batch !== current) return
  const { accepted, invalid, duplicate, conflict } = collect(texts)
  summary = summarize(accepted)
  notice = { accepted: accepted.length, invalid, duplicate, conflict: conflict.join(', ') }
  renderResults()
}
get('download').onclick = () => offer('KAH-' + version + '-counts', summary)
get('forget').onclick = () => {
  batch++
  summary = summarize([])
  notice = undefined
  renderResults()
}

function renderLanguage() {
  const { value } = language
  document.documentElement.lang = value
  document.documentElement.dir = value === 'ar' ? 'rtl' : 'ltr'
  document.title = t('one') + ' · Kenitra GTA'
  for (const el of document.querySelectorAll('[data-t]')) {
    if (el.dataset.t) el.textContent = t(el.dataset.t)
  }
  get('load').setAttribute('aria-label', t('resume'))
  refreshClock()
  renderResults()
}
language.onchange = renderLanguage
renderLanguage()
