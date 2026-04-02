export const DIVISION_NAMES: Record<string, string> = {
  open:                'Open',
  women:               "Women's",
  mixed:               'Mixed',
  masters_open:        'Masters Open',
  masters_women:       "Masters Women's",
  masters_mixed:       'Masters Mixed',
  grand_masters_open:  'Grand Masters Open',
  grand_masters_women: "Grand Masters Women's",
  grand_masters_mixed: 'Grand Masters Mixed',
  ggm_open:            'Great Grand Masters Open',
  ggm_women:           "Great Grand Masters Women's",
  ggm_mixed:           'Great Grand Masters Mixed',
  u19_open:            'U19 Open',
  u19_women:           "U19 Women's",
  u19_mixed:           'U19 Mixed',
  u23_open:            'U23 Open',
  u23_women:           "U23 Women's",
  u23_mixed:           'U23 Mixed',
}

// Canonical ordering — index determines the `ordering` field value
export const DIVISION_ORDER = [
  'open', 'women', 'mixed',
  'masters_open', 'masters_women', 'masters_mixed',
  'grand_masters_open', 'grand_masters_women', 'grand_masters_mixed',
  'ggm_open', 'ggm_women', 'ggm_mixed',
  'u19_open', 'u19_women', 'u19_mixed',
  'u23_open', 'u23_women', 'u23_mixed',
] as const

export function divisionOrdering(type: string): number {
  const idx = DIVISION_ORDER.indexOf(type as typeof DIVISION_ORDER[number])
  return idx === -1 ? 99 : idx
}
