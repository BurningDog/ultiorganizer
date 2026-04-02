<script setup lang="ts">
interface Person {
  id: string
  firstName: string
  lastName: string
  email: string | null
  dateOfBirth: string | null
}

// ── Data ──────────────────────────────────────────────────────────────────────

const { data: persons, refresh } = await useFetch<Person[]>('/api/persons')

// ── Form modal ────────────────────────────────────────────────────────────────

const showFormModal = ref(false)
const isEditing     = ref(false)
const editingId     = ref<string | null>(null)
const saving        = ref(false)
const formError     = ref('')

const form = reactive({
  firstName:   '',
  lastName:    '',
  email:       '',
  dateOfBirth: '',
})

function openAdd() {
  isEditing.value      = false
  editingId.value      = null
  form.firstName       = ''
  form.lastName        = ''
  form.email           = ''
  form.dateOfBirth     = ''
  formError.value      = ''
  showFormModal.value  = true
}

function openEdit(person: Person) {
  isEditing.value      = true
  editingId.value      = person.id
  form.firstName       = person.firstName
  form.lastName        = person.lastName
  form.email           = person.email       ?? ''
  form.dateOfBirth     = person.dateOfBirth ? person.dateOfBirth.substring(0, 10) : ''
  formError.value      = ''
  showFormModal.value  = true
}

async function save() {
  if (!form.firstName.trim() || !form.lastName.trim()) {
    formError.value = 'First name and last name are required.'
    return
  }
  saving.value    = true
  formError.value = ''
  try {
    const payload = {
      firstName:   form.firstName.trim(),
      lastName:    form.lastName.trim(),
      email:       form.email.trim()       || null,
      dateOfBirth: form.dateOfBirth        || null,
    }
    if (isEditing.value && editingId.value) {
      await $fetch(`/api/persons/${editingId.value}`, { method: 'PUT', body: payload })
    } else {
      await $fetch('/api/persons', { method: 'POST', body: payload })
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

const showDeleteModal   = ref(false)
const deleteTarget      = ref<Person | null>(null)
const deleteConfirmText = ref('')
const deleting          = ref(false)
const deleteError       = ref('')

function openDelete(person: Person) {
  deleteTarget.value      = person
  deleteConfirmText.value = ''
  deleteError.value       = ''
  showDeleteModal.value   = true
}

async function confirmDelete() {
  if (deleteConfirmText.value !== 'Delete' || !deleteTarget.value) return
  deleting.value    = true
  deleteError.value = ''
  try {
    await $fetch(`/api/persons/${deleteTarget.value.id}`, { method: 'DELETE' })
    showDeleteModal.value = false
    deleteTarget.value    = null
    await refresh()
  } catch {
    deleteError.value = 'An error occurred. Please try again.'
  } finally {
    deleting.value = false
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' })
}

const search = ref('')

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return persons.value ?? []
  return (persons.value ?? []).filter(p =>
    `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
    p.email?.toLowerCase().includes(q)
  )
})
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1>Persons</h1>
      <button class="btn btn-primary" @click="openAdd">+ Add person</button>
    </header>

    <div class="toolbar">
      <input v-model="search" type="text" class="search-input" placeholder="Search by name or email…" />
    </div>

    <div v-if="!persons || persons.length === 0" class="empty">
      No persons yet. Add one to get started.
    </div>

    <template v-else>
      <div v-if="filtered.length === 0" class="empty">
        No results for "{{ search }}".
      </div>

      <table v-else class="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Date of birth</th>
            <th class="actions-col"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="person in filtered" :key="person.id">
            <td class="name-cell">{{ person.lastName }}, {{ person.firstName }}</td>
            <td class="email-cell">{{ person.email ?? '—' }}</td>
            <td>{{ formatDate(person.dateOfBirth) }}</td>
            <td class="actions-cell">
              <button class="btn btn-sm btn-secondary" @click="openEdit(person)">Edit</button>
              <button class="btn btn-sm btn-danger" @click="openDelete(person)">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </template>

    <!-- Add / Edit modal -->
    <Teleport to="body">
      <div v-if="showFormModal" class="overlay" @click.self="showFormModal = false">
        <div class="modal" role="dialog" aria-modal="true">
          <h2>{{ isEditing ? 'Edit person' : 'Add person' }}</h2>

          <div class="field-row">
            <div class="field">
              <label for="f-first">First name</label>
              <input id="f-first" v-model="form.firstName" type="text" autofocus />
            </div>
            <div class="field">
              <label for="f-last">Last name</label>
              <input id="f-last" v-model="form.lastName" type="text" />
            </div>
          </div>

          <div class="field">
            <label for="f-email">Email</label>
            <input id="f-email" v-model="form.email" type="email" placeholder="Optional" />
          </div>

          <div class="field">
            <label for="f-dob">Date of birth</label>
            <input id="f-dob" v-model="form.dateOfBirth" type="date" />
          </div>

          <p v-if="formError" class="error-msg">{{ formError }}</p>

          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="saving" @click="showFormModal = false">Cancel</button>
            <button class="btn btn-primary" :disabled="saving" @click="save">
              {{ saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add person' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Delete confirmation modal -->
    <Teleport to="body">
      <div v-if="showDeleteModal" class="overlay" @click.self="showDeleteModal = false">
        <div class="modal modal-danger" role="dialog" aria-modal="true">
          <h2>Delete person</h2>
          <p>
            You are about to permanently delete
            <strong>{{ deleteTarget?.firstName }} {{ deleteTarget?.lastName }}</strong>.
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
              {{ deleting ? 'Deleting…' : 'Delete person' }}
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
  padding: 2rem 1.5rem;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.page-header h1 { margin: 0; font-size: 1.75rem; font-weight: 700; }

.toolbar { margin-bottom: 1.25rem; }

.search-input {
  width: 100%;
  max-width: 360px;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.9375rem;
  outline: none;
  transition: border-color 0.15s;
}

.search-input:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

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

.name-cell  { font-weight: 500; }
.email-cell { color: #6b7280; font-size: 0.875rem; }

.actions-col  { width: 1%; white-space: nowrap; }
.actions-cell { display: flex; gap: 0.375rem; justify-content: flex-end; }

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
  max-width: 460px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.modal h2 { margin: 0 0 1.25rem; font-size: 1.25rem; font-weight: 700; }
.modal-danger h2 { color: #dc2626; }

.field { display: flex; flex-direction: column; gap: 0.375rem; margin-bottom: 1rem; }

.field label { font-size: 0.875rem; font-weight: 500; color: #374151; }

.field input {
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.9375rem;
  width: 100%;
  outline: none;
  transition: border-color 0.15s;
}

.field input:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }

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
