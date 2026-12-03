// Firebase Web SDK (ES Module) - slao-collections
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";

export const firebaseConfig = {
  apiKey: "AIzaSyCtte2KWzKsCWysJ0EGwMKs_KFjsg6r7_0",
  authDomain: "slao-collections.firebaseapp.com",
  projectId: "slao-collections",
  storageBucket: "slao-collections.firebasestorage.app",
  messagingSenderId: "505858269592",
  appId: "1:505858269592:web:dcbca234f8d2a352be8bed",
  measurementId: "G-EM759EGCR6"
};

export const app = initializeApp(firebaseConfig);
export const analytics = getAnalytics(app);
