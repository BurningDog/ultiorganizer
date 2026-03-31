<script setup lang="ts">
import {
  generateStructures,
  applyTeamsToStructure,
  snakeSeed,
  type PlanTeam,
  type PlanPool,
  type TournamentStructure,
} from '~/composables/useTournamentPlanner'

// ── Types ──────────────────────────────────────────────────────────────────────

interface ApiTeam {
  id:           string
  name:         string
  abbreviation: string
  type:         string
  divisionType: string | null
}

interface DivisionEntry { id: string; teamId: string; seed: string | null; team: ApiTeam }

interface Division {
  id: string
  name: string
  type: string
  teamEntries: DivisionEntry[]
}

interface TournamentEvent {
  id: string
  name: string
}

// ── Route params ───────────────────────────────────────────────────────────────

const route      = useRoute()
const eventId    = route.params.id as string
const divisionId = route.params.divisionId as string

// ── Data ──────────────────────────────────────────────────────────────────────

const { data: event }    = await useFetch<TournamentEvent>(`/api/events/${eventId}`)
const { data: division } = await useFetch<Division>(`/api/divisions/${divisionId}`)

function seedSortKey(seed: string | null): [number, string] {
  if (!seed) return [Infinity, '']
  const n = Number(seed)
  return Number.isFinite(n) ? [n, ''] : [Infinity, seed]
}

const teams = computed<PlanTeam[]>(() =>
  (division.value?.teamEntries ?? [])
    .slice()
    .sort((a, b) => {
      const [an, as_] = seedSortKey(a.seed)
      const [bn, bs]  = seedSortKey(b.seed)
      return an !== bn ? an - bn : as_.localeCompare(bs)
    })
    .map(e => ({
      id:   e.teamId,
      name: e.team.name,
      seed: e.seed,
    }))
)

// ── Generated structures ───────────────────────────────────────────────────────

const structures = computed(() => generateStructures(teams.value))

// ── Active plan (the one being edited) ────────────────────────────────────────

const activePlan   = ref<TournamentStructure | null>(null)
const movingTeamId = ref<string | null>(null)

function selectStructure(s: TournamentStructure) {
  activePlan.value = applyTeamsToStructure(s, teams.value)
  movingTeamId.value = null
}

// Pre-select the first structure when teams load
watch(structures, (s) => {
  if (s.length && !activePlan.value) selectStructure(s[0]!)
}, { immediate: true })

// ── Manual team editing ────────────────────────────────────────────────────────

function teamById(id: string): PlanTeam | undefined {
  return teams.value.find(t => t.id === id)
}

function selectTeamToMove(teamId: string) {
  movingTeamId.value = movingTeamId.value === teamId ? null : teamId
}

function moveTeamToPool(targetPool: PlanPool) {
  if (!activePlan.value || !movingTeamId.value) return
  const tid = movingTeamId.value

  // Remove from current pool, add to target
  activePlan.value = {
    ...activePlan.value,
    phases: activePlan.value.phases.map(ph => ({
      ...ph,
      pools: ph.pools.map(pool => {
        if (pool.letter === targetPool.letter) {
          if (pool.teamIds.includes(tid)) return pool  // already here
          return { ...pool, teamIds: [...pool.teamIds, tid] }
        }
        return { ...pool, teamIds: pool.teamIds.filter(id => id !== tid) }
      }),
    })),
  }
  movingTeamId.value = null
}

function adjustAdvancement(pool: PlanPool, delta: number) {
  if (!activePlan.value) return
  const newCount = Math.max(0, Math.min(pool.teamIds.length - 1, pool.advancementCount + delta))
  activePlan.value = {
    ...activePlan.value,
    phases: activePlan.value.phases.map(ph => ({
      ...ph,
      pools: ph.pools.map(p =>
        p.letter === pool.letter ? { ...p, advancementCount: newCount } : p
      ),
    })),
  }
}

// Reseed all teams in initial pools using snake seeding
function reseed() {
  if (!activePlan.value) return
  const initPhase = activePlan.value.phases.find(p => p.type === 'initial')
  if (!initPhase) return
  const numPools = initPhase.pools.length
  const groups   = snakeSeed(teams.value.map(t => t.id), numPools)

  activePlan.value = {
    ...activePlan.value,
    phases: activePlan.value.phases.map(ph =>
      ph.type !== 'initial' ? ph : {
        ...ph,
        pools: ph.pools.map((pool, i) => ({ ...pool, teamIds: groups[i] ?? [] })),
      }
    ),
  }
}

// ── Commit ────────────────────────────────────────────────────────────────────

const committing    = ref(false)
const commitSuccess = ref(false)
const commitError   = ref('')

async function commit() {
  if (!activePlan.value) return
  committing.value    = true
  commitError.value   = ''
  commitSuccess.value = false
  try {
    await $fetch(`/api/divisions/${divisionId}/plan`, {
      method: 'POST',
      body: { phases: activePlan.value.phases },
    })
    commitSuccess.value = true
  } catch {
    commitError.value = 'An error occurred while saving the plan. Please try again.'
  } finally {
    committing.value = false
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const PHASE_COLORS: Record<string, string> = {
  initial: '#2563eb',
  power:   '#7c3aed',
  bracket: '#059669',
}

function advancementLabel(pool: PlanPool, nextPhase?: string): string {
  if (pool.advancementCount === 0) return ''
  const dest = nextPhase === 'power' ? 'Power Pool' : nextPhase === 'bracket' ? 'Playoffs' : 'next phase'
  return `Top ${pool.advancementCount} → ${dest}`
}

function nextPhaseType(plan: TournamentStructure, phase: { type: string }): string | undefined {
  const idx = plan.phases.findIndex(p => p.type === phase.type)
  return plan.phases[idx + 1]?.type
}
</script>

<template>
  <div class="page">
    <div class="breadcrumb">
      <NuxtLink :to="`/tournaments/${eventId}`">← {{ event?.name ?? 'Tournament' }}</NuxtLink>
    </div>

    <header class="page-header">
      <div>
        <h1>{{ division?.name ?? 'Division' }} — Structure Planner</h1>
        <p class="subtitle">{{ teams.length }} teams enrolled</p>
      </div>
    </header>

    <div v-if="teams.length < 2" class="empty">
      At least 2 teams must be enrolled in this division before planning the structure.
    </div>

    <div v-else class="planner-layout">

      <!-- ── Left: options panel ── -->
      <aside class="options-panel">
        <h2>Structure options</h2>
        <div class="options-list">
          <button
            v-for="s in structures"
            :key="s.id"
            class="option-card"
            :class="{ active: activePlan?.id === s.id }"
            @click="selectStructure(s)"
          >
            <div class="option-label">{{ s.label }}</div>
            <div class="option-stats">
              {{ s.stats.gamesPerTeam.min === s.stats.gamesPerTeam.max
                ? `${s.stats.gamesPerTeam.min} games/team`
                : `${s.stats.gamesPerTeam.min}–${s.stats.gamesPerTeam.max} games/team` }}
              &nbsp;·&nbsp;{{ s.stats.totalGames }} total games
            </div>
            <div class="option-desc">{{ s.description }}</div>
          </button>
        </div>
      </aside>

      <!-- ── Right: plan editor ── -->
      <div v-if="activePlan" class="plan-editor">

        <!-- Phase flow visualization -->
        <div class="phase-flow">
          <div
            v-for="(phase, phaseIdx) in activePlan.phases"
            :key="phase.type"
            class="phase-column"
          >
            <div class="phase-header" :style="{ borderColor: PHASE_COLORS[phase.type] }">
              {{ phase.label }}
            </div>

            <div class="pools-in-phase">
              <div
                v-for="pool in phase.pools"
                :key="pool.letter"
                class="pool-card"
                :class="{ 'is-move-target': movingTeamId && phase.type === 'initial' }"
                :style="{ '--phase-color': PHASE_COLORS[phase.type] }"
                @click="movingTeamId && phase.type === 'initial' ? moveTeamToPool(pool) : undefined"
              >
                <!-- Pool header -->
                <div class="pool-header">
                  <span class="pool-name">
                    {{ phase.type === 'power' ? `Power Pool ${pool.letter}` : phase.type === 'bracket' ? 'Playoffs' : `Pool ${pool.letter}` }}
                  </span>
                  <span class="pool-size">{{ phase.type !== 'bracket' ? `${pool.size} teams` : `${pool.size}-team bracket` }}</span>
                </div>

                <!-- Team list (initial pools only) -->
                <ul v-if="phase.type === 'initial'" class="team-list">
                  <li
                    v-for="tid in pool.teamIds"
                    :key="tid"
                    class="team-chip"
                    :class="{ selected: movingTeamId === tid }"
                    @click.stop="selectTeamToMove(tid)"
                  >
                    <span class="team-seed">{{ teamById(tid)?.seed ?? '?' }}</span>
                    <span class="team-name">{{ teamById(tid)?.name ?? tid }}</span>
                  </li>
                  <li v-if="pool.teamIds.length === 0" class="empty-pool">
                    Click a team then click here to move
                  </li>
                </ul>

                <!-- Bracket rounds -->
                <div v-if="phase.type === 'bracket'" class="bracket-rounds">
                  <template v-if="pool.size <= 2">
                    <div class="bracket-round">Final</div>
                  </template>
                  <template v-else-if="pool.size <= 4">
                    <div class="bracket-round">Semi-finals</div>
                    <div class="bracket-round">Final + 3rd place</div>
                  </template>
                  <template v-else-if="pool.size <= 8">
                    <div class="bracket-round">Quarter-finals</div>
                    <div class="bracket-round">Semi-finals</div>
                    <div class="bracket-round">Final + 3rd/5th/7th place</div>
                  </template>
                  <template v-else>
                    <div class="bracket-round">Round 1</div>
                    <div class="bracket-round">Quarter-finals</div>
                    <div class="bracket-round">Semi-finals</div>
                    <div class="bracket-round">Final + placements</div>
                  </template>
                </div>

                <!-- Power pool placeholder text -->
                <div v-if="phase.type === 'power'" class="power-placeholder">
                  {{ pool.size }} teams assigned after pool play
                </div>

                <!-- Advancement controls -->
                <div v-if="phase.type !== 'bracket'" class="advancement-row">
                  <template v-if="pool.advancementCount > 0">
                    <button class="adv-btn" :disabled="pool.advancementCount <= 1" @click="adjustAdvancement(pool, -1)">−</button>
                    <span class="adv-label">{{ advancementLabel(pool, nextPhaseType(activePlan, phase)) }}</span>
                    <button class="adv-btn" :disabled="pool.advancementCount >= pool.teamIds.length - 1 && phase.type === 'initial'" @click="adjustAdvancement(pool, +1)">+</button>
                  </template>
                  <span v-else class="adv-label no-advancement">No advancement (final phase)</span>
                </div>
              </div>
            </div>

            <!-- Arrow between phases -->
            <div v-if="phaseIdx < activePlan.phases.length - 1" class="phase-arrow">→</div>
          </div>
        </div>

        <!-- Stats row -->
        <div class="stats-row">
          <div class="stat">
            <span class="stat-label">Games per team</span>
            <span class="stat-value">
              {{ activePlan.stats.gamesPerTeam.min === activePlan.stats.gamesPerTeam.max
                ? activePlan.stats.gamesPerTeam.min
                : `${activePlan.stats.gamesPerTeam.min}–${activePlan.stats.gamesPerTeam.max}` }}
            </span>
          </div>
          <div class="stat">
            <span class="stat-label">Total games</span>
            <span class="stat-value">{{ activePlan.stats.totalGames }}</span>
          </div>
          <div class="stat">
            <span class="stat-label">Phases</span>
            <span class="stat-value">{{ activePlan.stats.numberOfPhases }}</span>
          </div>
        </div>

        <!-- Editing hint -->
        <p v-if="!movingTeamId" class="edit-hint">
          Click a team name to select it, then click a pool to move them.
          <button class="btn-link" @click="reseed">Reset to snake seeding</button>
        </p>
        <p v-else class="edit-hint moving">
          Moving <strong>{{ teamById(movingTeamId)?.name }}</strong> — click a pool to place them.
          <button class="btn-link" @click="movingTeamId = null">Cancel</button>
        </p>

        <!-- Commit -->
        <div class="commit-row">
          <div>
            <p v-if="commitSuccess" class="success-msg">Plan saved successfully.</p>
            <p v-if="commitError" class="error-msg">{{ commitError }}</p>
          </div>
          <button class="btn btn-primary" :disabled="committing" @click="commit">
            {{ committing ? 'Saving…' : 'Commit plan to tournament' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem 1.5rem 3rem;
}

.breadcrumb { margin-bottom: 1.25rem; font-size: 0.875rem; }
.breadcrumb a { color: #6b7280; text-decoration: none; }
.breadcrumb a:hover { color: #111827; }

.page-header { margin-bottom: 1.5rem; }
.page-header h1 { margin: 0 0 0.25rem; font-size: 1.5rem; font-weight: 700; }
.subtitle { margin: 0; color: #6b7280; font-size: 0.9375rem; }

.empty {
  padding: 3rem 1rem;
  text-align: center;
  color: #6b7280;
  border: 2px dashed #e5e7eb;
  border-radius: 8px;
}

/* ── Layout ── */
.planner-layout {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 1.5rem;
  align-items: start;
}

/* ── Options panel ── */
.options-panel { position: sticky; top: 1rem; }

.options-panel h2 {
  margin: 0 0 0.75rem;
  font-size: 0.875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #6b7280;
}

.options-list { display: flex; flex-direction: column; gap: 0.5rem; max-height: 80vh; overflow-y: auto; }

.option-card {
  text-align: left;
  background: #fff;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  padding: 0.75rem 0.875rem;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}

.option-card:hover { border-color: #93c5fd; background: #eff6ff; }
.option-card.active { border-color: #2563eb; background: #eff6ff; }

.option-label { font-weight: 600; font-size: 0.875rem; color: #111827; margin-bottom: 0.25rem; }
.option-stats  { font-size: 0.8125rem; color: #2563eb; font-weight: 500; margin-bottom: 0.25rem; }
.option-desc   { font-size: 0.75rem; color: #6b7280; line-height: 1.4; }

/* ── Plan editor ── */
.plan-editor { min-width: 0; }

.phase-flow {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  overflow-x: auto;
  padding-bottom: 0.5rem;
  margin-bottom: 1rem;
}

.phase-column {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  flex-shrink: 0;
}

.phase-header {
  writing-mode: vertical-lr;
  transform: rotate(180deg);
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #374151;
  border-left: 3px solid;
  padding-left: 0.375rem;
  align-self: stretch;
  display: flex;
  align-items: center;
}

.pools-in-phase { display: flex; flex-direction: column; gap: 0.625rem; }

.phase-arrow {
  font-size: 1.5rem;
  color: #9ca3af;
  align-self: center;
  padding: 0 0.125rem;
  flex-shrink: 0;
}

/* ── Pool card ── */
.pool-card {
  background: #fff;
  border: 1.5px solid #e5e7eb;
  border-radius: 8px;
  padding: 0.75rem;
  width: 200px;
  transition: border-color 0.15s;
  --phase-color: #2563eb;
}

.pool-card:hover.is-move-target {
  border-color: var(--phase-color);
  cursor: pointer;
  background: #f0fdf4;
}

.pool-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 0.5rem;
}

.pool-name { font-weight: 700; font-size: 0.875rem; color: #111827; }
.pool-size { font-size: 0.75rem; color: #9ca3af; }

/* Team list */
.team-list { list-style: none; margin: 0 0 0.5rem; padding: 0; display: flex; flex-direction: column; gap: 0.25rem; }

.team-chip {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.25rem 0.4rem;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.1s;
  font-size: 0.8125rem;
}

.team-chip:hover { background: #f3f4f6; }
.team-chip.selected { background: #dbeafe; outline: 2px solid #2563eb; }

.team-seed {
  font-family: monospace;
  font-size: 0.75rem;
  color: #6b7280;
  min-width: 2.5rem;
}

.team-name { color: #111827; font-weight: 500; }

.empty-pool {
  font-size: 0.75rem;
  color: #9ca3af;
  font-style: italic;
  padding: 0.25rem 0;
}

/* Bracket */
.bracket-rounds { display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 0.5rem; }
.bracket-round {
  font-size: 0.8125rem;
  color: #374151;
  padding: 0.25rem 0.4rem;
  background: #f9fafb;
  border-radius: 4px;
  border-left: 3px solid #059669;
}

/* Power pool placeholder */
.power-placeholder {
  font-size: 0.8125rem;
  color: #7c3aed;
  font-style: italic;
  margin-bottom: 0.5rem;
}

/* Advancement controls */
.advancement-row {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding-top: 0.5rem;
  border-top: 1px solid #f3f4f6;
}

.adv-btn {
  width: 1.5rem;
  height: 1.5rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
  font-size: 1rem;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.adv-btn:disabled { opacity: 0.3; cursor: not-allowed; }
.adv-btn:not(:disabled):hover { background: #f3f4f6; }

.adv-label { font-size: 0.75rem; color: #374151; font-weight: 500; flex: 1; }
.adv-label.no-advancement { color: #9ca3af; font-weight: 400; }

/* Stats */
.stats-row {
  display: flex;
  gap: 2rem;
  padding: 0.875rem 1rem;
  background: #f9fafb;
  border-radius: 8px;
  margin-bottom: 0.875rem;
}

.stat { display: flex; flex-direction: column; gap: 0.125rem; }
.stat-label { font-size: 0.75rem; color: #6b7280; text-transform: uppercase; letter-spacing: 0.04em; }
.stat-value { font-size: 1.125rem; font-weight: 700; color: #111827; }

/* Hints */
.edit-hint {
  font-size: 0.875rem;
  color: #6b7280;
  margin: 0 0 1rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.edit-hint.moving { color: #111827; }

.btn-link {
  background: none;
  border: none;
  cursor: pointer;
  color: #2563eb;
  font-size: 0.875rem;
  text-decoration: underline;
  padding: 0;
}

.btn-link:hover { color: #1d4ed8; }

/* Commit */
.commit-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 1rem;
  border-top: 1px solid #e5e7eb;
  gap: 1rem;
}

.success-msg { color: #166534; font-size: 0.875rem; margin: 0; }
.error-msg   { color: #dc2626; font-size: 0.875rem; margin: 0; }

.btn {
  display: inline-flex;
  align-items: center;
  padding: 0.5625rem 1.25rem;
  border: none;
  border-radius: 6px;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: filter 0.1s;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn:not(:disabled):hover { filter: brightness(0.92); }
.btn-primary { background: #2563eb; color: #fff; }
</style>
