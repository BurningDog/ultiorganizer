<script setup lang="ts">
interface Region {
  id:     string
  name:   string
  _count: { clubs: number }
}

interface Country {
  id:      string
  name:    string
  regions: Region[]
}

// ── Data ──────────────────────────────────────────────────────────────────────

const { data: countries, refresh } = await useFetch<Country[]>('/api/countries')

// ── Country form modal ────────────────────────────────────────────────────────

const showCountryModal = ref(false)
const isEditingCountry = ref(false)
const editingCountryId = ref<string | null>(null)
const savingCountry    = ref(false)
const countryFormError = ref('')
const countryName      = ref('')

function openAddCountry() {
  isEditingCountry.value = false
  editingCountryId.value = null
  countryName.value      = ''
  countryFormError.value = ''
  showCountryModal.value = true
}

function openEditCountry(country: Country) {
  isEditingCountry.value = true
  editingCountryId.value = country.id
  countryName.value      = country.name
  countryFormError.value = ''
  showCountryModal.value = true
}

async function saveCountry() {
  if (!countryName.value.trim()) {
    countryFormError.value = 'Name is required.'
    return
  }
  savingCountry.value    = true
  countryFormError.value = ''
  try {
    const payload = { name: countryName.value.trim() }
    if (isEditingCountry.value && editingCountryId.value) {
      await $fetch(`/api/countries/${editingCountryId.value}`, { method: 'PUT', body: payload })
    } else {
      await $fetch('/api/countries', { method: 'POST', body: payload })
    }
    showCountryModal.value = false
    await refresh()
  } catch {
    countryFormError.value = 'An error occurred. Please try again.'
  } finally {
    savingCountry.value = false
  }
}

// ── Delete country modal ──────────────────────────────────────────────────────

const showDeleteCountryModal   = ref(false)
const deleteCountryTarget      = ref<Country | null>(null)
const deleteCountryConfirmText = ref('')
const deletingCountry          = ref(false)
const deleteCountryError       = ref('')

function openDeleteCountry(country: Country) {
  deleteCountryTarget.value      = country
  deleteCountryConfirmText.value = ''
  deleteCountryError.value       = ''
  showDeleteCountryModal.value   = true
}

async function confirmDeleteCountry() {
  if (deleteCountryConfirmText.value !== 'Delete' || !deleteCountryTarget.value) return
  deletingCountry.value    = true
  deleteCountryError.value = ''
  try {
    await $fetch(`/api/countries/${deleteCountryTarget.value.id}`, { method: 'DELETE' })
    showDeleteCountryModal.value = false
    deleteCountryTarget.value    = null
    await refresh()
  } catch {
    deleteCountryError.value = 'An error occurred. Please try again.'
  } finally {
    deletingCountry.value = false
  }
}

// ── Region form modal ─────────────────────────────────────────────────────────

const showRegionModal  = ref(false)
const isEditingRegion  = ref(false)
const regionCountryId  = ref<string | null>(null)
const editingRegionId  = ref<string | null>(null)
const savingRegion     = ref(false)
const regionFormError  = ref('')
const regionName       = ref('')

function openAddRegion(country: Country) {
  isEditingRegion.value = false
  regionCountryId.value = country.id
  editingRegionId.value = null
  regionName.value      = ''
  regionFormError.value = ''
  showRegionModal.value = true
}

function openEditRegion(country: Country, region: Region) {
  isEditingRegion.value = true
  regionCountryId.value = country.id
  editingRegionId.value = region.id
  regionName.value      = region.name
  regionFormError.value = ''
  showRegionModal.value = true
}

async function saveRegion() {
  if (!regionName.value.trim()) {
    regionFormError.value = 'Name is required.'
    return
  }
  savingRegion.value    = true
  regionFormError.value = ''
  try {
    const payload = { name: regionName.value.trim() }
    if (isEditingRegion.value && editingRegionId.value) {
      await $fetch(`/api/countries/${regionCountryId.value}/regions/${editingRegionId.value}`, { method: 'PUT', body: payload })
    } else {
      await $fetch(`/api/countries/${regionCountryId.value}/regions`, { method: 'POST', body: payload })
    }
    showRegionModal.value = false
    await refresh()
  } catch {
    regionFormError.value = 'An error occurred. Please try again.'
  } finally {
    savingRegion.value = false
  }
}

// ── Delete region modal ───────────────────────────────────────────────────────

const showDeleteRegionModal   = ref(false)
const deleteRegionCountryId   = ref<string | null>(null)
const deleteRegionTarget      = ref<Region | null>(null)
const deleteRegionConfirmText = ref('')
const deletingRegion          = ref(false)
const deleteRegionError       = ref('')

function openDeleteRegion(country: Country, region: Region) {
  deleteRegionCountryId.value   = country.id
  deleteRegionTarget.value      = region
  deleteRegionConfirmText.value = ''
  deleteRegionError.value       = ''
  showDeleteRegionModal.value   = true
}

async function confirmDeleteRegion() {
  if (deleteRegionConfirmText.value !== 'Delete' || !deleteRegionTarget.value) return
  deletingRegion.value    = true
  deleteRegionError.value = ''
  try {
    await $fetch(`/api/countries/${deleteRegionCountryId.value}/regions/${deleteRegionTarget.value.id}`, { method: 'DELETE' })
    showDeleteRegionModal.value = false
    deleteRegionTarget.value    = null
    await refresh()
  } catch {
    deleteRegionError.value = 'An error occurred. Please try again.'
  } finally {
    deletingRegion.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1>Countries &amp; Regions</h1>
      <button class="btn btn-primary" @click="openAddCountry">+ Add country</button>
    </header>

    <div v-if="!countries || countries.length === 0" class="empty">
      No countries yet. Add one to get started.
    </div>

    <div v-else class="country-list">
      <div v-for="country in countries" :key="country.id" class="country-card">
        <div class="country-header">
          <span class="country-name">{{ country.name }}</span>
          <div class="country-actions">
            <button class="btn btn-sm btn-secondary" @click="openAddRegion(country)">+ Add region</button>
            <button class="btn btn-sm btn-secondary" @click="openEditCountry(country)">Edit</button>
            <button class="btn btn-sm btn-danger" @click="openDeleteCountry(country)">Delete</button>
          </div>
        </div>

        <div v-if="country.regions.length === 0" class="no-regions">
          No regions yet.
        </div>
        <table v-else class="region-table">
          <thead>
            <tr>
              <th>Region</th>
              <th class="count-col">Clubs</th>
              <th class="actions-col"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="region in country.regions" :key="region.id">
              <td>{{ region.name }}</td>
              <td class="count-cell">{{ region._count.clubs }}</td>
              <td class="actions-cell">
                <button class="btn btn-sm btn-secondary" @click="openEditRegion(country, region)">Edit</button>
                <button class="btn btn-sm btn-danger" @click="openDeleteRegion(country, region)">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Country add/edit modal -->
    <Teleport to="body">
      <div v-if="showCountryModal" class="overlay" @click.self="showCountryModal = false">
        <div class="modal" role="dialog" aria-modal="true">
          <h2>{{ isEditingCountry ? 'Edit country' : 'Add country' }}</h2>
          <div class="field">
            <label for="c-name">Name</label>
            <input id="c-name" v-model="countryName" type="text" placeholder="Country name" autofocus @keyup.enter="saveCountry" />
          </div>
          <p v-if="countryFormError" class="error-msg">{{ countryFormError }}</p>
          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="savingCountry" @click="showCountryModal = false">Cancel</button>
            <button class="btn btn-primary" :disabled="savingCountry" @click="saveCountry">
              {{ savingCountry ? 'Saving…' : isEditingCountry ? 'Save changes' : 'Add country' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Delete country modal -->
    <Teleport to="body">
      <div v-if="showDeleteCountryModal" class="overlay" @click.self="showDeleteCountryModal = false">
        <div class="modal modal-danger" role="dialog" aria-modal="true">
          <h2>Delete country</h2>
          <p>
            You are about to permanently delete
            <strong>{{ deleteCountryTarget?.name }}</strong>
            and all of its regions. Clubs assigned to those regions will lose their region.
            This cannot be undone.
          </p>
          <p>Type <strong>Delete</strong> to confirm:</p>
          <input
            v-model="deleteCountryConfirmText"
            type="text"
            placeholder="Delete"
            autofocus
            @keyup.enter="confirmDeleteCountry"
          />
          <p v-if="deleteCountryError" class="error-msg">{{ deleteCountryError }}</p>
          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="deletingCountry" @click="showDeleteCountryModal = false">Cancel</button>
            <button
              class="btn btn-danger"
              :disabled="deleteCountryConfirmText !== 'Delete' || deletingCountry"
              @click="confirmDeleteCountry"
            >
              {{ deletingCountry ? 'Deleting…' : 'Delete country' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Region add/edit modal -->
    <Teleport to="body">
      <div v-if="showRegionModal" class="overlay" @click.self="showRegionModal = false">
        <div class="modal" role="dialog" aria-modal="true">
          <h2>{{ isEditingRegion ? 'Edit region' : 'Add region' }}</h2>
          <div class="field">
            <label for="r-name">Name</label>
            <input id="r-name" v-model="regionName" type="text" placeholder="Region name" autofocus @keyup.enter="saveRegion" />
          </div>
          <p v-if="regionFormError" class="error-msg">{{ regionFormError }}</p>
          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="savingRegion" @click="showRegionModal = false">Cancel</button>
            <button class="btn btn-primary" :disabled="savingRegion" @click="saveRegion">
              {{ savingRegion ? 'Saving…' : isEditingRegion ? 'Save changes' : 'Add region' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Delete region modal -->
    <Teleport to="body">
      <div v-if="showDeleteRegionModal" class="overlay" @click.self="showDeleteRegionModal = false">
        <div class="modal modal-danger" role="dialog" aria-modal="true">
          <h2>Delete region</h2>
          <p>
            You are about to permanently delete the region
            <strong>{{ deleteRegionTarget?.name }}</strong>.
            Clubs in this region will lose their region assignment.
            This cannot be undone.
          </p>
          <p>Type <strong>Delete</strong> to confirm:</p>
          <input
            v-model="deleteRegionConfirmText"
            type="text"
            placeholder="Delete"
            autofocus
            @keyup.enter="confirmDeleteRegion"
          />
          <p v-if="deleteRegionError" class="error-msg">{{ deleteRegionError }}</p>
          <div class="modal-actions">
            <button class="btn btn-secondary" :disabled="deletingRegion" @click="showDeleteRegionModal = false">Cancel</button>
            <button
              class="btn btn-danger"
              :disabled="deleteRegionConfirmText !== 'Delete' || deletingRegion"
              @click="confirmDeleteRegion"
            >
              {{ deletingRegion ? 'Deleting…' : 'Delete region' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.page {
  max-width: 720px;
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

.empty {
  padding: 3rem 1rem;
  text-align: center;
  color: #6b7280;
  border: 2px dashed #e5e7eb;
  border-radius: 8px;
}

.country-list { display: flex; flex-direction: column; gap: 1.25rem; }

.country-card {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
}

.country-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  background: #f9fafb;
  border-bottom: 1px solid #e5e7eb;
}

.country-name { font-weight: 600; font-size: 1rem; }

.country-actions { display: flex; gap: 0.375rem; }

.no-regions {
  padding: 0.75rem 1rem;
  color: #9ca3af;
  font-size: 0.875rem;
  font-style: italic;
}

.region-table { width: 100%; border-collapse: collapse; font-size: 0.9375rem; }

.region-table th,
.region-table td {
  padding: 0.5rem 1rem;
  text-align: left;
  border-bottom: 1px solid #f3f4f6;
}

.region-table tr:last-child td { border-bottom: none; }

.region-table th {
  font-size: 0.8125rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #6b7280;
}

.region-table tbody tr:hover { background: #f9fafb; }

.count-col  { width: 80px; }
.count-cell { color: #6b7280; text-align: center; }

.actions-col { width: 1%; white-space: nowrap; }
.actions-cell { display: flex; gap: 0.375rem; justify-content: flex-end; }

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

.field input[type="text"] {
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.9375rem;
  width: 100%;
  outline: none;
  transition: border-color 0.15s;
}

.field input:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15); }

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
