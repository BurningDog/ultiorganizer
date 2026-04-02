# Functionality

## Tournament Setup

### Seasons / Events

- Create events with name, type (indoor / outdoor / beach), organiser, category, start/end dates, timezone
- National vs. international classification; club vs. national teams flag
- Control enrollment open/closed, enrollment deadline
- Enable/disable spirit of the game scoring per event
- Delete event (with safety checks)

### Divisions

- Create multiple divisions within an event (Open, Women, Mixed, Masters, U19, U23, etc.)
- Manage team seeding and ranking per division
- Detect and auto-resolve tiebreakers during playoff progressions

### Pools / Groups

- Create pools of four types: round-robin, playoff bracket, Swiss draw, cross-match
- Configure pool name, ordering, visibility, and whether it is a continuing or placement (consolation) pool
- Clone an existing pool as a template
- Set successor pools for automatic team advancement
- Resolve standings for each pool type independently

---

## Teams & Players

### Teams

- Register teams to a division with name, club, country, abbreviation, seeding
- Mark teams as valid/invalid or as a bye
- Team profile: captain, coach, description, achievements, profile image, website/social links
- Team enrollment flow for self-registration by team managers

### Players

- Roster management: add/edit/remove players per team
- Player profile: name, jersey number, nickname, gender, date of birth, birthplace, nationality, throwing hand, height, weight, position, bio, achievements, profile image
- Per-field visibility controls (players can hide personal data publicly)
- Career statistics across seasons

### Accreditation

- Manual player accreditation from rosters
- Automatic accreditation against an external license database (integration-specific)
- Acknowledge unaccredited players who played
- Full accreditation audit log

---

## Scheduling

### Locations & Fields

- Define locations with coordinates and address
- Multiple named fields per location
- Multi-language location descriptions

### Reservations / Timeslots

- Create field reservations by date, time, and field
- Configure number of timeslots and duration per timeslot
- Move games between timeslots

### Game Scheduling

- Assign teams (or TBD placeholders) to games with field and time
- Visual drag-and-drop scheduling editor
- Bulk/mass game entry
- Assign games to pools
- Assign game officials
- Edit or delete games (with safety checks — cannot delete if goals are recorded)

---

## Live Scoring

### Score & Game State

- Record final or intermediate scores
- Game states: not started → started → ongoing → halftime → finished
- Clear/reset results

### Play-by-Play Events

- Goals: scorer, assist, team, time, running score, Callahan flag (defensive score)
- Timeouts: team and timestamp
- Turnovers: team and timestamp
- First offence flags: team and timestamp
- Halftime marker
- Media events: link a live stream URL to a specific moment

### Player Lists & Score Sheets

- Record which players were on the field
- Point-by-point score sheet entry
- Mark team captains

### Spirit of the Game

- Record spirit scores across multiple configurable categories
- Apply weighting factors per category
- Track home and visitor scores separately

### Interfaces

- Desktop scorekeeper interface (touchscreen-optimised)
- Mobile scorekeeper interface
- Optional anonymous result input (configurable)

---

## Standings & Statistics

### Pool Standings

- Win/loss records, points for/against, point differential
- Tiebreaker resolution
- Active rank updates as games complete
- Custom ranking rules per pool

### Division Standings

- Aggregated standings across all pools in a division
- Games played, win percentage, points for/against, differential, spirit scores

### Season Statistics

- Team standings across the full season
- Spirit of the game rankings
- Top scorers (goals, assists) per division and season
- All-time scoring leaders

### Season Points System

- Multi-round season-long points tracking across events
- Award and manage points per team per round

---

## Public-Facing Views

### Schedules / Timetables

- Game schedule filtered by: full season, division, pool, team, location
- Grouped by: reservation, date, field, series/pool
- PDF export of schedules

### Results & Game Detail

- Full game result with goals, assists, and events timeline
- Scoreboard showing top players by goals/assists
- Spirit scores (if enabled)

### Status Pages

- Pool status: standings within a specific pool
- Series status: division-level rankings and team stats
- Score status: ongoing or completed game scores

### Profile / Card Pages

- Team card: info, profile image, roster, stats, external links
- Player card: personal info, career stats, team affiliation
- Club card: club info, history, affiliated teams

---

## Administration

### User & Role Management

- Add/delete user accounts, reset passwords
- Approve pending registrations
- Role-based permissions: season admin, series admin, pool admin, game admin, reservation admin, accreditation officer, team admin, player admin

### API Token Management

- Create and revoke API tokens
- Scoped tokens: installation-level, season-level, user-level

### Data Import / Export

- Import event data from XML or CSV
- Import player lists and team lists from CSV
- Export event data
- Legacy data migration tools

### Database Administration

- Backup and restore
- Execute custom SQL
- Database version management (schema auto-upgrade on deploy)

---

## HTTP API

Five read-only endpoints authenticated by Bearer token with per-token rate limiting:

| Endpoint     | What it returns                                                                                  |
| :----------- | :----------------------------------------------------------------------------------------------- |
| `/seasons`   | List of public seasons/events                                                                    |
| `/divisions` | Divisions and pools for a season                                                                 |
| `/teams`     | Teams grouped by division                                                                        |
| `/games`     | Games with filters (division, pool, team, date range, etc.) and grouping metadata                |
| `/gameplay`  | Full game detail: scores, roster, goals, events timeline, media links, spirit scores, statistics |

---

## Other

- Gettext-based multi-language UI (English and Finnish shipped; others addable)
- iCal feed export for game schedules
- SMS/text alert configuration
- Embeddable pages for external sites
- Skin/theme system for white-labelling
- Visitor access logging and audit trail

## Summary

That covers everything the codebase implements. The domain is richer than it might first appear — the pool type system (round-robin, playoff, Swiss draw, cross-match) and the advancement/tiebreaker logic in particular are non-trivial to rebuild correctly. Worth flagging those as areas that need careful specification before any rewrite begins.
