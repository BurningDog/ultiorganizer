# Domain Specification: Tournament Engine

This document specifies the domain logic for tournament structure, pool standings, tiebreaker resolution, and team advancement. These algorithms are the most complex and domain-specific part of the system and should be implemented as pure, independently testable functions before being integrated with a framework or database.

---

## Data Model

### Core Entities

#### Season — a tournament or league event

- name, type (indoor / outdoor / beach), organiser, category
- start date, end date, timezone
- flags: is_national_teams, spirit_enabled, enrollment_open, is_public

#### Division — a competitive category within a season

- name, type (see division types below)
- season reference

#### Pool — a stage or group within a division

- division reference
- type: `round_robin | playoff | swiss_draw | cross_match`
- name, ordering (display order)
- is_visible, is_continuing_pool, is_placement_pool
- follower_pool (for playoff chains)
- team_count
- trigger_moves_when_complete (boolean)
- forfeit_score_home, forfeit_score_away (for BYE games in Swiss draw)

#### Team — a registered team

- name, abbreviation, club, country
- is_valid (true = real team, false = BYE/pseudo team)
- division reference

#### PoolEntry — a team's membership in a pool

- pool reference, team reference
- seed_rank (initial seeding, 1-based)
- active_rank (current standing, updated as games complete, 1-based)

#### Game — a scheduled match

- pool reference
- home_team reference (or placeholder)
- visitor_team reference (or placeholder)
- home_score, visitor_score (nullable until played)
- state: `unplayed | ongoing | complete | forfeit`
- scheduled_time, field reference
- counts_in_standings (boolean — some games are exhibition only)

#### AdvancementRule — defines how teams move between pools

- from_pool reference, from_position (1-based rank in source)
- to_pool reference, to_position (seeding in destination)
- placeholder_name (display name before team is known, e.g. "Winner Group A")

#### SpecialRanking — manual override for a specific advancement

- from_pool, from_position → to_pool, to_rank (overrides normal advancement)

### Division Types

`open | women | mixed | masters_open | masters_women | masters_mixed | grand_masters | u19_open | u19_women | u19_mixed | u23_open | u23_women | u23_mixed`

### Game State Rules

A game counts toward standings when:

- `state == complete OR state == forfeit`
- `counts_in_standings == true`

A game is a draw when:

- `home_score == visitor_score`

---

## Pool Types & Standings Algorithms

### Round-Robin Pool

Standard group play. All teams play each other. Final standings determined by points, then tiebreakers.

#### Points Calculation

```
win   = 2 points
draw  = 1 point
loss  = 0 points
```

#### Tiebreaker Cascade

When two or more teams share the same points total, apply the following conditions in order. Move to the next condition only if the tied group is still not fully separated.

#### Condition 1 — Head-to-head win record

Among the tied group only, count wins and losses in matches played exclusively between tied teams. Teams with more H2H wins rank higher.

#### Condition 2 — Head-to-head goal differential

Among the tied group only, sum (goals scored − goals conceded) in H2H matches only.

#### Condition 3 — Overall goal differential

Sum (goals scored − goals conceded) across all pool games.

#### Condition 4 — Head-to-head goals scored

Among the tied group only, sum goals scored in H2H matches.

#### Condition 5 — Overall goals scored

Sum goals scored across all pool games.

If the cascade is exhausted and teams remain tied, they share that rank. Advancement is blocked until the tie is resolved (either by an unplayed game completing, or by manual override).

#### Cascade Algorithm

```
function resolveRoundRobin(pool):
    teams = poolTeams(pool)
    for each team: calculatePointsAndGoals(team, pool)
    sort teams by points descending, then by initial seed ascending
    assign initial ranks

    offset = 0
    while offset < count(teams):
        tiedGroup = findTiedGroup(teams, offset)
        if count(tiedGroup) == 1:
            offset += 1
            continue

        for condition in [h2h_wins, h2h_diff, overall_diff, h2h_scored, overall_scored]:
            applyCondition(tiedGroup, condition, pool)
            if fullyResolved(tiedGroup):
                break

        mergeBack(teams, tiedGroup, offset)
        offset += count(tiedGroup)

    saveRanks(pool, teams)
    if allGamesComplete(pool) and noTies(teams):
        triggerAdvancement(pool)
```

#### Edge Cases

- **Unplayed games**: Count as 0 points, not included in goal calculations.
- **Single team**: No calculation needed.
- **Pool not yet full** (fewer real teams than configured slots): Do not calculate.
- **All teams tied after full cascade**: Ranks are shared; advancement does not trigger.

---

### Playoff Pool

Bracket-based elimination. Teams are paired by rank; the winner advances, the loser is eliminated or placed.

#### Pairing

Teams are sorted by `active_rank`. Pairs are formed at positions (1,2), (3,4), (5,6), etc. For each pair, count wins across all completed games where the two teams played each other in this pool.

```
if team_a_wins > team_b_wins:
    team_a active_rank = higher position (odd index)
    team_b active_rank = lower position (even index)
else if team_b_wins > team_a_wins:
    reverse
else:
    ranks unchanged (game still in progress or draw — draws are not resolved)
```

#### Advancement Trigger

Advancement fires for a pair when both teams have no remaining games in the pool.

#### Odd Number of Teams (Bye)

If the pool has an odd number of teams:

- The last-ranked team receives a bye.
- That team's `active_rank` is set to `count(teams)`.
- The team advances immediately without playing.
- **Constraint**: No team may receive consecutive byes across rounds. Before filling a pool with an odd count, verify no incoming team has a prior bye in this tournament stage.

#### Special Ranking Override

After all pairs are resolved, check the `SpecialRanking` table. If any override rules match `from_pool` and `from_position`, apply the override to `active_rank` in the destination pool. This allows manual correction of bracket anomalies.

#### Edge Cases

- **Pool not full**: Do not calculate until all team slots are filled.
- **Draw**: Ranks are unchanged until a decisive game is played.
- **Single game series vs. best-of**: The current implementation counts wins across all H2H games in the pool, supporting multiple-game series naturally.

---

### Swiss Draw Pool

Used for large fields or multi-round events. Teams with similar records are paired in each round. Standings prioritise opponent strength alongside win record.

#### Standings Calculation

For each team, collect:

- `games_played` — completed games count
- `wins` — count of games won (binary, no draw points)
- `opponent_vp_average` — average win count of all opponents faced so far
- `goal_differential` — total goals for minus goals against
- `goals_scored` — total goals scored

#### Comparison Function

**Round 1** (when both teams have exactly 1 game played):

1. Wins descending
2. Goal differential descending
3. Goals scored descending

**Round 2 and beyond**:

1. Games played descending (teams with more games rank ahead)
2. Wins descending
3. Opponent VP average descending (measures strength of schedule)
4. Goals scored descending

Ties are permitted in Swiss draw standings; there is no cascade. Shared ranks are retained.

#### Pairing for Next Round

Before generating the next round's games, the system must:

1. **Detect ties** in the source pools. If any ties exist, they must be resolved (or manually overridden) before pairing.
2. **Retrieve opponent history** for all teams across all previous rounds in the tournament stage.
3. **Arrange pairings** to avoid rematches:

```
function arrangePairings(teams, playedGames):
    try forward direction:
        for each adjacent pair (i, i+1) in sorted teams:
            if teamsHavePlayed(teams[i], teams[i+1], playedGames):
                find nearest unplayed partner from i+2 onward
                if found: swap into position i+1
                if not found: return failure

    if forward failed, try reverse direction (iterate from last pair to first)

    if both fail: return error — cannot avoid rematch with current field
```

The error case (cannot avoid rematch) must surface clearly to the tournament director rather than silently creating an invalid bracket.

#### BYE Handling in Swiss Draw

BYE teams (`is_valid == false`) have their games auto-scored using the pool's `forfeit_score_home` and `forfeit_score_away` values, with `state = forfeit`. The real team in a BYE game wins automatically.

Additionally, if a BYE game and a real game share a timeslot, the system swaps their slot assignments so the BYE game receives no slot and the real game receives the scheduled slot.

---

### Cross-Match Pool

Like a playoff pool but without elimination. Teams play mutual matches; the winner ranks higher. No team is removed from the pool.

#### Algorithm

Identical pairing logic to Playoff, but advancement uses a simpler trigger (no forced elimination) and teams remain in the pool for ranking purposes only.

---

## Team Advancement

### Configuration

Each pool has a set of `AdvancementRule` entries defining where each finishing position goes:

```
Pool A, Position 1 → Pool C, Seed 1
Pool A, Position 2 → Pool D, Seed 1
Pool B, Position 1 → Pool C, Seed 2
Pool B, Position 2 → Pool D, Seed 2
```

Placeholder names (e.g. "Winner Pool A") are displayed in the destination pool's schedule until the actual team is known.

### Advancement Trigger Conditions

A pool may advance teams when:

1. All games in the pool are complete.
2. No ties remain in the standings (or ties have been manually resolved).
3. The pool's `trigger_moves_when_complete` flag is set.

When triggered, the destination pool's `is_visible` flag is set to true.

### Tie Blocking

Advancement is blocked if:

- Any two teams share the same `active_rank` in a source pool, AND
- The advancement rules require distinguishing between those positions (i.e., they route to different destination pools or seeds).

The tournament director must resolve the tie (either a tiebreaker game completes, or a manual override is applied) before advancement proceeds.

### Swiss Draw Specific

Swiss draw advancement additionally:

1. Replaces placeholder names with actual team IDs resolved from source pool standings.
2. Runs the duplicate-game avoidance algorithm to rearrange pairings before committing them.
3. Provides a clear error if rearrangement is impossible.

---

## Game Events (Live Scoring)

### Event Types

| Type            | Required Fields                                                |
| :-------------- | :------------------------------------------------------------- |
| `goal`          | team, scorer, assist (optional), timestamp, score, is_callahan |
| `timeout`       | team, timestamp                                                |
| `turnover`      | team, timestamp                                                |
| `first_offence` | team, timestamp                                                |
| `halftime`      | timestamp                                                      |
| `media_event`   | url, owner, content type, timestamp                            |

### Game State Machine

```
unplayed → [start game] → ongoing
ongoing  → [record halftime] → halftime
halftime → [resume] → ongoing
ongoing  → [finalise] → complete
any      → [forfeit] → forfeit
complete → [reopen] → ongoing  (admin correction path)
```

### Callahan Goal

A Callahan is a defensive score: the defending team intercepts a throw in the end zone for a point. It is recorded as a goal for the defending team. No assist is recorded.

---

## Spirit of the Game

### Structure

Spirit scores are recorded per game, per team (each team scores the other). Categories are configurable per season and may carry different weights.

```
final_spirit_score = SUM(category_value × category_weight) for all categories
```

### Recording

- Home team records spirit score for visitor team.
- Visitor team records spirit score for home team.
- Scores are not visible to the opposing team until after both have submitted.

---

## Season Points System

A separate league-table system that runs alongside individual tournaments. Tournament directors manually award points to teams per round.

```
Season → Rounds (ordered) → Points per team per round
Final standing = SUM(points) across all rounds
```

Points are stored as integers per (round, team) pair. They are not calculated from game results.

---

## Hardcoded Constants

| Constant                   | Value            | Context                             |
| :------------------------- | :--------------- | :---------------------------------- |
| Win points                 | 2                | Round-robin scoring                 |
| Draw points                | 1                | Round-robin scoring                 |
| Loss points                | 0                | Round-robin scoring                 |
| BYE team flag              | `is_valid=false` | Identifies pseudo-teams             |
| Forfeit state              | `state=forfeit`  | Auto-scored BYE games               |
| Max Swiss pairing attempts | 2 × team count   | Duplicate-avoidance iteration limit |
| Placement ordinals         | 1st, 2nd, 3rd... | Pool placement display labels      |
