# Changelog

## Player profile and license management (#34) — 2026-03-12

Improved player profile creation to reduce duplicates by requiring both a name and an accreditation ID (any stable identifier, such as a federation number) alongside secondary identifiers like email and birthdate. When matching a profile to a roster entry, existing jersey numbers are preserved; if no number is stored on the profile, the number from the player list view is applied. Additional helpers were added for FFDA licensed player handling.

## Fix to show yesterday's games (#33) — 2026-02-11

Fixed a null reference error appearing in logs, and corrected the logic that determines which games count as "yesterday's games" so they display properly.

## Add grouping into responsible games (#32) — 2026-01-26

Games in the responsible-games view are now grouped, making it easier to manage scheduling obligations.

## Fix scorekeeper style definitions (#31) — 2026-01-24

Corrected scorekeeper scaling that was rendering poorly on most mobile devices.

## Fix errors seen during FFDA usage (#30) — 2026-01-24

Fixed a collection of errors surfaced during FFDA instance usage.

## Update Scorekeeper (#29) — 2026-01-19

Improved the scorekeeper layout for smartphone use. Added filtering options to the responsible-games view, introduced a flag to allow anonymous result input, and updated localization strings.

## Stylesheet consolidation (#28) — 2026-01-10

Merged all stylesheets into a single file to make future updates and customizations easier to manage. Style definitions were reordered for logical clarity, while the scorekeeper stylesheet was kept separate.

## Small updates (#27) — 2026-01-07

Added pagination to the event viewer, autocomplete when adding teams, and fixed several review-identified errors.

## Introduce HTTP API for public access (#26) — 2026-01-06

Added a JSON HTTP API intended for frontend consumption, with database dependencies refactored out of the API layer. The public API must be explicitly enabled per season. Includes bug fixes and localization.

## Introduce season points (#25) — 2026-01-06

Added an optional per-event feature that lets season admins define rounds (sub-tournaments) and assign points to teams for each round. Point standings are shown in the teams view. Improved sorting of point standings. The feature is entirely invisible when not enabled for a season.

## Add spirit to statistics page and team card (#24) — 2026-01-04

Spirit averages are now archived for teams and displayed on both the team card and the statistics page. Fixed the link to season standings.

## UI improvements (#23) — 2026-01-04

Applied layout updates developed for the FFDA deployment to the default customization.

## Fix game scheduling and moving (#22) — 2026-01-04

Filtered out pools that already have moves when selecting continuations, added checks to prevent inconsistent state when generating all games, and fixed foreign key restrictions for national teams.

## Add list of teams and games missing spirit submissions (#21) — 2026-01-03

Added an admin view listing teams and games that have not yet submitted spirit points, making it easier to track compliance and send reminders.

## Add possibility to leave comments (#20) — 2026-01-03

Users with appropriate access rights can now leave comments on individual games (for interruptions, technical problems, etc.) and on spirit point submissions.

## Add AGENTS.md for AI (#19) — 2026-01-01

Added an AGENTS.md file to help AI coding assistants understand the project structure and conventions.

## PHP 8 upgrade (#17) — 2025-12-26

Comprehensive update to support PHP 8.3. Switched to the native gettext extension and updated fpdf to 1.86. Removed deprecated constructs, Facebook/Twitter integrations, the old RESTful API, the svnclient, and old jQuery libraries. Updated session management for better security and fixed multiple potential SQL injection and XSS vulnerabilities. Improved input validation and parameter checks throughout. Added guards to prevent direct access to library files and most pages without authentication. Migrated database tables to InnoDB with foreign keys and updated the character set to UTF8mb4. Updated password hashing to bcrypt. Streamlined installation, updated translations, and brought the SQL schema in line with production.

## Fix setting starting team (#16) — 2024-12-11

Used strict comparison to correctly distinguish between `NULL` and `0` when determining which team starts.

## FFDA specific accreditation fix (#15) — 2024-10-06

Fixed an accreditation issue specific to the FFDA installation.

## Fixes from FFDA installation (#14) — 2024-06-16

Fixed `profile_id` usage and addressed FFDA-specific accreditation handling.

## Fixes made on FFDA instance (#13) — 2023-02-07

Applied a collection of fixes from the FFDA instance that are valid for other deployments as well.

## Make spirit points given on each category visible on game play view (#12) — 2023-02-07

At FFDA's request, spirit points per category are now shown on the game play view. This change has no effect when spirit scoring is not enabled.

## Fix spirit sheet (#10) — 2021-12-15

Fixed an issue with the spirit sheet.

## Introduce end-of-line normalization (#9) — 2021-12-15

Added `.gitattributes` end-of-line normalization to keep line endings consistent across platforms.

## Fix google map usage (#6) — 2021-10-17

Fixed Google Maps rendering on location views.

## Reformatting php files (#8) — 2021-10-14

Reformatted PHP files for consistent code style.

## Reformat code (#7) — 2021-10-12

Reformatted code for consistency.

## FFDA testing fixes — round 2 (#5) — 2021-09-17

Updated translation files and applied bug fixes found during FFDA testing.

## FFDA testing fixes — round 1 (#4) — 2021-09-17

Applied further fixes found during FFDA testing.

## Fix problems found during testing (#3) — 2021-09-12

Fixed problems identified during PHP 7.4 testing.

## PHP 7.2 integration (#2) — 2021-09-10

Updated database interface for PHP 7, replaced deprecated `mysql_*` functions with `mysqli_*` equivalents, updated gettext and deprecated constructors, updated fpdf, and applied a range of compatibility fixes.

## Add development documentation (#1) — 2020-08-07

Added a README with developer instructions covering setup, DB user creation, and access grants.
