// Theme
const html = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
const themeLabel = document.getElementById('themeLabel');

function setTheme(t) { 
html.setAttribute('data-theme', t); 
localStorage.setItem('blade-theme', t); 

if (t === 'dark') { 
themeIcon.className = 'bi bi-sun'; 
themeLabel.textContent = 'Light'; 
} else { 
themeIcon.className = 'bi bi-moon-stars'; 
themeLabel.textContent = 'Dark'; 
}
}

if (themeToggle) {
  themeToggle.addEventListener('click', () => { 
    const cur = html.getAttribute('data-theme'); 
    setTheme(cur === 'dark' ? 'light' : 'dark');
  });
}

const saved = localStorage.getItem('blade-theme') || 'dark';
setTheme(saved);

// Schedule data
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const times = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];
// DB link
// https://docs.google.com/spreadsheets/d/1jXKz_qHcsQQzFAolH8s18QhYP18JfQme2FsEYzMn8gs/edit?gid=0#gid=0
const SHEET_URL = "https://opensheet.elk.sh/1jXKz_qHcsQQzFAolH8s18QhYP18JfQme2FsEYzMn8gs/Sheet1";

let scheduleData = [];

async function loadScheduleFromSheet() { 
  try { 
    const res = await fetch(SHEET_URL); 
    if (!res.ok) throw new Error(`Sheet request failed: ${res.status}`);

    scheduleData = await res.json();
    scheduleData = scheduleData.map(item => ({
      master: String(item.master || '').trim(),
      date: String(item.date || '').trim(),
      time: String(item.time || '').trim(),
      status: String(item.status || '').trim().toLowerCase()
    }));

    renderSchedule('Gojo Satoru', document.querySelector('#scheduleTabs .nav-link')); 
  } catch (err) { 
    console.error("Loading error:", err); 
    scheduleData = [];
    renderSchedule('Gojo Satoru', document.querySelector('#scheduleTabs .nav-link'));
  }
}

function getSlotFromSheet(masterName, dayIdx, time) { 
if (!scheduleData.length) return 'free'; 

const today = new Date(); 
let day = today.getDay(); 
if (day === 0) day = 7; 

const monday = new Date(today); 
monday.setDate(today.getDate() - (day - 1)); 

const target = new Date(monday); 
target.setDate(monday.getDate() + dayIdx); 

const yyyy = target.getFullYear(); 
const mm = String(target.getMonth() + 1).padStart(2, '0'); 
const dd = String(target.getDate()).padStart(2, '0'); 
const dateStr = `${yyyy}-${mm}-${dd}`; 

const slot = scheduleData.find(item => 
item.master === masterName && 
item.date === dateStr && 
item.time === time 
); 

return slot && slot.status === 'busy' ? 'busy' : 'free';
}

function buildScheduleTable(masterName) { 
let html = `<table class="schedule-table"><thead><tr><th>Time</th>`; 

days.forEach(d => { 
html += `<th>${d}</th>`; 
}); 

html += `</tr></thead><tbody>`; 

times.forEach(t => { 
html += `<tr><td class="slot-time">${t}</td>`; 

days.forEach((_, di) => { 
const slot = getSlotFromSheet(masterName, di, t); 

html += slot === 'free' 
? `<td class="slot-free">✓</td>` 
: `<td class="slot-busy">✕</td>`; 
}); 

html += `</tr>`; 
}); 

html += `</tbody></table>`; 
return html;
}

function renderSchedule(masterName, btn) { 
document.querySelectorAll('#scheduleTabs .nav-link') 
.forEach(b => b.classList.remove('active')); 

if (btn) btn.classList.add('active'); 

document.getElementById('scheduleContainer').innerHTML = 
buildScheduleTable(masterName);
}

loadScheduleFromSheet();

// Booking modal

function openBooking(masterName, time = '') { 
const modal = new bootstrap.Modal(document.getElementById('bookingModal')); 

if (masterName) { 
document.getElementById('bookMaster').value = masterName; 
} 

if (time) { 
document.getElementById('bookTime').value = time; 
} 

const today = new Date(); 
const yyyy = today.getFullYear(); 
const mm = String(today.getMonth()+1).padStart(2,'0'); 
const dd = String(today.getDate()).padStart(2,'0'); 
document.getElementById('bookDate').value = `${yyyy}-${mm}-${dd}`; 

document.getElementById('msgPreview').style.display = 'none'; 

modal.show();
}

function buildMessage() { 
const name = document.getElementById('bookName').value.trim(); 
const master = document.getElementById('bookMaster').value; 
const date = document.getElementById('bookDate').value; 
const time = document.getElementById('bookTime').value; 
const service = document.getElementById('bookService').value; 
const comment = document.getElementById('bookComment').value.trim(); 

let dateFormatted = date; 

if (date) {
const d = new Date(date); 
const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }; 
dateFormatted = d.toLocaleDateString('ru-RU', opts); 
}

let msg = `*Appointment at MAPPA Barbershop*\n`; 
msg += `━━━━━━━━━━━━━━━━━\n`; 

if (name)    msg += `Name: ${name}\n`; 
if (master)  msg += `Barber: ${master}\n`; 
if (date)    msg += `Date: ${dateFormatted}\n`; 
if (time)    msg += `Time: ${time}\n`; 
if (service) msg += `Service: ${service}\n`; 
if (comment) msg += `Comment: ${comment}\n`;  

msg += `━━━━━━━━━━━━━━━━━\n`; 
msg += `Please confirm the appointment. Thank you!`; 

return msg;
}
function previewMessage() {
  const msg = buildMessage();
  document.getElementById('msgText').textContent = msg;
  document.getElementById('msgPreview').style.display = 'block';
}

function sendWhatsApp() {
  const msg = buildMessage();
  const phone = '996558065411';

  const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;

  window.open(url, '_blank');
}

// Keep tabs and schedule cells interactive even if inline handlers are not present in HTML.
const scheduleTabs = document.querySelectorAll('#scheduleTabs .nav-link');
scheduleTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const masterName = tab.dataset.master || tab.textContent.trim();
    renderSchedule(masterName, tab);
  });
});

const scheduleContainer = document.getElementById('scheduleContainer');
if (scheduleContainer) {
  scheduleContainer.addEventListener('click', event => {
    const cell = event.target.closest('.slot-free');
    if (!cell) return;

    const row = cell.parentElement;
    const time = row.querySelector('.slot-time')?.textContent.trim() || '';
    const table = row.closest('table');
    const columnIndex = Array.from(row.children).indexOf(cell);
    const dayName = table?.querySelectorAll('thead th')[columnIndex]?.textContent.trim() || '';
    const activeTab = document.querySelector('#scheduleTabs .nav-link.active');
    const masterName = activeTab?.dataset.master || activeTab?.textContent.trim() || 'Gojo Satoru';

    if (time) openBooking(masterName, time);
  });
}
