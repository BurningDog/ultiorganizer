<script setup lang="ts">
interface Team {
  id: string
  name: string
  abbreviation: string
  type: 'club' | 'national'
  divisionType: string | null
}

interface DivisionEntry {
  id:     string
  teamId: string
  seed:   string | null
  team:   Team
}

interface Division {
  id: string
  name: string
  type: string
  ordering: number
  teamEntries: DivisionEntry[]
}

interface TournamentEvent {
  id: string
  name: string
  type: string
  startDate: string
  endDate: string
  isPublic: boolean
  divisions: Division[]
}

const EVENT_TYPE_LABELS: Record<string, string> = {
  league:      'League',
  regionals:   'Regionals',
  nationals:   'Nationals',
  club_worlds: 'Club Worlds',
  worlds:      'Worlds',
  friendly:    'Friendly',
}

// ── Data ──────────────────────────────────────────────────────────────────────

const route  = useRoute()
const id     = route.params.id as string

const { data: event, refresh } = await useFetch<TournamentEvent>(`/api/events/${id}`)
const { data: allTeams }       = await useFetch<Team[]>('/api/teams')

// ── Per-division selected team + seed for the "add" row ──────────────────────

const selectedTeamId   = reactive<Record<string, string>>({})
const selectedSeed     = reactive<Record<string, string>>({})

function availableTeams(division: Division): Team[] {
  const enrolled = new Set(division.teamEntries.map(e => e.teamId))
  return allTeams.value?.filter(t =>
    !enrolled.has(t.id) &&
    (!t.divisionType || t.divisionType === division.type)
  ) ?? []
}

// ── Add team to division ──────────────────────────────────────────────────────

const adding = reactive<Record<string, boolean>>({})

async function addTeam(division: Division) {
  const teamId = selectedTeamId[division.id]
  if (!teamId) return
  adding[division.id] = true
  try {
    await $fetch(`/api/divisions/${division.id}/teams`, {
      method: 'POST',
      body: { teamId, seed: selectedSeed[division.id]?.trim() || null },
    })
    selectedTeamId[division.id] = ''
    selectedSeed[division.id]   = ''
    await refresh()
  } finally {
    adding[division.id] = false
  }
}

// ── Seedings modal ────────────────────────────────────────────────────────────

const showSeedingModal  = ref(false)
const seedingDivision   = ref<Division | null>(null)
// draft: teamId → seed string (empty string means clear)
const seedingDraft      = reactive<Record<string, string>>({})
const savingSeeds       = ref(false)
const seedingError      = ref('')

function openSeedingModal(division: Division) {
  seedingDivision.value = division
  seedingError.value    = ''
  for (const entry of division.teamEntries) {
    seedingDraft[entry.teamId] = entry.seed ?? ''
  }
  showSeedingModal.value = true
}

async function saveSeedings() {
  if (!seedingDivision.value) return
  savingSeeds.value  = true
  seedingError.value = ''
  try {
    const changed = seedingDivision.value.teamEntries.filter(e => {
      const draft = seedingDraft[e.teamId]?.trim() || null
      return draft !== (e.seed ?? null)
    })
    await Promise.all(changed.map(e =>
      $fetch(`/api/divisions/${seedingDivision.value!.id}/teams/${e.teamId}`, {
        method: 'PATCH',
        body: { seed: seedingDraft[e.teamId]?.trim() || null },
      })
    ))
    showSeedingModal.value = false
    await refresh()
  } catch {
    seedingError.value = 'An error occurred. Please try again.'
  } finally {
    savingSeeds.value = false
  }
}

// ── Remove team from division ─────────────────────────────────────────────────

const removing = reactive<Record<string, boolean>>({})

async function removeTeam(division: Division, teamId: string) {
  removing[teamId] = true
  try {
    await $fetch(`/api/divisions/${division.id}/teams/${teamId}`, { method: 'DELETE' })
    await refresh()
  } finally {
    removing[teamId] = false
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}
</script>

<template>
  <div class="page">
    <div class="breadcrumb">
      <NuxtLink to="/tournaments">← Tournaments</NuxtLink>
    </div>

    <div v-if="!event" class="empty">Tournament not found.</div>

    <template v-else>
      <header class="page-header">
        <div>
          <h1>{{ event.name }}</h1>
          <p class="event-meta">
            <span class="badge badge-type">{{ EVENT_TYPE_LABELS[event.type] ?? event.type }}</span>
            {{ formatDate(event.startDate) }} – {{ formatDate(event.endDate) }}
            <span :class="['badge', event.isPublic ? 'badge-public' : 'badge-private']">
              {{ event.isPublic ? 'Public' : 'Private' }}
            </span>
          </p>
        </div>
      </header>

      <div v-if="event.divisions.length === 0" class="empty">
        No divisions configured for this tournament.
        <NuxtLink :to="`/tournaments`">Edit the tournament</NuxtLink> to add divisions first.
      </div>

      <div v-else class="divisions">
        <section v-for="division in event.divisions" :key="division.id" class="division-card">
          <div class="division-header">
            <h2 class="division-title">{{ division.name }}</h2>
            <div class="division-actions">
              <button
                v-if="division.teamEntries.length"
                class="btn btn-sm btn-secondary"
                @click="openSeedingModal(division)"
              >Manage seedings</button>
              <NuxtLink
                :to="`/tournaments/${id}/divisions/${division.id}/planner`"
                class="btn btn-sm btn-secondary"
              >Plan structure</NuxtLink>
            </div>
          </div>

          <!-- Enrolled teams -->
          <table v-if="division.teamEntries.length" class="team-table">
            <thead>
              <tr>
                <th>Team</th>
                <th>Seeding</th>
                <th>Type</th>
                <th class="actions-col"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="entry in division.teamEntries" :key="entry.id">
                <td class="name-cell">{{ entry.team.name }}</td>
                <td class="seed-cell">{{ entry.seed ?? '—' }}</td>
                <td>
                  <span :class="['badge', entry.team.type === 'national' ? 'badge-national' : 'badge-club']">
                    {{ entry.team.type === 'national' ? 'National' : 'Club' }}
                  </span>
                </td>
                <td class="actions-cell">
                  <button
                    class="btn btn-sm btn-danger"
                    :disabled="removing[entry.teamId]"
                    @click="removeTeam(division, entry.teamId)"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-else class="no-teams">No teams enrolled yet.</p>

          <!-- Add team row -->
          <div class="add-team-row">
            <select
              v-model="selectedTeamId[division.id]"
              class="team-select"
              :disabled="availableTeams(division).length === 0"
            >
              <option value="" disabled selected>
                {{ availableTeams(division).length === 0 ? 'All teams enrolled' : 'Select a team…' }}
              </option>
              <option v-for="team in availableTeams(division)" :key="team.id" :value="team.id">
                {{ team.name }} ({{ team.abbreviation }})
              </option>
            </select>
            <input
              v-model="selectedSeed[division.id]"
              class="seed-add-input"
              type="text"
              placeholder="Seed (e.g. 1)"
              :disabled="!selectedTeamId[division.id]"
            />
            <button
              class="btn btn-primary"
              :disabled="!selectedTeamId[division.id] || adding[division.id]"
              @click="addTeam(division)"
            >
              {{ adding[division.id] ? 'Adding…' : 'Add team' }}
            </button>
          </div>
        </section>
      </div>
    </template>

    <!-- Seedings modal -->
    <Teleport to="body">
      <div v-if="showSeedingModal" class="overlay" @click.self="showSeedingModal = false">
        <div class="modal" role="dialog" aria-modal="true">
          <h2>Seedings — {{ seedingDivision?.name }}</h2>
          <p class="modal-hint">Enter each team's seed. Use numbers (1, 2, 3…) or strings (WR1, ER2…). Leave blank to clear.</p>

          <div class="seeding-list">
            <div
              v-for="entry in seedingDivision?.teamEntries"
              :key="entry.teamId"
              class="seeding-row"
            >
              <span class="seeding-team-name">{{ entry.team.name }}</span>
              <input
                v-model="seedingDraft[entry.teamId]"
                class="seeding-input"
                type="text"
                placeholder="—"
              />
            </div>
          </div>

          <p v-if="seedingError" class="error-msg">{{ seedingError }}</p>

          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="savingSeeds" @click="showSeedingModal = false">Cancel</button>
            <button class="btn btn-primary" :disabled="savingSeeds" @click="saveSeedings">
              {{ savingSeeds ? 'Saving…' : 'Save seedings' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.page {
  max-width: 760px;
  margin: 0 auto;
  padding: 1.5rem 1.5rem 3rem;
}

.breadcrumb {
  margin-bottom: 1.25rem;
  font-size: 0.875rem;
}

.breadcrumb a {
  color: #6b7280;
  text-decoration: none;
}

.breadcrumb a:hover { color: #111827; }

.page-header { margin-bottom: 2rem; }

.page-header h1 { margin: 0 0 0.5rem; font-size: 1.75rem; font-weight: 700; }

.event-meta {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #6b7280;
  font-size: 0.9375rem;
}

.badge {
  display: inline-block;
  padding: 0.2em 0.55em;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
}

.badge-type     { background: #f3f4f6; color: #374151; }
.badge-public   { background: #dcfce7; color: #166534; }
.badge-private  { background: #f3f4f6; color: #6b7280; }
.badge-club     { background: #f3f4f6; color: #374151; }
.badge-national { background: #fef9c3; color: #854d0e; }

.empty {
  padding: 3rem 1rem;
  text-align: center;
  color: #6b7280;
  border: 2px dashed #e5e7eb;
  border-radius: 8px;
}

.empty a { color: #2563eb; }

/* Division cards */
.divisions { display: flex; flex-direction: column; gap: 1.5rem; }

.division-card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 1.25rem 1.5rem;
}

.division-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.division-actions { display: flex; gap: 0.375rem; }

.division-title {
  margin: 0;
  font-size: 1.0625rem;
  font-weight: 600;
  color: #111827;
}

.btn-secondary { background: #e5e7eb; color: #374151; text-decoration: none; }

/* Team table */
.team-table { width: 100%; border-collapse: collapse; font-size: 0.9375rem; margin-bottom: 1rem; }

.team-table th,
.team-table td {
  padding: 0.5rem 0.75rem;
  text-align: left;
  border-bottom: 1px solid #f3f4f6;
}

.team-table th {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #9ca3af;
}

.name-cell   { font-weight: 500; }
.seed-cell   { width: 6rem; font-family: monospace; color: #6b7280; }
.actions-col { width: 1%; white-space: nowrap; }
.actions-cell { display: flex; justify-content: flex-end; }

.no-teams { margin: 0 0 1rem; color: #9ca3af; font-size: 0.875rem; }

/* Add team row */
.add-team-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  padding-top: 0.5rem;
  border-top: 1px solid #f3f4f6;
}

.team-select {
  flex: 1;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.9375rem;
  background: #fff;
  outline: none;
  transition: border-color 0.15s;
}

.team-select:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.team-select:disabled { background: #f9fafb; color: #9ca3af; }

.seed-add-input {
  width: 7.5rem;
  flex-shrink: 0;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.9375rem;
  font-family: monospace;
  background: #fff;
  outline: none;
  transition: border-color 0.15s;
}

.seed-add-input:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.seed-add-input:disabled { background: #f9fafb; color: #9ca3af; }

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 6px;
  font-size: 0.9375rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: filter 0.1s;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn:not(:disabled):hover { filter: brightness(0.92); }

.btn-sm        { padding: 0.3125rem 0.6875rem; font-size: 0.8125rem; }
.btn-primary   { background: #2563eb; color: #fff; }
.btn-danger    { background: #dc2626; color: #fff; }

/* Modal */
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
  padding: 1rem;
}

.modal {
  background: #fff;
  border-radius: 10px;
  padding: 1.75rem 2rem;
  width: 100%;
  max-width: 480px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.modal h2 { margin: 0 0 0.375rem; font-size: 1.25rem; font-weight: 700; }

.modal-hint { margin: 0 0 1.25rem; font-size: 0.875rem; color: #6b7280; }

.seeding-list { display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 1.25rem; }

.seeding-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.seeding-team-name {
  flex: 1;
  font-size: 0.9375rem;
  font-weight: 500;
  color: #111827;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.seeding-input {
  width: 7rem;
  flex-shrink: 0;
  padding: 0.375rem 0.625rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.9375rem;
  font-family: monospace;
  text-align: center;
  outline: none;
  transition: border-color 0.15s;
}

.seeding-input:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.modal-actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
.error-msg { color: #dc2626; font-size: 0.875rem; margin: 0 0 0.75rem; }
</style>
