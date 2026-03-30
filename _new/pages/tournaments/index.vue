<script setup lang="ts">
interface Season {
  id: string
  name: string
  startDate: string
  endDate: string
  isPublic: boolean
  createdAt: string
  updatedAt: string
}

const { data: seasons, refresh } = await useFetch<Season[]>('/api/seasons')

// ── Form modal ──────────────────────────────────────────────────────────────
const showFormModal = ref(false)
const isEditing = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const formError = ref('')

const form = reactive({
  name: '',
  startDate: '',
  endDate: '',
  isPublic: false,
})

function openAdd() {
  isEditing.value = false
  editingId.value = null
  form.name = ''
  form.startDate = ''
  form.endDate = ''
  form.isPublic = false
  formError.value = ''
  showFormModal.value = true
}

function openEdit(season: Season) {
  isEditing.value = true
  editingId.value = season.id
  form.name = season.name
  form.startDate = season.startDate.substring(0, 10)
  form.endDate = season.endDate.substring(0, 10)
  form.isPublic = season.isPublic
  formError.value = ''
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
      name: form.name.trim(),
      startDate: new Date(form.startDate).toISOString(),
      endDate: new Date(form.endDate).toISOString(),
      isPublic: form.isPublic,
    }
    if (isEditing.value && editingId.value) {
      await $fetch(`/api/seasons/${editingId.value}`, { method: 'PUT', body: payload })
    } else {
      await $fetch('/api/seasons', { method: 'POST', body: payload })
    }
    showFormModal.value = false
    await refresh()
  } catch {
    formError.value = 'An error occurred. Please try again.'
  } finally {
    saving.value = false
  }
}

// ── Delete modal ─────────────────────────────────────────────────────────────
const showDeleteModal = ref(false)
const deleteTarget = ref<Season | null>(null)
const deleteConfirmText = ref('')
const deleting = ref(false)
const deleteError = ref('')

function openDelete(season: Season) {
  deleteTarget.value = season
  deleteConfirmText.value = ''
  deleteError.value = ''
  showDeleteModal.value = true
}

async function confirmDelete() {
  if (deleteConfirmText.value !== 'Delete' || !deleteTarget.value) return
  deleting.value = true
  deleteError.value = ''
  try {
    await $fetch(`/api/seasons/${deleteTarget.value.id}`, { method: 'DELETE' })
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
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1>Tournaments</h1>
      <button class="btn btn-primary" @click="openAdd">+ Add tournament</button>
    </header>

    <div v-if="!seasons || seasons.length === 0" class="empty">
      No tournaments yet. Add one to get started.
    </div>

    <table v-else class="table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Start</th>
          <th>End</th>
          <th>Public</th>
          <th class="actions-col"></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="season in seasons" :key="season.id">
          <td class="name-cell">{{ season.name }}</td>
          <td>{{ formatDate(season.startDate) }}</td>
          <td>{{ formatDate(season.endDate) }}</td>
          <td>
            <span :class="['badge', season.isPublic ? 'badge-public' : 'badge-private']">
              {{ season.isPublic ? 'Public' : 'Private' }}
            </span>
          </td>
          <td class="actions-cell">
            <button class="btn btn-sm btn-secondary" @click="openEdit(season)">Edit</button>
            <button class="btn btn-sm btn-danger" @click="openDelete(season)">Delete</button>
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
  max-width: 860px;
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
}

.table th {
  font-size: 0.8125rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #6b7280;
  background: #f9fafb;
}

.table tbody tr:hover {
  background: #f3f4f6;
}

.name-cell { font-weight: 500; }

.actions-col { width: 1%; white-space: nowrap; }

.actions-cell {
  display: flex;
  gap: 0.375rem;
  justify-content: flex-end;
}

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
}

.modal {
  background: #fff;
  border-radius: 10px;
  padding: 1.75rem 2rem;
  width: 100%;
  max-width: 480px;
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
input[type="text"]:not(.field input),
input[type="date"]:not(.field input) {
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.9375rem;
  width: 100%;
  outline: none;
  transition: border-color 0.15s;
}

.field input:focus,
input[type="text"]:focus {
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
