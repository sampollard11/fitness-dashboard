export const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export const fmtDate = d => {
  if (!d) return ''
  const parts = d.split('-')
  if (parts.length < 3) return d
  return `${parseInt(parts[2])}-${MONTHS[parseInt(parts[1]) - 1]}`
}

export const daysSince = dateStr => {
  if (!dateStr) return null
  const days = Math.floor((Date.now() - new Date(dateStr)) / 86400000)
  if (days === 0) return 'today'
  if (days === 1) return '1 day ago'
  return `${days} days ago`
}

const EMOJI = {
  running:             '🏃‍♂️',
  trail_running:       '🏃‍♂️',
  treadmill_running:   '🏃‍♂️',
  indoor_running:      '🏃‍♂️',
  virtual_run:         '🏃‍♂️',
  cycling:             '🚴‍♂️',
  indoor_cycling:      '🚴‍♂️',
  mountain_biking:     '🚵‍♂️',
  virtual_ride:        '🚴‍♂️',
  swimming:            '🏊‍♂️',
  open_water_swimming: '🏊‍♂️',
  lap_swimming:        '🏊‍♂️',
  strength_training:   '🏋️‍♂️',
  fitness_equipment:   '🏋️‍♂️',
  crossfit:            '🏋️‍♂️',
  walking:             '🚶‍♂️',
  hiking:              '🥾',
  yoga:                '🧘‍♂️',
  pilates:             '🧘',
  cardio:              '❤️',
  elliptical:          '⚙️',
  rowing:              '🚣‍♂️',
  skiing:              '⛷️',
  snowboarding:        '🏂',
  tennis:              '🎾',
  basketball:          '🏀',
  soccer:              '⚽',
  golf:                '⛳',
  surfing:             '🏄‍♂️',
  boxing:              '🥊',
  bouldering:          '🧗‍♂️',
  rock_climbing:       '🧗‍♂️',
}

export const activityLabel = typeKey => {
  if (!typeKey) return '—'
  const emoji = EMOJI[typeKey] ?? ''
  const name  = typeKey.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
  return emoji ? `${emoji} ${name}` : name
}
