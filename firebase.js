// firebase.js — HeritageX Firebase 초기화 (compat SDK)
;(function () {
  // 중복 초기화 방지
  if (window.__FirebaseInitDone) return;
  window.__FirebaseInitDone = true;

  // -----------------------------
  // Firebase 프로젝트 설정
  // -----------------------------
  const firebaseConfig = {
    apiKey: "AIzaSyA4GOMbPAwrjHCzm8Ux9-rnLwx5m26Y138",
    authDomain: "hextoken-27851.firebaseapp.com",
    projectId: "hextoken-27851",
    storageBucket: "hextoken-27851.appspot.com", // .appspot.com 으로 수정
    messagingSenderId: "718442694433",
    appId: "1:718442694433:web:500e1b244f838e8e3b2060",
    measurementId: "G-JYZ6QMDPSP",
    databaseURL: "https://hextoken-27851-default-rtdb.firebaseio.com"
  };

  // -----------------------------
  // Firebase 초기화
  // -----------------------------
  try {
    const app = firebase.initializeApp(firebaseConfig);

    // 서비스 핸들 전역 등록
    window.firebaseApp = app;
    window.auth = firebase.auth();
    window.database = firebase.database();
    window.firestore = firebase.firestore();

    console.log("[Firebase] initialized:", app.name);
  } catch (err) {
    console.error("[Firebase] initialization failed:", err);
  }

  // -----------------------------
  // 연결 테스트 로그
  // -----------------------------
  try {
    const db = firebase.database();
    db.ref(".info/connected").on("value", (snap) => {
      if (snap.val() === true) {
        console.log("[Firebase] Database connected");
      } else {
        console.warn("[Firebase] Database disconnected");
      }
    });
  } catch (err) {
    console.warn("[Firebase] Database check failed:", err);
  }
})();
