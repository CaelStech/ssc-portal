
# SSC Portal
## Software Requirements Specification (SRS)

**Project Name:** SSC Portal  
**Project Type:** Student Government Information and Transparency Website  
**Target Completion:** December 30, 2026
**Status:** In Development

---

## 1. Project Overview

SSC Portal is a web-based platform designed to provide
students with accessible information about their
Supreme Student Council (SSC).

The platform will allow students to view current officers,
announcements, organizational information, projects,
project progress, and transparency documentation.

It will also provide administrative functionality
for authorized SSC officers to manage website content.

## 2. Project Objectives

- Provide accessible SSC information to students.
- Improve communication between SSC officers and students.
- Display project progress and documentation.
- Provide a channel for student suggestions.
- Maintain organizational records across school years.

## 3. Target Users

### 3.1 Students
- View SSC information.
- Read announcements.
- View projects and their progress.
- Submit suggestions.

### 3.2 SSC Officers
- Log in to the administrative panel.
- Manage announcements.
- Manage projects and documentation.
- Review student suggestions.
- Update SSC information.

## 3.3 Access and Authentication Policy

SSC Portal will implement public browsing
with restricted authenticated functionality.

### Public Access
- Visitors can browse all public website pages.
- No account is required to view announcements,
  projects, or SSC information.

### Student Authentication
- Students must log in to submit suggestions.
- Student accounts cannot modify official website content.

### Officer Authentication
- Authorized SSC officers must log in
  before accessing administrative features.
- Only authorized officers can manage website content.


## 3.4 Role-Based Access Control

The system will implement Role-Based Access Control (RBAC)
to ensure that users can only access features
authorized for their assigned roles.

### Super Admin
- Manage user accounts and permissions.
- Assign officer administrative roles.
- Manage school-year records.
- Access all administrative functions.

### Content Manager
- Create, edit, and delete announcements.
- Manage projects and project documentation.
- Manage events.
- Review and manage student suggestions.

### Student
- Browse public website content.
- Submit suggestions through an authenticated account.
- Cannot modify official website content.

## 4. Main Website Pages

1. Home
2. Announcements
3. About SSC
4. Project Dashboard  
5. Suggestions Channel

## 5. Project Status Categories

- Proposal
- Subject to Approve
- Ongoing
- Done

## 6. Design Requirements

- Official SSC logo.
- Primary colors: Red, White, and Brown.
- Two-column layout.
- Responsive design for desktop and mobile.

## 7. Content Update Frequency

SSC officers are expected to update website
information and project documentation weekly.

## 8. Project Deadline

December 30, 2026

## 9. Recent Implementation Updates
- The public Suggestions page uses the shared navigation script so the mobile menu opens and exposes the site links.
- Suggestion form fields and submission are disabled by default. They become available only after a signed-in, non-anonymous student session is confirmed. Signed-out visitors see a login link in the form status message.
- The public Announcements page supports case-insensitive search across titles, categories, and content; category and academic-year filters (August 1 through July 31); newest/oldest date sorting with pinned notices first; and six results per page with updated counts and pagination.
- Officer workspace pages use a full-height layout so the slim footer stays at the bottom on short pages while longer pages remain scrollable.
- The Officer Projects workspace loads project records from Supabase and supports title/committee search, committee and status filtering, status counts, and four-project pagination. Officers can edit project statuses and delete projects with confirmation prompts and success/error feedback.
- The public Projects dashboard loads project records dynamically from Supabase. It displays project status counters, search and status filters, newest/oldest sorting, project cards, descriptions, dates, committee names, and progress percentages.
- The Add Project officer page allows authorized officers to create projects with title, committee, status, description, dates, and progress fields. The system verifies the officer session and profile before allowing submission.
- Supabase defines a projects table with status and progress constraints, public read access, and officer-only create, update, and delete permissions through Row-Level Security policies.
- Project navigation links are available across the public and officer workspace pages, with responsive project and officer layout styles.
- A cleanup script is available to remove test announcements, suggestions, and projects from Supabase before live use.
- Fixed bug/layout issues: repaired the broken Google Fonts `<link>` in `about.html`, added end-date validation (`end_date >= start_date`) in `add-project.js` and `edit-project.js`, added an automatic `updated_at` trigger (`trg_projects_updated_at`) in `projects.sql`, and fixed the `.result-bar` → `.results-bar` selector mismatch in `css/style.css`.
- Added `projects-details.sql` to extend the database with `projects.progress_note`, `public.project_updates`, and `public.project_docs` (with RLS policies for public read and officer management).
- Added the Officer **Edit project** page (`navigation/edit-project.html` and `js/edit-project.js`) with project details, live progress bar preview, progress note, inline **Add update** / edit / remove for dated milestones, and documentation photo slots/captions.
- Updated `navigation/add-project.html` and `js/add-project.js` to match **Edit project** with live progress preview, `progress_note`, queued initial progress updates, and queued documentation photo slots (with error checking on related inserts).
- Updated `js/officer-projects.js` so clicking **Edit** opens `edit-project.html?id=<uuid>` and removed the unused `updateProjectStatus()` helper.
- Updated `js/projects-dashboard.js` so project cards clamp long descriptions to 3 lines, and clicking **View details** dynamically populates the **Inside the initiative** section with the selected project's full details, progress note, `project_updates` timeline, and `project_docs` photos/brief link.
- Standardized `.officer-tabs` across all 6 officer pages (`Announcements | Add announcement | Projects | Add project | Suggestions`).
- Added `js/home.js` and updated `index.html` to dynamically load **Mark your calendar** (latest 3 published announcements) and **Promises into progress** (latest 2 projects with clamped descriptions and live progress bars).
- Redesigned `navigation/suggestions.html` and `js/suggestions.js` with a student-login-required banner, `Title`, `Category`, `Message` (with `0 / 2,000` counter), and a 3-step sidebar; added `suggestions-details.sql` (`title` and `category` columns).
- Added real image file uploads (`<input type="file" accept="image/*">`) to `add-project.html`/`add-project.js` and `edit-project.html`/`edit-project.js`, backed by the `project-media` Supabase Storage bucket (`storage-project-media.sql`).
- Added mobile responsive layout rules in `css/style.css` (`.suggestions-layout`, `.composer-grid`, and scrollable `.officer-tabs` at `<= 768px`) and populated `.gitignore`.
- Applied security hardening: MIME type (`jpeg`, `png`, `webp`, `gif`) and 5 MB size validation on uploads (client + Storage bucket), `created_by = auth.uid()` insert checks on `project_updates` and `project_docs` in `projects-details.sql`, and `https://` URL validation (`isSafeHttpsUrl`) before rendering media/brief links.

## 10. Added, Modified, and Removed Log (Dec 29, 2026)

### Added
- `council.sql` — `public.council_adviser` (seeded with default adviser) and `public.council_officers` tables with RLS (public read, officer manage with `created_by = auth.uid()` on insert).
- `navigation/officer-roles.html` & `js/officer-roles.js` — Officer **Manage Officers & Roles** editor with officers-only lock screen, **Guided By Student Affairs** adviser editor (aligned single-line `Moderator name`, `Caption`, and `Save adviser`), **+ Add Role / Edit role** modals with formal photo upload (`project-media`), and **Remove** action.
- `js/about.js` — Dynamically loads adviser and officer cards (including uploaded photos) from Supabase onto **About SSC**.
- Smooth scrolling (`scroll-behavior: smooth`), `0.2s` link/button/card transitions, and `prefers-reduced-motion` support in `css/base.css`.
- Equal-width grid and wrapping guards (`minmax(0, 1fr)`, `overflow-wrap: anywhere`) for `#project-grid` and `#home-projects-grid` in `css/style.css`.
- Empty-state messages in `js/home.js` (`"No upcoming events yet."` and `"No projects listed yet."`).

### Modified
- `navigation/about.html` — Connected `js/about.js`.
- All 6 other officer pages (`officer-announcements.html`, `add-announcements.html`, `officer-projects.html`, `add-project.html`, `edit-project.html`, `officer-suggestions.html`) — Added **Officer Roles/Editor** tab to `.officer-tabs`.
- `index.html`, `navigation/about.html`, `navigation/announcements.html`, `navigation/login.html`, `navigation/officer-login.html`, `navigation/projects-dashboard.html`, `navigation/suggestions.html`, `navigation/view-announcement.html` — Replaced `@msu.edu.ph` contact emails with `sscmsu.portal@gmail.com`.

### Removed
- Browser `prompt()` dialogs in `js/officer-roles.js` (replaced with styled Add/Edit modals).
- Unused `updateProjectStatus()` helper in `js/officer-projects.js`.

## 11. Added, Modified, and Removed Log (Dec 30–31, 2026)

### Added
- `js/supabase-client.js` — Centralized shared Supabase client module exporting `supabase` to eliminate `Multiple GoTrueClient instances` warnings.
- Global `[hidden] { display: none !important; }` reset rule in `css/base.css` so `.card` display styles do not override the HTML `hidden` attribute.

### Modified
- All 14 `js/*.js` modules and `navigation/view-announcement.html` — Replaced individual `createClient(...)` calls with imports from `js/supabase-client.js`.
- `js/suggestions.js` & `navigation/suggestions.html` — Moved `setFormEnabled(false)` inside the unauthenticated check and added `hidden` to `#form-availability-note` by default so logged-in students do not see the login-required warning banner.
- `navigation/about.html` — Changed `"executive officers"` to `"elected officers"`, scoped `"highest student governing body"` wording to **Mindanao State University – Marawi Senior High School**, updated adviser caption to `"SSC Faculty Adviser · MSU – Marawi Senior High School"`, and updated mandate bullet to `"Advised by the SSC Faculty Adviser"`.
- `navigation/officer-roles.html` & `council.sql` — Updated adviser caption placeholder and default seed text to `"SSC Faculty Adviser · MSU – Marawi Senior High School"`.
- All 16 HTML pages (`index.html` and `navigation/*.html`) — Fixed `"Mindanao State Universities"` typo to `"Mindanao State University"`.
- `index.html`, `navigation/about.html`, `navigation/announcements.html`, `navigation/login.html`, `navigation/officer-login.html`, `navigation/projects-dashboard.html`, `navigation/suggestions.html`, `navigation/view-announcement.html` — Updated contact email from `sscmsu.portal@gmail.com` to `mshs.ssc@gmail.com`.

### Removed
- All **Office of Student Affairs (OSA)** mentions across `navigation/about.html`, `navigation/officer-roles.html`, `navigation/suggestions.html`, and `council.sql`.
- **Senior High School Clinic** reference in `navigation/suggestions.html` (replaced with `"contact SHS officials or SSC student officers directly."`).
- All **Student Center, Room 102** references across `index.html`, `navigation/about.html`, `navigation/announcements.html`, `navigation/login.html`, `navigation/officer-login.html`, `navigation/projects-dashboard.html`, `navigation/suggestions.html`, and `navigation/view-announcement.html`.