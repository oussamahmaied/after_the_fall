// 1. PASTE YOUR FIREBASE CONFIG HERE (from Firebase Console > Project Settings > Web App)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, deleteDoc, getDocs, doc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCzN6dzzKj27J3ptznA4iryJ-sgZ8np52I",
  authDomain: "after-the-fall-kelibia.firebaseapp.com",
  projectId: "after-the-fall-kelibia",
  storageBucket: "after-the-fall-kelibia.firebasestorage.app",
  messagingSenderId: "612027291989",
  appId: "1:612027291989:web:16bf16dbe3cf6bdb0837dc",
  measurementId: "G-MC9533NLT9"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// LOGIN
document.getElementById('loginBtn').onclick = () => document.getElementById('loginModal').style.display='flex';
document.getElementById('closeLogin').onclick = () => document.getElementById('loginModal').style.display='none';
document.getElementById('doLogin').onclick = async () => {
  try {
    await signInWithEmailAndPassword(auth, document.getElementById('emailInput').value, document.getElementById('passwordInput').value);
    document.getElementById('loginModal').style.display='none';
  } catch(e){ document.getElementById('loginError').textContent = 'Email أو كلمة السر غالطة'; }
};
document.getElementById('logoutBtn').onclick = () => signOut(auth);

onAuthStateChanged(auth, (user) => {
  const isAdmin = !!user;
  document.getElementById('adminPanel').style.display = isAdmin ? 'block' : 'none';
  document.getElementById('adminBadge').style.display = isAdmin ? 'inline' : 'none';
  document.getElementById('logoutBtn').style.display = isAdmin ? 'inline' : 'none';
  document.getElementById('loginBtn').style.display = isAdmin ? 'none' : 'inline';
});

// ADD POINTS - Admin only (Firestore Rules also block non-admins)
document.getElementById('addForm').onsubmit = async (e) => {
  e.preventDefault();
  await addDoc(collection(db, "points"), {
    team: document.getElementById('teamSelect').value,
    day: document.getElementById('daySelect').value,
    mission: document.getElementById('missionSelect').value,
    points: Number(document.getElementById('pointsInput').value),
    note: document.getElementById('noteInput').value,
    createdAt: Date.now()
  });
  document.getElementById('noteInput').value='';
  alert('تمت الإضافة ✅');
};
window.setPoints = (v) => document.getElementById('pointsInput').value = v;

// LIVE SCOREBOARD - Everyone sees
const q = query(collection(db, "points"), orderBy("createdAt","desc"));
onSnapshot(q, (snap) => {
  let sSurv = 50, sSett = 50;
  let html = '';
  snap.forEach(d => {
    const p = d.data();
    if(p.team==='survivors') sSurv += p.points; else sSett += p.points;
    html += `<div style="padding:10px;border-bottom:1px solid #333"> <b>${p.team==='survivors'?'الناجون':'المستوطنون'}</b> • ${p.mission} • <b>${p.points>0?'+':''}${p.points}</b> • ${p.day} • ${p.note||''} <button onclick="deletePoint('${d.id}')" style="float:left;background:#333;color:#fff">حذف</button></div>`;
  });
  // If no docs yet, show starting 50
  document.getElementById('score-survivors').textContent = sSurv;
  document.getElementById('score-settlers').textContent = sSett;
  const total = sSurv + sSett || 1;
  document.getElementById('bar-survivors').style.width = (sSurv/total*100)+'%';
  document.getElementById('bar-settlers').style.width = (sSett/total*100)+'%';
  document.getElementById('leaderText').textContent = sSurv>sSett ? '🔥 الناجون متقدمين' : sSett>sSurv ? '🔥 المستوطنون متقدمين' : '🤝 تعادل';
  document.getElementById('logList').innerHTML = html || 'مازال مافماش نقاط - البداية 50 لكل فريق';
});
window.deletePoint = async (id) => {
  if(!auth.currentUser) return alert('لازم تدخل كقائد باش تحذف');
  if(confirm('تحذف هذي النقطة؟')) await deleteDoc(doc(db,"points",id));
};
document.getElementById('resetBtn').onclick = async () => {
  if(!confirm('تصفر كل النقاط؟')) return;
  const snap = await getDocs(collection(db,"points"));
  snap.forEach(async d => await deleteDoc(doc(db,"points",d.id)));
};
