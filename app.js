// ===== Settings =====
// এটা শুধু অ্যাডমিন প্যানেলের একটা সাধারণ লক। নিজের পাসওয়ার্ড বসান।
// আসল সিকিউরিটি: ওয়েবসাইট শুধু আপনার GitHub অ্যাকাউন্ট থেকেই বদলানো যায়।
const ADMIN_PASSWORD = "change-this-password";
const DRAFT_KEY = "minalCreativeDraftV2";

// ===== Data =====
const published = Array.isArray(window.PORTFOLIO_PROJECTS) ? window.PORTFOLIO_PROJECTS : [];
const publishedSig = JSON.stringify(published);

function uid(){
  return (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
    : "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function loadDraft(){
  try{
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    if(d && d.base === publishedSig && Array.isArray(d.list)) return d.list;
  }catch(e){}
  return null;
}
const draft = loadDraft();
let dirty = !!draft;
let projects = draft || published.map(p => ({id: p.id || uid(), status: "published", ...p}));

function save(){
  dirty = true;
  try{ localStorage.setItem(DRAFT_KEY, JSON.stringify({base: publishedSig, list: projects})); }catch(e){}
  updateDraftNote();
}
function $(id){ return document.getElementById(id); }
function esc(s=""){
  return String(s).replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
}

// ===== Video helpers =====
function ytId(url){
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/))([^?&/]+)/);
  return m ? m[1] : null;
}
function thumbFor(p){
  if(p.thumbUrl) return p.thumbUrl;
  const id = ytId(p.videoUrl);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "";
}
function videoEmbed(url){
  const y = ytId(url);
  if(y) return `<iframe src="https://www.youtube.com/embed/${y}?autoplay=1&rel=0" title="Video" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  const v = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if(v) return `<iframe src="https://player.vimeo.com/video/${v[1]}?autoplay=1" title="Video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
  if(/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) return `<video src="${esc(url)}" controls autoplay playsinline></video>`;
  return `<div style="height:100%;min-height:300px;display:grid;place-items:center;color:white;padding:30px;text-align:center">Unsupported video URL. Use YouTube, Vimeo or a direct MP4/WebM/Ogg URL.</div>`;
}

// ===== Public portfolio =====
const grid = $("portfolioGrid"), filters = $("filters"), empty = $("emptyState");
let activeCategory = "All";

function categories(){
  return ["All", ...new Set(projects.filter(p => p.status !== "hidden").map(p => p.category).filter(Boolean))];
}
function renderFilters(){
  if(!categories().includes(activeCategory)) activeCategory = "All";
  filters.innerHTML = categories().map(c => `<button class="filter ${c===activeCategory?"active":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
  filters.querySelectorAll(".filter").forEach(b => b.onclick = () => { activeCategory = b.dataset.cat; renderFilters(); renderPortfolio(); });
}
function renderPortfolio(){
  const list = projects.filter(p => p.status !== "hidden" && (activeCategory === "All" || p.category === activeCategory));
  empty.hidden = list.length > 0;
  grid.innerHTML = list.map(p => `
    <article class="card" data-id="${esc(p.id)}">
      <div class="thumb">${thumbFor(p) ? `<img loading="lazy" src="${esc(thumbFor(p))}" alt="${esc(p.title)}">` : ""}
        <div class="play">▶</div>
      </div>
      <div class="card-body"><span class="tag">${esc(p.category)}</span><h3>${esc(p.title)}</h3><p>${esc(p.description || "")}</p></div>
    </article>`).join("");
  grid.querySelectorAll(".card").forEach(c => c.onclick = () => openVideo(c.dataset.id));
  const n = projects.filter(p => p.status !== "hidden").length;
  $("videoCount").textContent = n > 0 ? n + "+" : "0";
}
function openVideo(id){
  const p = projects.find(x => x.id === id); if(!p) return;
  $("player").innerHTML = videoEmbed(p.videoUrl);
  $("modalCategory").textContent = p.category + (p.client ? " · " + p.client : "");
  $("modalTitle").textContent = p.title;
  $("modalDescription").textContent = p.description || "";
  $("videoModal").classList.add("show");
}
function closeVideo(){ $("videoModal").classList.remove("show"); $("player").innerHTML = ""; }
$("videoClose").onclick = closeVideo;
$("videoModal").onclick = e => { if(e.target.id === "videoModal") closeVideo(); };

// ===== Admin (open with the footer "Admin" link or #admin) =====
const adminModal = $("adminModal");
function openAdmin(){
  adminModal.classList.add("show");
  if(sessionStorage.getItem("minalAdmin") === "1") showDashboard();
}
function closeAdmin(){
  adminModal.classList.remove("show");
  if(location.hash === "#admin") history.replaceState(null, "", location.pathname + location.search);
}
$("adminClose").onclick = closeAdmin;
adminModal.onclick = e => { if(e.target === adminModal) closeAdmin(); };
window.addEventListener("hashchange", () => { if(location.hash === "#admin") openAdmin(); });
if(location.hash === "#admin") openAdmin();
document.addEventListener("keydown", e => { if(e.key === "Escape"){ closeVideo(); closeAdmin(); } });

$("loginBtn").onclick = () => {
  if($("adminPassword").value === ADMIN_PASSWORD){ sessionStorage.setItem("minalAdmin", "1"); showDashboard(); }
  else alert("Wrong password.");
};
$("adminPassword").addEventListener("keydown", e => { if(e.key === "Enter") $("loginBtn").click(); });
function showDashboard(){
  $("loginPanel").hidden = true; $("dashboard").hidden = false;
  renderAdmin(); updateDraftNote();
}
$("logoutBtn").onclick = () => {
  sessionStorage.removeItem("minalAdmin");
  $("loginPanel").hidden = false; $("dashboard").hidden = true; $("adminPassword").value = "";
};
function updateDraftNote(){
  $("draftNote").textContent = dirty
    ? "⚠ আপনার unsaved changes আছে — Download করে GitHub-এ projects.js রিপ্লেস করুন।"
    : "No unsaved changes.";
}
function renderAdmin(){
  $("adminList").innerHTML = projects.length ? projects.map(p => `
    <div class="admin-item">
      <div><b>${esc(p.title)}</b><br><small>${esc(p.category)} · ${p.status==="hidden"?"Hidden":"Published"}${p.featured?" · Featured":""}</small></div>
      <div class="admin-actions">
        <button onclick="editProject('${esc(p.id)}')">Edit</button>
        <button onclick="toggleProject('${esc(p.id)}')">${p.status==="hidden"?"Show":"Hide"}</button>
        <button class="danger" onclick="deleteProject('${esc(p.id)}')">Delete</button>
      </div>
    </div>`).join("") : `<p class="empty">No projects yet. Add your first video above.</p>`;
}
function refreshAll(){ save(); renderAdmin(); renderFilters(); renderPortfolio(); }

window.editProject = id => {
  const p = projects.find(x => x.id === id); if(!p) return;
  $("editId").value = p.id; $("title").value = p.title; $("videoUrl").value = p.videoUrl;
  $("thumbUrl").value = p.thumbUrl || ""; $("category").value = p.category;
  $("client").value = p.client || ""; $("description").value = p.description || "";
  $("featured").checked = !!p.featured;
  adminModal.querySelector(".admin-box").scrollTo({top: 0, behavior: "smooth"});
};
window.toggleProject = id => {
  const p = projects.find(x => x.id === id); if(!p) return;
  p.status = p.status === "hidden" ? "published" : "hidden"; refreshAll();
};
window.deleteProject = id => {
  const p = projects.find(x => x.id === id); if(!p) return;
  if(confirm(`Remove "${p.title}"?`)){ projects = projects.filter(x => x.id !== id); refreshAll(); }
};
$("projectForm").onsubmit = e => {
  e.preventDefault();
  const data = {
    title: $("title").value.trim(), videoUrl: $("videoUrl").value.trim(),
    thumbUrl: $("thumbUrl").value.trim(), category: $("category").value.trim(),
    client: $("client").value.trim(), description: $("description").value.trim(),
    featured: $("featured").checked
  };
  const id = $("editId").value;
  if(id){ Object.assign(projects.find(x => x.id === id), data); }
  else projects.unshift({id: uid(), status: "published", ...data});
  clearForm(); refreshAll();
  alert("Saved as draft. Download projects.js and upload it to GitHub to publish.");
};
function clearForm(){ $("projectForm").reset(); $("editId").value = ""; }
$("cancelEdit").onclick = clearForm;

// ===== Export / copy / discard =====
function exportText(){
  const clean = projects.map(p => ({
    id: p.id, title: p.title, videoUrl: p.videoUrl, thumbUrl: p.thumbUrl || "",
    category: p.category, client: p.client || "", description: p.description || "",
    featured: !!p.featured, status: p.status || "published"
  }));
  return "// Minal Creative — portfolio projects\n// GitHub-এ এই ফাইল এডিট করে Commit করলে ওয়েবসাইট অটো আপডেট হবে।\nwindow.PORTFOLIO_PROJECTS = " + JSON.stringify(clean, null, 2) + ";\n";
}
$("exportBtn").onclick = () => {
  const url = URL.createObjectURL(new Blob([exportText()], {type: "text/javascript"}));
  const a = document.createElement("a"); a.href = url; a.download = "projects.js";
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$("copyBtn").onclick = async () => {
  try{ await navigator.clipboard.writeText(exportText()); alert("Copied! GitHub-এ projects.js খুলে সব মুছে এটা Paste করুন।"); }
  catch(e){ alert("Copy failed. Use Download instead."); }
};
$("discardBtn").onclick = () => {
  if(confirm("Discard all draft changes and go back to the live version?")){
    try{ localStorage.removeItem(DRAFT_KEY); }catch(e){}
    location.reload();
  }
};

// ===== Contact links & mobile menu =====
$("headerWhatsApp").href = "https://wa.me/8801965614644";
$("contactWA").href = "https://wa.me/8801965614644"; $("contactWA").target = "_blank";
$("contactEmail").href = "mailto:skymotion06@gmail.com";
$("menuBtn").onclick = () => $("nav").classList.toggle("open");
document.querySelectorAll("#nav a").forEach(a => a.onclick = () => $("nav").classList.remove("open"));

renderFilters(); renderPortfolio();
