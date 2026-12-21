# CivicWatch — Public Civic Issue Transparency Platform

> **Cyberthon Submission (`Gal_tech-Cyberthon`)**
> A multi-page HTML/CSS/JavaScript web application backed by **Firebase Cloud Firestore** enabling citizens to report civic infrastructure issues, view public complaint cards with priority scoring and pending-day counters, monitor ward resolution progress bars, and update statuses from an officer admin panel.

---

## 1. Project Overview

Traditional municipal complaint portals hide submitted issues from public view. **CivicWatch** introduces a public accountability layer using four static pages connected to Cloud Firestore (`Complaints` collection):

- **`index.html`:** Landing page & ward performance dashboard (`wardDashboard`).
- **`report.html`:** Citizen complaint submission form (`Pothole`, `Garbage Overflow`, `Broken Streetlight`, `Open Manhole`, `Water Leakage` across `Ward A`, `Ward B`, `Ward C`, optional image URL).
- **`issues.html`:** Public issues feed (`issuesGrid`) displaying status badges, days pending, report counts, and calculated priority scores.
- **`admin.html`:** Officer control table (`adminTableBody`) to transition complaint statuses (`Reported` → `Acknowledged` → `In Progress` → `Resolved`).

---

## 2. Implemented Features

Verified directly against `index.html`, `report.html`, `issues.html`, `admin.html`, `script.js`, and `firebase.js`:

- **Issue Reporting (`report.html`):** Writes new documents to Firestore collection `Complaints` with `issueType`, `ward`, `description`, `imageUrl`, `status: "Reported"`, `reports: 1`, and `createdAt: Timestamp.now()`.
- **Public Transparency Feed (`issues.html`):** Reads all documents from `Complaints` via `getDocs()` and calculates:
  - **Days Pending:** `Math.floor((Date.now() - createdAt.toMillis()) / 86400000)`
  - **Priority Score:** `(reports × 2) + (days × 3) + severityWeight` (`Open Manhole: 5`, `Pothole: 3`, `Water Leakage: 3`, `Garbage Overflow: 2`, `Broken Streetlight: 2`)
- **Ward Performance Dashboard (`index.html`):** Aggregates total vs. `Resolved` complaints per ward and renders percentage progress bars.
- **Status Lifecycle Updates (`admin.html`):** Dropdown calling `updateDoc(doc(db, "Complaints", id), { status })` and refreshing views.

> **Current Code Caveat:** Although comments mention real-time listeners and duplicate grouping, `onSnapshot()` is commented out in `script.js` (reads use one-shot `getDocs()`), and duplicate-complaint grouping is not yet implemented.

---

## 3. Architecture & Data Flow

```mermaid
flowchart TD
    Citizen["Citizen Browser"] --> Report["report.html\n(Lodge Complaint)"]
    Citizen --> Issues["issues.html\n(Public Grid + Priority Score)"]
    Citizen --> Home["index.html\n(Ward Performance Bars)"]
    Officer["Admin Browser"] --> Admin["admin.html\n(Status Dropdown Table)"]
    Report & Issues & Home & Admin --> Script["script.js\n(ES Module Controller)"]
    Script --> FB["firebase.js\n(Firebase SDK v10.7.1 CDN)"]
    FB <--> Firestore[("Cloud Firestore\nCollection: 'Complaints'")]
```

### Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | HTML5, CSS3 (`style.css`), Vanilla JavaScript ES Modules (`script.js`) |
| **Backend / Database** | Firebase Cloud Firestore (Web SDK `10.7.1` via `gstatic.com` CDN) |
| **Auth (initialized)** | Firebase Auth imported in `firebase.js` (guard script currently missing) |
| **Hosting Config** | Firebase Hosting (`firebase.json`, `.firebaserc`) |

---

## 4. Project Structure

```text
Gal_tech-Cyberthon/
├── .firebaserc       # Firebase CLI default project alias
├── firebase.json     # Firebase Hosting configuration
├── firebase.js       # Firebase app, Firestore & Auth initialization
├── index.html        # Landing page & ward performance bars
├── report.html       # Citizen complaint submission form
├── issues.html       # Public issues listing page
├── admin.html        # Officer status update table
├── script.js         # Firestore CRUD, priority scoring & DOM rendering
├── style.css         # Stylesheet
└── README.md         # Project documentation
```

---

## 5. Prerequisites & Setup

- Modern browser and a local static HTTP server (ES modules require HTTP, not `file://`).
- Your own Firebase project with **Cloud Firestore** enabled if deploying an independent instance.

### Running Locally

```bash
# 1. Clone the repository
git clone https://github.com/Tejaswini-2006/Gal_tech-Cyberthon.git
cd Gal_tech-Cyberthon

# 2. Start a local static server
python -m http.server 8000
# Open http://localhost:8000/index.html
```

*(To use your own Firebase project, update the Firebase config object in `firebase.js` and `.firebaserc`.)*

---

## 6. Configuration Mismatches Observed

Verified directly in repository configuration files:

1. **`firebase.json` Public Directory:** `"public": "public"` is configured, while HTML/CSS/JS files reside in the repository root. Move static files into `public/` or change `"public"` to `"."` before running `firebase deploy`.
2. **Firebase Project ID Mismatch:** `.firebaserc` sets `default` to `civic-accountability-pla-a5039`, while `firebase.js` connects to `civic-infrastructure-platform`.
3. **Missing `admin-guard.js`:** `admin.html` loads `<script type="module" src="admin-guard.js"></script>`, which is not present in the repository (and the logout block is commented out).

---

## 7. Security Analysis

- **Firebase Web Config:** `firebase.js` contains standard client-side Firebase web configuration (identifiers intentionally omitted from this README). Security for Firestore apps depends on **Firestore Security Rules**, not hiding the web config.
- **Admin Access Control (High Priority):** Because `admin-guard.js` is missing and authentication isn't wired into `admin.html`, anyone able to open `admin.html` can invoke status updates unless Firestore Security Rules restrict writes to authenticated admin UIDs/claims.
- **Stored XSS Risk (High Priority):** `loadIssues()`, `loadAdmin()`, and `wardDashboard()` build HTML via `innerHTML` using unescaped Firestore values (`issueType`, `ward`, `imageUrl`, `status`) and inline `onchange` handlers. Switch to `document.createElement()` / `textContent` and validate `imageUrl` schemes (`https://` only) before accepting untrusted public submissions.

---

## 8. Feasibility & Scalability

- **Feasibility:** Strong rapid-prototype architecture using serverless Firebase Firestore with zero custom backend server to maintain.
- **Scalability:** Firestore scales reads/writes automatically, though `getDocs(collection(db, "Complaints"))` fetches the **entire** collection on every page load without pagination or server-side aggregation. Add query limits, ward/status indexes, and server-side Cloud Functions for ward stats before scaling to city-level volume.

---

## 9. Future Scope

- Implement `admin-guard.js` + Firebase Authentication login page and enforce strict **Firestore Security Rules** (public read, validated citizen create, admin-only status updates).
- Replace `innerHTML` rendering with XSS-safe DOM builders (`textContent`) and URL protocol validation.
- Re-enable `onSnapshot()` for real-time dashboard updates and add duplicate-issue grouping/upvoting.
- Fix `firebase.json` (`"public"`) and align `.firebaserc` with `firebase.js`.
- Replace external image URL text input with direct Firebase Storage uploads (with file type/size limits).

---

## 10. Contributing

1. Fork the repository and create a branch (`git checkout -b feature/your-feature`).
2. Never commit Firebase service-account private keys or `.env` files.
3. Test all 4 pages over a local HTTP server and verify Firestore security rules before deploying.

---

## 11. Repository & License

- **Repository:** https://github.com/Tejaswini-2006/Gal_tech-Cyberthon
- **License:** No `LICENSE` file is currently present in the repository.
