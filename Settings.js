import { auth, db } from "./firebase.js";
import { onAuthStateChanged, updatePassword, reauthenticateWithCredential, EmailAuthProvider, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const passwordError = document.getElementById("password-error");
const passwordSuccess = document.getElementById("password-success");
const savePasswordBtn = document.getElementById("save-password-btn");
const firstLoginBanner = document.getElementById("first-login-banner");
const profileName = document.getElementById("profile-name");

const isFirstLogin = new URLSearchParams(window.location.search).get("firstLogin") === "true";

let currentUser = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "LogInScreen.html";
    return;
  }

  currentUser = user;

  const staffDoc = await getDoc(doc(db, "staff", user.uid));
  if (staffDoc.exists()) {
    profileName.textContent = staffDoc.data().name ?? "User";

    if (isFirstLogin || staffDoc.data().firstLogin === true) {
      firstLoginBanner.style.display = "block";
    }
  }
});

// Save password
savePasswordBtn.addEventListener("click", async () => {
  const currentPassword = document.getElementById("current-password").value.trim();
  const newPassword = document.getElementById("new-password").value.trim();
  const confirmPassword = document.getElementById("confirm-password").value.trim();

  passwordError.style.display = "none";
  passwordSuccess.style.display = "none";

  if (!currentPassword || !newPassword || !confirmPassword) {
    passwordError.textContent = "Please fill in all password fields.";
    passwordError.style.display = "block";
    return;
  }

  if (newPassword.length < 6) {
    passwordError.textContent = "New password must be at least 6 characters.";
    passwordError.style.display = "block";
    return;
  }

  if (newPassword !== confirmPassword) {
    passwordError.textContent = "New passwords do not match.";
    passwordError.style.display = "block";
    return;
  }

  if (newPassword === "Waltermart@1234") {
    passwordError.textContent = "Please choose a different password from the default.";
    passwordError.style.display = "block";
    return;
  }

  try {
    // Re-authenticate with current password first
    const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
    await reauthenticateWithCredential(currentUser, credential);

    // Update password
    await updatePassword(currentUser, newPassword);

    // Mark firstLogin as false
    await updateDoc(doc(db, "staff", currentUser.uid), {
      firstLogin: false
    });

    // Update sessionStorage password in case manager needs it
    sessionStorage.setItem("managerPassword", newPassword);

    passwordSuccess.textContent = "✅ Password updated successfully!";
    passwordSuccess.style.display = "block";
    firstLoginBanner.style.display = "none";

    document.getElementById("current-password").value = "";
    document.getElementById("new-password").value = "";
    document.getElementById("confirm-password").value = "";

    // If first login, redirect to dashboard after short delay
    if (isFirstLogin) {
      setTimeout(() => {
        window.location.href = "Dashboard.html";
      }, 1500);
    }

  } catch (error) {
    console.error(error);
    if (error.code === "auth/wrong-password" || error.code === "auth/invalid-credential") {
      passwordError.textContent = "Current password is incorrect.";
    } else {
      passwordError.textContent = "Failed to update password. Try again.";
    }
    passwordError.style.display = "block";
  }
});

// Password visibility toggles
document.querySelectorAll(".visibility-eye").forEach(eye => {
  eye.addEventListener("click", () => {
    const input = eye.previousElementSibling;
    input.type = input.type === "password" ? "text" : "password";
    eye.textContent = input.type === "password" ? "👁️" : "🙈";
  });
});

// Dark/Light mode toggle
document.querySelectorAll('input[name="preferenceMode"]').forEach((radio, index) => {
  radio.addEventListener("change", () => {
    if (index === 1) {
      document.body.style.backgroundColor = "#2d3748";
      document.body.style.color = "#ffffff";
      document.querySelectorAll(".settings-card").forEach(card => {
        card.style.backgroundColor = "#4a5568";
        card.style.borderColor = "#718096";
      });
    } else {
      document.body.style.backgroundColor = "#f4f7fc";
      document.body.style.color = "#2d3748";
      document.querySelectorAll(".settings-card").forEach(card => {
        card.style.backgroundColor = "#ffffff";
        card.style.borderColor = "#e2e8f0";
      });
    }
  });
});

// Avatar selection
document.querySelectorAll(".avatar-option-circle").forEach(avatar => {
  avatar.addEventListener("click", () => {
    document.querySelectorAll(".avatar-option-circle").forEach(a => a.classList.remove("active-avatar"));
    avatar.classList.add("active-avatar");
  });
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