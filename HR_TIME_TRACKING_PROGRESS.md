# Employee Attendance and Work Tracking

This module tracks attendance for users of the admin panel. It is not a general HRM or payroll system.

## Roles and permissions

- `HR_OWN_SESSION`: use the work tracker and view/export personal attendance.
- `HR_ATTENDANCE`: view/export attendance and session details for all active employees.
- `HR_SETTINGS`: read and update company attendance policy.
- Superadmin and masteradmin users inherit the existing application-wide permission bypass.

Run the normal seed endpoint after deployment. Permission seeding now uses idempotent upserts, so new codes are added to an existing database. Assign `HR_OWN_SESSION` to employee roles and the manager permissions only to appropriate roles.

## Employee workflow

1. Open the admin panel and choose **Start work** in the attendance widget.
2. Use **Start break**, **Pause**, and their corresponding resume actions as needed.
3. Choose **End work** at the end of the work period.
4. Review personal records under **Attendance Management > My Attendance**.

Only one open session is allowed per employee. Starting again after ending work creates a separate session, and the gap is not counted as work or as a break. Activity heartbeats keep an active session current. When browser activity stops, the session is automatically paused as idle. Sessions left open across a company-day boundary are closed as incomplete.

## Manager workflow

- **Attendance** shows active employees across scheduled working days, including employees with no session as absent.
- Filters and pagination are processed by the server.
- CSV export uses the same filters and calculations as the visible report.
- **Attendance Settings** configures company timezone, schedule, minimum duration, grace periods, break policy, and idle behavior.

## Data integrity and security

- API routes enforce permissions independently of menu/page visibility.
- Request bodies and query strings are validated with Zod.
- Server time is authoritative.
- A unique active-session lock prevents multiple open sessions.
- Optimistic concurrency protects simultaneous state changes from multiple tabs.
- Work, break, and idle durations are calculated from timestamped intervals.
- Cross-tab updates refresh the tracker; only a visible tab sends activity heartbeats.

## Deployment checklist

1. Back up the database before deploying schema changes.
2. Deploy the application and run the seed endpoint once to upsert permission records.
3. Assign `HR_OWN_SESSION`, `HR_ATTENDANCE`, and `HR_SETTINGS` to the intended roles.
4. Confirm the timezone and working schedule in Attendance Settings.
5. Run `npm run verify:attendance`.
6. Test start, pause, break, resume, end, personal history, manager reporting, and CSV export with staging accounts.

## Verification status

- Attendance domain verification: passing.
- HR feature-scoped TypeScript check: passing.
- Repository-wide TypeScript check: currently blocked by unrelated pre-existing errors elsewhere in the repository.

## Deliberate limitation

The current schedule supports same-day work periods. Overnight shifts are rejected by settings validation rather than being calculated incorrectly. Audited manual corrections, holidays, leave integration, and shift-specific schedules should be delivered as separate modules before enabling those workflows.
