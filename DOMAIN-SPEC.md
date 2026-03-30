# Domain Specification — Ultiorganizer (New)

This document describes the domain model for the rewritten Ultiorganizer application (`_new/`). For the legacy PHP codebase's domain, see `LEGACY-DOMAIN-SPEC.md`.

---

## Overview

Ultiorganizer manages Ultimate frisbee competitions: seasons, events (tournaments and leagues), teams, players, venues, and the people who organise events. The primary use case is South African club and national competition, with support for international WFDF events.

---

## Entities

### Season

A time-bounded period that groups related events. A season is typically defined by discipline and half of the year:

- Open & Women's season (roughly February – April)
- Mixed season (roughly second half of the year)

Events may optionally belong to a season, but standalone events (e.g. international tournaments) can exist without one.

**Fields:** name, startDate, endDate, isPublic

---

### Event

A competitive event. Shares a single data structure with leagues — the `type` field distinguishes them.

| Type          | Description                                                        | Duration         |
| ------------- | ------------------------------------------------------------------ | ---------------- |
| `league`      | Ongoing round-robin competition across a region                    | Several months   |
| `regionals`   | Regional qualifying tournament (e.g. OWN Western Regionals)       | A few days       |
| `nationals`   | National championship (e.g. OWN Nationals), hosted by a region    | A few days       |
| `club_worlds` | WFDF Club World Championships (club teams)                         | About a week     |
| `worlds`      | WFDF World Championships (national teams)                          | About a week     |
| `friendly`    | Ad-hoc game(s) between teams; results stored but not ranked        | One day or less  |

An event belongs to an optional Season. It takes place at a Venue, contains one or more Divisions, and has a Tournament Organising Committee (TOC).

**Fields:** name, type, startDate, endDate, isPublic, seasonId (optional), venueId (optional)

---

### Division

A competitive category within an Event. Multiple divisions can run within the same event (e.g. OWN Nationals hosts both Open and Women's).

**Division types:**

| Age group        | Open               | Women's              | Mixed              |
| ---------------- | ------------------ | -------------------- | ------------------ |
| Open age         | `open`             | `women`              | `mixed`            |
| Masters          | `masters_open`     | `masters_women`      | `masters_mixed`    |
| Grand Masters    | `grand_masters_open` | `grand_masters_women` | `grand_masters_mixed` |
| Great Grand Masters | `ggm_open`      | `ggm_women`          | `ggm_mixed`        |
| U19              | `u19_open`         | `u19_women`          | `u19_mixed`        |
| U23              | `u23_open`         | `u23_women`          | `u23_mixed`        |

U19 and U23 follow international (WFDF) naming conventions. In South Africa these are sometimes referred to as U20 and U24 respectively.

A Division contains Pools and has Teams registered to it via DivisionEntries.

**Fields:** name, type, ordering, eventId

---

### Pool

A group of teams within a Division who play each other. Pools have a type that determines the competition format.

| Pool type     | Description                          |
| ------------- | ------------------------------------ |
| `round_robin` | Every team plays every other team    |
| `playoff`     | Single/double elimination bracket    |
| `swiss_draw`  | Paired by current standing each round |
| `cross_match` | Cross-pool matchups                  |

AdvancementRules define how teams move between pools (e.g. top 2 from Pool A advance to the Bracket).

**Fields:** name, type, ordering, isVisible, isContinuingPool, isPlacementPool, followerPoolId, triggerMovesWhenComplete, forfeitScoreHome, forfeitScoreAway

---

### Club

An organisation that fields one or more teams. A club competes through its teams — it cannot enter a league or tournament directly.

**Fields:** name, venueId (optional home venue), captainId (optional Person), contactPersonId (optional Person), website, instagram, socialMedia

Examples: Chilli (fields Chilli Heat and Chilli Legends, both Mixed); Zephyr (fields one Opens team also named Zephyr).

---

### Team

A squad that competes in events. Every team belongs to a Club. Teams are not scoped to a division or season.

| Type       | Description                                          |
| ---------- | ---------------------------------------------------- |
| `club`     | A club team (e.g. Zephyr, Chilli Legends)            |
| `national` | A national representative team                       |

A team has a `divisionType` indicating which division it plays in (e.g. Zephyr → `open`). A club can field multiple teams in different divisions or even the same division in different seasons.

Teams participate in Divisions via DivisionEntries and are seeded into Pools via PoolEntries.

**Fields:** name, abbreviation, type, divisionType, clubId, isBye

---

### DivisionEntry

Records that a Team is registered to compete in a specific Division. This is the registration step before pool seeding.

---

### PoolEntry

Records that a Team has been placed into a Pool with a seed rank and a current active rank (updated as the event progresses).

---

### Game

A single match between two teams within a Pool. Games in `friendly` events have `countsInStandings: false`.

| State      | Meaning                          |
| ---------- | -------------------------------- |
| `unplayed` | Scheduled but not yet played     |
| `ongoing`  | Currently in progress            |
| `complete` | Final score recorded             |
| `forfeit`  | One team forfeited               |

**Fields:** homeTeamId, visitorTeamId, homeScore, visitorScore, state, countsInStandings, scheduledTime, fieldId

---

### Person

Any human in the system — a player, a TOC member, or both.

**Fields:** firstName, lastName, email (unique), dateOfBirth

---

### PlayerMembership

Associates a Person with a Team, optionally within a Season. A person may be a member of multiple teams simultaneously (e.g. an Opens team and a Mixed team in different halves of the year).

---

### TocMembership

Associates a Person with the organising committee of a specific Event, with a named role (e.g. "Tournament Director", "Fields Coordinator"). A person holds one role per event.

---

### Venue

The physical location where an Event is held. A venue has multiple Fields available for scheduling.

**Fields:** name, address (optional)

---

### Field

A single playing surface at a Venue. Games are scheduled to fields.

**Fields:** name, venueId

---

## Key relationships

```
Season
  └── Event (many, optional)
        ├── Division (many)
        │     ├── DivisionEntry → Team
        │     └── Pool (many)
        │           ├── PoolEntry → Team
        │           ├── Game (many)
        │           └── AdvancementRule (many)
        ├── TocMembership → Person
        └── Venue
              └── Field ← Game

Club → Team (many)
Team ← PlayerMembership → Person
```

---

## South African context

- Four regions: Western, Southern, Eastern, Northern.
- Regionals are region-scoped; Nationals are national and hosted by a rotating region.
- The Open & Women's season runs February – April; Mixed runs in the second half of the year.
- SA uses U20/U24 age cutoffs but the system stores these as `u19`/`u23` per WFDF convention.

---

## Out of scope

- Standings or rankings for `friendly` events
- Spirit scoring (not yet modelled in the new codebase)
