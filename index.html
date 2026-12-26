
/* =========================================
   BUSIZGO – MAIN JAVASCRIPT
   Firebase + Live Chat + Channels + Awards
========================================= */

// 1. FIREBASE CONNECTION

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

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const db = firebase.database();


// 2. USER ID

let myClientId = localStorage.getItem("busizgoClientId");

if (!myClientId) {
  myClientId = "u_" + Math.random().toString(36).substring(2, 10);
  localStorage.setItem("busizgoClientId", myClientId);
}


// 3. ONLINE USERS

const onlineRef = db.ref("onlineUsers");
const myOnlineRef = onlineRef.child(myClientId);

myOnlineRef.set(true);
myOnlineRef.onDisconnect().remove();

onlineRef.on("value", snapshot => {
  document.getElementById("onlineCount").textContent =
    snapshot.numChildren();
});


// 4. SCORE SYSTEM

let myScore = Number(localStorage.getItem("busUserScore")) || 0;

let myNick = localStorage.getItem("busUserNick") || "";

document.getElementById("nicknameInput").value = myNick;

function updateScore() {
  document.getElementById("myScore").textContent =
    `Xal: ${myScore}`;

  localStorage.setItem("busUserScore", myScore);
}

function addScore(points) {
  myScore += points;
  updateScore();
}

updateScore();


// 5. CHANNEL SYSTEM

const channelsRef = db.ref("channels");

let activeChannel = "141E";
let chatRef = null;

let allChannelsCache = ["141E"];

channelsRef.child("141E").once("value", snapshot => {
  if (!snapshot.exists()) {
    channelsRef.child("141E").set({
      name: "141E",
      createdAt: Date.now()
    });
  }
});

channelsRef.on("value", snapshot => {

  const listEl = document.getElementById("channelsList");

  listEl.innerHTML = "";

  const data = snapshot.val() || {};

  allChannelsCache = Object.keys(data).sort();

  allChannelsCache.forEach(code => {

    const btn = document.createElement("button");

    btn.className =
      "channel-pill" +
      (code === activeChannel ? " active" : "");

    btn.textContent = code;

    btn.onclick = () => switchChannel(code);

    listEl.appendChild(btn);

  });

  renderPoll();
});


// CREATE CHANNEL

function createOrOpenChannel() {

  const input = document.getElementById("newChannelInput");

  const raw = input.value
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");

  if (!raw) return;

  // Firebase açarları üçün icazəsiz simvolları yoxla
  if (!/^[A-Z0-9-]{1,10}$/.test(raw)) {
    alert("Kanal adı yalnız hərf, rəqəm və tire ilə yazılmalıdır.");
    return;
  }

  channelsRef.child(raw).once("value", snapshot => {

    if (!snapshot.exists()) {

      channelsRef.child(raw).set({
        name: raw,
        createdAt: Date.now()
      });

      addScore(10);

      alert(`Təbriklər! ${raw} kanalını açdın (+10 xal)!`);

    }

    input.value = "";

    switchChannel(raw);

  });

}


// 6. SWITCH CHANNEL

function switchChannel(channelCode) {

  if (chatRef) {
    chatRef.off();
  }

  activeChannel = channelCode;

  document.getElementById("activeRouteLabel").textContent =
    channelCode === "141E"
      ? "141E · Qala – Mərdəkan – Koroğlu m/s"
      : `Marşrut: ${channelCode}`;

  document.getElementById("chatTitle").textContent =
    `💬 ${channelCode} Canlı Kanal`;

  document.querySelectorAll(".channel-pill").forEach(btn => {
    btn.classList.toggle(
      "active",
      btn.textContent === channelCode
    );
  });

  chatRef = db.ref(`channels/${channelCode}/chat`);

  chatRef.limitToLast(40).on("value", snapshot => {

    const container = document.getElementById("chatMessages");

    container.innerHTML = "";

    const data = snapshot.val();

    if (!data) {

      container.innerHTML = `
        <p style="
          text-align:center;
          color:#94a3b8;
          font-size:13px;
          padding:25px 5px;
        ">
          Hələ mesaj yoxdur.<br>
          İlk yazan sən ol! 🚌
        </p>
      `;

      return;
    }

    Object.entries(data).forEach(([id, msg]) => {

      const reports = Number(msg.reports) || 0;

      if (reports >= 7) return;

      const isMine = msg.clientId === myClientId;

      const div = document.createElement("div");

      div.className =
        "msg-item" + (isMine ? " mine" : "");

      const date = new Date(msg.time || Date.now());

      const timeStr =
        date.getHours().toString().padStart(2, "0") +
        ":" +
        date.getMinutes().toString().padStart(2, "0");

      div.innerHTML = `

        <div class="msg-top">

          <span class="msg-author ${msg.isAnon ? "anon" : ""}">
            ${msg.isAnon ? "🕵️ " : ""}
            ${escapeHtml(msg.author || "Sərnişin")}
          </span>

          <span>${timeStr}</span>

        </div>

        <div class="msg-text">
          ${escapeHtml(msg.text || "")}
        </div>

        ${msg.editedAt ? `
          <div style="
            font-size:10px;
            color:#64748b;
            text-align:right;
            margin-top:3px;
          ">
            Redaktə edildi
          </div>
        ` : ""}

        <div class="msg-actions">

          <button
            class="more-btn"
            onclick="toggleMsgMenu('${id}')"
            aria-label="Mesaj seçimləri">
            ⋮
          </button>

          <div class="msg-menu" id="menu-${id}" hidden>

            ${isMine ? `

              <button onclick="editMessage('${id}')">
                ✏️ Redaktə et
              </button>

              <button
                class="delete-option"
                onclick="deleteMessage('${id}')">
                🗑️ Sil
              </button>

            ` : `

              <button onclick="reportMessage('${id}')">
                ⚠️ Şikayət et
              </button>

            `}

          </div>

        </div>

      `;

      container.appendChild(div);

    });

    container.scrollTop = container.scrollHeight;

  });

}


// 7. MESSAGE MENU

function toggleMsgMenu(id) {

  document.querySelectorAll(".msg-menu").forEach(menu => {

    if (menu.id !== `menu-${id}`) {
      menu.hidden = true;
    }

  });

  const menu = document.getElementById(`menu-${id}`);

  if (menu) {
    menu.hidden = !menu.hidden;
  }

}


// Menyunu kənara toxunanda bağla

document.addEventListener("click", event => {

  if (
    !event.target.closest(".msg-actions")
  ) {

    document.querySelectorAll(".msg-menu").forEach(menu => {
      menu.hidden = true;
    });

  }

});


// 8. EDIT MESSAGE

async function editMessage(msgId) {

  if (!chatRef) return;

  try {

    const ref = chatRef.child(msgId);

    const snapshot = await ref.once("value");

    const msg = snapshot.val();

    if (!msg || msg.clientId !== myClientId) {

      alert("Bu mesajı redaktə etmək hüququn yoxdur.");

      return;
    }

    const newText = prompt(
      "Mesajını redaktə et:",
      msg.text
    );

    if (newText === null) return;

    const cleanText = newText.trim();

    if (!cleanText) {

      alert("Mesaj boş ola bilməz.");

      return;
    }

    if (cleanText.length > 200) {

      alert("Mesaj 200 simvoldan çox ola bilməz.");

      return;
    }

    if (hasBadWords(cleanText)) {

      alert("Zəhmət olmasa, etiket qaydalarına riayət edin.");

      return;
    }

    await ref.update({
      text: cleanText,
      editedAt: Date.now()
    });

  } catch (error) {

    console.error(error);

    alert("Mesaj redaktə edilə bilmədi.");

  }

}


// 9. DELETE MESSAGE

async function deleteMessage(msgId) {

  if (!chatRef) return;

  try {

    const ref = chatRef.child(msgId);

    const snapshot = await ref.once("value");

    const msg = snapshot.val();

    if (!msg || msg.clientId !== myClientId) {

      alert("Bu mesajı silmək hüququn yoxdur.");

      return;
    }

    const confirmed = confirm(
      "Bu mesajı silmək istədiyinə əminsən?"
    );

    if (!confirmed) return;

    await ref.remove();

  } catch (error) {

    console.error(error);

    alert("Mesaj silinə bilmədi.");

  }

}


// 10. REPORT MESSAGE

async function reportMessage(msgId) {

  if (!chatRef) return;

  const reportedKey =
    `reported_${activeChannel}_${msgId}`;

  if (localStorage.getItem(reportedKey)) {

    alert("Bu mesajı artıq şikayət etmisən.");

    return;
  }

  try {

    const ref = chatRef.child(msgId);

    const snapshot = await ref.once("value");

    const msg = snapshot.val();

    if (!msg || msg.clientId === myClientId) {
      return;
    }

    const result = await ref.child("reports").transaction(
      current => (current || 0) + 1
    );

    if (result.committed) {

      localStorage.setItem(reportedKey, "true");

      alert("Şikayət qeydə alındı. Təşəkkür edirik!");

    }

  } catch (error) {

    console.error(error);

    alert("Şikayət göndərilmədi.");

  }

}


// 11. BAD WORD FILTER

const bannedWords = [
  "soyus1",
  "soyus2",
  "tehqir1",
  "pissoz"
];

function hasBadWords(text) {

  const clean = text.toLowerCase();

  return bannedWords.some(word =>
    clean.includes(word)
  );

}


// 12. SEND MESSAGE

function sendMessage() {

  if (!chatRef) return;

  const msgInput =
    document.getElementById("messageInput");

  const text = msgInput.value.trim();

  if (!text) return;

  if (text.length > 200) {

    alert("Mesaj maksimum 200 simvol ola bilər.");

    return;
  }

  if (hasBadWords(text)) {

    alert("Zəhmət olmasa, etiket qaydalarına riayət edin.");

    return;
  }

  pushChatMessage(text);

  msgInput.value = "";

}


// ENTER İLƏ MESAJ GÖNDƏR

document.getElementById("messageInput")
  .addEventListener("keydown", event => {

    if (event.key === "Enter") {
      sendMessage();
    }

  });


// 13. QUICK MESSAGES

function sendQuickMessage(text) {

  if (!chatRef) return;

  pushChatMessage(text);

}


// 14. PUSH MESSAGE TO FIREBASE

function pushChatMessage(text) {

  const nickInput =
    document.getElementById("nicknameInput");

  const isAnon =
    document.getElementById("anonCheck").checked;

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


// 15. SAVE NICKNAME

document.getElementById("nicknameInput")
  .addEventListener("change", event => {

    const nick = event.target.value.trim();

    localStorage.setItem("busUserNick", nick);

  });


// 16. MONTHLY BUS AWARDS

const now = new Date();

const currentMonthKey =
  `${now.getFullYear()}_${now.getMonth() + 1}`;

let activePollType = "rahat";

const pollsRef =
  db.ref(`monthlyPolls/${currentMonthKey}`);

let monthlyPollData = {};

pollsRef.on("value", snapshot => {

  monthlyPollData = snapshot.val() || {};

  renderPoll();

});


// 17. SWITCH POLL CATEGORY

function switchPollType(type, btnEl) {

  activePollType = type;

  document.querySelectorAll(".poll-tab").forEach(btn => {
    btn.classList.remove("active");
  });

  btnEl.classList.add("active");

  renderPoll();

}


// 18. VOTE FOR BUS

function voteForBus(busCode) {

  const voteKey =
    `voted_${currentMonthKey}_${activePollType}`;

  if (localStorage.getItem(voteKey)) {

    alert("Bu kateqoriyada bu ay artıq səs vermisən!");

    return;
  }

  const voteRef =
    pollsRef.child(`${activePollType}/${busCode}`);

  voteRef.transaction(current => {

    return (current || 0) + 1;

  }, (error, committed) => {

    if (error) {

      alert("Səsvermə zamanı xəta baş verdi.");

      return;
    }

    if (committed) {

      localStorage.setItem(voteKey, busCode);

      addScore(5);

      alert(`${busCode} avtobusuna səs verdin! (+5 xal)`);

      renderPoll();

    }

  });

}


// 19. RENDER POLL

function renderPoll() {

  const listEl =
    document.getElementById("pollList");

  if (!listEl) return;

  listEl.innerHTML = "";

  const categoryVotes =
    monthlyPollData[activePollType] || {};

  const voteKey =
    `voted_${currentMonthKey}_${activePollType}`;

  const myVotedBus =
    localStorage.getItem(voteKey);

  const sorted = allChannelsCache

    .map(code => ({

      code,

      votes: categoryVotes[code] || 0

    }))

    .sort((a, b) => b.votes - a.votes);

  if (sorted.length === 0) {

    listEl.innerHTML = `
      <p style="
        text-align:center;
        color:#94a3b8;
        padding:20px;
        font-size:13px;
      ">
        Hələ kanal yoxdur.
      </p>
    `;

    return;
  }

  sorted.forEach((item, index) => {

    const div = document.createElement("div");

    div.className = "poll-item";

    const isVotedHere =
      myVotedBus === item.code;

    div.innerHTML = `

      <div class="poll-info">

        <span class="poll-rank">
          ${index + 1}
        </span>

        <span>
          ${escapeHtml(item.code)}
        </span>

        <span style="
          color:#64748b;
          font-weight:400;
          font-size:12px;
        ">
          (${item.votes} səs)
        </span>

      </div>

      <button
        class="vote-btn"
        onclick="voteForBus('${item.code}')"
        ${myVotedBus ? "disabled" : ""}>

        ${isVotedHere ? "✓ Səs verdin" : "Səs ver"}

      </button>

    `;

    listEl.appendChild(div);

  });

}


// 20. HTML ESCAPE – SECURITY

function escapeHtml(str) {

  return String(str)

    .replace(/&/g, "&amp;")

    .replace(/</g, "&lt;")

    .replace(/>/g, "&gt;")

    .replace(/"/g, "&quot;")

    .replace(/'/g, "&#039;");

}


// 21. START APPLICATION

switchChannel("141E");

