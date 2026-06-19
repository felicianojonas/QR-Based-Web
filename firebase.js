import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDOqcoWfzB6vL0En3AdK_yj-uClKPwzJPI",
  authDomain: "qr-based-real-time-monitoring.firebaseapp.com",
  projectId: "qr-based-real-time-monitoring",
  storageBucket: "qr-based-real-time-monitoring.firebasestorage.app",
  messagingSenderId: "347301362281",
  appId: "1:347301362281:web:32218ece8c91c088e200f8"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);