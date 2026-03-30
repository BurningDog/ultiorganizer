<script setup lang="ts">
type EventType = 'league' | 'regionals' | 'nationals' | 'club_worlds' | 'worlds' | 'friendly'

interface Division {
  id: string
  type: string
  name: string
  ordering: number
}

interface TournamentEvent {
  id: string
  name: string
  type: EventType
  startDate: string
  endDate: string
  isPublic: boolean
  divisions: Division[]
}

// ── Division metadata ─────────────────────────────────────────────────────────

const EVENT_TYPE_LABELS: Record<EventType, string> = {
  league:      'League',
  regionals:   'Regionals',
  nationals:   'Nationals',
  club_worlds: 'Club Worlds',
  worlds:      'Worlds',
  friendly:    'Friendly',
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
  { label: '',                    types: ['open',               'women',               'mixed'              ] },
  { label: 'Masters',             types: ['masters_open',        'masters_women',        'masters_mixed'       ] },
  { label: 'Grand Masters',       types: ['grand_masters_open',  'grand_masters_women',  'grand_masters_mixed' ] },
  { label: 'Great Grand Masters', types: ['ggm_open',            'ggm_women',            'ggm_mixed'           ] },
  { label: 'U19',                 types: ['u19_open',            'u19_women',            'u19_mixed'           ] },
  { label: 'U23',                 types: ['u23_open',            'u23_women',            'u23_mixed'           ] },
]

// ── Data ──────────────────────────────────────────────────────────────────────

const { data: events, refresh } = await useFetch<TournamentEvent[]>('/api/events')

// ── Form modal ────────────────────────────────────────────────────────────────

const showFormModal = ref(false)
const isEditing = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const formError = ref('')

const form = reactive({
  name:      '',
  type:      'regionals' as EventType,
  startDate: '',
  endDate:   '',
  isPublic:  false,
  divisions: [] as string[],
})

function openAdd() {
  isEditing.value = false
  editingId.value = null
  form.name      = ''
  form.type      = 'regionals'
  form.startDate = ''
  form.endDate   = ''
  form.isPublic  = false
  form.divisions = []
  formError.value = ''
  showFormModal.value = true
}

function openEdit(ev: TournamentEvent) {
  isEditing.value    = true
  editingId.value    = ev.id
  form.name          = ev.name
  form.type          = ev.type
  form.startDate     = ev.startDate.substring(0, 10)
  form.endDate       = ev.endDate.substring(0, 10)
  form.isPublic      = ev.isPublic
  form.divisions     = ev.divisions.map(d => d.type)
  formError.value    = ''
  showFormModal.value = true
}

async function save() {
  if (!form.name.trim() || !form.startDate || !form.endDate) {
    formError.value = 'Name, start date, and end date are required.'
    return
  }
  saving.value = true
  formError.value = ''
  try {
    const payload = {
      name:      form.name.trim(),
      type:      form.type,
      startDate: new Date(form.startDate).toISOString(),
      endDate:   new Date(form.endDate).toISOString(),
      isPublic:  form.isPublic,
      divisions: form.divisions,
    }
    if (isEditing.value && editingId.value) {
      await $fetch(`/api/events/${editingId.value}`, { method: 'PUT', body: payload })
    } else {
      await $fetch('/api/events', { method: 'POST', body: payload })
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
const deleteTarget = ref<TournamentEvent | null>(null)
const deleteConfirmText = ref('')
const deleting = ref(false)
const deleteError = ref('')

function openDelete(ev: TournamentEvent) {
  deleteTarget.value     = ev
  deleteConfirmText.value = ''
  deleteError.value      = ''
  showDeleteModal.value  = true
}

async function confirmDelete() {
  if (deleteConfirmText.value !== 'Delete' || !deleteTarget.value) return
  deleting.value = true
  deleteError.value = ''
  try {
    await $fetch(`/api/events/${deleteTarget.value.id}`, { method: 'DELETE' })
    showDeleteModal.value = false
    deleteTarget.value = null
    await refresh()
  } catch {
    deleteError.value = 'An error occurred. Please try again.'
  } finally {
    deleting.value = false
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
    <header class="page-header">
      <h1>Tournaments</h1>
      <button class="btn btn-primary" @click="openAdd">+ Add tournament</button>
    </header>

    <div v-if="!events || events.length === 0" class="empty">
      No tournaments yet. Add one to get started.
    </div>

    <table v-else class="table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Type</th>
          <th>Start</th>
          <th>End</th>
          <th>Divisions</th>
          <th>Public</th>
          <th class="actions-col"></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="ev in events" :key="ev.id">
          <td class="name-cell">
            <NuxtLink :to="`/tournaments/${ev.id}`" class="event-link">{{ ev.name }}</NuxtLink>
          </td>
          <td>
            <span class="badge badge-type">{{ EVENT_TYPE_LABELS[ev.type] }}</span>
          </td>
          <td>{{ formatDate(ev.startDate) }}</td>
          <td>{{ formatDate(ev.endDate) }}</td>
          <td>
            <div v-if="ev.divisions.length" class="division-tags">
              <span v-for="d in ev.divisions" :key="d.id" class="division-tag">
                {{ DIVISION_SHORT[d.type] ?? d.type }}
              </span>
            </div>
            <span v-else class="no-divisions">—</span>
          </td>
          <td>
            <span :class="['badge', ev.isPublic ? 'badge-public' : 'badge-private']">
              {{ ev.isPublic ? 'Public' : 'Private' }}
            </span>
          </td>
          <td class="actions-cell">
            <button class="btn btn-sm btn-secondary" @click="openEdit(ev)">Edit</button>
            <button class="btn btn-sm btn-danger" @click="openDelete(ev)">Delete</button>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- Add / Edit modal -->
    <Teleport to="body">
      <div v-if="showFormModal" class="overlay" @click.self="showFormModal = false">
        <div class="modal" role="dialog" aria-modal="true">
          <h2>{{ isEditing ? 'Edit tournament' : 'Add tournament' }}</h2>

          <div class="field">
            <label for="f-name">Name</label>
            <input id="f-name" v-model="form.name" type="text" placeholder="Tournament name" autofocus />
          </div>

          <div class="field">
            <label for="f-type">Type</label>
            <select id="f-type" v-model="form.type">
              <option v-for="(label, value) in EVENT_TYPE_LABELS" :key="value" :value="value">
                {{ label }}
              </option>
            </select>
          </div>

          <div class="field-row">
            <div class="field">
              <label for="f-start">Start date</label>
              <input id="f-start" v-model="form.startDate" type="date" />
            </div>
            <div class="field">
              <label for="f-end">End date</label>
              <input id="f-end" v-model="form.endDate" type="date" />
            </div>
          </div>

          <div class="field field-checkbox">
            <input id="f-public" v-model="form.isPublic" type="checkbox" />
            <label for="f-public">Publicly visible</label>
          </div>

          <!-- Division picker -->
          <div class="field">
            <label>Divisions</label>
            <div class="division-grid">
              <div class="division-grid-header">
                <span></span>
                <span>Open</span>
                <span>Women's</span>
                <span>Mixed</span>
              </div>
              <div v-for="group in DIVISION_GROUPS" :key="group.label" class="division-grid-row">
                <span class="division-group-label">{{ group.label }}</span>
                <label v-for="type in group.types" :key="type" class="division-checkbox">
                  <input v-model="form.divisions" type="checkbox" :value="type" />
                </label>
              </div>
            </div>
          </div>

          <p v-if="formError" class="error-msg">{{ formError }}</p>

          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="saving" @click="showFormModal = false">Cancel</button>
            <button class="btn btn-primary" :disabled="saving" @click="save">
              {{ saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add tournament' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Delete confirmation modal -->
    <Teleport to="body">
      <div v-if="showDeleteModal" class="overlay" @click.self="showDeleteModal = false">
        <div class="modal modal-danger" role="dialog" aria-modal="true">
          <h2>Delete tournament</h2>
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
              {{ deleting ? 'Deleting…' : 'Delete tournament' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
*, *::before, *::after { box-sizing: border-box; }

.page {
  max-width: 980px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
  font-family: system-ui, sans-serif;
  color: #1a1a1a;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.page-header h1 {
  margin: 0;
  font-size: 1.75rem;
  font-weight: 700;
}

/* Table */
.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9375rem;
}

.table th,
.table td {
  padding: 0.625rem 0.875rem;
  text-align: left;
  border-bottom: 1px solid #e5e7eb;
  vertical-align: top;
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

.name-cell { font-weight: 500; }

.event-link { color: inherit; text-decoration: none; }
.event-link:hover { color: #2563eb; text-decoration: underline; }

.actions-col { width: 1%; white-space: nowrap; }

.actions-cell {
  display: flex;
  gap: 0.375rem;
  justify-content: flex-end;
}

/* Division tags in table */
.division-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.division-tag {
  display: inline-block;
  padding: 0.15em 0.5em;
  background: #eff6ff;
  color: #1d4ed8;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
}

.no-divisions { color: #9ca3af; }

/* Badges */
.badge {
  display: inline-block;
  padding: 0.2em 0.55em;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
}

.badge-public  { background: #dcfce7; color: #166534; }
.badge-private { background: #f3f4f6; color: #6b7280; }
.badge-type    { background: #f3f4f6; color: #374151; }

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
  transition: filter 0.1s;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn:not(:disabled):hover { filter: brightness(0.92); }

.btn-sm { padding: 0.3125rem 0.6875rem; font-size: 0.8125rem; }

.btn-primary   { background: #2563eb; color: #fff; }
.btn-secondary { background: #e5e7eb; color: #374151; }
.btn-danger    { background: #dc2626; color: #fff; }

/* Empty state */
.empty {
  padding: 3rem 1rem;
  text-align: center;
  color: #6b7280;
  border: 2px dashed #e5e7eb;
  border-radius: 8px;
}

/* Modal overlay */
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
  max-width: 560px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.modal h2 {
  margin: 0 0 1.25rem;
  font-size: 1.25rem;
  font-weight: 700;
}

.modal-danger h2 { color: #dc2626; }

/* Form fields */
.field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  margin-bottom: 1rem;
}

.field label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
}

.field input[type="text"],
.field input[type="date"],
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

.field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.field-checkbox {
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.field-checkbox input[type="checkbox"] {
  width: 1rem;
  height: 1rem;
  cursor: pointer;
}

.field-checkbox label {
  cursor: pointer;
  margin: 0;
}

/* Division grid */
.division-grid {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  overflow: hidden;
  font-size: 0.875rem;
}

.division-grid-header,
.division-grid-row {
  display: grid;
  grid-template-columns: 8.5rem 1fr 1fr 1fr;
  align-items: center;
}

.division-grid-header {
  background: #f9fafb;
  padding: 0.375rem 0.75rem;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #6b7280;
  border-bottom: 1px solid #e5e7eb;
}

.division-grid-header span,
.division-grid-row span,
.division-grid-row label {
  display: flex;
  align-items: center;
  justify-content: center;
}

.division-grid-header span:first-child { justify-content: flex-start; }

.division-grid-row {
  padding: 0.375rem 0.75rem;
  border-bottom: 1px solid #f3f4f6;
}

.division-grid-row:last-child { border-bottom: none; }

.division-grid-row:nth-child(even) { background: #fafafa; }

.division-group-label {
  font-weight: 500;
  color: #374151;
  justify-content: flex-start !important;
}

.division-checkbox {
  cursor: pointer;
}

.division-checkbox input[type="checkbox"] {
  width: 1rem;
  height: 1rem;
  cursor: pointer;
}

/* Delete confirm input */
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

/* Modal actions */
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1.25rem;
}

.error-msg {
  color: #dc2626;
  font-size: 0.875rem;
  margin: 0 0 0.5rem;
}
</style>
