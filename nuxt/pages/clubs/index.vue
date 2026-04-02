<script setup lang="ts">
interface Person {
  id: string
  firstName: string
  lastName: string
  email: string | null
}

interface Venue {
  id: string
  name: string
}

interface Region {
  id:      string
  name:    string
  country: { id: string; name: string }
}

interface CountryWithRegions {
  id:      string
  name:    string
  regions: { id: string; name: string }[]
}

interface Club {
  id:            string
  name:          string
  region:        Region | null
  venue:         Venue | null
  captain:       Person | null
  contactPerson: Person | null
  website:       string | null
  instagram:     string | null
  socialMedia:   string | null
  _count: { teams: number }
}

function personName(p: Person) {
  return `${p.firstName} ${p.lastName}`
}

// ── Data ──────────────────────────────────────────────────────────────────────

const { data: clubs, refresh }    = await useFetch<Club[]>('/api/clubs')
const { data: persons }           = await useFetch<Person[]>('/api/persons')
const { data: venues }            = await useFetch<Venue[]>('/api/venues')
const { data: countries }         = await useFetch<CountryWithRegions[]>('/api/countries')

const availableRegions = computed(() => {
  if (!form.countryId || !countries.value) return []
  return countries.value.find(c => c.id === form.countryId)?.regions ?? []
})

// ── Form modal ────────────────────────────────────────────────────────────────

const showFormModal = ref(false)
const isEditing     = ref(false)
const editingId     = ref<string | null>(null)
const saving        = ref(false)
const formError     = ref('')

const form = reactive({
  name:            '',
  countryId:       null as string | null,
  regionId:        null as string | null,
  venueId:         null as string | null,
  captainId:       null as string | null,
  contactPersonId: null as string | null,
  website:         '',
  instagram:       '',
  socialMedia:     '',
})

watch(() => form.countryId, () => { form.regionId = null })

function openAdd() {
  isEditing.value      = false
  editingId.value      = null
  form.name            = ''
  form.countryId       = null
  form.regionId        = null
  form.venueId         = null
  form.captainId       = null
  form.contactPersonId = null
  form.website         = ''
  form.instagram       = ''
  form.socialMedia     = ''
  formError.value      = ''
  showFormModal.value  = true
}

function openEdit(club: Club) {
  isEditing.value      = true
  editingId.value      = club.id
  form.name            = club.name
  form.countryId       = club.region?.country.id ?? null
  form.regionId        = club.region?.id         ?? null
  form.venueId         = club.venue?.id          ?? null
  form.captainId       = club.captain?.id        ?? null
  form.contactPersonId = club.contactPerson?.id  ?? null
  form.website         = club.website            ?? ''
  form.instagram       = club.instagram          ?? ''
  form.socialMedia     = club.socialMedia        ?? ''
  formError.value      = ''
  showFormModal.value  = true
}

async function save() {
  if (!form.name.trim()) {
    formError.value = 'Name is required.'
    return
  }
  saving.value    = true
  formError.value = ''
  try {
    const payload = {
      name:            form.name.trim(),
      regionId:        form.regionId        || null,
      venueId:         form.venueId         || null,
      captainId:       form.captainId       || null,
      contactPersonId: form.contactPersonId || null,
      website:         form.website.trim()    || null,
      instagram:       form.instagram.trim()  || null,
      socialMedia:     form.socialMedia.trim()|| null,
    }
    if (isEditing.value && editingId.value) {
      await $fetch(`/api/clubs/${editingId.value}`, { method: 'PUT', body: payload })
    } else {
      await $fetch('/api/clubs', { method: 'POST', body: payload })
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
const deleteTarget      = ref<Club | null>(null)
const deleteConfirmText = ref('')
const deleting          = ref(false)
const deleteError       = ref('')

function openDelete(club: Club) {
  deleteTarget.value      = club
  deleteConfirmText.value = ''
  deleteError.value       = ''
  showDeleteModal.value   = true
}

async function confirmDelete() {
  if (deleteConfirmText.value !== 'Delete' || !deleteTarget.value) return
  deleting.value    = true
  deleteError.value = ''
  try {
    await $fetch(`/api/clubs/${deleteTarget.value.id}`, { method: 'DELETE' })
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
      <h1>Clubs</h1>
      <button class="btn btn-primary" @click="openAdd">+ Add club</button>
    </header>

    <div v-if="!clubs || clubs.length === 0" class="empty">
      No clubs yet. Add one to get started.
    </div>

    <table v-else class="table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Region</th>
          <th>Venue</th>
          <th>Captain</th>
          <th>Contact</th>
          <th>Teams</th>
          <th class="actions-col"></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="club in clubs" :key="club.id">
          <td class="name-cell">{{ club.name }}</td>
          <td>
            <span v-if="club.region">{{ club.region.name }}<span class="region-country">, {{ club.region.country.name }}</span></span>
            <span v-else>—</span>
          </td>
          <td>{{ club.venue?.name ?? '—' }}</td>
          <td>{{ club.captain ? personName(club.captain) : '—' }}</td>
          <td>{{ club.contactPerson ? personName(club.contactPerson) : '—' }}</td>
          <td class="count-cell">{{ club._count.teams }}</td>
          <td class="actions-cell">
            <button class="btn btn-sm btn-secondary" @click="openEdit(club)">Edit</button>
            <button class="btn btn-sm btn-danger" @click="openDelete(club)">Delete</button>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- Add / Edit modal -->
    <Teleport to="body">
      <div v-if="showFormModal" class="overlay" @click.self="showFormModal = false">
        <div class="modal" role="dialog" aria-modal="true">
          <h2>{{ isEditing ? 'Edit club' : 'Add club' }}</h2>

          <div class="field">
            <label for="f-name">Name</label>
            <input id="f-name" v-model="form.name" type="text" placeholder="Club name" autofocus />
          </div>

          <div class="field-row">
            <div class="field">
              <label for="f-country">Country</label>
              <select id="f-country" v-model="form.countryId">
                <option :value="null">— None —</option>
                <option v-for="c in countries ?? []" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div class="field">
              <label for="f-region">Region</label>
              <select id="f-region" v-model="form.regionId" :disabled="!form.countryId">
                <option :value="null">— None —</option>
                <option v-for="r in availableRegions" :key="r.id" :value="r.id">{{ r.name }}</option>
              </select>
            </div>
          </div>

          <div class="field">
            <label for="f-venue">Home venue</label>
            <select id="f-venue" v-model="form.venueId">
              <option :value="null">— None —</option>
              <option v-for="v in venues ?? []" :key="v.id" :value="v.id">{{ v.name }}</option>
            </select>
          </div>

          <div class="field-row">
            <div class="field">
              <label for="f-captain">Club captain</label>
              <select id="f-captain" v-model="form.captainId">
                <option :value="null">— None —</option>
                <option v-for="p in persons ?? []" :key="p.id" :value="p.id">
                  {{ personName(p) }}
                </option>
              </select>
            </div>
            <div class="field">
              <label for="f-contact">Contact person</label>
              <select id="f-contact" v-model="form.contactPersonId">
                <option :value="null">— None —</option>
                <option v-for="p in persons ?? []" :key="p.id" :value="p.id">
                  {{ personName(p) }}
                </option>
              </select>
            </div>
          </div>

          <div class="field">
            <label for="f-website">Website</label>
            <input id="f-website" v-model="form.website" type="text" placeholder="https://…" />
          </div>

          <div class="field-row">
            <div class="field">
              <label for="f-instagram">Instagram</label>
              <input id="f-instagram" v-model="form.instagram" type="text" placeholder="@handle" />
            </div>
            <div class="field">
              <label for="f-social">Social media</label>
              <input id="f-social" v-model="form.socialMedia" type="text" placeholder="URL or handle" />
            </div>
          </div>

          <p v-if="formError" class="error-msg">{{ formError }}</p>

          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="saving" @click="showFormModal = false">Cancel</button>
            <button class="btn btn-primary" :disabled="saving" @click="save">
              {{ saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add club' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Delete confirmation modal -->
    <Teleport to="body">
      <div v-if="showDeleteModal" class="overlay" @click.self="showDeleteModal = false">
        <div class="modal modal-danger" role="dialog" aria-modal="true">
          <h2>Delete club</h2>
          <p>
            You are about to permanently delete
            <strong>{{ deleteTarget?.name }}</strong>.
            Any teams belonging to this club will lose their club association.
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
              {{ deleting ? 'Deleting…' : 'Delete club' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.page {
  max-width: 860px;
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

.name-cell     { font-weight: 500; }
.count-cell    { color: #6b7280; text-align: center; }
.region-country { color: #6b7280; }

.actions-col { width: 1%; white-space: nowrap; }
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
  max-width: 520px;
  max-height: 90vh;
  overflow-y: auto;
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

.field select:disabled {
  background: #f3f4f6;
  color: #9ca3af;
  cursor: not-allowed;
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
