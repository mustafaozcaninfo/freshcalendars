# Year rollover — Fresh Calendars

## Monthly (`FC_JOB=refresh`)

1. `pnpm fc refresh-evergreen` (bake Y + Y+1 assets)  
2. `pnpm fc verify`  
3. `pnpm fc sync-cdn`  
4. Deploy HTML + CF purge  
5. `smoke:auto`  

## September (`FC_JOB=generate-next`)

Full `gen --year Y+1` so next planning season assets exist before January flip.

## December 25 (the daily `refresh-meta`, no separate job)

The site turns to the new year a week early (`PLANNING_LEAD_DAYS` in `packages/engine/src/resolve.ts`):

1. Yearly hubs, home page, menus, library and holiday lists lead with Y+1 and Y+2; `/Y-calendar/` redirects to the yearly hub  
2. The sheets of Y+5 are drawn in the same run, so that run takes longer  
3. `/december-calendars.html`, the "Today" card and the `/when-is/` pages keep the real date until each day has passed  
   - The school pages lead with the next school year and keep the current one, with only its remaining months, until July 31 (`schoolYearsShown`)  
4. Links on /news/ that name a year ("2027 yearly calendar") go to the page that shows that year (`hrefForLabel`, `apps/news/src/middleware.ts`), from the next /news/ build on  
5. `smoke:auto` fails when the home page or a yearly hub leads with the wrong year  

## January 1 (`FC_JOB=rollover`)

1. Planning year has been the new civil year since Dec 25; the December page and the holidays of Dec 25-31 move on  
2. Regenerate evergreen hubs  
3. Verify singular/year URL 301s still point at evergreen  
4. Smoke + notify  

## Legacy debt removed

`templates/year-config.php` fixed `2026` and `config.php` `$thisYear = "2026"` go away — engine resolve owns the year.
