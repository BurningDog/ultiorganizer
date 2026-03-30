<script setup lang="ts">
type TeamType = 'club' | 'national'

interface Club {
  id: string
  name: string
}

interface Team {
  id: string
  name: string
  abbreviation: string
  type: TeamType
  divisionType: string | null
  clubId: string | null
  club: Club | null
}

const TEAM_TYPE_LABELS: Record<TeamType, string> = {
  club:     'Club',
  national: 'National',
}

const DIVISION_SHORT: Record<string, string> = {
  open:                'Open',
  women:               "Women's",
  mixed:               'Mixed',
  masters_open:        'M. Open',
  masters_women:       "M. Women's",
  masters_mixed:       'M. Mixed',
  grand_masters_open:  'GM Open',
  grand_masters_women: "GM Women's",
  grand_masters_mixed: 'GM Mixed',
  ggm_open:            'GGM Open',
  ggm_women:           "GGM Women's",
  ggm_mixed:           'GGM Mixed',
  u19_open:            'U19 Open',
  u19_women:           "U19 Women's",
  u19_mixed:           'U19 Mixed',
  u23_open:            'U23 Open',
  u23_women:           "U23 Women's",
  u23_mixed:           'U23 Mixed',
}

const DIVISION_GROUPS = [
  { label: 'Any',               types: ['open',              'women',              'mixed'             ] },
  { label: 'Masters',           types: ['masters_open',       'masters_women',       'masters_mixed'      ] },
  { label: 'Grand Masters',     types: ['grand_masters_open', 'grand_masters_women', 'grand_masters_mixed'] },
  { label: 'Gt. Grand Masters', types: ['ggm_open',           'ggm_women',           'ggm_mixed'          ] },
  { label: 'U19',               types: ['u19_open',           'u19_women',           'u19_mixed'          ] },
  { label: 'U23',               types: ['u23_open',           'u23_women',           'u23_mixed'          ] },
]

// ── Data ──────────────────────────────────────────────────────────────────────

const { data: teams, refresh } = await useFetch<Team[]>('/api/teams')
const { data: clubs }          = await useFetch<Club[]>('/api/clubs')

// ── Form modal ────────────────────────────────────────────────────────────────

const showFormModal = ref(false)
const isEditing = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const formError = ref('')

const form = reactive({
  name:         '',
  abbreviation: '',
  type:         'club' as TeamType,
  divisionType: null as string | null,
  clubId:       null as string | null,
})

function openAdd() {
  isEditing.value   = false
  editingId.value   = null
  form.name         = ''
  form.abbreviation = ''
  form.type         = 'club'
  form.divisionType = null
  form.clubId       = null
  formError.value   = ''
  showFormModal.value = true
}

function openEdit(team: Team) {
  isEditing.value     = true
  editingId.value     = team.id
  form.name           = team.name
  form.abbreviation   = team.abbreviation
  form.type           = team.type
  form.divisionType   = team.divisionType
  form.clubId         = team.clubId
  formError.value     = ''
  showFormModal.value = true
}

async function save() {
  if (!form.name.trim() || !form.abbreviation.trim()) {
    formError.value = 'Name and abbreviation are required.'
    return
  }
  saving.value    = true
  formError.value = ''
  try {
    const payload = { name: form.name.trim(), abbreviation: form.abbreviation.trim(), type: form.type, divisionType: form.divisionType, clubId: form.clubId || null }
    if (isEditing.value && editingId.value) {
      await $fetch(`/api/teams/${editingId.value}`, { method: 'PUT', body: payload })
    } else {
      await $fetch('/api/teams', { method: 'POST', body: payload })
    }
    showFormModal.value = false
    await refresh()
  } catch {
    formError.value = 'An error occurred. Please try again.'
  } finally {
    saving.value = false
  }
}

// ── Delete modal ──────────────────────────────────────────────────────────────

const showDeleteModal = ref(false)
const deleteTarget = ref<Team | null>(null)
const deleteConfirmText = ref('')
const deleting = ref(false)
const deleteError = ref('')

function openDelete(team: Team) {
  deleteTarget.value      = team
  deleteConfirmText.value = ''
  deleteError.value       = ''
  showDeleteModal.value   = true
}

async function confirmDelete() {
  if (deleteConfirmText.value !== 'Delete' || !deleteTarget.value) return
  deleting.value    = true
  deleteError.value = ''
  try {
    await $fetch(`/api/teams/${deleteTarget.value.id}`, { method: 'DELETE' })
    showDeleteModal.value = false
    deleteTarget.value    = null
    await refresh()
  } catch {
    deleteError.value = 'An error occurred. Please try again.'
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1>Teams</h1>
      <button class="btn btn-primary" @click="openAdd">+ Add team</button>
    </header>

    <div v-if="!teams || teams.length === 0" class="empty">
      No teams yet. Add one to get started.
    </div>

    <table v-else class="table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Club</th>
          <th>Abbrev.</th>
          <th>Division</th>
          <th>Type</th>
          <th class="actions-col"></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="team in teams" :key="team.id">
          <td class="name-cell">{{ team.name }}</td>
          <td>{{ team.club?.name ?? '—' }}</td>
          <td class="abbrev-cell">{{ team.abbreviation }}</td>
          <td>
            <span v-if="team.divisionType" class="badge badge-division">
              {{ DIVISION_SHORT[team.divisionType] ?? team.divisionType }}
            </span>
            <span v-else class="no-value">—</span>
          </td>
          <td>
            <span :class="['badge', team.type === 'national' ? 'badge-national' : 'badge-club']">
              {{ TEAM_TYPE_LABELS[team.type] }}
            </span>
          </td>
          <td class="actions-cell">
            <button class="btn btn-sm btn-secondary" @click="openEdit(team)">Edit</button>
            <button class="btn btn-sm btn-danger" @click="openDelete(team)">Delete</button>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- Add / Edit modal -->
    <Teleport to="body">
      <div v-if="showFormModal" class="overlay" @click.self="showFormModal = false">
        <div class="modal" role="dialog" aria-modal="true">
          <h2>{{ isEditing ? 'Edit team' : 'Add team' }}</h2>

          <div class="field">
            <label for="f-name">Name</label>
            <input id="f-name" v-model="form.name" type="text" placeholder="Team name" autofocus />
          </div>

          <div class="field">
            <label for="f-abbrev">Abbreviation</label>
            <input id="f-abbrev" v-model="form.abbreviation" type="text" placeholder="e.g. ZPH" />
          </div>

          <div class="field">
            <label for="f-club">Club</label>
            <select id="f-club" v-model="form.clubId">
              <option :value="null">— None —</option>
              <option v-for="c in clubs ?? []" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </div>

          <div class="field">
            <label for="f-type">Type</label>
            <select id="f-type" v-model="form.type">
              <option value="club">Club</option>
              <option value="national">National</option>
            </select>
          </div>

          <div class="field">
            <label for="f-division">Division</label>
            <select id="f-division" v-model="form.divisionType">
              <option :value="null">— None —</option>
              <optgroup v-for="group in DIVISION_GROUPS" :key="group.label" :label="group.label">
                <option v-for="type in group.types" :key="type" :value="type">
                  {{ DIVISION_SHORT[type] }}
                </option>
              </optgroup>
            </select>
          </div>

          <p v-if="formError" class="error-msg">{{ formError }}</p>

          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="saving" @click="showFormModal = false">Cancel</button>
            <button class="btn btn-primary" :disabled="saving" @click="save">
              {{ saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add team' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Delete confirmation modal -->
    <Teleport to="body">
      <div v-if="showDeleteModal" class="overlay" @click.self="showDeleteModal = false">
        <div class="modal modal-danger" role="dialog" aria-modal="true">
          <h2>Delete team</h2>
          <p>
            You are about to permanently delete
            <strong>{{ deleteTarget?.name }}</strong>.
            This cannot be undone.
          </p>
          <p>Type <strong>Delete</strong> to confirm:</p>
          <input
            v-model="deleteConfirmText"
            type="text"
            placeholder="Delete"
            autofocus
            @keyup.enter="confirmDelete"
          />
          <p v-if="deleteError" class="error-msg">{{ deleteError }}</p>
          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="deleting" @click="showDeleteModal = false">Cancel</button>
            <button
              class="btn btn-danger"
              :disabled="deleteConfirmText !== 'Delete' || deleting"
              @click="confirmDelete"
            >
              {{ deleting ? 'Deleting…' : 'Delete team' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.page {
  max-width: 680px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.page-header h1 { margin: 0; font-size: 1.75rem; font-weight: 700; }

.table { width: 100%; border-collapse: collapse; font-size: 0.9375rem; }

.table th,
.table td {
  padding: 0.625rem 0.875rem;
  text-align: left;
  border-bottom: 1px solid #e5e7eb;
}

.table th {
  font-size: 0.8125rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #6b7280;
  background: #f9fafb;
}

.table tbody tr:hover { background: #f3f4f6; }

.name-cell   { font-weight: 500; }
.abbrev-cell { font-family: monospace; color: #6b7280; }

.actions-col { width: 1%; white-space: nowrap; }

.actions-cell { display: flex; gap: 0.375rem; justify-content: flex-end; }

.badge {
  display: inline-block;
  padding: 0.2em 0.55em;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
}

.badge-club     { background: #f3f4f6; color: #374151; }
.badge-national { background: #fef9c3; color: #854d0e; }
.badge-division { background: #eff6ff; color: #1d4ed8; }

.no-value { color: #9ca3af; }

.empty {
  padding: 3rem 1rem;
  text-align: center;
  color: #6b7280;
  border: 2px dashed #e5e7eb;
  border-radius: 8px;
}

.btn {
  display: inline-flex;
  align-items: center;
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 6px;
  font-size: 0.9375rem;
  font-weight: 500;
  cursor: pointer;
  transition: filter 0.1s;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn:not(:disabled):hover { filter: brightness(0.92); }

.btn-sm        { padding: 0.3125rem 0.6875rem; font-size: 0.8125rem; }
.btn-primary   { background: #2563eb; color: #fff; }
.btn-secondary { background: #e5e7eb; color: #374151; }
.btn-danger    { background: #dc2626; color: #fff; }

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
  max-width: 420px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.modal h2 { margin: 0 0 1.25rem; font-size: 1.25rem; font-weight: 700; }
.modal-danger h2 { color: #dc2626; }

.field { display: flex; flex-direction: column; gap: 0.375rem; margin-bottom: 1rem; }

.field label { font-size: 0.875rem; font-weight: 500; color: #374151; }

.field input[type="text"],
.field select {
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.9375rem;
  width: 100%;
  outline: none;
  background: #fff;
  transition: border-color 0.15s;
}

.field input:focus,
.field select:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.modal-danger input[type="text"] {
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.9375rem;
  width: 100%;
  outline: none;
  margin-bottom: 1rem;
}

.modal-danger input[type="text"]:focus {
  border-color: #dc2626;
  box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.15);
}

.modal-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1.25rem; }

.error-msg { color: #dc2626; font-size: 0.875rem; margin: 0 0 0.5rem; }
</style>
