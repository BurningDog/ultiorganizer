# Rewrite Plan

## Build Phases

### Phase 1 — Core Foundation

The minimum needed for a real tournament to be created and run.

**Authentication & Roles**
- User accounts, login/logout, password reset
- Two roles sufficient for this phase: installation admin and team manager

**Tournament Structure**
- Season/event CRUD (name, type, dates, timezone)
- Division management (create, edit, delete, seeding)
- Round-robin pool only — this is the most common format and the foundation all other types build on

**Teams & Players**
- Team registration to a division
- Basic team profile (name, club, country)
- Player roster (add/edit/remove, name, jersey number)

**Scheduling**
- Location and field management
- Manual game scheduling (assign teams, field, time)
- Edit and delete games

**Scoring**
- Final score entry (no play-by-play yet)
- Pool standings display (round-robin only: wins, losses, draws, goal differential)

**Public Views**
- Schedule page (filterable by division, pool, team)
- Pool standings page
- Basic team page

---

### Phase 2 — Complete Tournament Operations

Turns Phase 1 into a fully operational tournament system.

**Additional Pool Types**
- Playoff pool (bracket-based, team elimination/advancement)
- Team advancement between pools (configured movement rules)
- Tiebreaker resolution for round-robin pools

**Live Scoring**
- Play-by-play event entry: goals (scorer, assist, Callahan flag), timeouts, turnovers
- Game state management (not started → ongoing → halftime → finished)
- Scorekeeper interface (touchscreen-optimised)
- Mobile scorekeeper interface

**Spirit of the Game**
- Configurable scoring categories with weighting
- Home and visitor scores recorded separately
- Spirit standings display

**Scheduling Improvements**
- Drag-and-drop scheduling editor
- Bulk/mass game entry
- TBD placeholder teams in schedule before draws are made

**Permissions**
- Granular role model: season admin, series admin, pool admin, game admin, reservation admin, team admin, player admin

**Exports**
- PDF schedule export
- iCal feed

---

### Phase 3 — Advanced Competition Formats

Adds the formats used in more complex tournaments.

**Additional Pool Types**
- Swiss draw pool (opponent history tracking, duplicate-game avoidance pairing)
- Cross-match pool (ranking without elimination)

**Accreditation**
- Manual player accreditation from rosters
- Accreditation acknowledgement for unaccredited players who played
- Audit log

**Statistics**
- Player scoreboards (goals, assists, Callahans per division and season)
- Team standings across full season
- All-time scoring leaders

**Season Points System**
- Multi-round points tracking across events
- Points management per team per round

---

### Phase 4 — Enhancements & Integrations

Useful but not required for tournament operations.

- Data import/export (CSV and XML for teams, players, event data)
- Media event linking (attach live stream URLs to specific game moments)
- Embeddable schedule/standings pages for external sites
- SMS/push notification configuration
- Multi-language support beyond English
- Visitor access logging and audit trail

---

## Highest-Risk Areas

These are the parts of the system that need careful design and specification work *before* coding starts. Getting them wrong mid-build is expensive.

### 1. Pool Standings Algorithms

There are four distinct calculation methods (round-robin, playoff, Swiss draw, cross-match), each with different logic. The round-robin tiebreaker cascade alone has five ordered conditions:

1. Head-to-head win record within the tied group
2. Head-to-head goal differential within the tied group
3. Overall goal differential
4. Head-to-head goals scored within the tied group
5. Overall goals scored

The algorithm must restart the cascade for each remaining tied sub-group after partial resolution. This is where bugs are most likely to appear and hardest to detect without comprehensive test cases. **Write these as pure functions with unit tests covering all tiebreaker conditions before connecting them to a database.**

### 2. Team Advancement Logic

The `uo_moveteams` configuration table defines which pool position maps to which slot in the next pool. This sounds simple but has several interacting edge cases: ties in the source pool blocking advancement, odd-team counts requiring byes, the rule that no team can receive consecutive byes in playoff pools, and Swiss draw pools needing to rearrange advancement order to avoid rematches. The advancement trigger also needs to distinguish between "all games played" and "standings fully resolved" — they are not the same thing.

### 3. Swiss Draw Pairing

The Swiss draw system carries opponent history across rounds to avoid scheduling rematches. The pairing algorithm tries one direction, and if it cannot find a valid arrangement, reverses and tries the other. This is stateful and order-sensitive. If the system cannot avoid a rematch (small field, many rounds), it needs a clear failure mode rather than silently producing an invalid bracket.

### 4. Real-Time Scoring Architecture

Multiple scorekeepers, spectators, and potentially a display board need to see the same live score simultaneously. This is the one area where the choice of real-time infrastructure (WebSockets via Laravel Echo + Soketi, or similar) must be settled before the scorekeeper interface is built. The data model needs to define what constitutes an "event" and how conflicts are handled if two devices submit conflicting updates.

### 5. Granular Permissions Model

The existing system has eight distinct roles, each scoped to a different level of the hierarchy (installation → season → series → pool → game). A team admin for Division A should not be able to edit Division B games. A series admin should not be able to create new seasons. Modelling this correctly in the chosen framework's auth layer (Laravel policies, Django permissions, etc.) needs to be done once and done right — it is expensive to retrofit.

### 6. Placeholder Teams in Scheduling

Games can be scheduled before it is known which teams will play in them. The schedule uses placeholder names ("Winner Pool A", "3rd Place Group 2") that are resolved to real teams as the tournament progresses. The data model must distinguish between a scheduled game with a real team and one with a placeholder, and the UI must clearly reflect which games are confirmed vs. pending resolution.
