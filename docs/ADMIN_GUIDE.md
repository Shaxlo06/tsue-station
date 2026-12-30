# Administrator setup and guide

## First super administrator

There is no default account or password, and public registration can never grant an administrator role.

1. Register at `/register` with the owner's real e-mail and confirm it.
2. In Supabase → SQL Editor run (replace the address). It reads `auth.users`, because users cannot edit it, and only
   accepts a confirmed address:

   ```sql
   insert into public.user_roles (profile_id, role_code)
   select id, 'super_admin' from auth.users
    where lower(email) = lower('<owner e-mail>') and email_confirmed_at is not null
   on conflict do nothing;
   ```

   `node scripts/build-full-setup.mjs --admin-email <address> --out <file>` puts the same step into the setup file.
   Never commit that file.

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

## Other content

- Site content: hero text and image; mark an opportunity "Available" only if it is really provided.
- Programs: category `academy` also lists a program on `/academy`; a completion date counts it as completed.
- Settings: official contacts and social links. Until they are filled in, the site shows no contacts.
- Media library: deleting a file removes it from every page that uses it.
- Audit log: who changed what and when.
