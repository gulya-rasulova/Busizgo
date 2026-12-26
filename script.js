// 1. Firebase bağlantısı
const firebaseConfig = {
  apiKey: "AIzaSyB_wz3tk_erp5yGLI0RYB5kf7TTC9_l6Sw",
  authDomain: "baku-bus-f7a23.firebaseapp.com",
  databaseURL: "https://baku-bus-f7a23-default-rtdb.firebaseio.com",
  projectId: "baku-bus-f7a23",
  storageBucket: "baku-bus-f7a23.firebasestorage.app",
  messagingSenderId: "893451378482",
  appId: "1:893451378482:web:07360fffaab1c51f76412b",
  measurementId: "G-BVNP2VN6Y7"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// Unikal cihaz ID (öz mesajlarını sağda görmək üçün)
let myClientId = localStorage.getItem("busizgoClientId");
if (!myClientId) {
  myClientId = "u_" + Math.random().toString(36).substring(2, 10);
  localStorage.setItem("busizgoClientId", myClientId);
}

// Onlayn sayğac
const onlineRef = db.ref("onlineUsers");
const myOnlineRef = onlineRef.child(myClientId);
myOnlineRef.set(true);
myOnlineRef.onDisconnect().remove();
onlineRef.on("value", (snap) => {
  document.getElementById("onlineCount").textContent = snap.numChildren() || 1;
});

// Xal sistemi
let myScore = Number(localStorage.getItem("busUserScore")) || 0;
let myNick = localStorage.getItem("busUserNick") || "";
document.getElementById("nicknameInput").value = myNick;
document.getElementById("myScore").textContent = `Xal: ${myScore}`;

function addScore(points) {
  myScore += points;
  localStorage.setItem("busUserScore", myScore);
  document.getElementById("myScore").textContent = `Xal: ${myScore}`;
}

// 2. Xəritə (141E)
const stops = [
  { name: "Qala (mənim dayanacağım)", coords: [40.472072, 50.114054] },
  { name: "Milli Aviasiya akademiyası", coords: [40.455893, 50.069663] },
  { name: "Baku Expo Centre", coords: [40.436051, 50.031591] },
  { name: "Heydər Əliyev prospekti 370", coords: [40.440091, 50.012435] }
];

const map = L.map("map");
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "© OpenStreetMap"
}).addTo(map);

const routeLine = L.polyline(stops.map(s => s.coords), {
  color: "#2563eb",
  weight: 5,
  opacity: 0.75
}).addTo(map);
map.fitBounds(routeLine.getBounds(), { padding: [25, 25] });

stops.forEach(stop => {
  L.circleMarker(stop.coords, {
    radius: 6,
    color: "#0f172a",
    fillColor: "#fff",
    fillOpacity: 1
  }).addTo(map).bindPopup(stop.name);
});

const busIcon = L.divIcon({
  className: "",
  html: `<div class="bus-marker">🚌</div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 17]
});
let busMarker = L.marker(stops[0].coords, { icon: busIcon }).addTo(map);
let currentStopIndex = 0;

setInterval(() => {
  currentStopIndex = (currentStopIndex + 1) % stops.length;
  busMarker.setLatLng(stops[currentStopIndex].coords);
}, 3500);

// 3. Dinamik Kanallar
const channelsRef = db.ref("channels");
let activeChannel = "141E";
let chatRef = null;
let allChannelsCache = ["141E"];

channelsRef.child("141E").once("value", (snap) => {
  if (!snap.exists()) {
    channelsRef.child("141E").set({ name: "141E", createdAt: Date.now() });
  }
});

channelsRef.on("value", (snapshot) => {
  const listEl = document.getElementById("channelsList");
  listEl.innerHTML = "";
  const data = snapshot.val() || { "141E": { name: "141E" } };
  allChannelsCache = Object.keys(data);

  allChannelsCache.forEach(code => {
    const btn = document.createElement("button");
    btn.className = "channel-pill" + (code === activeChannel ? " active" : "");
    btn.textContent = code;
    btn.onclick = () => switchChannel(code);
    listEl.appendChild(btn);
  });
  renderPoll();
});

function createOrOpenChannel() {
  const input = document.getElementById("newChannelInput");
  const raw = input.value.trim().toUpperCase().replace(/\s+/g, "");
  if (!raw) return;

  channelsRef.child(raw).once("value", (snap) => {
    if (!snap.exists()) {
      channelsRef.child(raw).set({ name: raw, createdAt: Date.now() });
      addScore(10);
      alert(`Təbriklər! ${raw} kanalını ilk sən açdın (+10 xal)!`);
    }
    input.value = "";
    switchChannel(raw);
  });
}

function switchChannel(channelCode) {
  if (chatRef) chatRef.off();
  activeChannel = channelCode;

  document.getElementById("activeRouteLabel").textContent =
    channelCode === "141E" ? "141E · Qala – Mərdəkan – Koroğlu m/s" : `Marşrut: ${channelCode}`;
  document.getElementById("chatTitle").textContent = `💬 ${channelCode} Canlı Kanal`;

  const mapEl = document.getElementById("map");
  if (channelCode === "141E") {
    mapEl.style.display = "block";
    setTimeout(() => map.invalidateSize(), 100);
  } else {
    mapEl.style.display = "none";
  }

  document.querySelectorAll(".channel-pill").forEach(btn => {
    btn.classList.toggle("active", btn.textContent === channelCode);
  });

  chatRef = db.ref(`channels/${channelCode}/chat`);
  chatRef.limitToLast(40).on("value", (snapshot) => {
    const container = document.getElementById("chatMessages");
    container.innerHTML = "";
    const data = snapshot.val();
    if (!data) {
      container.innerHTML = "<p style='text-align:center;color:#94a3b8;font-size:13px;'>Hələ mesaj yoxdur. İlk yazan sən ol!</p>";
      return;
    }

    Object.entries(data).forEach(([id, msg]) => {
      const reports = msg.reports || 0;
      if (reports >= 7) return;

      const isMine = msg.clientId === myClientId;
      const div = document.createElement("div");
      div.className = "msg-item" + (isMine ? " mine" : "");

      const date = new Date(msg.time);
      const timeStr = date.getHours().toString().padStart(2, "0") + ":" + date.getMinutes().toString().padStart(2, "0");

      div.innerHTML = `
        <div class="msg-top">
          <span class="msg-author ${msg.isAnon ? 'anon' : ''}">${msg.isAnon ? '🕵️ ' : ''}${escapeHtml(msg.author)}</span>
          <span>${timeStr}</span>
        </div>
        <div>${escapeHtml(msg.text)}</div>
        <div class="msg-footer">
          <button class="report-btn" onclick="reportMessage('${id}', ${reports})">⚠️ Şikayət et ${reports > 0 ? `(${reports})` : ''}</button>
        </div>
      `;
      container.appendChild(div);
    });
    container.scrollTop = container.scrollHeight;
  });
}

// 4. Çat funksiyaları (söyüş filtri, cooldown yoxdur, +1 xal)
const bannedWords = ["soyus1", "soyus2", "tehqir1", "pissoz"];
function hasBadWords(text) {
  const clean = text.toLowerCase();
  return bannedWords.some(word => clean.includes(word));
}

function sendMessage() {
  if (!chatRef) return;
  const msgInput = document.getElementById("messageInput");
  const text = msgInput.value.trim();
  if (!text) return;
  if (hasBadWords(text)) {
    alert("Zəhmət olmasa, etiket qaydalarına riayət edin.");
    return;
  }
  pushChatMessage(text);
  msgInput.value = "";
}

function sendQuickMessage(text) {
  if (!chatRef) return;
  pushChatMessage(text);
}

function pushChatMessage(text) {
  const nickInput = document.getElementById("nicknameInput");
  const isAnon = document.getElementById("anonCheck").checked;
  let author = "Anonim Sərnişin";
  if (!isAnon) {
    author = nickInput.value.trim() || "Sərnişin";
    localStorage.setItem("busUserNick", author);
    addScore(1);
  }

  chatRef.push({
    clientId: myClientId,
    author: author,
    isAnon: isAnon,
    text: text,
    time: Date.now(),
    reports: 0
  });
}

function reportMessage(msgId, currentReports) {
  const reportedKey = `reported_${activeChannel}_${msgId}`;
  if (localStorage.getItem(reportedKey)) {
    alert("Bu mesajı artıq şikayət etmisiniz.");
    return;
  }
  chatRef.child(msgId).update({ reports: (currentReports || 0) + 1 });
  localStorage.setItem(reportedKey, "true");
}

// 5. Ayın Avtobusları (Səsvermə, +5 xal)
const now = new Date();
const currentMonthKey = `${now.getFullYear()}_${now.getMonth() + 1}`;
let activePollType = "dolu";
const pollsRef = db.ref(`monthlyPolls/${currentMonthKey}`);
let monthlyPollData = {};

pollsRef.on("value", (snap) => {
  monthlyPollData = snap.val() || {};
  renderPoll();
});

function switchPollType(type, btnEl) {
  activePollType = type;
  document.querySelectorAll(".poll-tab").forEach(b => b.classList.remove("active"));
  btnEl.classList.add("active");
  renderPoll();
}

function voteForBus(busCode) {
  const voteKey = `voted_${currentMonthKey}_${activePollType}`;
  if (localStorage.getItem(voteKey)) {
    alert("Bu kateqoriyada bu ay artıq səs vermisiniz!");
    return;
  }
  pollsRef.child(`${activePollType}/${busCode}`).transaction((c) => (c || 0) + 1);
  localStorage.setItem(voteKey, busCode);
  addScore(5);
}

function renderPoll() {
  const listEl = document.getElementById("pollList");
  if (!listEl) return;
  listEl.innerHTML = "";

  const categoryVotes = monthlyPollData[activePollType] || {};
  const voteKey = `voted_${currentMonthKey}_${activePollType}`;
  const myVotedBus = localStorage.getItem(voteKey);

  const sorted = allChannelsCache
    .map(code => ({ code, votes: categoryVotes[code] || 0 }))
    .sort((a, b) => b.votes - a.votes);

  sorted.forEach((item, index) => {
    const div = document.createElement("div");
    div.className = "poll-item";
    const isVotedHere = myVotedBus === item.code;

    div.innerHTML = `
      <div class="poll-info">
        <span class="poll-rank">${index + 1}</span>
        <span>${item.code}</span>
        <span style="color:#64748b;font-weight:400;font-size:12px;">(${item.votes} səs)</span>
      </div>
      <button class="vote-btn" onclick="voteForBus('${item.code}')" ${myVotedBus ? "disabled" : ""}>
        ${isVotedHere ? "✓ Səs verdin" : "Səs ver"}
      </button>
    `;
    listEl.appendChild(div);
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

switchChannel("141E");
