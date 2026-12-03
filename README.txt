SLAO STORE v36 - RUN WITHOUT VS CODE LIVE SERVER
================================================

This version keeps server.js, the Express backend, and the local JSON database API.
You do NOT need the VS Code Live Server extension. You DO need Node.js to run the
backend and save orders for the admin portal.

WINDOWS QUICK START
-------------------
1. Install the Node.js LTS version from https://nodejs.org/ if it is not already installed.
2. Extract this ZIP file to a normal folder on your computer.
3. Open the extracted folder.
4. Double-click start-slao.bat.
5. On the first run, it installs the required packages (internet connection needed).
6. The store should open at http://localhost:3000.
7. Admin Orders: http://localhost:3000/admin-orders.html
8. Keep the black SLAO Backend command window open while using the store.

IMPORTANT
---------
- Do not open index.html by double-clicking it. Use start-slao.bat so the API and
  order database work correctly.
- Orders/customers/reviews are stored locally in slao_database.json, created when
  the backend first receives a database request. Back up this file regularly.
- This is a local setup. It does not automatically make the website public on the
  internet. For a live public website, the backend and database must be deployed to
  a hosting service that supports Node.js and persistent storage.
- Never delete server.js or package.json if you want to keep the backend/admin order API.
