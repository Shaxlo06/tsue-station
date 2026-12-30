# Administrator setup and guide

## First super administrator

There is no default account or password, and public registration can never grant an administrator role.

1. Register at `/register` with the owner's real e-mail and confirm it.
2. In Supabase → SQL Editor run `supabase/grant-super-admin.sql` with `OWNER_EMAIL` replaced. It accepts only a confirmed
   address in `auth.users`, stores the role against the account's UUID, removes the role from anyone else and lists everyone with admin access.
   The database refuses a second super administrator, and the role cannot be assigned in Admin → Users.
   To take administrator roles away from an account use `supabase/revoke-admin.sql`.
   Never commit a copy that contains a real address.

3. Sign in and open `/admin`. Grant further roles in Admin → Users.

## Roles

| Requested role | Implementation |
| --- | --- |
| super_admin, admin, mentor | roles of the same name |
| student, researcher, employee | role `applicant` with applicant category `student`, `researcher`, `staff` |
| partner | role `partner_representative` |

## Publishing a startup

Admin → Startups → New record. Fill in the name and short description, upload a logo (JPG, PNG or WEBP, up to 4 MB) and
watch the live card preview. A record is a **draft** until it is published; then it appears on `/startups` immediately,
without a redeploy. The star shows it on the homepage, the arrows change its order. Archive hides it without deleting.
Enter only verified achievements: the first one is printed on the card. Empty links are not shown.

## Competitions

1. Admin → Competitions: title, rules, eligibility, registration dates, categories and extra application questions.
2. "Participants and scoring": add criteria and jury members, change application statuses, enter each juror's points,
   export to Excel or CSV.
3. Results become public only when "Show results on the website" is on.

`TSUE STARTUP CHALLENGE 2027` exists as an unpublished draft without dates or prizes; add approved details first.

## Homepage, ecosystem organizations and footer

- **Admin → Ecosystem organizations**: the moving rows above the footer. Name, short name, logo, website, category, order,
  visibility and publication. "Confirmed partner" adds the partner label; tick it only for a signed agreement. The section
  needs the `20261231000002_ecosystem_organizations` migration; until it is applied the site shows the built-in list and
  saving reports that the database is out of date.
- **Admin → Site content**: headline, text and photographs of the hero (several photographs take turns), the introduction,
  extra footer links and the opportunities list. Each has its own draft / published state.
- **Admin → Settings**: contact details and social links. Empty ones are not shown.
- Programs, competitions, events, mentors and news appear on the homepage as soon as something is published.

## Other content

- Site content: hero text and image; mark an opportunity "Available" only if it is really provided.
- Programs: category `academy` also lists a program on `/academy`; a completion date counts it as completed.
- Settings: official contacts and social links. Until they are filled in, the site shows no contacts.
- Media library: deleting a file removes it from every page that uses it.
- Audit log: who changed what and when.
