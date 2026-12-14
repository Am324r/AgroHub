# AgroHub — NETW708 MERN Project

AgroHub is a website for one farm. Customers buy farm products, request greenhouse rentals and rent sheep hangars with caretaker and optional feeding services. Administrators manage products, rental spaces, orders and requests.

## Team

| Member | ID | Responsibility |
| --- | --- | --- |
| Ahmed Tamer | 61-11464 | Frontend and database |
| Amr Ahmed | 61-34576 | Backend |

The supplied project description asks for teams of three. This project has two members, as confirmed by the team. Confirm that exception with the course staff before submission; no third member is claimed.

## Run locally (Windows / VS Code)

Install Node.js and MongoDB Community Server. MongoDB must be running. MongoDB Shell and Compass are optional tools for inspecting the data.

First terminal:

```powershell
cd C:\AgroHub\backend
npm.cmd ci
```

Create `backend/.env` from `backend/.env.example` and set a private JWT secret. Do not commit `.env` or put it in the submission ZIP.

```text
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/agrohub
JWT_SECRET=replace-with-a-long-random-private-value
ADMIN_EMAIL=your-admin-email
ADMIN_PASSWORD=your-admin-password
```

Create an administrator once using your own configured credentials:

```powershell
node seedAdmin.js
node server.js
```

Second terminal:

```powershell
cd C:\AgroHub\frontend
npm.cmd ci
npm.cmd run dev
```

Open the Local URL printed by Vite, normally http://localhost:5173. `/api` requests are proxied to Express on port 3000. Keep both terminals running.

If dependencies are already installed, the two running commands are `node server.js` in backend and `npm.cmd run dev` in frontend.

## Build and serve from Express (Lab 10)

```powershell
cd C:\AgroHub\frontend
npm.cmd run build
cd ..\backend
npm.cmd start
```

Open http://localhost:3000. Express serves both the API and the React build, including direct navigation to dashboard URLs. Vite is explicitly permitted by the project PDF; Webpack from Lab 8 is not a required replacement.

For a hosted deployment, configure `MONGO_URI` for a reachable hosted MongoDB and a private `JWT_SECRET`, install both sets of dependencies, build the frontend and start the backend. The backend uses the host's `PORT` environment variable. This review prepared that setup but did not deploy the application.

## User workflows

- Home service/product buttons lead signed-out visitors to login. Registration creates customer accounts only. Login sends a signed JWT; the browser includes it in protected API requests.
- React Router gives each view a URL. `/login`, `/register`, `/dashboard/products`, `/dashboard/orders`, `/dashboard/greenhouse` and `/admin/overview` are examples. Logged-in users are sent to the correct role's dashboard. Backend middleware independently checks access.
- Customers browse/filter products, add quantities to a cart, provide contact/address details and place orders. Cart contents are stored in this browser separately for each customer. Prices and stock are checked again by Express.
- Sheep products use EGP/kg, kg stock and a minimum/maximum live weight per sheep. Other products can use kg, piece, bag or litre. Pieces and bags require whole-number quantities. Legacy products without a selling unit must be reviewed and saved by admin before checkout.
- Orders save their item name, price, unit and quantities. Later product changes do not change old orders. Admin can confirm a pending order, cancel it and restore stock, or mark a confirmed order delivered. Sheep totals remain estimates; actual weights/final payment are confirmed outside the website.
- Greenhouses display size, expected monthly rent, current availability and approved booking periods. Customers submit crop, phone, start date, duration and proposed profit share. Admin enters final terms to approve or rejects the request. Customers may cancel their own pending request.
- Hangars display maximum sheep capacity, monthly rent, caretaker percentage and optional feeding percentage. The customer accepts the displayed terms. The whole hangar is reserved, not individual sheep spaces. Admin approves or rejects. At completion the agreed profit is entered manually and split according to the saved percentages. Rent is calculated separately. Automatic sales/expense accounting and loss allocation are outside this implementation.
- Rental periods are `[start, end)`: another rental can start on the previous end date. Back-to-back bookings are included when calculating the next availability date. Busy/maintenance set manually by admin blocks requests until changed.
- Previous sheep contracts remain accessible. New kg-priced products are not treated as per-sheep investment prices in that old workflow; new sheep care uses hangars.
- Payments, calls and money transfers happen outside the website, matching the proposal's scope.

## How the code follows the ten course materials

| Material | Concepts | Where to explain them in AgroHub |
| --- | --- | --- |
| Lab 1 — Web introduction | HTTP request/response, JavaScript, MERN | React sends JSON using `fetch`; Express responds with JSON |
| Lab 2 — Node/Express | GET/POST/PUT/PATCH/DELETE, parameters, query strings | `backend/routes/products.js`, `orders.js`, `greenhouses.js`, `hangars.js` |
| Lab 3 — Database fundamentals | Entities, fields and relationships; SQL versus NoSQL | Mongoose models and the database-design table below. The required deliverable uses MongoDB, not SQL |
| Lab 4 — MongoDB | Documents, embedded data, find/update/delete | MongoDB collections; embedded rentals and order items |
| Lab 5 — Mongoose | Schema, model, create/find/update/delete, validators | `backend/models`; update routes use `runValidators` |
| Lab 6 — Middleware/validation | `module.exports`, `require`, async/await, middleware and error handling | `backend/app.js`, `middleware/auth.js`, direct async route handlers |
| Lab 7 — React fundamentals | Functional components, JSX, props, state, reusable components | `Home`, `AuthPage`, dashboard and service components |
| Lab 8 — Frontend setup | JSX build tool, API proxy, React/Express integration | `frontend/vite.config.js` and `main.jsx`. Vite is allowed by the project brief |
| Lab 9 — supplied session-09 ZIP | Controlled forms, `useState`, `useEffect`, `fetch`, displaying arrays | Login forms, product/cart forms, request lists and `.map()` rendering. Only source/config examples were reviewed; bundled node_modules are not project source |
| Lab 10 — Auth/router/deployment | React Router, password hashing, JWT, role middleware, serving the React build | `App.jsx`, `main.jsx`, `routes/auth.js`, `middleware/auth.js`, `app.js` |

The course's bcrypt examples and this project's existing bcryptjs dependency expose the same hash/compare flow. Existing password hashes were preserved. No new state-management library, UI framework or alternate backend/database was added.

## Project-PDF requirement review

| Requirement | Implementation/evidence |
| --- | --- |
| Required MERN technologies | MongoDB + Mongoose, Express, Node.js, React functional components/hooks |
| Responsive multiple views | Public home, login/register, admin and customer dashboards; CSS grids and media queries |
| Reusable components and forms | Separate auth, service, shopping and order components; shared dashboard CSS |
| API integration and feedback | `fetch`, saved database records, loading/success/error messages |
| RESTful CRUD | Products provide full create/read/update/delete through admin UI; rentals and orders have controlled status updates |
| Meaningful query/sort | Product category query and newest-first order/request lists; shop category filter |
| At least three distinct models | User, Product, Order, Greenhouse, Hangar, Contract |
| Types, required fields, validation | Mongoose schemas and request-field checks, including valid dates/quantities/percentages |
| Relationships | Customer ObjectId references, order product references, embedded rental records |
| Persistent storage | Mongoose operations against the configured MongoDB |
| Registration/login/logout | Validated registration with unique email, hashed passwords, signed JWT, logout |
| Protected endpoints | Missing/invalid token returns 401; customer/admin mismatch returns 403; customers see only their own records |
| README, database design and team | This file; two-person team exception must be confirmed with staff |
| Brief presentation | A presentation is still a separate submission item. Suggested talking points are below; no finished deck is claimed |

## Database design

| Collection | Main fields | Relationships / purpose |
| --- | --- | --- |
| users | name, unique normalized email, hashed password, role, timestamps | Customer/admin accounts. API never returns password hashes |
| products | name, category, description, price, quantity, unit, minWeightKg, maxWeightKg, reservations, version | Product catalogue. Reservation entries connect stock movements to orders; version prevents stale stock edits |
| orders | customer, requestKey, phone, address, items, total, estimated, status, failure, timestamps | References users. Embedded item snapshots reference products and keep accepted name, price, unit and quantity |
| greenhouses | name, size, monthlyPrice, status, rentals, timestamps | Embedded rental records reference customer; contain crop, contact, dates, proposed/agreed terms and status |
| hangars | name, maxSheep, monthlyPrice, caretakerPercent, feedingPercent, status, rentals | Embedded rentals reference customer; save sheep count, accepted terms, feeding choice and final profit shares |
| contracts | customer, product, productName, sheepCount, durationMonths, pricePerSheep, totalInvestment, percentages, profit, status | Previous sheep-raising contract system retained for history; see actual schema for the full field list |

MongoDB Compass shows referenced customers as ObjectIds. `.populate("rentals.customer", "name email")` retrieves names/emails for protected screens; the ID remains stored as the relationship.

### Why some database updates are longer than a lab example

Basic CRUD is kept as direct Express async handlers and Mongoose calls. Two business rules need extra conditions:

1. **Rental approval:** one MongoDB document update both checks for overlap and approves the pending rental. Two admins cannot reserve the same space for overlapping dates.
2. **Stock:** this local MongoDB setup can run without replica-set transactions. Each product atomically records a reservation and reduces stock; if a later item fails, reservations are restored. Interrupted processing/cancellation is recovered before accepting requests on restart. This is a single-backend-process lab design, not a claim of multi-instance distributed transaction support.

Deleting products referenced by orders or spaces with request history is blocked. Existing records are retained; set stock to zero or mark a space under maintenance instead. Do not remove these checks simply to shorten the file.

## Code structure

```text
backend/
  app.js                Express setup, routes, static frontend and error middleware
  server.js             Environment, MongoDB connection and listen
  middleware/auth.js    JWT and admin checks
  models/               Mongoose schemas
  routes/               Request handlers
  services/orderStock.js  Stock release/recovery
  tests/integration.test.js  Disposable-database workflow checks
frontend/
  src/main.jsx          BrowserRouter and React entry point
  src/App.jsx           Session, routes and shared product handlers
  src/Home.jsx          Public homepage
  src/AuthPage.jsx      Login/registration forms
  src/AdminDashboard.jsx
  src/CustomerDashboard.jsx
  src/Shop.jsx          Product selection and cart/checkout
  src/Orders.jsx        Customer/admin order views
  src/Greenhouses.jsx
  src/Hangars.jsx
  src/Contracts.jsx     Previous sheep contracts
  src/greenhouseAvailability.mjs  Booking date helpers
```

One unused duplicate `backend/routes/Greenhouse.js` was moved into the review backup area. Active greenhouse routes use `routes/greenhouses.js`. Keep backups outside a submission ZIP.

## Verification

```powershell
cd C:\AgroHub\frontend
npm.cmd run build
npm.cmd run lint
cd ..\backend
npm.cmd test
```

The backend test creates `agrohub_course_test_<timestamp>` on local MongoDB, does not load the production `.env`, and deletes only that temporary test database. You can set `TEST_MONGO_URI` explicitly for a separate test MongoDB server.

Review checks: integration assertions cover registration, login, duplicate emails, role restrictions, product CRUD/filtering, order ownership, duplicate checkout, stock races, cancellation, rental conflicts, profit splits and interrupted-order recovery. Browser checks use mocked accounts/data for home-to-login, registration destination, role redirects, browser Back, refresh, persistent cart, logout and mobile layouts. They do not claim a real payment or manual farm operation was performed.

Manual demo sequence:

1. Register a customer and log out. Log in as admin in a separate browser session.
2. Add a kg sheep product with a valid weight range; add another product sold per bag.
3. As customer, filter the catalogue, add products to cart and place an order.
4. As admin, inspect the order; cancel a pending order and verify restored stock, or confirm then deliver it.
5. Add a greenhouse and a hangar. Submit customer requests for future dates.
6. Approve one rental; demonstrate that an overlapping approval fails.
7. Show the saved data in Compass, including customer references and embedded rentals.
8. Show a completed test hangar agreement's percentage calculation; do not alter real dates to bypass completion rules.

## Presentation talking points and submission

The required brief presentation should cover: problem/users; public/customer/admin flow; React-to-Express-to-MongoDB architecture; the collections and relationships; one CRUD demo; JWT/roles; and the stock/booking validation rules. Each team member should explain their actual contribution and understand the overall flow.

Before submission: confirm the two-member exception, confirm the proposal approval with staff, prepare the presentation, review any feedback from the approved proposal, and ZIP the source as requested by the course. Include both package-lock files and this README. Exclude `.env`, node_modules, local backups, work, and generated dist directories. Never include production database credentials. This review does not submit the project or claim staff approval.
