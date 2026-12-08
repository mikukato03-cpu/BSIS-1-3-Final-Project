/* Hopewell Clinic Queue System (front-end project)
   One page with two interfaces: CUSTOMER (everyone) and ADMIN (after login).
   Both use the same saved records, so what a customer joins, the admin can see.
   Parts: 1. Data  2. Saving  3. Helpers  4. Customer interface  5. Admin login  6. Admin interface */

/* ---------- 1. Data ---------- */

// Demo admin login. Anyone can read this file, so a real system would check the login on a server.
const ADMIN_EMAIL = "admin676767@gmail.com";
const ADMIN_PASSWORD = "admin1234";

const RECORDS_KEY = "hopewellClinicQueue";
const COUNTER_KEY = "hopewellClinicQueueCounter"; // last queue number used
const STATUSES = ["Waiting", "Serving", "Completed", "Cancelled"];
const SERVICES = [
  { name: "General Consultation", info: "Check-up with the clinic doctor for common illnesses." },
  { name: "Follow-up Checkup", info: "Review of an earlier consultation or treatment." },
  { name: "Medical Certificate", info: "Fit-to-work, school, or travel certificates." },
  { name: "Vaccination", info: "Routine and seasonal vaccines." },
  { name: "Laboratory Request", info: "Lab request slip and sample collection guidance." }
];

// A shortcut: getEl("search") means document.getElementById("search")
function getEl(id) {
  return document.getElementById(id);
}

/* ---------- 2. Saving and loading ---------- */

// A saved item is good only if it looks like a real record
function isGoodRecord(r) {
  return r && typeof r.queueNo === "string" && typeof r.name === "string" &&
         typeof r.service === "string" && STATUSES.includes(r.status);
}

// Load the records. Broken, missing, or blocked storage gives an empty list.
function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(RECORDS_KEY)).filter(isGoodRecord);
  } catch (error) {
    return [];
  }
}

let records = loadRecords();

// Save the records in the browser (localStorage)
function saveRecords() {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch (error) {
    // storage is blocked or full, so the records stay only until the page is closed
  }
}

// Make the next queue number (HW-001, HW-002, ...). A number is never used twice, even after a delete.
function makeQueueNumber() {
  let last = 0;
  try { last = Number(localStorage.getItem(COUNTER_KEY)) || 0; } catch (error) { }
  for (let i = 0; i < records.length; i++) {
    last = Math.max(last, parseInt(records[i].queueNo.slice(3)) || 0);
  }
  last = last + 1;
  try { localStorage.setItem(COUNTER_KEY, last); } catch (error) { }
  return "HW-" + String(last).padStart(3, "0");
}

/* ---------- 3. Helpers (used by both interfaces) ---------- */

// Show a message (red if it is an error)
function showMessage(element, text, isError) {
  element.textContent = text;
  element.className = isError ? "message error" : "message";
}

// Make text safe before putting it inside HTML
function safe(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function isActive(record) {
  return record.status === "Waiting" || record.status === "Serving";
}

// Show only one interface: "customer", "login", or "admin"
function showView(view) {
  getEl("customer-view").hidden = view !== "customer";
  getEl("login-view").hidden = view !== "login";
  getEl("admin-view").hidden = view !== "admin";
  window.scrollTo(0, 0);
}

// Check the patient details. Gives an error message for each field ("" means the field is OK).
// ignoreNo is the queue number being edited, so a record is not a duplicate of itself.
function checkDetails(name, age, service, ignoreNo) {
  const errors = { name: "", age: "", service: "" };

  // Name: letters, spaces, periods, apostrophes, and hyphens only
  if (name === "") errors.name = "Patient name is required.";
  else if (!/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ .'-]+$/.test(name)) errors.name = "Use letters only, at least 2 characters (spaces, periods, hyphens, and apostrophes are allowed).";

  // Age
  if (age === "") errors.age = "Age is required.";
  else if (!Number.isInteger(Number(age))) errors.age = "Enter a whole number (no decimals or symbols).";
  else if (Number(age) < 1 || Number(age) > 120) errors.age = "Age must be between 1 and 120.";

  // Service
  if (service === "") errors.service = "Please choose a clinic service.";

  // Business rule: one active queue per patient per service
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (errors.name === "" && errors.service === "" && isActive(r) && r.queueNo !== ignoreNo &&
        r.service === service && r.name.toLowerCase() === name.toLowerCase()) {
      errors.name = r.name + " already has an active queue (" + r.queueNo + ") for " + r.service + ".";
    }
  }
  return errors;
}

// Show the error messages under the fields. prefix is "" for the customer form and "edit-" for the edit form.
// Gives back true if there is at least one error.
function showErrors(prefix, errors) {
  getEl("err-" + prefix + "name").textContent = errors.name;
  getEl("err-" + prefix + "age").textContent = errors.age;
  getEl("err-" + prefix + "service").textContent = errors.service;
  return errors.name !== "" || errors.age !== "" || errors.service !== "";
}

/* ---------- 4. Customer interface ---------- */

// Fill the service cards and both dropdowns
function showServices() {
  for (let i = 0; i < SERVICES.length; i++) {
    const service = SERVICES[i];
    getEl("patient-service").add(new Option(service.name, service.name));
    getEl("edit-service").add(new Option(service.name, service.name));
    getEl("service-list").innerHTML += `<li class="service-card">
      <h3>${service.name}</h3>
      <p>${service.info}</p>
      <button class="small-button" type="button" data-service="${service.name}">Choose this service</button>
    </li>`;
  }
}

// Home status board
function showBoard() {
  const serving = records.filter(r => r.status === "Serving").map(r => r.queueNo);
  getEl("waiting-count").textContent = records.filter(r => r.status === "Waiting").length;
  getEl("now-serving").textContent = serving.length > 0 ? serving.join(", ") : "—";
}

// Show the confirmation after joining the queue
function showConfirmation(record, aheadCount) {
  getEl("confirmation").innerHTML = `
    <p class="print-only">Hopewell Clinic · Queue Ticket (demonstration only)</p>
    <span class="queue-number-label">YOUR QUEUE NUMBER</span>
    <strong class="queue-number-display">${safe(record.queueNo)}</strong>
    <span>Thank you, ${safe(record.name)}. Please wait for your number to be called.</span>
    <dl class="summary">
      <div><dt>Reference no.</dt><dd>${safe(record.queueNo)}</dd></div>
      <div><dt>Service</dt><dd>${safe(record.service)}</dd></div>
      <div><dt>Age</dt><dd>${safe(record.age)}</dd></div>
      <div><dt>Status</dt><dd>${safe(record.status)}</dd></div>
      <div><dt>Joined</dt><dd>${safe(record.time)}</dd></div>
      <div><dt>Waiting ahead of you</dt><dd>${aheadCount}</dd></div>
    </dl>
    <button class="small-button no-print" type="button" id="print-ticket">Print number</button>`;
  getEl("confirmation").hidden = false;
}

// Join the queue (form)
getEl("queue-form").addEventListener("submit", function (event) {
  event.preventDefault(); // stop the page from reloading
  const name = getEl("patient-name").value.trim().replace(/\s+/g, " ");
  const age = getEl("patient-age").value.trim();
  const service = getEl("patient-service").value;
  const errors = checkDetails(name, age, service, "");

  if (showErrors("", errors)) {
    showMessage(getEl("form-message"), "Please fix the errors above and try again.", true);
    return;
  }

  // Everything is valid, so make the new record
  const record = {
    queueNo: makeQueueNumber(),
    name: name,
    age: Number(age),
    service: service,
    status: "Waiting",
    time: new Date().toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
  };
  const aheadCount = records.filter(r => r.status === "Waiting").length;

  records.push(record);
  saveRecords();
  showBoard();
  showConfirmation(record, aheadCount);
  getEl("queue-form").reset();
  showMessage(getEl("form-message"), "Success! " + record.queueNo + " was added to the queue.", false);
  getEl("confirmation").scrollIntoView({ behavior: "smooth", block: "nearest" });
});

// "Choose this service" buttons
getEl("service-list").addEventListener("click", function (event) {
  if (!event.target.dataset.service) return;
  getEl("patient-service").value = event.target.dataset.service;
  getEl("get-queue").scrollIntoView({ behavior: "smooth" });
  getEl("patient-name").focus({ preventScroll: true });
});

// "Print number" opens the print window (the CSS prints only the ticket)
getEl("confirmation").addEventListener("click", function (event) {
  if (event.target.id === "print-ticket") window.print();
});

// Check status: the customer types a queue number
getEl("status-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const number = getEl("status-number").value.trim().toUpperCase();
  const index = records.findIndex(r => r.queueNo === number);

  if (number === "") {
    showMessage(getEl("status-message"), "Please enter your queue number.", true);
  } else if (index === -1) {
    showMessage(getEl("status-message"), "Queue number not found. Check the number and try again.", true);
  } else {
    const record = records[index];
    let text = record.queueNo + " · " + record.service + " · Status: " + record.status + ".";
    if (record.status === "Waiting") {
      let ahead = 0;
      for (let i = 0; i < index; i++) {
        if (records[i].status === "Waiting") ahead++;
      }
      text += " Patients waiting ahead of you: " + ahead + ".";
    }
    showMessage(getEl("status-message"), text, false);
  }
});

// Mobile menu (hamburger button)
document.documentElement.classList.add("js"); // the menu is hidden on phones only when JavaScript works
getEl("nav-toggle").addEventListener("click", function () {
  const isOpen = getEl("main-nav").classList.toggle("open");
  getEl("nav-toggle").setAttribute("aria-expanded", isOpen);
});
getEl("main-nav").addEventListener("click", function (event) {
  if (event.target.tagName === "A") {
    getEl("main-nav").classList.remove("open");
    getEl("nav-toggle").setAttribute("aria-expanded", "false");
  }
});

/* ---------- 5. Admin login and logout ---------- */

// Empty the login form and its messages
function clearLogin() {
  getEl("login-form").reset();
  getEl("err-email").textContent = "";
  getEl("err-password").textContent = "";
  showMessage(getEl("login-message"), "", false);
}

getEl("admin-link").addEventListener("click", function () {
  showView("login");
});

getEl("back-button").addEventListener("click", function () {
  clearLogin();
  showView("customer");
});

getEl("login-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const email = getEl("login-email").value.trim().toLowerCase();
  const password = getEl("login-password").value;
  let emailError = "";
  let passwordError = "";

  if (email === "") emailError = "Email is required.";
  else if (!/^\S+@\S+\.\S+$/.test(email)) emailError = "Enter a valid email address.";
  if (password === "") passwordError = "Password is required.";

  getEl("err-email").textContent = emailError;
  getEl("err-password").textContent = passwordError;
  if (emailError || passwordError) {
    showMessage(getEl("login-message"), "Please fix the errors above and try again.", true);
    return;
  }

  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
    showMessage(getEl("login-message"), "Wrong email or password.", true);
    return;
  }

  // Correct login: open the admin interface
  clearLogin();
  showRecords();
  showView("admin");
});

getEl("logout-button").addEventListener("click", function () {
  stopEditing();
  showBoard();
  showView("customer");
});

/* ---------- 6. Admin interface ---------- */

let editingNo = ""; // queue number of the record being edited ("" means no edit)

// Close the edit form
function stopEditing() {
  editingNo = "";
  getEl("edit-form").reset();
  getEl("edit-box").hidden = true;
  showErrors("edit-", { name: "", age: "", service: "" });
  showMessage(getEl("edit-message"), "", false);
}

// Show the dashboard numbers and the records table (uses the search box and the status filter)
function showRecords() {
  const search = getEl("search").value.trim().toLowerCase();
  const filter = getEl("filter").value;
  let rows = "";
  let shown = 0;

  for (let i = 0; i < STATUSES.length; i++) {
    getEl("count-" + STATUSES[i].toLowerCase()).textContent = records.filter(r => r.status === STATUSES[i]).length;
  }

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    const matchesSearch = r.name.toLowerCase().includes(search) || r.queueNo.toLowerCase().includes(search);
    if (!matchesSearch || (filter !== "All" && r.status !== filter)) continue;
    shown++;

    // Active records can be edited, moved forward, or cancelled. Finished ones can be deleted.
    const nextText = r.status === "Waiting" ? "Start serving" : "Complete";
    const buttons = isActive(r)
      ? `<button class="small-button" data-action="edit" data-index="${i}">Edit</button>
         <button class="small-button" data-action="next" data-index="${i}">${nextText}</button>
         <button class="small-button danger" data-action="cancel" data-index="${i}">Cancel</button>`
      : `<button class="small-button danger" data-action="delete" data-index="${i}">Delete</button>`;

    rows += `<tr>
      <td data-label="Queue No.">${safe(r.queueNo)}</td>
      <td data-label="Patient"><span><strong>${safe(r.name)}</strong><br><small>Age ${safe(r.age || "-")}</small></span></td>
      <td data-label="Service">${safe(r.service)}</td>
      <td data-label="Joined">${safe(r.time || "-")}</td>
      <td data-label="Status"><span class="status ${safe(r.status)}">${safe(r.status)}</span></td>
      <td data-label="Actions"><div class="action-group">${buttons}</div></td>
    </tr>`;
  }
  getEl("queue-list").innerHTML = rows;

  // Message when there is nothing to show
  if (shown > 0) getEl("empty-state").textContent = "";
  else if (records.length === 0) getEl("empty-state").textContent = "No queue records yet. Customers can join from the customer page.";
  else getEl("empty-state").textContent = "No records match your search or selected filter.";
}

// Buttons in the records table: edit, update status, cancel, delete
getEl("queue-list").addEventListener("click", function (event) {
  const action = event.target.dataset.action;
  if (!action) return; // the click was not on a button
  const index = Number(event.target.dataset.index);
  const record = records[index];
  let text = "";

  if (action === "edit") {
    // Put the record's details in the edit form
    editingNo = record.queueNo;
    getEl("edit-title").textContent = record.queueNo;
    getEl("edit-name").value = record.name;
    getEl("edit-age").value = record.age || "";
    getEl("edit-service").value = record.service;
    getEl("edit-box").hidden = false;
    getEl("edit-box").scrollIntoView({ behavior: "smooth" });
    return;
  }

  if (action === "next") {
    record.status = record.status === "Waiting" ? "Serving" : "Completed";
    text = record.queueNo + " is now " + record.status.toLowerCase() + ".";
  } else if (action === "cancel") {
    if (!confirm("Cancel queue " + record.queueNo + " for " + record.name + "?")) return;
    record.status = "Cancelled";
    text = record.queueNo + " was cancelled.";
  } else if (action === "delete") {
    if (!confirm("Permanently delete " + record.queueNo + " (" + record.name + ")? This cannot be undone.")) return;
    records.splice(index, 1);
    text = record.queueNo + " was deleted.";
  }

  if (record.queueNo === editingNo) stopEditing(); // the record being edited was changed or removed
  saveRecords();
  showMessage(getEl("records-message"), text, false);
  showRecords();
});

// Save the edit form
getEl("edit-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const name = getEl("edit-name").value.trim().replace(/\s+/g, " ");
  const age = getEl("edit-age").value.trim();
  const service = getEl("edit-service").value;
  const errors = checkDetails(name, age, service, editingNo);

  if (showErrors("edit-", errors)) {
    showMessage(getEl("edit-message"), "Please fix the errors above and try again.", true);
    return;
  }

  // Change the details. The queue number, status, and time stay the same.
  const record = records.find(r => r.queueNo === editingNo);
  record.name = name;
  record.age = Number(age);
  record.service = service;
  saveRecords();
  stopEditing();
  showMessage(getEl("records-message"), record.queueNo + " was updated.", false);
  showRecords();
});

getEl("cancel-edit").addEventListener("click", stopEditing);
getEl("search").addEventListener("input", showRecords);
getEl("filter").addEventListener("change", showRecords);

/* ---------- Start ---------- */
showServices();
showBoard();
showRecords();
