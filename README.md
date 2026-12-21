# IronPulse – Gym Management System

## Description

A role-based, API-connected gym management web platform built with PHP 8.3, RESTful JSON APIs, modern ES6+ JavaScript, and responsive CSS3. IronPulse streamlines daily fitness center operations through two distinct experiences: an **Admin Control Panel** for managing memberships, billing, front-desk check-ins, classes, trainers, equipment maintenance, and announcements, and a **Member Personal Portal** for digital gym passes, plan upgrades, 1-click class enrollment, personal workout PR tracking, and issue reporting.

> **Status:** Complete capstone release featuring dual REST API integration (custom persistent PHP REST endpoints + live public Wger Workout Manager REST API), session-based RBAC, and local Kyrgyzstan timezone (`Asia/Bishkek`, UTC+6).

---

## Main Components

- **PHP Layout & Session Security (`includes/`):** Reusable role-aware navigation templates (`header.php`, `footer.php`) and centralized PHP session authentication (`auth.php`) with `password_hash()` / `password_verify()`, role guards, and `Asia/Bishkek` timezone configuration.
- **Persistent PHP REST API Layer (`api/` & `data/`):** Ten dedicated JSON REST endpoints (`auth`, `members`, `classes`, `bookings`, `attendance`, `trainers`, `payments`, `equipment`, `workouts`, `announcements`) supporting `GET`, `POST`, `PUT`, and `DELETE` operations with server-side validation and business rules.
- **Public Fitness API Integration (`config/config.js`, `services/api.js`):** Centralized API configuration and decoupled asynchronous `fetch()` service layer integrating the documented **Wger Workout Manager REST API** alongside local CRUD services.
- **Role-Aware Frontend Modules (`js/` & `*.php`):** Modular ES6+ page controllers (`auth.js`, `dashboard.js`, `portal.js`, `members.js`, `classes.js`, `trainers.js`, `equipment.js`, `theme.js`) and a reusable accessible `Modal` component (`js/components/modal.js`).

---

## Implemented Functionality

- **Role-Based Registration & Login (`login.php`, `register.php`):**
  - Members register with a plan tier (`Basic`, `Pro`, `VIP`), automatically syncing a linked profile in `data/members.json`.
  - Staff Admins register using an invite code (`IRONPULSE-ADMIN`) or sign in to access restricted management views.
- **8-KPI Admin Analytics Dashboard (`index.php`):**
  - Displays Total Members, Estimated Monthly Revenue, Collected Payments, Active Classes, Class Enrollments, Check-Ins Today, Coaching Staff, and Equipment Alerts loaded in parallel via `Promise.all()`.
  - Includes visual Membership Tier Breakdown progress bars, a live Recent Gym Activity stream, a Gym Announcements Board publisher, and an Equipment Maintenance Queue with 1-click **Mark Fixed**.
- **Members Management, Billing & Attendance (`members.php`):**
  - Full CRUD with client-side & server-side validation, Membership Plan benefit previews, status control (`Active`, `Frozen`, `Expired`), and search/plan/status filtering.
  - Front-desk **Check-In** tracking (disabled for Frozen/Expired accounts), 1-click **Mark Paid** monthly billing (enforces 1 payment/month & blocks Frozen billing), **Cascade Delete** cleanup (cancels bookings, reopens class spots, removes user login), and 1-click **Export CSV**.
- **Classes Explorer, Live Booking & Wger Exercise Encyclopedia (`classes.php`):**
  - Search by keyword, filter by Category and Coach, paginate via **Load More**, and open single-class details (`GET /api/classes.php?id=:id`).
  - **Admin:** Schedule new classes, delete classes, and manage full member rosters.
  - **Member:** 1-click self-enrollment/cancellation with live `enrolled / total` spot synchronization and green `ENROLLED` badges.
  - Live **Exercise Encyclopedia** fetched directly from the public **Wger Workout Manager API**.
- **Member Personal Portal (`portal.php`):**
  - Pinned Gym Announcements, Digital Gym Pass card, 3-tier **Membership Plans & Included Benefits** comparison (`Basic $29/mo`, `Pro $49/mo`, `VIP $79/mo`) with instant plan switching, Enrolled Classes manager, **Personal Workout & PR Log** (auto-computed PRs via `.reduce()`), Billing Receipts, and Check-In History.
- **Trainers & Equipment Maintenance (`trainers.php`, `equipment.php`):**
  - Trainers directory dynamically linked to each coach's assigned classes via `.filter()`, with Admin Add/Remove controls.
  - Equipment floor tracker with zone/status filters, Admin inventory & **Incoming Issue Reports Inbox** (1-click **Mark Resolved**), and a custom styled **Report Equipment Issue Modal** (Category + Urgency) for Members.
- **Responsive UI & Theme Persistence (`css/style.css`, `js/theme.js`):**
  - Mobile-first CSS Grid and Flexbox layouts across mobile, tablet, and desktop breakpoints, persistent Dark/Light theme toggle (`localStorage`), and accessible focus/ARIA states.

---

## APIs Used & Documentation

1. **Wger Workout Manager REST API (Public External API)**
   - **Endpoint Used:** `https://wger.de/api/v2/exerciseinfo/?language=2&limit=12`
   - **Official Documentation (Swagger/OpenAPI):** https://wger.de/api/v2/schema/swagger-ui/
   - **Purpose:** Powers the live Exercise Encyclopedia on `classes.php` (no API key required).
2. **IronPulse Custom PHP REST API Suite (`./api/*.php`)**
   - **Purpose:** Provides persistent `GET`, `POST`, `PUT`, and `DELETE` endpoints for gym operations (`auth.php`, `members.php`, `classes.php`, `bookings.php`, `attendance.php`, `trainers.php`, `payments.php`, `equipment.php`, `workouts.php`, `announcements.php`).

---

## Technologies

- **PHP (v8.3+)** — Server-side layout framing, session authentication, password hashing, and REST API endpoints
- **JavaScript (ES6+ Modules)** — `async/await`, `fetch()`, `Promise.all()`, `map`/`filter`/`reduce`, `Set`, event delegation
- **HTML5** — Semantic markup & accessible forms (`aria-live`, `role="status"`, `role="alert"`)
- **CSS3** — CSS Custom Properties, CSS Grid, Flexbox, responsive media queries, Dark/Light theme system
- **JSON Persistence & Git/GitHub** — Branch-per-developer collaborative Pull Request workflow

---

## How to Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/akobir-04/gym-management-system.git
   cd gym-management-system
   ```
2. Start the built-in PHP development server from the project root (requires PHP 8.0+):
   ```bash
   php -S localhost:8000
   ```
3. Open `http://localhost:8000/login.php` in your browser.

### Demo Credentials
- **Admin Account:** `admin@ironpulse.gym` / `admin123`
- **Member Account:** `mehr@example.com` / `member123`
- **Admin Registration Invite Code:** `IRONPULSE-ADMIN`

---

## Known Limitations

- Data persistence uses local JSON files inside `data/` rather than a relational database (MySQL/PostgreSQL), optimized for portable academic setup and demonstration without external database configuration.
- Because the backend relies on PHP sessions and PHP REST endpoints, hosting requires a PHP-capable environment (such as Render with Docker, InfinityFree, or a local PHP/XAMPP server) rather than static-only hosts like GitHub Pages.
- External Exercise Encyclopedia availability depends on the public Wger API uptime (handled gracefully with a non-blocking error state banner if offline).

---

## Team

- **Akobirsho Sadshoev**
- **Mehrowar Bozidov**
- **Imomdod Odinaev**
