<script setup lang="ts">
interface Field {
  id: string
  name: string
}

interface Venue {
  id: string
  name: string
  address: string | null
  fields: Field[]
}

// ── Data ──────────────────────────────────────────────────────────────────────

const route = useRoute()
const id    = route.params.id as string

const { data: venue, refresh } = await useFetch<Venue>(`/api/venues/${id}`)

// ── Edit venue inline ─────────────────────────────────────────────────────────

const showEditModal = ref(false)
const saving        = ref(false)
const editError     = ref('')

const editForm = reactive({ name: '', address: '' })

function openEdit() {
  editForm.name    = venue.value?.name    ?? ''
  editForm.address = venue.value?.address ?? ''
  editError.value  = ''
  showEditModal.value = true
}

async function saveVenue() {
  if (!editForm.name.trim()) { editError.value = 'Name is required.'; return }
  saving.value    = true
  editError.value = ''
  try {
    await $fetch(`/api/venues/${id}`, {
      method: 'PUT',
      body: { name: editForm.name.trim(), address: editForm.address.trim() || null },
    })
    showEditModal.value = false
    await refresh()
  } catch {
    editError.value = 'An error occurred. Please try again.'
  } finally {
    saving.value = false
  }
}

// ── Delete venue ──────────────────────────────────────────────────────────────

const showDeleteVenueModal   = ref(false)
const deleteVenueConfirmText = ref('')
const deletingVenue          = ref(false)
const deleteVenueError       = ref('')

async function confirmDeleteVenue() {
  if (deleteVenueConfirmText.value !== 'Delete') return
  deletingVenue.value    = true
  deleteVenueError.value = ''
  try {
    await $fetch(`/api/venues/${id}`, { method: 'DELETE' })
    navigateTo('/venues')
  } catch {
    deleteVenueError.value = 'An error occurred. Please try again.'
    deletingVenue.value    = false
  }
}

// ── Add field ─────────────────────────────────────────────────────────────────

const newFieldName  = ref('')
const addingField   = ref(false)
const addFieldError = ref('')

async function addField() {
  if (!newFieldName.value.trim()) return
  addingField.value   = true
  addFieldError.value = ''
  try {
    await $fetch(`/api/venues/${id}/fields`, {
      method: 'POST',
      body: { name: newFieldName.value.trim() },
    })
    newFieldName.value = ''
    await refresh()
  } catch {
    addFieldError.value = 'An error occurred. Please try again.'
  } finally {
    addingField.value = false
  }
}

// ── Delete field ──────────────────────────────────────────────────────────────

const showDeleteFieldModal   = ref(false)
const deleteFieldTarget      = ref<Field | null>(null)
const deleteFieldConfirmText = ref('')
const deletingField          = ref(false)
const deleteFieldError       = ref('')

function openDeleteField(field: Field) {
  deleteFieldTarget.value      = field
  deleteFieldConfirmText.value = ''
  deleteFieldError.value       = ''
  showDeleteFieldModal.value   = true
}

async function confirmDeleteField() {
  if (deleteFieldConfirmText.value !== 'Delete' || !deleteFieldTarget.value) return
  deletingField.value    = true
  deleteFieldError.value = ''
  try {
    await $fetch(`/api/venues/${id}/fields/${deleteFieldTarget.value.id}`, { method: 'DELETE' })
    showDeleteFieldModal.value = false
    deleteFieldTarget.value    = null
    await refresh()
  } catch {
    deleteFieldError.value = 'An error occurred. Please try again.'
  } finally {
    deletingField.value = false
  }
}
</script>

<template>
  <div class="page">
    <div class="breadcrumb">
      <NuxtLink to="/venues">← Venues</NuxtLink>
    </div>

    <div v-if="!venue" class="empty">Venue not found.</div>

    <template v-else>
      <header class="page-header">
        <div>
          <h1>{{ venue.name }}</h1>
          <p v-if="venue.address" class="address">{{ venue.address }}</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" @click="openEdit">Edit venue</button>
          <button class="btn btn-danger" @click="showDeleteVenueModal = true">Delete venue</button>
        </div>
      </header>

      <!-- Fields -->
      <section class="section">
        <h2>Fields</h2>

        <table v-if="venue.fields.length" class="table">
          <thead>
            <tr>
              <th>Name</th>
              <th class="actions-col"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="field in venue.fields" :key="field.id">
              <td class="name-cell">{{ field.name }}</td>
              <td class="actions-cell">
                <button class="btn btn-sm btn-danger" @click="openDeleteField(field)">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else class="no-fields">No fields added yet.</p>

        <div class="add-field-row">
          <input
            v-model="newFieldName"
            type="text"
            class="field-input"
            placeholder="Field name (e.g. Field 1, Astro A)"
            @keyup.enter="addField"
          />
          <button class="btn btn-primary" :disabled="!newFieldName.trim() || addingField" @click="addField">
            {{ addingField ? 'Adding…' : 'Add field' }}
          </button>
        </div>
        <p v-if="addFieldError" class="error-msg">{{ addFieldError }}</p>
      </section>
    </template>

    <!-- Edit venue modal -->
    <Teleport to="body">
      <div v-if="showEditModal" class="overlay" @click.self="showEditModal = false">
        <div class="modal" role="dialog" aria-modal="true">
          <h2>Edit venue</h2>

          <div class="field">
            <label for="e-name">Name</label>
            <input id="e-name" v-model="editForm.name" type="text" autofocus />
          </div>

          <div class="field">
            <label for="e-address">Address</label>
            <textarea id="e-address" v-model="editForm.address" rows="2" placeholder="Street address, city…" />
          </div>

          <p v-if="editError" class="error-msg">{{ editError }}</p>

          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="saving" @click="showEditModal = false">Cancel</button>
            <button class="btn btn-primary" :disabled="saving" @click="saveVenue">
              {{ saving ? 'Saving…' : 'Save changes' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Delete venue modal -->
    <Teleport to="body">
      <div v-if="showDeleteVenueModal" class="overlay" @click.self="showDeleteVenueModal = false">
        <div class="modal modal-danger" role="dialog" aria-modal="true">
          <h2>Delete venue</h2>
          <p>
            You are about to permanently delete
            <strong>{{ venue?.name }}</strong>
            and all its fields. This cannot be undone.
          </p>
          <p>Type <strong>Delete</strong> to confirm:</p>
          <input
            v-model="deleteVenueConfirmText"
            type="text"
            placeholder="Delete"
            autofocus
            @keyup.enter="confirmDeleteVenue"
          />
          <p v-if="deleteVenueError" class="error-msg">{{ deleteVenueError }}</p>
          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="deletingVenue" @click="showDeleteVenueModal = false">Cancel</button>
            <button
              class="btn btn-danger"
              :disabled="deleteVenueConfirmText !== 'Delete' || deletingVenue"
              @click="confirmDeleteVenue"
            >
              {{ deletingVenue ? 'Deleting…' : 'Delete venue' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Delete field modal -->
    <Teleport to="body">
      <div v-if="showDeleteFieldModal" class="overlay" @click.self="showDeleteFieldModal = false">
        <div class="modal modal-danger" role="dialog" aria-modal="true">
          <h2>Delete field</h2>
          <p>
            You are about to permanently delete
            <strong>{{ deleteFieldTarget?.name }}</strong>.
            This cannot be undone.
          </p>
          <p>Type <strong>Delete</strong> to confirm:</p>
          <input
            v-model="deleteFieldConfirmText"
            type="text"
            placeholder="Delete"
            autofocus
            @keyup.enter="confirmDeleteField"
          />
          <p v-if="deleteFieldError" class="error-msg">{{ deleteFieldError }}</p>
          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="deletingField" @click="showDeleteFieldModal = false">Cancel</button>
            <button
              class="btn btn-danger"
              :disabled="deleteFieldConfirmText !== 'Delete' || deletingField"
              @click="confirmDeleteField"
            >
              {{ deletingField ? 'Deleting…' : 'Delete field' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.page {
  max-width: 620px;
  margin: 0 auto;
  padding: 1.5rem 1.5rem 3rem;
}

.breadcrumb { margin-bottom: 1.25rem; font-size: 0.875rem; }
.breadcrumb a { color: #6b7280; text-decoration: none; }
.breadcrumb a:hover { color: #111827; }

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2rem;
}

.page-header h1 { margin: 0 0 0.25rem; font-size: 1.75rem; font-weight: 700; }

.address { margin: 0; color: #6b7280; font-size: 0.9375rem; }

.header-actions { display: flex; gap: 0.5rem; flex-shrink: 0; }

/* Section */
.section h2 { margin: 0 0 1rem; font-size: 1.0625rem; font-weight: 600; }

.table { width: 100%; border-collapse: collapse; font-size: 0.9375rem; margin-bottom: 1rem; }

.table th,
.table td {
  padding: 0.5rem 0.75rem;
  text-align: left;
  border-bottom: 1px solid #e5e7eb;
}

.table th {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #9ca3af;
  background: #f9fafb;
}

.table tbody tr:hover { background: #f3f4f6; }

.name-cell   { font-weight: 500; }
.actions-col { width: 1%; white-space: nowrap; }
.actions-cell { display: flex; justify-content: flex-end; }

.no-fields { color: #9ca3af; font-size: 0.875rem; margin: 0 0 1rem; }

.add-field-row {
  display: flex;
  gap: 0.5rem;
  padding-top: 0.75rem;
  border-top: 1px solid #e5e7eb;
}

.field-input {
  flex: 1;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.9375rem;
  outline: none;
  transition: border-color 0.15s;
}

.field-input:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.empty {
  padding: 3rem 1rem;
  text-align: center;
  color: #6b7280;
  border: 2px dashed #e5e7eb;
  border-radius: 8px;
}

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
.btn-secondary { background: #e5e7eb; color: #374151; }
.btn-danger    { background: #dc2626; color: #fff; }

/* Modals */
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
  max-width: 440px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.modal h2 { margin: 0 0 1.25rem; font-size: 1.25rem; font-weight: 700; }
.modal-danger h2 { color: #dc2626; }

.field { display: flex; flex-direction: column; gap: 0.375rem; margin-bottom: 1rem; }

.field label { font-size: 0.875rem; font-weight: 500; color: #374151; }

.field input[type="text"],
.field textarea {
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.9375rem;
  width: 100%;
  outline: none;
  resize: vertical;
  font-family: inherit;
  transition: border-color 0.15s;
}

.field input:focus,
.field textarea:focus {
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
.error-msg { color: #dc2626; font-size: 0.875rem; margin: 0.5rem 0 0; }
</style>
