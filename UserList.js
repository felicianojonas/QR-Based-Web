import { auth, db } from "./firebase.js";
import { signOut, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { collection, doc, getDoc, getDocs, updateDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const DEFAULT_PASSWORD = "Waltermart@1234";

const addUserBtn = document.getElementById("add-user-btn");
const tableBody = document.getElementById("user-table-body");
const searchInput = document.getElementById("search-input");
const sortSelect = document.getElementById("sort-select");
const pillBtns = document.querySelectorAll(".pill-btn");
const modal = document.getElementById("add-user-modal");
const cancelModalBtn = document.getElementById("cancel-modal-btn");
const confirmAddBtn = document.getElementById("confirm-add-btn");
const modalError = document.getElementById("modal-error");

let allUsers = [];
let activeRole = "all";
let managerEmail = "";
let managerPassword = "";

// Auth check
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "LogInScreen.html";
    return;
  }

  const staffDoc = await getDoc(doc(db, "staff", user.uid));
  if (staffDoc.exists() && staffDoc.data().role === "manager") {
    addUserBtn.style.display = "block";
    managerEmail = staffDoc.data().email;
    managerPassword = sessionStorage.getItem("managerPassword") ?? "";
  }

  await loadUsers();
});

// Load users from Firestore
async function loadUsers() {
  try {
    const querySnapshot = await getDocs(collection(db, "staff"));

    allUsers = [];
    let supervisorCount = 0;

    querySnapshot.forEach((docSnap) => {
      const u = docSnap.data();
      if (u.role === "supervisor") supervisorCount++;

      allUsers.push({
        id: docSnap.id,
        name: u.name ?? "—",
        employeeId: u.employeeId ?? "—",
        role: u.role ?? "staff",
        status: u.status ?? "offline",
        lastLogin: u.lastLogin ?? "—"
      });
    });

    document.getElementById("stat-total").textContent = allUsers.length;
    document.getElementById("stat-supervisors").textContent = supervisorCount;
    document.getElementById("stat-active").textContent =
      allUsers.filter(u => u.status === "online").length;

    renderTable(allUsers);

  } catch (error) {
    console.error("Error loading users:", error);
    tableBody.innerHTML = `<tr><td colspan="6">Failed to load users.</td></tr>`;
  }
}

// Render table rows
function renderTable(users) {
  document.getElementById("user-count").textContent = `${users.length} Active Users`;

  if (users.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6">No users found.</td></tr>`;
    return;
  }

  tableBody.innerHTML = "";
  users.forEach((u) => {
    const isOnline = u.status === "online";
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${u.name}</td>
      <td>${u.employeeId}</td>
      <td>${u.role.charAt(0).toUpperCase() + u.role.slice(1)}</td>
      <td><span class="status-dot ${isOnline ? 'online' : 'offline'}"></span> ${isOnline ? 'Online' : 'Offline'}</td>
      <td>${u.lastLogin}</td>
      <td class="actions-cell">
        <button class="btn-action-role">CHANGE ROLE</button>
        <button class="btn-action-remove">REMOVE</button>
      </td>
    `;
    tableBody.appendChild(row);
  });
}

// Filters
function applyFilters() {
  const search = searchInput.value.toLowerCase();
  const sort = sortSelect.value;

  let filtered = allUsers.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(search) ||
                          u.employeeId.toLowerCase().includes(search);
    const matchesRole = activeRole === "all" || u.role === activeRole;
    return matchesSearch && matchesRole;
  });

  if (sort === "name-asc") filtered.sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === "name-desc") filtered.sort((a, b) => b.name.localeCompare(a.name));

  renderTable(filtered);
}

pillBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    pillBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    activeRole = btn.dataset.role;
    applyFilters();
  });
});

searchInput.addEventListener("input", applyFilters);
sortSelect.addEventListener("change", applyFilters);

// Open modal
addUserBtn.addEventListener("click", () => {
  modal.style.display = "flex";
  modalError.style.display = "none";
  document.getElementById("new-name").value = "";
  document.getElementById("new-empid").value = "";
  document.getElementById("new-email").value = "";
  document.getElementById("new-role").value = "staff";
});

// Close modal
cancelModalBtn.addEventListener("click", () => {
  modal.style.display = "none";
});

// Create new account
confirmAddBtn.addEventListener("click", async () => {
  const name = document.getElementById("new-name").value.trim();
  const empId = document.getElementById("new-empid").value.trim();
  const email = document.getElementById("new-email").value.trim();
  const role = document.getElementById("new-role").value;

  modalError.style.display = "none";

  if (!name || !empId || !email) {
    modalError.textContent = "Please fill in all fields.";
    modalError.style.display = "block";
    return;
  }

  if (!managerEmail || !managerPassword) {
    modalError.textContent = "Session expired. Please sign out and sign in again.";
    modalError.style.display = "block";
    return;
  }

  confirmAddBtn.textContent = "Creating...";
  confirmAddBtn.disabled = true;

  try {
    // Step 1: Create new Firebase Auth account with default password
    const newUserCredential = await createUserWithEmailAndPassword(auth, email, DEFAULT_PASSWORD);
    const newUid = newUserCredential.user.uid;

    // Step 2: Save to Firestore
    await setDoc(doc(db, "staff", newUid), {
      name,
      employeeId: empId,
      email,
      role,
      status: "offline",
      lastLogin: "—",
      firstLogin: true,
      createdAt: serverTimestamp()
    });

    // Step 3: Sign manager back in
    await signInWithEmailAndPassword(auth, managerEmail, managerPassword);

    modal.style.display = "none";
    await loadUsers();

    alert(`✅ Account created!\nEmployee ID: ${empId}\nDefault Password: ${DEFAULT_PASSWORD}\n\nShare these credentials with the staff member.`);

  } catch (error) {
    console.error("Create account error:", error.code, error.message);

    if (error.code === "auth/email-already-in-use") {
      modalError.textContent = "That email is already registered.";
    } else if (error.code === "auth/invalid-email") {
      modalError.textContent = "Invalid email address.";
    } else {
      modalError.textContent = `Failed to create account: ${error.message}`;
    }
    modalError.style.display = "block";

    // Try to sign manager back in even if something failed
    try {
      await signInWithEmailAndPassword(auth, managerEmail, managerPassword);
    } catch (e) {
      console.error("Could not re-sign in manager:", e);
      window.location.href = "LogInScreen.html";
    }
  } finally {
    confirmAddBtn.textContent = "Create Account";
    confirmAddBtn.disabled = false;
  }
});

// Sign out
document.getElementById("signout-btn").addEventListener("click", async () => {
  const uid = sessionStorage.getItem("uid");
  if (uid) {
    await updateDoc(doc(db, "staff", uid), { status: "offline" });
  }
  await signOut(auth);
  sessionStorage.clear();
  window.location.href = "LogInScreen.html";
});