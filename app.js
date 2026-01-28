// State
const state = {
    currentDate: new Date(),
    selectedDate: null,
    hijriAdjustment: 0,
    theme: localStorage.getItem('theme') || 'light',
    events: {
        // Format: "Month-Day": "Event Name" (Hijri Month 0-11, Day 1-30)
        "8-1": "Ramadan Start", // 9th Month (Index 8) - Subject to sighting
        "9-1": "Eid al-Fitr",   // 10th Month (Index 9)
        "11-10": "Eid al-Adha", // 12th Month (Index 11)
        "0-1": "Islamic New Year", // 1st Month (Index 0)
        "0-10": "Ashura",
        "2-12": "Mawlid al-Nabi", // 3rd Month (Index 2)
        "6-27": "Laylat al-Miraj", // 7th Month (Index 6)
        "7-15": "Laylat al-Bara'at", // 8th Month (Index 7)
    }
};

// DOM Elements
const dateGrid = document.getElementById('calendar-grid');
const monthDisplay = document.getElementById('month-display');
const hijriMonthDisplay = document.getElementById('hijri-month-display');
const currentFullDate = document.getElementById('current-full-date');
const prevBtn = document.getElementById('prev-month');
const nextBtn = document.getElementById('next-month');
const todayBtn = document.getElementById('today-btn');
const themeToggle = document.getElementById('theme-toggle');
const settingsToggle = document.getElementById('settings-toggle');
const detailsModal = document.getElementById('details-modal');
const settingsModal = document.getElementById('settings-modal');
const adjValue = document.getElementById('adj-value');
const adjMinus = document.getElementById('adj-minus');
const adjPlus = document.getElementById('adj-plus');

// Intls
const hijriFormatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
});

const gregMonthFormatter = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });

// Init
function init() {
    applyTheme(state.theme);
    renderCalendar();
    setupEventListeners();
}

function setupEventListeners() {
    prevBtn.addEventListener('click', () => changeMonth(-1));
    nextBtn.addEventListener('click', () => changeMonth(1));
    todayBtn.addEventListener('click', () => {
        state.currentDate = new Date();
        renderCalendar();
    });

    themeToggle.addEventListener('click', toggleTheme);
    document.getElementById('settings-theme-toggle').addEventListener('click', toggleTheme);

    settingsToggle.addEventListener('click', () => settingsModal.showModal());

    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('dialog').close();
        });
    });

    adjMinus.addEventListener('click', () => updateAdjustment(-1));
    adjPlus.addEventListener('click', () => updateAdjustment(1));

    // Close modal on backdrop click
    [detailsModal, settingsModal].forEach(modal => {
        modal.addEventListener('click', (e) => {
            const rect = modal.getBoundingClientRect();
            if (e.clientX < rect.left || e.clientX > rect.right ||
                e.clientY < rect.top || e.clientY > rect.bottom) {
                modal.close();
            }
        });
    });
}

function updateAdjustment(val) {
    state.hijriAdjustment += val;
    adjValue.textContent = state.hijriAdjustment;
    renderCalendar(); // Re-render to show updated Hijri dates
}

function toggleTheme() {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', state.theme);
    applyTheme(state.theme);
}

function applyTheme(theme) {
    if (theme === 'dark') {
        document.documentElement.classList.add('dark');
        document.querySelector('#settings-theme-toggle span').classList.add('translate-x-6');
    } else {
        document.documentElement.classList.remove('dark');
        document.querySelector('#settings-theme-toggle span').classList.remove('translate-x-6');
    }

    // Icon swap
    const icon = themeToggle.querySelector('i');
    if (theme === 'dark') {
        icon.setAttribute('data-lucide', 'sun');
    } else {
        icon.setAttribute('data-lucide', 'moon');
    }
    lucide.createIcons();
}

function changeMonth(delta) {
    const newDate = new Date(state.currentDate);
    newDate.setMonth(newDate.getMonth() + delta);
    state.currentDate = newDate;
    renderCalendar();
}

function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
    return new Date(year, month, 1).getDay();
}

// Core Logic
function renderCalendar() {
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();
    const today = new Date();

    // Update Header
    monthDisplay.textContent = gregMonthFormatter.format(state.currentDate);

    // Update Hijri Month Range (Rough approximation for header)
    // We take the 1st and last day to see the span
    const startHijri = getHijriDate(new Date(year, month, 1));
    const endHijri = getHijriDate(new Date(year, month, getDaysInMonth(year, month)));

    // If months match, show one, else show range "Safar - Rabi' al-Awwal 1448"
    let hijriStr = `${startHijri.monthName} ${startHijri.year}`;
    if (startHijri.monthName !== endHijri.monthName) {
        hijriStr = `${startHijri.monthName} - ${endHijri.monthName} ${endHijri.year}`;
    }
    hijriMonthDisplay.textContent = hijriStr;

    currentFullDate.textContent = new Intl.DateTimeFormat('en-GB', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    }).format(new Date());


    dateGrid.innerHTML = '';

    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);

    // Empty cells for padding
    for (let i = 0; i < firstDay; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = '';
        dateGrid.appendChild(emptyCell);
    }

    // Days
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const hijri = getHijriDate(date);
        const isToday = date.toDateString() === today.toDateString();
        const isFriday = date.getDay() === 5;
        // Ramadan is index 8 (Muharram is 0)
        const isRamadan = hijri.monthIndex === 8;

        const eventName = getEvent(hijri);

        // Base styles
        let cellBg = 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800';
        let fridayText = 'text-slate-400';
        let hijriText = 'text-slate-500 dark:text-slate-400';
        let numText = 'text-slate-800 dark:text-slate-200';

        // Dynamic Styles
        if (isRamadan) {
            cellBg = 'bg-amber-50 dark:bg-amber-950/20 border-amber-100 dark:border-amber-800/50 shadow-sm shadow-amber-500/10';
            numText = 'text-amber-900 dark:text-amber-100';
            fridayText = 'text-amber-700/60 dark:text-amber-400/60';
            hijriText = 'text-amber-700 dark:text-amber-400';
        } else if (isFriday) {
            cellBg = 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-800/30';
        }

        const cell = document.createElement('div');
        // Removing 'bg-white' from hardcoded class and using variable
        cell.className = `
            relative ${cellBg} rounded-xl p-3 h-28 md:h-32 border 
            flex flex-col justify-between transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-500/10 cursor-pointer
            ${isToday ? 'ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-slate-950' : ''}
        `;

        cell.onclick = () => openDetails(date, hijri, eventName);

        // Grid Content
        cell.innerHTML = `
            <div class="flex justify-between items-start">
                 <span class="text-xs font-semibold ${isFriday ? 'text-emerald-600 dark:text-emerald-400' : fridayText}">
                    ${isFriday ? 'Jum' : ''}
                 </span>
                 <span class="text-[10px] md:text-xs font-medium ${hijriText} font-mono">
                    ${hijri.day} ${isRamadan ? hijri.monthName : ''}
                 </span>
            </div>
            
            <div class="flex flex-col items-center justify-center flex-grow">
                <span class="font-heading text-2xl md:text-3xl font-bold ${isFriday && !isRamadan ? 'text-emerald-600 dark:text-emerald-500' : numText}">
                    ${day}
                </span>
            </div>

            <div class="h-4 flex justify-center items-end">
                ${eventName ? `<div class="w-1.5 h-1.5 rounded-full bg-amber-500" title="${eventName}"></div>` : ''}
            </div>
        `;

        dateGrid.appendChild(cell);
    }
}

function getHijriDate(date) {
    // Clone and adjust
    const adjustedDate = new Date(date);
    adjustedDate.setDate(adjustedDate.getDate() + state.hijriAdjustment);

    // Format Parts
    const parts = hijriFormatter.formatToParts(adjustedDate);
    const day = parts.find(p => p.type === 'day').value;
    const month = parts.find(p => p.type === 'month').value;
    const year = parts.find(p => p.type === 'year').value;

    // We need numerical month for event lookup (0-11). 
    // Intl doesn't give this easily without parsing or a second formatter.
    // Hack: Create a map or just rely on string matching if English.
    // Better approach for stability: Use a library, but we promised vanilla.
    // Let's use a mapping for standard 'islamic-umalqura' months in English.
    const monthMap = [
        "Muharram", "Safar", "Rabiʻ I", "Rabiʻ II", "Jumada I", "Jumada II",
        "Rajab", "Shaʻban", "Ramadan", "Shawwal", "Dhuʻl-Qiʻdah", "Dhuʻl-Hijjah"
    ];

    // Note: Intl return format might vary slightly (e.g. "Rabi' al-Awwal" vs "Rabiʻ I").
    // We'll do a loose match or just look for the index in a known list if possible.
    // Alternative: Use 'numeric' month formatter.
    const numericMonthFormatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric' });
    const monthIndex = parseInt(numericMonthFormatter.format(adjustedDate)) - 1;

    return { day, monthName: month, year, monthIndex };
}

function getEvent(hijri) {
    const key = `${hijri.monthIndex}-${hijri.day}`;
    return state.events[key] || null;
}

function openDetails(date, hijri, eventName) {
    document.getElementById('modal-date-gregorian').textContent = new Intl.DateTimeFormat('en-GB', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    }).format(date);

    document.getElementById('modal-date-hijri').textContent = `${hijri.day} ${hijri.monthName} ${hijri.year}`;

    const eventContent = document.getElementById('modal-event-content');
    const eventTag = document.getElementById('modal-event-tag');

    if (eventName) {
        document.getElementById('modal-event-name').textContent = eventName;
        eventContent.classList.remove('hidden');
        eventTag.classList.remove('hidden');
    } else {
        eventContent.classList.add('hidden');
        eventTag.classList.add('hidden');
    }

    detailsModal.showModal();
}

// Run
init();
