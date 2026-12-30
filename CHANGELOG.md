# Changelog

## 2026-12-30 — Station platform

### Added
- STATION F-inspired design in TSUE blue; extracted rocket logo, favicons, app icons and web manifest.
- Homepage: hero, live statistics, featured startups, programs, opportunities (available / planned), challenges, mentors,
  partners, news and events, four ways to join.
- Startup cards and detail pages with optional website, demo, GitHub, Telegram, Instagram, store and video links.
- Admin: startups (live card preview, logo upload, draft / publish / archive, featured, ordering), categories, media
  library, audit log, opportunities, status filters.
- Competitions: detail page, application form, status tracking, criteria, jury, scoring, results, CSV / Excel export.
- Startup Academy page; `/challenges` redirects to `/competitions`.
- Migration `20261230000001_station_platform.sql` (additive), including unpublished drafts for six startups, six programs
  and TSUE STARTUP CHALLENGE 2027.

### Changed
- Canonical domain is `tsue-station.uz`.
- The Telegram webhook host is pinned so that adding a domain cannot break the bot.

### Fixed
- Forms no longer lose the entered text when validation fails.
- A Telegram API outage during a build no longer blocks a website release.
