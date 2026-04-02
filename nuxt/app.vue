<template>
  <div>
    <nav class="app-nav">
      <NuxtLink to="/tournaments" class="nav-link">Tournaments</NuxtLink>
      <NuxtLink to="/clubs" class="nav-link">Clubs</NuxtLink>
      <NuxtLink to="/teams" class="nav-link">Teams</NuxtLink>
      <NuxtLink to="/countries" class="nav-link">Countries</NuxtLink>
      <NuxtLink to="/venues" class="nav-link">Venues</NuxtLink>
      <NuxtLink to="/persons" class="nav-link">Persons</NuxtLink>
    </nav>
    <NuxtPage />
  </div>
</template>

<style>
*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  background: #f9fafb;
  color: #1a1a1a;
}

.app-nav {
  display: flex;
  gap: 0.25rem;
  padding: 0 1.5rem;
  background: #fff;
  border-bottom: 1px solid #e5e7eb;
}

.nav-link {
  display: inline-block;
  padding: 0.875rem 0.75rem;
  text-decoration: none;
  color: #6b7280;
  font-size: 0.9375rem;
  font-weight: 500;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  transition: color 0.1s, border-color 0.1s;
}

.nav-link:hover { color: #111827; }

.nav-link.router-link-active {
  color: #2563eb;
  border-bottom-color: #2563eb;
}
</style>
