import { db } from "./firebase.js";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  doc,
  query,
  where,
  Timestamp
  //onSnapshot   
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

console.log("Firestore script loaded");

/* ---------- SEVERITY MAP ---------- */
const severityMap = {
  "Pothole": 3,
  "Open Manhole": 5,
  "Garbage Overflow": 2,
  "Broken Streetlight": 2,
  "Water Leakage": 3
};

/* ---------- REPORT ISSUE (WITH DUPLICATE GROUPING) ---------- */
const form = document.getElementById("reportForm");
const message = document.getElementById("message");

if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const issueType = document.getElementById("issueType").value;
    const ward = document.getElementById("ward").value;
    const description = document.getElementById("description").value.trim();
    const imageUrl = document.getElementById("imageUrl").value.trim();

    try {
 
    // ✅ New issue → create document
    await addDoc(collection(db, "Complaints"), {
      issueType,
      ward,
      description,
      imageUrl,
      status: "Reported",
      reports: 1,
      createdAt: Timestamp.now()
    });

    message.innerText = "Issue reported successfully!";
  

      message.style.color = "green";
      form.reset();

    } catch (err) {
      console.error(err);
      message.innerText = "Error submitting issue";
      message.style.color = "red";
    }
  });
}

/* ---------- PUBLIC ISSUES LIST ---------- */
async function loadIssues() {
  const list = document.getElementById("issuesGrid");
  if (!list) return;

  const snap = await getDocs(collection(db, "Complaints"));
  list.innerHTML = "";

  snap.forEach(d => {
    const i = d.data();
    const days = Math.floor(
      (Date.now() - i.createdAt.toMillis()) / 86400000
    );

    const priority =
      (i.reports * 2) +
      (days * 3) +
      (severityMap[i.issueType] || 1);

    list.innerHTML += `
      <div class="issue-card">
        ${i.imageUrl ? `<img src="${i.imageUrl}">` : ""}
        <h3>${i.issueType}</h3>
        <p><strong>Ward:</strong> ${i.ward}</p>
        <p>Status:
  <span class="status status-${i.status.toLowerCase().replace(" ", "")}">
    ${i.status}
  </span>
</p>

        <p>Pending for ${days} days</p>
        <p>${i.reports} people reported this</p>
        <p><strong>Priority:</strong> ${priority}</p>
      </div>
    `;
  });
}
loadIssues();

/* ---------- ADMIN PANEL ---------- */
async function loadAdmin() {
  const body = document.getElementById("adminTableBody");
  if (!body) return;

  const snap = await getDocs(collection(db, "Complaints"));
  body.innerHTML = "";

  snap.forEach(d => {
    const i = d.data();

    body.innerHTML += `
      <tr>
        <td>
          ${i.imageUrl 
            ? `<img src="${i.imageUrl}" class="thumb-img">` 
            : `<span>No image</span>`}
        </td>
        <td>${i.issueType}</td>
        <td>${i.ward}</td>
        <td>${i.createdAt ? i.createdAt.toDate().toLocaleDateString() : "-"}</td>
        <td>
          <span class="badge status-${i.status.toLowerCase().replace(" ", "")}">
            ${i.status}
          </span>
        </td>
        <td>
          <select onchange="updateStatus('${d.id}', this.value)">
            <option ${i.status==="Reported"?"selected":""}>Reported</option>
            <option ${i.status==="Acknowledged"?"selected":""}>Acknowledged</option>
            <option ${i.status==="In Progress"?"selected":""}>In Progress</option>
            <option ${i.status==="Resolved"?"selected":""}>Resolved</option>
          </select>
        </td>
      </tr>
    `;
  });
}
loadAdmin();

/* ---------- WARD PERFORMANCE ---------- */
async function wardDashboard() {
  const div = document.getElementById("wardDashboard");
  if (!div) return;

  const snap = await getDocs(collection(db, "Complaints"));
  const wardStats = {};

  snap.forEach(d => {
    const i = d.data();

    if (!wardStats[i.ward]) {
      wardStats[i.ward] = { total: 0, resolved: 0 };
    }

    wardStats[i.ward].total++;

    if (i.status === "Resolved") {
      wardStats[i.ward].resolved++;
    }
  });

  div.innerHTML = "";

  for (let ward in wardStats) {
    const total = wardStats[ward].total;
    const resolved = wardStats[ward].resolved;

    const percent = total === 0
      ? 50
      : Math.round((resolved / total) * 100);

    div.innerHTML += `
      <div class="ward-stat-item">
        <div class="ward-header">
          <span>${ward}</span>
          <span>${percent}%</span>
        </div>

        <div class="progress-bar">
          <div class="progress-fill" style="width:${percent}%"></div>
        </div>
      </div>
    `;
  }
}

wardDashboard();


// ---------- UPDATE ISSUE STATUS ----------
window.updateStatus = async (id, status) => {
  try {
    await updateDoc(doc(db, "Complaints", id), {
      status: status
    });

    console.log("Status updated:", id, status);

    // Refresh all dependent views
    loadAdmin();
    loadIssues();
    wardDashboard();

  } catch (error) {
    console.error("Error updating status:", error);
  }
};


//onSnapshot(collection(db, "Complaints"), () => {
  //loadAdmin();
  //loadIssues();
 // wardDashboard();
//});
