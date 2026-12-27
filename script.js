const firebaseConfig = {
  apiKey: "AIzaSyDWUB3E2QnLWst7FN9bNG_0d5KLZGo6QAk",
  authDomain: "busizgo.firebaseapp.com",
  databaseURL: "https://busizgo-default-rtdb.firebaseio.com",
  projectId: "busizgo",
  storageBucket: "busizgo.firebasestorage.app",
  messagingSenderId: "801700228794",
  appId: "1:801700228794:web:4f81b0b10c67fd32031c83"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.database();

// İstifadəçi vəziyyəti
let currentUid = null;
let myProfile = null; // { nickname, score, createdAt }
let allChannels = {};
let allUsers = {};
let currentFilter = "all";
let activeChannel = null;
let chatRef = null;
let statusRef = null;

// Firebase Anonymous Auth
let resolveAuthReady;
const authReady = new Promise((resolve) => {
  resolveAuthReady = resolve;
});
let authError = null;

auth.onAuthStateChanged((user) => {
  if (!user) {
    auth.signInAnonymously().catch((err) => {
      authError = err;
      console.error("Auth error:", err);
    });
    return;
  }

  currentUid = user.uid;

  // Onlayn status
    const myOnlineRef = db.ref(`onlineUsers/${currentUid}`);
  db.ref(".info/connected").on("value", (snap) => {
    if (snap.val() === true) {
      myOnlineRef.onDisconnect().remove();
      myOnlineRef.set(true);
    }
  });

  // Profil məlumatları
  db.ref(`users/${currentUid}`).on("value", (snap) => {
    myProfile = snap.val();
    updateAuthUI();
    renderOwnerRequests();
    renderGroupsList();
  });

  resolveAuthReady(user);
});

db.ref("onlineUsers").on("value", (snap) => {
  document.getElementById("onlineCount").textContent = snap.numChildren() || 1;
});

db.ref("users").on("value", (snap) => {
  allUsers = snap.val() || {};
  renderLeaderboard();
});

// İlkin ictimai marşrutlar
const channelsRef = db.ref("channels");
channelsRef.once("value", (snap) => {
  if (!snap.exists()) {
    channelsRef.set({
      "5": { name: "5 nömrəli avtobus", type: "public", createdAt: Date.now() },
      "65": { name: "65 nömrəli avtobus", type: "public", createdAt: Date.now() },
      "141E": { name: "141E sərnişinləri", type: "public", createdAt: Date.now() },
      "199": { name: "199 nömrəli avtobus", type: "public", createdAt: Date.now() }
    });
  }
});

channelsRef.on("value", (snap) => {
  allChannels = snap.val() || {};
  renderGroupsList();
  renderOwnerRequests();
});

// Ekran & Tab idarəetməsi
function enterApp() {
  document.getElementById("splashScreen").hidden = true;
  document.getElementById("mainScreen").hidden = false;
}

function goHome() {
  document.getElementById("chatScreen").hidden = true;
  document.getElementById("mainScreen").hidden = false;
  const homeNavBtn = document.querySelector(".bottom-nav .nav-btn");
  if (homeNavBtn) switchTab("home", homeNavBtn);
}

function switchTab(name, btn) {
  document.querySelectorAll(".tab-view").forEach((v) => (v.hidden = true));
  const target = document.getElementById(`tab-${name}`);
  if (target) target.hidden = false;

  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  if (btn) {
    btn.classList.add("active");
  } else {
    const idx = name === "home" ? 0 : name === "rank" ? 1 : 2;
    const autoBtn = document.querySelectorAll(".bottom-nav .nav-btn")[idx];
    if (autoBtn) autoBtn.classList.add("active");
  }
}

function openModal(id) {
  document.getElementById(id).hidden = false;
}

function closeModal(id) {
  document.getElementById(id).hidden = true;
}

// Başlıqdakı nickname düyməsi
function handleHeaderAuthClick() {
  if (myProfile) {
    document.getElementById("chatScreen").hidden = true;
    document.getElementById("mainScreen").hidden = false;
    switchTab("profile");
  } else {
    openAuthModal();
  }
}

// Qeydiyyat pəncərəsi
function openAuthModal() {
  if (myProfile) {
    document.getElementById("chatScreen").hidden = true;
    document.getElementById("mainScreen").hidden = false;
    switchTab("profile");
    return;
  }
  openModal("authModal");
}

function openCreateGroupModal() {
  if (!myProfile) {
    openAuthModal();
    return;
  }
  openModal("createGroupModal");
}
let authMode = "register";

function setAuthMode(mode) {
  authMode = mode;
  document.getElementById("tabRegister").classList.toggle("active", mode === "register");
  document.getElementById("tabLogin").classList.toggle("active", mode === "login");
  document.getElementById("authNickInput").hidden = (mode === "login");
  document.getElementById("authModalTitle").textContent =
    mode === "register" ? "Busizgo hesabı yarat" : "Hesaba daxil ol";
  document.getElementById("authSubmitBtn").textContent =
    mode === "register" ? "Təsdiqlə" : "Daxil ol";

  const fBtn = document.getElementById("forgotPassBtn");
  if (fBtn) fBtn.hidden = (mode !== "login");
}

async function submitAuthForm() {
  const email = document.getElementById("authEmailInput").value.trim();
  const pass = document.getElementById("authPassInput").value;
  const nick = document.getElementById("authNickInput").value.trim();
  const btn = document.getElementById("authSubmitBtn");

  if (!email || pass.length < 6) {
    alert("Düzgün e-poçt və ən azı 6 simvollu şifrə daxil et.");
    return;
  }

  btn.disabled = true;
  btn.textContent = "Gözləyin...";

  try {
    if (authMode === "register") {
      if (nick.length < 2 || nick.length > 20) {
        alert("Ləqəb 2 ilə 20 simvol arasında olmalıdır.");
        btn.disabled = false;
        btn.textContent = "Təsdiqlə";
        return;
      }

      const cred = await auth.createUserWithEmailAndPassword(email, pass);
      currentUid = cred.user.uid;

      const profile = { nickname: nick, email, score: 0, createdAt: Date.now() };
      await db.ref(`users/${currentUid}`).set(profile);
      myProfile = profile;
      alert(`Xoş gəldin, ${nick}! Hesabın yaradıldı.`);
    } else {
      const cred = await auth.signInWithEmailAndPassword(email, pass);
      currentUid = cred.user.uid;
      const snap = await db.ref(`users/${currentUid}`).once("value");
      myProfile = snap.val();
      alert(`Yenidən xoş gəldin, ${myProfile ? myProfile.nickname : "Sərnişin"}!`);
    }

    document.getElementById("authEmailInput").value = "";
    document.getElementById("authPassInput").value = "";
    document.getElementById("authNickInput").value = "";
    updateAuthUI();
    closeModal("authModal");
    goHome();
  } catch (err) {
    alert("Xəta: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = authMode === "register" ? "Təsdiqlə" : "Daxil ol";
  }
}

async function resetPassword() {
  const email = document.getElementById("authEmailInput").value.trim();
  if (!email) {
    alert("Şifrəni sıfırlamaq üçün əvvəlcə e-poçt ünvanını yuxarıdakı xanaya yaz.");
    return;
  }
  try {
    await auth.sendPasswordResetEmail(email);
    alert("Şifrə yeniləmə linki e-poçt ünvanına göndərildi! Zəhmət olmasa Inbox və ya Spam qovluğunu yoxla.");
  } catch (err) {
    alert("Xəta: " + err.message);
  }
}

function updateAuthUI() {
  const headerBtn = document.getElementById("headerAuthBtn");
  const guestBar = document.getElementById("guestBar");
  const memberBar = document.getElementById("memberBar");
  const pNick = document.getElementById("profileNick");
  const pStatus = document.getElementById("profileStatus");
  const pAvatar = document.getElementById("profileAvatar");
  const pScore = document.getElementById("profileScore");
  const pBadge = document.getElementById("profileBadge");
  const pAction = document.getElementById("profileActionBox");
  const scoreChip = document.getElementById("chatScoreChip");

  if (myProfile) {
    const score = Number(myProfile.score) || 0;
    headerBtn.textContent = myProfile.nickname;
    guestBar.hidden = true;
    memberBar.hidden = false;
    pNick.textContent = myProfile.nickname;
    pStatus.textContent = "Qeydiyyatlı sərnişin";
    pAvatar.textContent = myProfile.nickname[0].toUpperCase();
    pScore.textContent = score;
    pBadge.textContent = score >= 100 ? "Veteran" : score >= 30 ? "Fəal" : "Sərnişin";
    scoreChip.textContent = `Xal: ${score}`;
    pAction.innerHTML = `<button class="btn-ghost" style="width:100%;" onclick="changeNickname()">Ləqəbi dəyiş</button>`;
    const logoutBtn = document.getElementById("profileLogoutBtn");
    const regSettings = document.getElementById("registeredOnlySettings");
    if (logoutBtn) logoutBtn.hidden = false;
    if (regSettings) regSettings.hidden = false;
    updateProfileStats();

 } else {
    headerBtn.textContent = "Daxil ol";
    guestBar.hidden = false;
    memberBar.hidden = true;
    pNick.textContent = "Qonaq sərnişin";
    pStatus.textContent = "Yalnız baxmaq rejimi";
    pAvatar.textContent = "?";
    pScore.textContent = "0";
    pBadge.textContent = "Qonaq";
    scoreChip.textContent = "Qonaq";
    pAction.innerHTML = `<button class="btn-primary" style="width:100%;" onclick="openAuthModal()">Hesab yarat və qoşul</button>`;
    const logoutBtn = document.getElementById("profileLogoutBtn");
    const regSettings = document.getElementById("registeredOnlySettings");
    if (logoutBtn) logoutBtn.hidden = true;
    if (regSettings) regSettings.hidden = true;

  }
}

function addScore(points) {
  if (!currentUid || !myProfile) return;
  const weekKey = getCurrentWeekKey();
  db.ref(`users/${currentUid}/score`).transaction((c) => Math.max(0, (c || 0) + points));
  db.ref(`users/${currentUid}/weeklyScores/${weekKey}`).transaction((c) => Math.max(0, (c || 0) + points));
}

// İcmalar siyahısı (Axtarış + Filtr)
let currentAdvancedFilter = "active";

function toggleFilterMenu() {
  const menu = document.getElementById("filterDropdown");
  if (menu) menu.hidden = !menu.hidden;
}

function applyGroupFilter(type, btn) {
  currentAdvancedFilter = type;
  document.querySelectorAll("#filterDropdown button").forEach((b) => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  const menu = document.getElementById("filterDropdown");
  if (menu) menu.hidden = true;
  renderGroupsList();
}

// Kənara klikləyəndə filter menyusunu bağla
document.addEventListener("click", (e) => {
  const wrap = document.querySelector(".search-filter-wrap");
  const menu = document.getElementById("filterDropdown");
  if (wrap && menu && !wrap.contains(e.target)) {
    menu.hidden = true;
  }
});

function renderGroupsList() {
  const container = document.getElementById("groupsList");
  const searchEl = document.getElementById("groupSearchInput") || document.getElementById("groupSearch");
  const q = searchEl ? searchEl.value.trim().toLowerCase() : "";
  container.innerHTML = "";

  const myFollowing = (myProfile && myProfile.following) ? myProfile.following : {};

  let entries = Object.entries(allChannels).filter(([code, info]) => {
    const type = info.type || "public";
    if (currentAdvancedFilter === "public" && type !== "public") return false;
    if (currentAdvancedFilter === "private" && type !== "private") return false;

    const name = (info.name || code).toLowerCase();
    const matchesSearch = code.toLowerCase().includes(q) || name.includes(q);

    // Axtarış boşdursa → yalnız izlədiyi (və ya öz yaratdığı) icmaları göstər
    if (!q) {
      if (!myProfile) return true; // Qonaqlar hələlik hamısını görsün
      const isFollowed = Boolean(myFollowing[code]);
      const isOwner = info.ownerId === currentUid;
      return isFollowed || isOwner;
    }

    return matchesSearch;
  });

  // Seçilən filtrə görə sırala
  entries.sort((a, b) => {
    const infoA = a[1], infoB = b[1];
    if (currentAdvancedFilter === "active") {
      const msgA = infoA.chat ? Object.keys(infoA.chat).length : 0;
      const msgB = infoB.chat ? Object.keys(infoB.chat).length : 0;
      return msgB - msgA;
    }
    if (currentAdvancedFilter === "members") {
      const memA = infoA.members ? Object.keys(infoA.members).length : (Number(infoA.memberCount) || 0);
      const memB = infoB.members ? Object.keys(infoB.members).length : (Number(infoB.memberCount) || 0);
      return memB - memA;
    }
    if (currentAdvancedFilter === "newest") {
      return (Number(infoB.createdAt) || 0) - (Number(infoA.createdAt) || 0);
    }
    return 0;
  });

  if (!entries.length) {
    container.innerHTML = !q && myProfile
      ? `<p style="text-align:center;color:#667085;padding:30px 16px;font-size:14px;">Hələ heç bir icmanı izləmirsən.<br>Yuxarıdakı axtarışdan marşrut axtarıb <b>İzlə</b> düyməsinə bas!</p>`
      : `<p style="text-align:center;color:#667085;padding:30px 16px;">İcma tapılmadı.</p>`;
    return;
  }

  entries.forEach(([code, info]) => {
    const type = info.type || "public";
    const isOwner = info.ownerId === currentUid;
    const isMember = info.members && info.members[currentUid];
    const canSeePreview = (type !== "private") || isOwner || isMember;

    const msgs = info.chat ? Object.values(info.chat).filter((m) => !m.deleted) : [];
    const last = msgs.length ? msgs[msgs.length - 1] : null;
    const preview = canSeePreview
      ? (last ? `${last.author}: ${last.text}` : "Hələ mesaj paylaşılmayıb")
      : "🔒 Özəl icma · Mesajlar gizlidir";
    const time = (canSeePreview && last) ? formatTime(last.time) : "";
    const memberCount = info.members ? Object.keys(info.members).length : (Number(info.memberCount) || 0);
    const isFollowed = Boolean(myFollowing[code]);

    const row = document.createElement("div");
    row.className = "group-row";
    row.onclick = () => handleGroupClick(code);
    row.innerHTML = `
      <div class="group-avatar">${escapeHtml(code.slice(0, 4))}</div>
      <div class="group-mid">
        <div class="group-top">
          <span class="group-name">${escapeHtml(info.name || code)} <span class="group-member-count">• 👥 ${memberCount} üzv</span></span>
          <span class="group-time">${time}</span>
        </div>
        <div class="group-bottom">
          <span class="group-preview">${escapeHtml(preview)}</span>
          <div style="display:flex;align-items:center;gap:6px;">
            ${type === "private" ? `<span class="tag-private">🔒 Özəl</span>` : ""}
            <button type="button" class="follow-btn ${isFollowed ? "following" : ""}">
              ${isFollowed ? "İzlənir" : "İzlə"}
            </button>
          </div>
        </div>
      </div>
    `;
        const fBtn = row.querySelector(".follow-btn");
    if (fBtn) {
      fBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFollow(e, code);
      });
    }

    container.appendChild(row);
  });
}

async function toggleFollow(e, code) {
  e.stopPropagation(); // İcma çatına girməsin, yalnız follow etsin
  if (!myProfile) { openAuthModal(); return; }

  const ref = db.ref(`users/${currentUid}/following/${code}`);
  const snap = await ref.once("value");
  if (snap.exists()) {
    await ref.remove();
  } else {
    await ref.set(true);
  }
}

// Yeni icma yarat
async function createGroup() {
  if (!myProfile) { openAuthModal(); return; }
  const code = document.getElementById("newCodeInput").value.trim().toUpperCase().replace(/\s+/g, "");
  const name = document.getElementById("newNameInput").value.trim() || `${code} sərnişinləri`;
  const type = document.querySelector('input[name="grpType"]:checked').value;

  if (!/^[A-Z0-9-]{1,10}$/.test(code)) {
    alert("Marşrut kodu yalnız hərf, rəqəm və tire olmalıdır.");
    return;
  }

  const snap = await channelsRef.child(code).once("value");
  if (!snap.exists()) {
    await channelsRef.child(code).set({
      name,
      type,
      ownerId: currentUid,
      createdAt: Date.now(),
      members: { [currentUid]: true }
    });
    addScore(3);
    db.ref(`users/${currentUid}/joinedCount`).transaction((c) => (c || 0) + 1);
    await db.ref(`users/${currentUid}/following/${code}`).set(true);

  }

  document.getElementById("newCodeInput").value = "";
  document.getElementById("newNameInput").value = "";
  closeModal("createGroupModal");
  openChat(code);
}

// Qrupa klikləmə (Özəl qrupda icazə/sorğu yoxlaması)
async function handleGroupClick(code) {
  const info = allChannels[code];
  if (!info) return;

  if (info.type === "private") {
    const isOwner = info.ownerId === currentUid;
    const isMember = info.members && info.members[currentUid];
    if (!isOwner && !isMember) {
      if (!myProfile) {
        alert("Özəl qrupa qoşulma sorğusu göndərmək üçün əvvəlcə hesab yarat.");
        openAuthModal();
        return;
      }
      if (confirm(`"${info.name}" özəl qrupdur. Qoşulma sorğusu göndərilsin?`)) {
        await db.ref(`channels/${code}/joinRequests/${currentUid}`).set({
          nickname: myProfile.nickname,
          time: Date.now()
        });
        alert("Sorğu qrup sahibinə göndərildi!");
      }
      return;
    }
  }
  openChat(code);
}

// Qrup sahibinin sorğuları təsdiqləmə paneli
function renderOwnerRequests() {
  const box = document.getElementById("ownerRequestsBox");
  const list = document.getElementById("ownerRequestsList");
  list.innerHTML = "";
  if (!currentUid) { box.hidden = true; return; }

  let count = 0;
  Object.entries(allChannels).forEach(([code, info]) => {
    if (info.ownerId !== currentUid || !info.joinRequests) return;
    Object.entries(info.joinRequests).forEach(([reqUid, req]) => {
      count++;
      const row = document.createElement("div");
      row.className = "req-row";

      const label = document.createElement("span");
      const nameB = document.createElement("b");
      nameB.textContent = req.nickname || "Sərnişin";
      label.appendChild(nameB);
      label.appendChild(document.createTextNode(` → ${info.name || code}`));

      const btns = document.createElement("div");
      btns.className = "req-btns";

      const acceptBtn = document.createElement("button");
      acceptBtn.className = "btn-accept";
      acceptBtn.textContent = "Qəbul et";
      acceptBtn.addEventListener("click", () => decideRequest(code, reqUid, true));

      const rejectBtn = document.createElement("button");
      rejectBtn.className = "btn-reject";
      rejectBtn.textContent = "Rədd et";
      rejectBtn.addEventListener("click", () => decideRequest(code, reqUid, false));

      btns.appendChild(acceptBtn);
      btns.appendChild(rejectBtn);
      row.appendChild(label);
      row.appendChild(btns);
      list.appendChild(row);
    });
  });

  box.hidden = count === 0;
}

async function decideRequest(code, reqUid, approve) {
  if (approve) {
    await db.ref(`channels/${code}/members/${reqUid}`).set(true);
    db.ref(`users/${reqUid}/joinedCount`).transaction((c) => (c || 0) + 1);

  }
  await db.ref(`channels/${code}/joinRequests/${reqUid}`).remove();
}

// Çat aç / bağla
function openChat(code) {
  activeChannel = code;
  const info = allChannels[code] || {};
  document.getElementById("chatTitle").textContent = info.name || code;
  document.getElementById("chatSub").textContent =
    info.type === "private" ? "Özəl icma · Təsdiqlənmiş üzvlər" : `Marşrut ${code} · İctimai icma`;

  document.getElementById("mainScreen").hidden = true;
  document.getElementById("chatScreen").hidden = false;

  // Yol vəziyyəti səsverməsi
  if (statusRef) statusRef.off();
  statusRef = db.ref(`channels/${code}/statusVotes`);
  statusRef.on("value", (snap) => {
    const v = snap.val() || {};
    const keys = ["tixac", "aciq", "geldi", "dolu"];
    const total = keys.reduce((s, k) => s + (Number(v[k]) || 0), 0);
    keys.forEach((k) => {
      const pct = total ? Math.round(((Number(v[k]) || 0) / total) * 100) : 0;
      const cnt = Number(v[k]) || 0;
      document.getElementById(`pct-${k}`).textContent = `${pct}% (${cnt})`;
      document.getElementById(`bar-${k}`).style.width = `${pct}%`;
    });
  });

  // Mesajlar
  if (chatRef) chatRef.off();
  chatRef = db.ref(`channels/${code}/chat`);
  chatRef.limitToLast(50).on("value", (snap) => {
    const container = document.getElementById("chatMessages");
    container.innerHTML = "";
    const data = snap.val();

    if (!data) {
      container.innerHTML = `<p style="text-align:center;color:#667085;padding:24px;font-size:13px;">Hələ mesaj yoxdur. İlk xəbəri sən yaz!</p>`;
      return;
    }

    Object.entries(data).forEach(([id, msg]) => {
      if (msg.deleted || (Number(msg.reports) || 0) >= 7) return;
      const isMine = msg.clientId === currentUid;
      const div = document.createElement("div");
      div.className = "msg-item" + (isMine ? " mine" : "");
      div.innerHTML = `
        <div class="msg-top">
          <span class="msg-author">${escapeHtml((allUsers[msg.clientId] && allUsers[msg.clientId].nickname) || msg.author || "Sərnişin")}</span>
          <span>${formatTime(msg.time)}</span>
        </div>
        <div class="msg-text">${escapeHtml(msg.text || "")}</div>
        ${msg.editedAt ? `<div style="font-size:10px;color:#667085;margin-top:2px;">Redaktə edildi</div>` : ""}
        <div class="msg-actions">
          <button type="button" class="msg-menu-btn" onclick="toggleMsgMenu('${id}')">⋮</button>
          <div id="menu-${id}" class="msg-menu" hidden>
            ${
              isMine
                ? `<button type="button" onclick="editMessage('${id}')">Redaktə et</button>
                   <button type="button" class="danger" onclick="deleteMessage('${id}')">Sil</button>`
                : `<button type="button" class="danger" onclick="reportMessage('${id}')">Şikayət et</button>`
            }
          </div>
        </div>
      `;
      container.appendChild(div);
    });
    container.scrollTop = container.scrollHeight;
  });
}

function closeChat() {
  if (chatRef) chatRef.off();
  if (statusRef) statusRef.off();
  document.getElementById("chatScreen").hidden = true;
  document.getElementById("mainScreen").hidden = false;
}

// Yol vəziyyətinə səsvermə (Qonaq verə bilməz)
async function voteStatus(key) {
  if (!myProfile) { openAuthModal(); return; }
  if (!activeChannel) return;

  const rRef = db.ref(`channels/${activeChannel}/statusUserVotes/${currentUid}`);
  const snap = await rRef.once("value");
  const prev = snap.val();

  if (prev === key) {
    alert("Bu vəziyyətə artıq səs vermisən.");
    return;
  }

  if (prev) {
    await db.ref(`channels/${activeChannel}/statusVotes/${prev}`)
      .transaction((c) => Math.max(0, (c || 0) - 1));
  } else {
    addScore(1);
  }

  await rRef.set(key);
  await db.ref(`channels/${activeChannel}/statusVotes/${key}`)
    .transaction((c) => (c || 0) + 1);
}

// Mesaj göndərmək
function sendMessage() {
  if (!myProfile) { openAuthModal(); return; }
  if (!chatRef) return;
  const input = document.getElementById("messageInput");
  const text = input.value.trim();
  if (!text) return;

  chatRef.push({
    clientId: currentUid,
    author: myProfile.nickname,
    text,
    time: Date.now(),
    reports: 0
  });
  addScore(1);
  db.ref(`users/${currentUid}/msgCount`).transaction((c) => (c || 0) + 1);

  input.value = "";
}

document.getElementById("messageInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendMessage();
});

// Mesaj menyusu, redaktə, soft delete, şikayət
function toggleMsgMenu(id) {
  document.querySelectorAll(".msg-menu").forEach((m) => {
    if (m.id !== `menu-${id}`) m.hidden = true;
  });
  const el = document.getElementById(`menu-${id}`);
  if (el) el.hidden = !el.hidden;
}

document.addEventListener("click", (e) => {
  if (!e.target.closest(".msg-actions")) {
    document.querySelectorAll(".msg-menu").forEach((m) => (m.hidden = true));
  }
});

async function editMessage(id) {
  const ref = chatRef.child(id);
  const snap = await ref.once("value");
  const msg = snap.val();
  if (!msg || msg.clientId !== currentUid) return;
  const next = prompt("Mesajı redaktə et:", msg.text);
  if (next && next.trim()) {
    await ref.update({ text: next.trim(), editedAt: Date.now() });
  }
}

async function deleteMessage(id) {
  const ref = chatRef.child(id);
  const snap = await ref.once("value");
  const msg = snap.val();
  if (!msg || msg.clientId !== currentUid) return;
  if (!confirm("Mesaj silinsin?")) return;

  await ref.update({ deleted: true, deletedAt: Date.now() });
  addScore(-1);
}


async function reportMessage(id) {
  if (!myProfile) { openAuthModal(); return; }
  const repRef = db.ref(`msgReports/${activeChannel}/${id}/${currentUid}`);
  const snap = await repRef.once("value");
  if (snap.exists()) {
    alert("Bu mesajı artıq şikayət etmisən.");
    return;
  }
  await repRef.set(true);
  await chatRef.child(`${id}/reports`).transaction((c) => (c || 0) + 1);
  alert("Şikayət qeydə alındı.");
}

// Reytinq cədvəli
let rankMode = "weekly";

function getCurrentWeekKey() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const dayNum = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dayNum + 3);
  const firstThursday = new Date(d.getFullYear(), 0, 4);
  const weekNum = 1 + Math.round(((d - firstThursday) / 86400000 - 3 + ((firstThursday.getDay() + 6) % 7)) / 7);
  return `${d.getFullYear()}-W${String(weekNum).padStart(2, "0")}`;
}

function setRankMode(mode, btn) {
  rankMode = mode;
  document.querySelectorAll(".rank-tab-btn").forEach((b) => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  renderLeaderboard();
}

function renderLeaderboard() {
  const list = document.getElementById("leaderboardList");
  if (!list) return;
  list.innerHTML = "";
  const weekKey = getCurrentWeekKey();

  const sorted = Object.entries(allUsers)
    .map(([uid, u]) => ({
      uid,
      nickname: u.nickname || "Sərnişin",
      score: rankMode === "weekly"
        ? (Number(u.weeklyScores && u.weeklyScores[weekKey]) || 0)
        : (Number(u.score) || 0)
    }))
    .filter((u) => u.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 20);

  if (!sorted.length) {
    list.innerHTML = `<p style="text-align:center;color:#667085;padding:24px;font-size:13px;">${rankMode === "weekly" ? "Bu həftə hələ aktiv sərnişin yoxdur." : "Hələ aktiv sərnişin yoxdur."}</p>`;
    return;
  }

  sorted.forEach((u, i) => {
    const isMe = u.uid === currentUid;
    const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : String(i + 1);
    const topClass = i === 0 ? " top-1" : i === 1 ? " top-2" : i === 2 ? " top-3" : "";
    const row = document.createElement("div");
    row.className = `rank-item${topClass}${isMe ? " is-me" : ""}`;
    row.innerHTML = `
      <div class="rank-left">
        <span class="rank-num">${medal}</span>
        <b>${escapeHtml(u.nickname)}${isMe ? " (Sən)" : ""}</b>
      </div>
      <span class="rank-score">${u.score} xal</span>
    `;
    list.appendChild(row);
  });
}

function formatTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
async function changeNickname() {
  if (!currentUid || !myProfile) return;

  const COOLDOWN_DAYS = 7;
  const COOLDOWN_MS = COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
  const lastChanged = Number(myProfile.lastNickChange) || 0;
  const now = Date.now();

  // 7 gün tamam olmayıbsa, neçə gün qaldığını göstər
  if (lastChanged && now - lastChanged < COOLDOWN_MS) {
    const leftDays = Math.ceil((COOLDOWN_MS - (now - lastChanged)) / (24 * 60 * 60 * 1000));
    alert(`Ləqəbi 7 gündə 1 dəfə dəyişmək olar. Yenidən dəyişmək üçün ${leftDays} gün gözləməlisən.`);
    return;
  }

  const next = prompt("Yeni ləqəbini yaz (2–20 simvol):", myProfile.nickname);
  if (!next) return;

  const nick = next.trim();
  if (nick.length < 2 || nick.length > 20) {
    alert("Ləqəb 2 ilə 20 simvol arasında olmalıdır.");
    return;
  }
  if (nick === myProfile.nickname) return;

  try {
    await db.ref(`users/${currentUid}`).update({
      nickname: nick,
      lastNickChange: now
    });
    alert(`Ləqəbin uğurla "${nick}" olaraq dəyişdirildi!`);
  } catch (err) {
    alert("Xəta baş verdi: " + err.message);
  }
}
function openSettingsModal() {
  const modal = document.getElementById("settingsModal");
  if (!modal) return;
  const regSettings = document.getElementById("registeredOnlySettings");
  if (regSettings) regSettings.hidden = !myProfile;

  // Əvvəlki seçilmiş ayarları yüklə
  document.getElementById("settingDark").checked = localStorage.getItem("busizgo_dark") === "1";
  document.getElementById("settingNotif").checked = localStorage.getItem("busizgo_notif") !== "0";
  document.getElementById("settingLang").value = localStorage.getItem("busizgo_lang") || "az";

  modal.hidden = false;
}

function toggleDarkMode(isDark) {
  document.body.classList.toggle("dark-mode", isDark);
  localStorage.setItem("busizgo_dark", isDark ? "1" : "0");
}

function toggleNotifications(isOn) {
  localStorage.setItem("busizgo_notif", isOn ? "1" : "0");
}


const translations = {
  az: {
    splashSub: "Hər marşrutun bir hekayəsi,\nhər sərnişinin bir sözü var.",
    startBtn: "Yolçuluğa başla",
    guestBtn: "Qonaq kimi davam et",
    createAccBtn: "İştirak üçün hesab yarat",
    online: "onlayn",
    login: "Daxil ol",
    searchPlaceholder: "İcma axtar (məs: 125, Koroğlu)...",
    fActive: "🔥 Ən aktiv icmalar",
    fMembers: "👥 Ən çox üzvü olanlar",
    fNewest: "🆕 Yeni yaradılanlar",
    fPublic: "🌐 İctimai icmalar",
    fPrivate: "🔒 Özəl icmalar",
    communities: "İcmalar",
    ranking: "Reytinq",
    profile: "Profil",
    rankTitle: "Reytinq",
    rankSub: "Faydalı yol xəbərləri və aktiv iştiraka görə xal topla.",
    infoBtn: "ℹ️ Xallar necə qazanılır?",
    weekly: "Həftəlik",
    total: "Ümumi",
    guestNick: "Qonaq sərnişin",
    guestStatus: "Yalnız baxmaq rejimi",
    memberStatus: "Qeydiyyatlı sərnişin",
    totalScore: "Toplam xal",
    statusLabel: "Status",
    commLabel: "İcma",
    msgLabel: "Mesaj",
    menuSettings: "⚙️ Ayarlar və Bildirişlər",
    menuLogout: "🚪 Hesabdan çıxış",
    reqTitle: "Gözləyən qoşulma sorğuları",
    roadStatus: "Yol vəziyyəti",
    roadSub: "Mesajlardan ayrı səsvermə",
    stTixac: "🔴 Tıxac",
    stAciq: "🟢 Açıqdır",
    stGeldi: "🚌 Gəldi",
    stDolu: "⚠️ Doludur",
    guestBarText: "Mesaj yazmaq və səs vermək üçün hesab yarat.",
    registerBtn: "Qeydiyyat",
    msgPlaceholder: "Yol xəbəri və ya mesaj yaz...",
    sendBtn: "Göndər",
    settings: "Ayarlar",
    lang: "🌐 Dil",
    darkMode: "🌙 Tünd rejim",
    notif: "🔔 Bildirişlər",
    about: "ℹ️ Tətbiq haqqında",
    support: "💬 Dəstək və əlaqə",
    changeNick: "✏️ Ləqəbi dəyiş",
    logout: "🚪 Hesabdan çıxış",
    deleteAcc: "🗑️ Hesabı sil",
    authTitle: "Busizgo hesabı yarat",
    authDesc: "Cəmi 1 addım: öz ləqəbini (nickname) seç, mesaj yaz, səs ver və reytinqə düş.",
    later: "Sonra",
    confirm: "Təsdiqlə",
    createGrpTitle: "Yeni icma yarat",
    codePh: "Marşrut kodu (məs: 141E, 171)",
    namePh: "İcma adı (məs: 141E sərnişinləri)",
    cancel: "Ləğv et",
    createBtn: "Yarat (+3 xal)",
    pointsTitle: "Xallar necə qazanılır?",
    understood: "Başa düşdüm"
  },
  en: {
    splashSub: "Every route has a story,\nevery passenger has a voice.",
    startBtn: "Start journey",
    guestBtn: "Continue as guest",
    createAccBtn: "Create account to participate",
    online: "online",
    login: "Sign in",
    searchPlaceholder: "Search community (e.g. 125, Koroglu)...",
    fActive: "🔥 Most active",
    fMembers: "👥 Most members",
    fNewest: "🆕 Newly created",
    fPublic: "🌐 Public communities",
    fPrivate: "🔒 Private communities",
    communities: "Communities",
    ranking: "Ranking",
    profile: "Profile",
    rankTitle: "Ranking",
    rankSub: "Earn points for useful traffic updates and active participation.",
    infoBtn: "ℹ️ How to earn points?",
    weekly: "Weekly",
    total: "All time",
    guestNick: "Guest passenger",
    guestStatus: "View-only mode",
    memberStatus: "Registered passenger",
    totalScore: "Total points",
    statusLabel: "Status",
    commLabel: "Communities",
    msgLabel: "Messages",
    menuSettings: "⚙️ Settings & Notifications",
    menuLogout: "🚪 Log out",
    reqTitle: "Pending join requests",
    roadStatus: "Road status",
    roadSub: "Separate from chat messages",
    stTixac: "🔴 Traffic",
    stAciq: "🟢 Clear",
    stGeldi: "🚌 Arrived",
    stDolu: "⚠️ Full",
    guestBarText: "Create an account to send messages and vote.",
    registerBtn: "Sign up",
    msgPlaceholder: "Write a traffic update or message...",
    sendBtn: "Send",
    settings: "Settings",
    lang: "🌐 Language",
    darkMode: "🌙 Dark mode",
    notif: "🔔 Notifications",
    about: "ℹ️ About app",
    support: "💬 Support & contact",
    changeNick: "✏️ Change nickname",
    logout: "🚪 Log out",
    deleteAcc: "🗑️ Delete account",
    authTitle: "Create Busizgo account",
    authDesc: "Just 1 step: pick a nickname to chat, vote, and join the ranking.",
    later: "Later",
    confirm: "Confirm",
    createGrpTitle: "Create new community",
    codePh: "Route code (e.g. 141E, 171)",
    namePh: "Community name (e.g. 141E riders)",
    cancel: "Cancel",
    createBtn: "Create (+3 pts)",
    pointsTitle: "How are points earned?",
    understood: "Got it"
  },
  ru: {
    splashSub: "У каждого маршрута своя история,\nу каждого пассажира — свой голос.",
    startBtn: "Начать поездку",
    guestBtn: "Продолжить как гость",
    createAccBtn: "Создать аккаунт для участия",
    online: "онлайн",
    login: "Войти",
    searchPlaceholder: "Поиск сообщества (напр. 125, Кёроглу)...",
    fActive: "🔥 Самые активные",
    fMembers: "👥 Больше участников",
    fNewest: "🆕 Новые",
    fPublic: "🌐 Публичные",
    fPrivate: "🔒 Приватные",
    communities: "Сообщества",
    ranking: "Рейтинг",
    profile: "Профиль",
    rankTitle: "Рейтинг",
    rankSub: "Зарабатывайте баллы за полезные новости о дороге и активность.",
    infoBtn: "ℹ️ Как получить баллы?",
    weekly: "Недельный",
    total: "Общий",
    guestNick: "Гость",
    guestStatus: "Только просмотр",
    memberStatus: "Зарегистрированный пассажир",
    totalScore: "Всего баллов",
    statusLabel: "Статус",
    commLabel: "Сообщества",
    msgLabel: "Сообщения",
    menuSettings: "⚙️ Настройки и уведомления",
    menuLogout: "🚪 Выйти из аккаунта",
    reqTitle: "Ожидающие заявки",
    roadStatus: "Ситуация на дороге",
    roadSub: "Отдельно от сообщений чата",
    stTixac: "🔴 Пробка",
    stAciq: "🟢 Свободно",
    stGeldi: "🚌 Приехал",
    stDolu: "⚠️ Переполнен",
    guestBarText: "Создайте аккаунт, чтобы писать и голосовать.",
    registerBtn: "Регистрация",
    msgPlaceholder: "Напишите новость о дороге или сообщение...",
    sendBtn: "Отправить",
    settings: "Настройки",
    lang: "🌐 Язык",
    darkMode: "🌙 Тёмный режим",
    notif: "🔔 Уведомления",
    about: "ℹ️ О приложении",
    support: "💬 Поддержка и контакты",
    changeNick: "✏️ Сменить никнейм",
    logout: "🚪 Выйти",
    deleteAcc: "🗑️ Удалить аккаунт",
    authTitle: "Создать аккаунт Busizgo",
    authDesc: "Всего 1 шаг: выберите никнейм, чтобы писать, голосовать и попасть в рейтинг.",
    later: "Позже",
    confirm: "Подтвердить",
    createGrpTitle: "Создать сообщество",
    codePh: "Код маршрута (напр. 141E, 171)",
    namePh: "Название (напр. Пассажиры 141E)",
    cancel: "Отмена",
    createBtn: "Создать (+3 б.)",
    pointsTitle: "Как начисляются баллы?",
    understood: "Понятно"
  }
};

function applyLanguage(lang) {
  const t = translations[lang] || translations.az;
  document.documentElement.lang = lang;

  // 1. Açılış ekranı (Splash)
  const splashSub = document.querySelector(".splash-sub");
  if (splashSub) splashSub.innerHTML = t.splashSub.replace("\n", "<br>");
  const startBtn = document.querySelector(".splash-btn-main span:first-child");
  if (startBtn) startBtn.textContent = t.startBtn;
  const guestBtn = document.querySelector(".splash-btn-outline span");
  if (guestBtn) guestBtn.textContent = t.guestBtn;
  const createAccBtn = document.querySelector(".splash-btn-link span");
  if (createAccBtn) createAccBtn.textContent = t.createAccBtn;

  // 2. Üst başlıq
  const headerBtn = document.getElementById("headerAuthBtn");
  if (headerBtn && !myProfile) headerBtn.textContent = t.login;

  // 3. Axtarış + Filter menyusu
  const searchEl = document.getElementById("groupSearchInput") || document.getElementById("groupSearch");
  if (searchEl) searchEl.placeholder = t.searchPlaceholder;
  const fBtns = document.querySelectorAll("#filterDropdown button");
  if (fBtns.length >= 5) {
    fBtns[0].textContent = t.fActive;
    fBtns[1].textContent = t.fMembers;
    fBtns[2].textContent = t.fNewest;
    fBtns[3].textContent = t.fPublic;
    fBtns[4].textContent = t.fPrivate;
  }

  // 4. Aşağı menyu
  const navSpans = document.querySelectorAll(".bottom-nav .nav-btn span:last-child");
  if (navSpans.length >= 3) {
    navSpans[0].textContent = t.communities;
    navSpans[1].textContent = t.ranking;
    navSpans[2].textContent = t.profile;
  }

  // 5. Reytinq səhifəsi
  const rankTitle = document.querySelector("#tab-rank .section-title");
  const rankSub = document.querySelector("#tab-rank .section-sub");
  const infoChip = document.querySelector("#tab-rank .info-chip-btn");
  if (rankTitle) rankTitle.textContent = t.rankTitle;
  if (rankSub) rankSub.textContent = t.rankSub;
  if (infoChip) infoChip.textContent = t.infoBtn;
  const rankTabs = document.querySelectorAll(".rank-tab-btn");
  if (rankTabs.length >= 2) {
    rankTabs[0].textContent = t.weekly;
    rankTabs[1].textContent = t.total;
  }

  // 6. Profil səhifəsi
  if (!myProfile) {
    const pNick = document.getElementById("profileNick");
    const pStatus = document.getElementById("profileStatus");
    if (pNick) pNick.textContent = t.guestNick;
    if (pStatus) pStatus.textContent = t.guestStatus;
  } else {
    const pStatus = document.getElementById("profileStatus");
    if (pStatus) pStatus.textContent = t.memberStatus;
  }
  const statBoxes = document.querySelectorAll("#tab-profile .stat-box span");
  if (statBoxes.length >= 2) {
    statBoxes[0].textContent = t.totalScore;
    statBoxes[1].textContent = t.statusLabel;
  }
  const statCards = document.querySelectorAll("#tab-profile .stat-card span");
  if (statCards.length >= 2) {
    statCards[0].textContent = t.commLabel;
    statCards[1].textContent = t.msgLabel;
  }
  const pMenuBtns = document.querySelectorAll("#tab-profile .profile-menu-item span:first-child");
  if (pMenuBtns.length >= 2) {
    pMenuBtns[0].textContent = t.menuSettings;
    pMenuBtns[1].textContent = t.menuLogout;
  }
  const reqTitle = document.querySelector("#ownerRequestsBox h3");
  if (reqTitle) reqTitle.textContent = t.reqTitle;

  // 7. Çat ekranı & Yol vəziyyəti
  const roadHead = document.querySelector(".status-head span");
  const roadSub = document.querySelector(".status-head small");
  if (roadHead) roadHead.textContent = t.roadStatus;
  if (roadSub) roadSub.textContent = t.roadSub;
  const stBtns = document.querySelectorAll(".status-grid .st-btn span");
  if (stBtns.length >= 4) {
    stBtns[0].textContent = t.stTixac;
    stBtns[1].textContent = t.stAciq;
    stBtns[2].textContent = t.stGeldi;
    stBtns[3].textContent = t.stDolu;
  }
  const guestBarSpan = document.querySelector("#guestBar span");
  const guestBarBtn = document.querySelector("#guestBar button");
  if (guestBarSpan) guestBarSpan.textContent = t.guestBarText;
  if (guestBarBtn) guestBarBtn.textContent = t.registerBtn;
  const msgInput = document.getElementById("messageInput");
  const sendBtn = document.querySelector(".send-btn");
  if (msgInput) msgInput.placeholder = t.msgPlaceholder;
  if (sendBtn) sendBtn.textContent = t.sendBtn;

  // 8. Ayarlar modalı
  const settingsTitle = document.querySelector("#settingsModal h3");
  if (settingsTitle) settingsTitle.textContent = t.settings;
  const settingRows = document.querySelectorAll("#settingsModal .settings-row span:first-child");
  if (settingRows.length >= 3) {
    settingRows[0].textContent = t.lang;
    settingRows[1].textContent = t.darkMode;
    settingRows[2].textContent = t.notif;
  }
  const settingLinks = document.querySelectorAll("#settingsModal > .modal-card > .settings-list > .settings-link");
  if (settingLinks.length >= 2) {
    settingLinks[0].textContent = t.about;
    settingLinks[1].textContent = t.support;
  }
  const regLinks = document.querySelectorAll("#registeredOnlySettings .settings-link");
  if (regLinks.length >= 3) {
    regLinks[0].textContent = t.changeNick;
    regLinks[1].textContent = t.logout;
    regLinks[2].textContent = t.deleteAcc;
  }

  // 9. Digər modallar
  const authTitle = document.querySelector("#authModal h3");
  const authDesc = document.querySelector("#authModal .modal-desc");
  const authBtns = document.querySelectorAll("#authModal .modal-actions button");
  if (authTitle) authTitle.textContent = t.authTitle;
  if (authDesc) authDesc.textContent = t.authDesc;
  if (authBtns.length >= 2) {
    authBtns[0].textContent = t.later;
    authBtns[1].textContent = t.confirm;
  }

  const grpTitle = document.querySelector("#createGroupModal h3");
  const grpCode = document.getElementById("newCodeInput");
  const grpName = document.getElementById("newNameInput");
  const grpBtns = document.querySelectorAll("#createGroupModal .modal-actions button");
  if (grpTitle) grpTitle.textContent = t.createGrpTitle;
  if (grpCode) grpCode.placeholder = t.codePh;
  if (grpName) grpName.placeholder = t.namePh;
  if (grpBtns.length >= 2) {
    grpBtns[0].textContent = t.cancel;
    grpBtns[1].textContent = t.createBtn;
  }

  const pInfoTitle = document.querySelector("#pointsInfoModal h3");
  const pInfoBtn = document.querySelector("#pointsInfoModal .modal-actions button");
  if (pInfoTitle) pInfoTitle.textContent = t.pointsTitle;
  if (pInfoBtn) pInfoBtn.textContent = t.understood;
}

function changeLanguage(lang) {
  localStorage.setItem("busizgo_lang", lang);
  applyLanguage(lang);
}

applyLanguage(localStorage.getItem("busizgo_lang") || "az");


async function logoutUser() {
  if (!confirm("Hesabdan çıxmaq istədiyinə əminsən?")) return;
  try {
      if (currentUid) {
    try { await db.ref(`onlineUsers/${currentUid}`).remove(); } catch (e) {}
  }

    await auth.signOut();
  } catch (e) {}
  myProfile = null;
  updateAuthUI();
  closeModal("settingsModal");
  goHome();
}


async function deleteAccount() {
  if (!currentUid || !myProfile) return;
  if (!confirm("Hesabını və bütün xallarını silmək istədiyinə əminsən? Bu əməliyyat geri qaytarılmır!")) return;
  try {
    await db.ref(`users/${currentUid}`).remove();
    myProfile = null;
    updateAuthUI();
    closeModal("settingsModal");
    goHome();
    alert("Hesabın silindi.");
  } catch (err) {
    alert("Xəta baş verdi: " + err.message);
  }
}

function updateProfileStats() {
  const commEl = document.getElementById("profileCommCount");
  const msgEl = document.getElementById("profileMsgCount");
  if (!commEl || !msgEl) return;
  commEl.textContent = (myProfile && myProfile.joinedCount) ? myProfile.joinedCount : 0;
  msgEl.textContent = (myProfile && myProfile.msgCount) ? myProfile.msgCount : 0;
}

// Səhifə açılanda tünd rejimi tətbiq et
if (localStorage.getItem("busizgo_dark") === "1") {
  document.body.classList.add("dark-mode");
}

