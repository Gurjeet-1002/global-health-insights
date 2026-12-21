// Global Health Insights: the website.
// It loads data.json (made by analysis.py with pandas) and draws every section from it.

const fmt = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const full = new Intl.NumberFormat('en')
const pct = (v) => `${v.toFixed(2)}%`

// One colour per country (the hottest one gets the accent)
const COLORS = ['#ff5b1f', '#f2f2f0', '#ff9a6b', '#9b9b98', '#ffc3a8', '#5c5c5a', '#d4d4d1']

let DATA = null

fetch('data.json')
  .then((r) => r.json())
  .then((data) => {
    DATA = data
    renderStats()
    renderSearch()
    renderPodium()
    renderBars('mortalityRate')
    renderScatter()
    renderDonut()
    renderTable('mortalityRate', false)
    showCountry(data.top3[0])
  })

/* ---------- Hero numbers ---------- */
function renderStats() {
  const s = DATA.summary
  const items = [
    ['Countries', s.countries],
    ['Total cases', fmt.format(s.totalCases)],
    ['Total deaths', fmt.format(s.totalDeaths)],
    ['Overall mortality', pct(s.mortalityRate), true],
  ]
  document.getElementById('stats').innerHTML = items
    .map(([label, value, hot]) => `<div class="stat ${hot ? 'hot' : ''}"><div class="label">${label}</div><div class="value">${value}</div></div>`)
    .join('')
}

/* ---------- 01 Search ---------- */
function renderSearch() {
  const input = document.getElementById('search-input')
  document.getElementById('country-list').innerHTML = DATA.countries.map((c) => `<option value="${c.country}">`).join('')
  document.getElementById('chips').innerHTML = DATA.countries
    .map((c) => `<button class="chip" data-country="${c.country}">${c.country}</button>`)
    .join('')
  document.getElementById('chips').addEventListener('click', (e) => {
    const name = e.target.dataset.country
    if (name) {
      input.value = ''
      showCountry(name)
    }
  })
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase()
    if (!q) return
    // exact match first, then a name that starts with what was typed
    const hit =
      DATA.countries.find((c) => c.country.toLowerCase() === q) ||
      DATA.countries.find((c) => c.country.toLowerCase().startsWith(q))
    hit ? showCountry(hit.country) : showNotFound(input.value.trim())
  })
}

function showCountry(name) {
  const c = DATA.countries.find((x) => x.country === name)
  const s = DATA.summary
  document.querySelectorAll('.chip').forEach((b) => b.classList.toggle('active', b.dataset.country === name))
  // compare each rate with the overall rate
  const vs = (value, overall) => {
    const diff = value - overall
    const cls = diff > 0 ? 'up' : 'down'
    return `<div class="vs ${cls}">${diff > 0 ? '▲' : '▼'} ${Math.abs(diff).toFixed(2)} pts vs. overall</div>`
  }
  const card = document.getElementById('country-card')
  card.style.animation = 'none'
  void card.offsetWidth // restart the animation
  card.style.animation = ''
  card.innerHTML = `
    <div>
      <div class="name">${c.country}</div>
      <div class="rank">#<b>${c.mortalityRank}</b> of ${s.countries} by mortality · #<b>${c.infectionRank}</b> by infection</div>
    </div>
    <div class="metrics">
      <div class="metric"><div class="label">Population</div><div class="value">${fmt.format(c.population)}</div></div>
      <div class="metric"><div class="label">Total cases</div><div class="value">${fmt.format(c.cases)}</div></div>
      <div class="metric"><div class="label">Total deaths</div><div class="value">${fmt.format(c.deaths)}</div></div>
      <div class="metric"><div class="label">Mortality rate</div><div class="value">${pct(c.mortalityRate)}</div>${vs(c.mortalityRate, s.mortalityRate)}</div>
      <div class="metric"><div class="label">Infection rate</div><div class="value">${pct(c.infectionRate)}</div>${vs(c.infectionRate, s.infectionRate)}</div>
    </div>`
}

function showNotFound(q) {
  document.querySelectorAll('.chip').forEach((b) => b.classList.remove('active'))
  document.getElementById('country-card').innerHTML =
    `<div class="not-found">❌ “${q}” isn't in the database. Try one of the countries above.</div>`
}

/* ---------- 02 Top 3 ---------- */
function renderPodium() {
  const top = DATA.top3.map((n) => DATA.countries.find((c) => c.country === n))
  const max = top[0].mortalityRate
  // shown as 2nd, 1st, 3rd so the highest stands in the middle
  const order = [1, 0, 2]
  document.getElementById('podium').innerHTML = order
    .map((i, k) => {
      const c = top[i]
      return `<div class="place ${i === 0 ? 'first' : ''}" data-country="${c.country}" style="animation-delay:${k * 0.1}s">
        <div class="pos">0${i + 1}</div>
        <div class="country">${c.country}</div>
        <div class="rate">${pct(c.mortalityRate)}</div>
        <div class="muted small">${full.format(c.deaths)} deaths of ${fmt.format(c.cases)} cases</div>
        <div class="bar" style="width:${(c.mortalityRate / max) * 100}%"></div>
      </div>`
    })
    .join('')
  document.getElementById('podium').addEventListener('click', (e) => {
    const p = e.target.closest('.place')
    if (p) {
      showCountry(p.dataset.country)
      document.getElementById('search').scrollIntoView()
    }
  })
}

/* ---------- 03 Charts ---------- */
const tooltip = document.getElementById('tooltip')
function tip(e, html) {
  tooltip.innerHTML = html
  tooltip.style.left = `${e.clientX + 14}px`
  tooltip.style.top = `${e.clientY + 14}px`
  tooltip.classList.add('show')
}
const hideTip = () => tooltip.classList.remove('show')

const countryTip = (c) =>
  `<b>${c.country}</b><br>Mortality ${pct(c.mortalityRate)} · Infection ${pct(c.infectionRate)}<br>${fmt.format(c.cases)} cases · ${fmt.format(c.deaths)} deaths`

// Bars: sorted from highest to lowest, the highest in orange; they grow in
function renderBars(metric) {
  const rows = [...DATA.countries].sort((a, b) => b[metric] - a[metric])
  const max = rows[0][metric]
  document.getElementById('bars-title').textContent = metric === 'mortalityRate' ? 'Mortality rate (%)' : 'Infection rate (%)'
  const box = document.getElementById('bars')
  box.innerHTML = rows
    .map(
      (c, i) => `<div class="bar-row ${i === 0 ? 'max' : ''}" data-country="${c.country}">
        <span>${c.country}</span>
        <div class="bar-track"><div class="bar-fill" data-w="${(c[metric] / max) * 100}"></div></div>
        <span class="bar-value">${pct(c[metric])}</span>
      </div>`,
    )
    .join('')
  requestAnimationFrame(() => box.querySelectorAll('.bar-fill').forEach((b) => (b.style.width = `${b.dataset.w}%`)))
  box.querySelectorAll('.bar-row').forEach((row) => {
    const c = DATA.countries.find((x) => x.country === row.dataset.country)
    row.addEventListener('mousemove', (e) => tip(e, countryTip(c)))
    row.addEventListener('mouseleave', hideTip)
    row.addEventListener('click', () => {
      showCountry(c.country)
      document.getElementById('search').scrollIntoView()
    })
  })
}

document.querySelector('.toggle').addEventListener('click', (e) => {
  const metric = e.target.dataset.metric
  if (!metric) return
  document.querySelectorAll('.toggle button').forEach((b) => b.classList.toggle('active', b === e.target))
  renderBars(metric)
})

// Scatter: infection rate across, mortality rate up, bubble size = population
function renderScatter() {
  const W = 420
  const H = 260
  const pad = { l: 38, r: 16, t: 14, b: 30 }
  const xs = DATA.countries.map((c) => c.infectionRate)
  const ys = DATA.countries.map((c) => c.mortalityRate)
  const xMax = Math.ceil(Math.max(...xs) / 10) * 10
  const yMax = Math.ceil(Math.max(...ys))
  const x = (v) => pad.l + (v / xMax) * (W - pad.l - pad.r)
  const y = (v) => H - pad.b - (v / yMax) * (H - pad.t - pad.b)
  const maxPop = Math.max(...DATA.countries.map((c) => c.population))
  const r = (p) => 6 + Math.sqrt(p / maxPop) * 26

  let svg = `<svg viewBox="0 0 ${W} ${H}">`
  for (let v = 0; v <= xMax; v += 10) svg += `<line class="axis" x1="${x(v)}" x2="${x(v)}" y1="${pad.t}" y2="${H - pad.b}"/><text class="tick" x="${x(v)}" y="${H - 10}" text-anchor="middle">${v}%</text>`
  for (let v = 0; v <= yMax; v += 1) svg += `<line class="axis" x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${pad.l - 6}" y="${y(v) + 3}" text-anchor="end">${v}%</text>`
  // biggest first, so small bubbles sit on top
  for (const c of [...DATA.countries].sort((a, b) => b.population - a.population)) {
    svg += `<circle class="bubble" data-country="${c.country}" cx="${x(c.infectionRate)}" cy="${y(c.mortalityRate)}" r="0" data-r="${r(c.population)}"/>`
    svg += `<text class="bubble-label" x="${x(c.infectionRate)}" y="${y(c.mortalityRate) + 3}" text-anchor="middle">${c.country.replace('South Africa', 'S. Africa')}</text>`
  }
  svg += `<text class="tick" x="${W - pad.r}" y="${pad.t + 10}" text-anchor="end">↑ mortality · infection →</text></svg>`
  const box = document.getElementById('scatter')
  box.innerHTML = svg
  // the bubbles grow in
  box.querySelectorAll('.bubble').forEach((b, i) => {
    const target = Number(b.dataset.r)
    const start = performance.now() + i * 80
    const grow = (t) => {
      const k = Math.min(1, Math.max(0, (t - start) / 600))
      b.setAttribute('r', target * (1 - Math.pow(1 - k, 3)))
      if (k < 1) requestAnimationFrame(grow)
    }
    requestAnimationFrame(grow)
    const c = DATA.countries.find((x) => x.country === b.dataset.country)
    b.addEventListener('mousemove', (e) => tip(e, countryTip(c)))
    b.addEventListener('mouseleave', hideTip)
    b.addEventListener('click', () => {
      showCountry(c.country)
      document.getElementById('search').scrollIntoView()
    })
  })
}

// Donut: each country's share of all deaths
function renderDonut() {
  const total = DATA.summary.totalDeaths
  const rows = [...DATA.countries].sort((a, b) => b.deaths - a.deaths)
  const R = 90
  const r = 56
  let a0 = -Math.PI / 2
  const point = (rad, a) => [100 + Math.cos(a) * rad, 100 + Math.sin(a) * rad]
  let paths = ''
  rows.forEach((c, i) => {
    const a1 = a0 + (c.deaths / total) * Math.PI * 2
    const large = a1 - a0 > Math.PI ? 1 : 0
    const [x0, y0] = point(R, a0)
    const [x1, y1] = point(R, a1)
    const [x2, y2] = point(r, a1)
    const [x3, y3] = point(r, a0)
    paths += `<path data-country="${c.country}" fill="${COLORS[i]}" d="M${x0},${y0} A${R},${R} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 ${large} 0 ${x3},${y3} Z"/>`
    a0 = a1
  })
  paths += `<text x="100" y="96" text-anchor="middle" fill="#f2f2f0" font-size="20" font-weight="700">${fmt.format(total)}</text>
            <text x="100" y="114" text-anchor="middle" fill="rgba(242,242,240,.55)" font-size="10">deaths in all</text>`
  const svg = document.getElementById('donut')
  svg.innerHTML = paths
  svg.querySelectorAll('path').forEach((p) => {
    const c = DATA.countries.find((x) => x.country === p.dataset.country)
    p.addEventListener('mousemove', (e) => tip(e, `<b>${c.country}</b><br>${full.format(c.deaths)} deaths · ${((c.deaths / total) * 100).toFixed(1)}% of all`))
    p.addEventListener('mouseleave', hideTip)
  })
  document.getElementById('legend').innerHTML = rows
    .map((c, i) => `<li><span><span class="sw" style="background:${COLORS[i]}"></span>${c.country}</span><span class="mono">${((c.deaths / total) * 100).toFixed(1)}%</span></li>`)
    .join('')
}

/* ---------- 04 Table ---------- */
const COLUMNS = [
  ['country', 'Country'],
  ['population', 'Population'],
  ['cases', 'Cases'],
  ['deaths', 'Deaths'],
  ['mortalityRate', 'Mortality %'],
  ['infectionRate', 'Infection %'],
]
function renderTable(key, ascending) {
  const rows = [...DATA.countries].sort((a, b) => {
    const d = typeof a[key] === 'string' ? a[key].localeCompare(b[key]) : a[key] - b[key]
    return ascending ? d : -d
  })
  const cell = (c, k) => (k === 'country' ? c[k] : k.endsWith('Rate') ? pct(c[k]) : full.format(c[k]))
  const table = document.getElementById('data-table')
  table.innerHTML = `
    <thead><tr>${COLUMNS.map(([k, label]) => `<th data-key="${k}" class="${k === key ? 'sorted' : ''}">${label}${k === key ? (ascending ? ' ↑' : ' ↓') : ''}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((c) => `<tr>${COLUMNS.map(([k]) => `<td class="${k === 'country' ? '' : 'num-cell'}">${cell(c, k)}</td>`).join('')}</tr>`).join('')}</tbody>`
  table.querySelectorAll('th').forEach((th) =>
    th.addEventListener('click', () => renderTable(th.dataset.key, th.dataset.key === key ? !ascending : th.dataset.key === 'country')),
  )
}
