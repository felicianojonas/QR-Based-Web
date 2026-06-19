import { auth, db } from "./firebase.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { collection, query, where, getDocs, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const loginBtn = document.getElementById("login-btn");
const errorMsg = document.getElementById("error-msg");

loginBtn.addEventListener("click", async () => {
  const employeeId = document.getElementById("employeeid-input").value.trim();
  const password = document.getElementById("password-input").value.trim();

  errorMsg.style.display = "none";

  if (!employeeId || !password) {
    errorMsg.textContent = "Please enter your Employee ID and password.";
    errorMsg.style.display = "block";
    return;
  }

  try {
    // Step 1: Find staff by employeeId
    const staffQuery = query(
      collection(db, "staff"),
      where("employeeId", "==", employeeId)
    );
    const querySnapshot = await getDocs(staffQuery);

    if (querySnapshot.empty) {
      errorMsg.textContent = "Employee ID not found.";
      errorMsg.style.display = "block";
      return;
    }

    // Step 2: Get email and sign in
    const staffData = querySnapshot.docs[0].data();
    const userCredential = await signInWithEmailAndPassword(auth, staffData.email, password);
    const uid = userCredential.user.uid;

    // Step 3: Update status and last login
    await updateDoc(doc(db, "staff", uid), {
      status: "online",
      lastLogin: new Date().toLocaleDateString("en-PH", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    });

    // Step 4: Save session info including password for manager re-auth
    const staffDoc = await getDoc(doc(db, "staff", uid));
    const staffInfo = staffDoc.data();
    sessionStorage.setItem("role", staffInfo.role);
    sessionStorage.setItem("uid", uid);
    sessionStorage.setItem("managerPassword", password);
    sessionStorage.setItem("managerEmail", staffInfo.email);

    // Step 5: Check if first login
    if (staffInfo.firstLogin === true) {
      window.location.href = "Settings.html?firstLogin=true";
    } else {
      window.location.href = "Dashboard.html";
    }

  } catch (error) {
    console.log("❌ Error:", error.code, error.message);
    errorMsg.textContent = "Incorrect Employee ID or password.";
    errorMsg.style.display = "block";
  }
});