let data = { transactions: [], schedules: [], categories: [], habits: [], habitLogs: [], stockTrades: [], tradingFlows: [], creditCards: [], notes: [], timelineEvents: [], settings: { monthlyExpenseBudget:60000, monthlyBudgetOverrides:{}, bareMinimumExpenseReasons:['essential','recurring','emergency'], bareMinimumBufferMode:'none', bareMinimumBufferValue:0 } };
let activePage = 'dashboard';
let activeType = 'expense';
let authMode = 'login';
let editingTransactionId = null;
let editingScheduleId = null;
let editingCategoryId = null;
let editingCreditCardId = null;
let stockTradeSeed = null;
let editingTradingFlowId = null;
let dashboardView = 'all';
let dashboardMonthView = 'current';
let dashboardBreakdownView = 'categories';
let paceMonth = '';
let paceChartOverlays = { previous:true, average:false };
let currentUser = null;
let insightFilter = { mode:'thisMonth' };
let insightPageTab = 'spend';
let insightComparisonRange = '6';
let insightProjectionRange = '6';
let insightProjectionFingerprint = 'date';
let insightCategoryDrill = '';
let moneyFlowHistoryOffset = 0;
let calendarFilter = { view:'month', month:'', type:'all', selectedDate:'' };
let calendarComparisonOffset = 0;
let privacyMode = localStorage.getItem('dailyExpensesPrivacy') !== 'shown';
let scheduleTab = 'expense';
let investmentTab = 'portfolio';
let tradingFlowYear = '';
let transactionFilter = { mode:'thisMonth', type:'all', category:[], spendGroup:[], payment:'all', search:'', sort:'dateDesc' };
let transactionOpenMultiFilter = '';
let activeWorkspace = 'expense';
let editingHabitId = null;
let editingReadingBook = null;
let pendingHabitDeleteId = null;
let pendingScheduleDeleteId = null;
let habitCheckinDate = '';
let habitCheckinFocusId = '';
let habitSleepRange = 'daily';
let habitActivityRange = 'last7';
let mobileStartupTransactionModalOpened = false;
let expenseReasonModalTrigger = null;
let investmentGrowthModalTrigger = null;
let adminDirectoryState = null;
let adminDirectoryFilter = { search:'', status:'all', sort:'joined', page:1 };

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
window.ExpensoApi?.installFetchLoader();
const hiddenMoney = () => '₹••••';
const money = (value) => privacyMode ? hiddenMoney() : `₹${Math.round(value).toLocaleString('en-IN')}`;
const compactMoney = (value) => privacyMode ? hiddenMoney() : value >= 100000 ? `₹${(value / 100000).toFixed(value % 100000 ? 1 : 0)}L` : value >= 1000 ? `₹${(value / 1000).toFixed(value % 1000 ? 1 : 0)}k` : money(value);
const svgIcon = (name) => `<svg class="svg-icon" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;
const richIcon = (name) => `<img class="rich-icon" src="assets/icons/${name}.svg?v=20261001-02" alt="" aria-hidden="true" />`;
const esc = (value = '') => String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
const spendGroups = {
  need:{ label:'Need', color:'#7857f4', icon:'lock' },
  commitment:{ label:'Commitment', color:'#ff9f3f', icon:'receipt' },
  growth:{ label:'Growth', color:'#35bfa9', icon:'pie' },
  goodToHave:{ label:'Good to have', color:'#5f7cf6', icon:'tag' },
  leisure:{ label:'Leisure', color:'#ff715c', icon:'fork' }
};
function defaultSpendGroup(categoryName = '') {
  const name = String(categoryName).toLowerCase();
  if (/loan|emi|insurance|subscription|term|bill|utility|electricity|rent/.test(name)) return 'commitment';
  if (/book|course|learn|education|health|gym|fitness|medical|doctor/.test(name)) return 'growth';
  if (/entertain|movie|restaurant|travel|leisure|game|hobby/.test(name)) return 'leisure';
  if (/shopping|auto|fuel|wallet|misc|gadget|home/.test(name)) return 'goodToHave';
  return 'need';
}
function categorySpendGroup(categoryName = '') {
  const category = (data.categories || []).find(item => item.kind === 'expense' && item.name === categoryName);
  const key = category?.spendGroup || defaultSpendGroup(categoryName);
  return spendGroups[key] ? key : 'need';
}
const isMobileViewport = () => window.matchMedia('(max-width: 640px)').matches;
const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const today = () => dateKey(new Date());
const longDateLabel = (date = new Date()) => date.toLocaleDateString('en-IN', { weekday:'long', day:'2-digit', month:'long', year:'numeric' }).toUpperCase();
const addDays = (date, days) => { const next = new Date(date); next.setDate(next.getDate() + days); return next; };
const addMonthsToDate = (date, months) => { const next = new Date(date); next.setMonth(next.getMonth() + months); return next; };
const monthInputKey = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;
const currentMonthKey = () => monthInputKey(new Date());
const currentYear = () => String(new Date().getFullYear());
const monthName = (date) => date.toLocaleString('en-IN', { month:'short' }).toUpperCase();
function normalizeMonthValue(value, fallbackDate = null) {
  if (/^\d{4}-\d{2}$/.test(String(value || ''))) return String(value);
  if (fallbackDate instanceof Date && !Number.isNaN(fallbackDate.getTime())) return monthInputKey(fallbackDate);
  const match = String(value || '').trim().match(/^([A-Za-z]{3,9})\s+(\d{4})$/);
  if (!match) return '';
  const monthIndex = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(match[1].slice(0, 3).toLowerCase());
  return monthIndex >= 0 ? `${match[2]}-${String(monthIndex + 1).padStart(2, '0')}` : '';
}
const dayList = (schedule) => (schedule.dueDays?.length ? schedule.dueDays : [schedule.dueDay]).filter(Boolean).map(Number).sort((a,b) => a - b);
const scheduleWhen = (schedule) => schedule.frequency === 'BiMonthly' ? `Bi-monthly · due on ${dayList(schedule).map(day => `${day}${ordinal(day)}`).join(' and ')}` : `${schedule.frequency || 'Monthly'} · due on ${schedule.dueDay}${ordinal(schedule.dueDay)}`;
function scheduleMonthlyMultiplier(schedule) { const frequency = schedule.frequency || 'Monthly'; if (frequency === 'Daily') return 365 / 12; if (frequency === 'Weekly') return 52 / 12; if (frequency === 'BiMonthly') return Math.max(1, dayList(schedule).length); if (frequency === 'Quarterly') return 1 / 3; if (frequency === 'Yearly') return 1 / 12; return 1; }
function scheduleMonthlyAmount(schedule) { if (schedule.archived === true) return 0; return (Number(schedule.amount) || 0) * scheduleMonthlyMultiplier(schedule); }
const activeHabits = () => (data.habits || []).filter(habit => habit.active !== false);
const habitLog = (habitId, date = today()) => (data.habitLogs || []).find(log => log.habitId === habitId && log.date === date);
const habitTargetText = (habit) => habit.goalType === 'checkbox' ? 'Done' : `${Number(habit.target || 0).toLocaleString('en-IN')} ${habit.unit || ''}`.trim();
const isSleepHabit = (habit = {}) => String(`${habit.name || ''} ${habit.icon || ''}`).toLowerCase().includes('sleep') || habit.icon === 'moon';
const isReadingHabit = (habit = {}) => String(`${habit.name || ''} ${habit.icon || ''}`).toLowerCase().includes('read') || habit.icon === 'book';
const readingStatusLabel = (status = '') => ({ inProgress:'In progress', reading:'Started / reading', completed:'Completed', paused:'Paused' }[status] || 'In progress');
function currentReadingTitle(habit, date = today()) {
  return (data.habitLogs || [])
    .filter(log => log.habitId === habit.id && log.bookTitle && log.date <= date && !['completed', 'paused'].includes(log.bookStatus))
    .sort((a, b) => b.date.localeCompare(a.date))[0]?.bookTitle || '';
}
function timeToMinutes(value = '') {
  const match = String(value).match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59 ? hours * 60 + minutes : null;
}
function sleepHours(from, to) {
  const start = timeToMinutes(from);
  let end = timeToMinutes(to);
  if (start === null || end === null) return 0;
  if (end <= start) end += 24 * 60;
  return Math.round(((end - start) / 60) * 10) / 10;
}
function formatClock(value = '') {
  const minutes = timeToMinutes(value);
  if (minutes === null) return '';
  const date = new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60);
  return date.toLocaleTimeString('en-IN', { hour:'numeric', minute:'2-digit' });
}
function formatSleepDuration(hours = 0) {
  const totalMinutes = Math.round(Number(hours || 0) * 60);
  const wholeHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes ? `${wholeHours}h ${String(minutes).padStart(2, '0')}m` : `${wholeHours}h`;
}
function sleepLogText(log = {}) {
  const range = log.sleepStart && log.sleepEnd ? `${formatClock(log.sleepStart)} → ${formatClock(log.sleepEnd)}` : 'Sleep time not logged';
  return `${range} · ${formatSleepDuration(log.value)}`;
}
const habitValueText = (habit, log = habitLog(habit.id)) => isReadingHabit(habit) && log?.bookTitle ? `${readingStatusLabel(log.bookStatus)} · ${log.bookTitle}${Number(log.value || 0) ? ` · ${Number(log.value || 0).toLocaleString('en-IN')} pages` : ''}` : isSleepHabit(habit) && log ? sleepLogText(log) : habit.goalType === 'checkbox' ? (log?.completed ? 'Done' : 'Not done') : `${Number(log?.value || 0).toLocaleString('en-IN')} / ${habitTargetText(habit)}`;
const habitStartDate = (habit) => {
  if (habit.startDate) return habit.startDate;
  const firstLog = (data.habitLogs || []).filter(log => log.habitId === habit.id).map(log => log.date).sort()[0];
  if (firstLog) return firstLog;
  if (habit.createdAt) return String(habit.createdAt).slice(0, 10);
  return today();
};
const habitIsStarted = (habit, date = today()) => date >= habitStartDate(habit);
const activeStartedHabits = (date = today()) => activeHabits().filter(habit => habitIsStarted(habit, date));
const habitDatesInRange = (habit, dates) => dates.filter(date => habitIsStarted(habit, date));
const habitCompleted = (habit, date = today()) => {
  if (!habitIsStarted(habit, date)) return false;
  const log = habitLog(habit.id, date);
  if (!log) return false;
  if (isReadingHabit(habit)) return !!log.completed || Number(log.value || 0) >= Number(habit.target || 1);
  return habit.goalType === 'checkbox' ? !!log.completed : !!log.completed || Number(log.value || 0) >= Number(habit.target || 1);
};
function habitDayClosed(date = today()) {
  // The current local day remains open through 11:59 PM. It becomes eligible
  // for completion/missed scoring only after the browser crosses midnight.
  return date < today();
}
const habitScoringDates = (dates) => dates.filter(date => habitDayClosed(date));
function weekDates(anchor = new Date()) { const start = new Date(anchor); const day = (start.getDay() + 6) % 7; start.setDate(start.getDate() - day); return Array.from({ length:7 }, (_, index) => dateKey(addDays(start, index))); }
function habitStreak(habit) {
  const start = habitStartDate(habit);
  let streak = 0;
  // Keep today's in-progress check-ins out of the official streak until the
  // day closes. This prevents an unfinished current day from breaking it and
  // prevents a completed current day from incrementing it early.
  let date = addDays(new Date(), -1);
  for (; streak < 730; date = addDays(date, -1)) {
    const key = dateKey(date);
    if (key < start || !habitCompleted(habit, key)) break;
    streak += 1;
  }
  return streak;
}
function habitMilestoneProgress(habit) {
  const logs = (data.habitLogs || []).filter(log => log.habitId === habit.id && log.date >= habitStartDate(habit));
  const type = habit.milestoneType || 'days';
  const target = Number(habit.milestoneTarget || 30);
  const current = type === 'total' && habit.goalType !== 'checkbox' ? logs.reduce((sum, log) => sum + Number(log.value || 0), 0) : logs.filter(log => log.completed).length;
  const label = type === 'total' && habit.goalType !== 'checkbox' ? `${Number(current || 0).toLocaleString('en-IN')} / ${Number(target).toLocaleString('en-IN')} ${habit.unit || ''}`.trim() : `${current} / ${target} days`;
  return { type, target, current, pct:target ? Math.min(100, Math.round(current / target * 100)) : 0, label };
}
const defaultSettings = { monthlyExpenseBudget:60000, monthlyBudgetOverrides:{}, bareMinimumExpenseReasons:['essential','recurring','emergency'], bareMinimumBufferMode:'none', bareMinimumBufferValue:0 };
const offlineDbName = 'expensohabit-offline';
const offlineTransactionStore = 'pendingTransactions';

function saveData() { updateSyncStatus(); }
function clientTransactionId() { return `t-local-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
function canUseIndexedDb() { return typeof indexedDB !== 'undefined'; }
function openOfflineDb() {
  if (!canUseIndexedDb()) return Promise.reject(new Error('IndexedDB unavailable'));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(offlineDbName, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(offlineTransactionStore)) db.createObjectStore(offlineTransactionStore, { keyPath:'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function offlineStoreTransaction(mode, value = null) {
  const db = await openOfflineDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(offlineTransactionStore, mode === 'getAll' ? 'readonly' : 'readwrite');
    const store = tx.objectStore(offlineTransactionStore);
    const request = mode === 'getAll' ? store.getAll() : mode === 'put' ? store.put(value) : store.delete(value);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}
async function pendingOfflineTransactions() {
  try { return await offlineStoreTransaction('getAll'); }
  catch (_error) { return JSON.parse(localStorage.getItem('expensohabitPendingTransactions') || '[]'); }
}
async function queueOfflineTransaction(payload) {
  const queued = { id:payload.transaction.id, payload, createdAt:new Date().toISOString() };
  try { await offlineStoreTransaction('put', queued); }
  catch (_error) {
    const fallback = await pendingOfflineTransactions();
    localStorage.setItem('expensohabitPendingTransactions', JSON.stringify([...fallback.filter(item => item.id !== queued.id), queued]));
  }
  mergePendingTransactions([queued]);
  await updateSyncStatus();
}
async function removeOfflineTransaction(id) {
  try { await offlineStoreTransaction('delete', id); }
  catch (_error) {
    const fallback = await pendingOfflineTransactions();
    localStorage.setItem('expensohabitPendingTransactions', JSON.stringify(fallback.filter(item => item.id !== id)));
  }
}
function mergePendingTransactions(pending = []) {
  data.transactions = data.transactions || [];
  pending.forEach(item => {
    const transaction = { ...item.payload.transaction, syncStatus:'pending' };
    const index = data.transactions.findIndex(row => row.id === transaction.id);
    if (index >= 0) data.transactions[index] = { ...data.transactions[index], ...transaction };
    else data.transactions.push(transaction);
  });
}
async function updateSyncStatus() {
  const pending = await pendingOfflineTransactions();
  if (pending.length) $('#syncLabel').textContent = `${pending.length} pending sync`;
  else $('#syncLabel').textContent = navigator.onLine === false ? 'Offline' : 'Synced';
}
async function syncPendingTransactions(options = {}) {
  const pending = await pendingOfflineTransactions();
  if (!pending.length) { await updateSyncStatus(); return true; }
  if (navigator.onLine === false) { await updateSyncStatus(); return false; }
  $('#syncLabel').textContent = `Syncing ${pending.length}...`;
  let synced = 0;
  for (const item of pending) {
    try {
      const response = await fetch('/api/transactions', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(item.payload) });
      if (response.status === 401) { $('#syncLabel').textContent = `${pending.length} pending sync`; return false; }
      if (!response.ok) throw new Error('Sync failed');
      await removeOfflineTransaction(item.id);
      synced += 1;
    } catch (_error) {
      $('#syncLabel').textContent = `${pending.length - synced} pending sync`;
      if (!options.silent) toast('Offline transactions will sync when connection returns');
      return false;
    }
  }
  if (!options.skipReload) await loadData();
  if (!options.silent) toast(`${synced} offline transaction${synced === 1 ? '' : 's'} synced`);
  return true;
}
function normalizeSettings(settings = {}) {
  const monthlyExpenseBudget = Number(settings.monthlyExpenseBudget || defaultSettings.monthlyExpenseBudget);
  const validBareMinimumReasons = new Set(['essential','planned','holiday','impulse','recurring','emergency','gift','other']);
  const hasSavedReasons = Array.isArray(settings.bareMinimumExpenseReasons);
  const bareMinimumExpenseReasons = (hasSavedReasons ? settings.bareMinimumExpenseReasons : defaultSettings.bareMinimumExpenseReasons)
    .map(value => String(value || '').trim().toLowerCase())
    .filter((value, index, values) => validBareMinimumReasons.has(value) && values.indexOf(value) === index);
  const bareMinimumBufferMode = ['none','percentage','fixed'].includes(settings.bareMinimumBufferMode) ? settings.bareMinimumBufferMode : defaultSettings.bareMinimumBufferMode;
  const rawBufferValue = Math.max(0, Number(settings.bareMinimumBufferValue || 0));
  const bareMinimumBufferValue = bareMinimumBufferMode === 'percentage' ? Math.min(100, rawBufferValue) : rawBufferValue;
  return {
    monthlyExpenseBudget,
    monthlyBudgetOverrides: settings.monthlyBudgetOverrides && typeof settings.monthlyBudgetOverrides === 'object' ? settings.monthlyBudgetOverrides : {},
    bareMinimumExpenseReasons,
    bareMinimumBufferMode,
    bareMinimumBufferValue
  };
}

async function loadData() {
  const response = await fetch('/api/data');
  if (!response.ok) throw new Error('Could not load synced data');
  data = await response.json();
  data.habits = data.habits || [];
  data.habitLogs = data.habitLogs || [];
  data.stockTrades = data.stockTrades || [];
  data.tradingFlows = data.tradingFlows || [];
  data.creditCards = data.creditCards || [];
  data.notes = data.notes || [];
  data.timelineEvents = data.timelineEvents || [];
  data.settings = normalizeSettings(data.settings);
  mergePendingTransactions(await pendingOfflineTransactions());
  await updateSyncStatus();
}

async function refreshData() {
  const button = $('#refreshButton');
  try {
    button.disabled = true;
    button.classList.add('spinning');
    $('#syncLabel').textContent = 'Refreshing...';
    await syncPendingTransactions({ silent:true, skipReload:true });
    await loadData();
    updateCategoryOptions();
    if (activePage === 'dashboard') renderDashboard();
    else navigate(activePage, false);
    toast('Data refreshed');
  } catch (error) {
    console.error(error);
    $('#syncLabel').textContent = 'Refresh failed';
    toast('Could not refresh data');
  } finally {
    button.disabled = false;
    button.classList.remove('spinning');
  }
}

function updatePrivacyButton() {
  const button = $('#privacyButton');
  if (!button) return;
  button.innerHTML = svgIcon(privacyMode ? 'eye-off' : 'eye');
  button.setAttribute('aria-label', privacyMode ? 'Show amounts' : 'Hide amounts');
  button.title = privacyMode ? 'Show amounts' : 'Hide amounts';
  button.classList.toggle('active', privacyMode);
  document.body.classList.toggle('privacy-mode', privacyMode);
}

function rerenderCurrentPage() {
  if (activePage === 'dashboard') renderDashboard();
  else navigate(activePage, false);
}

function togglePrivacy() {
  privacyMode = !privacyMode;
  localStorage.setItem('dailyExpensesPrivacy', privacyMode ? 'hidden' : 'shown');
  updatePrivacyButton();
  rerenderCurrentPage();
  toast(privacyMode ? 'Amounts hidden' : 'Amounts visible');
}

function initializeDatePickers(root = document) {
  if (!window.flatpickr) return;
  root.querySelectorAll('[data-picker="date"]').forEach(input => {
    if (input._flatpickr) { input._flatpickr.setDate(input.value, false, 'Y-m-d'); return; }
    window.flatpickr(input, {
      dateFormat:'Y-m-d',
      altInput:true,
      altFormat:'d/m/Y',
      allowInput:true,
      disableMobile:true,
      nextArrow:'›',
      prevArrow:'‹'
    });
  });
  root.querySelectorAll('[data-picker="time"]').forEach(input => {
    if (input._flatpickr) { input._flatpickr.setDate(input.value, false, 'H:i'); return; }
    window.flatpickr(input, {
      enableTime:true,
      noCalendar:true,
      dateFormat:'H:i',
      altInput:true,
      altFormat:'h:i K',
      allowInput:true,
      disableMobile:true,
      minuteIncrement:5,
      nextArrow:'›',
      prevArrow:'‹'
    });
  });
  root.querySelectorAll('[data-picker="month"]').forEach(input => {
    if (input._flatpickr) { input._flatpickr.setDate(input.value, false, 'Y-m'); return; }
    const options = {
      dateFormat:'Y-m',
      altInput:true,
      altFormat:'M Y',
      allowInput:true,
      disableMobile:true,
      nextArrow:'›',
      prevArrow:'‹'
    };
    if (window.monthSelectPlugin) options.plugins = [new window.monthSelectPlugin({ shorthand:true, dateFormat:'Y-m', altFormat:'M Y' })];
    window.flatpickr(input, options);
  });
}

const checkAuth = () => window.ExpensoAuth.checkSession();
function showBootGate(message = 'Checking your secure session...') {
  const boot = $('#bootGate');
  if (boot) {
    boot.hidden = false;
    const text = boot.querySelector('small');
    if (text) text.textContent = message;
  }
  $('#authGate').hidden = true;
  $('#appShell').hidden = true;
  document.body.classList.add('app-booting');
  document.body.classList.remove('app-ready');
}
function showAuthGate() {
  $('#bootGate').hidden = true;
  $('#authGate').hidden = false;
  $('#appShell').hidden = true;
  document.body.classList.remove('app-booting', 'app-ready');
}
function showAppShell() {
  $('#bootGate').hidden = true;
  $('#authGate').hidden = true;
  $('#appShell').hidden = false;
  updateAccountAvatar();
  document.body.classList.remove('app-booting');
  document.body.classList.add('app-ready');
}
function displayName() { return currentUser?.name || currentUser?.email?.split('@')[0] || 'there'; }
function updateAccountAvatar() {
  const source = String(currentUser?.name || currentUser?.email || 'U').trim();
  const initial = source.charAt(0).toUpperCase() || 'U';
  const avatar = $('#accountAvatarInitial');
  const button = $('#accountMenuButton');
  if (avatar) avatar.textContent = initial;
  if (button) {
    button.setAttribute('aria-label', `Open account menu for ${displayName()}`);
    button.title = displayName();
  }
  const adminMenuItem = $('#adminMenuItem');
  if (adminMenuItem) adminMenuItem.hidden = !currentUser?.isAdmin;
}
function dashboardGreeting() { return `Good morning, ${displayName()} <span class="title-icon">${richIcon('insights')}</span>`; }
function setAuthMode(mode) { authMode=mode; const isLogin=mode==='login'; $('#authTitle').textContent=isLogin?'Welcome back':'Create your account'; $('#authSubmit').textContent=isLogin?'Sign in':'Create account'; $('#authToggle').textContent=isLogin?'Create a new account':'I already have an account'; $('#authPassword').autocomplete=isLogin?'current-password':'new-password'; $('#authNameRow').hidden=isLogin; $('#authName').required=!isLogin; $('#inviteCodeRow').hidden=isLogin; $('#inviteCode').required=!isLogin; $('#authError').textContent=''; }
async function submitAuth(event) { event.preventDefault(); const payload={ email:$('#authEmail').value, password:$('#authPassword').value }; if (authMode === 'register') { payload.name = $('#authName').value; payload.inviteCode = $('#inviteCode').value; } try { currentUser = authMode === 'login' ? await window.ExpensoAuth.login(payload) : await window.ExpensoAuth.register(payload); } catch (error) { $('#authError').textContent = error.message || 'Authentication failed'; return; } await syncPendingTransactions({ silent:true, skipReload:true }); await loadData(); updateCategoryOptions(); renderDashboard(); navigate(window.ExpensoRouter.pageFromLocation(), false); showAppShell(); maybeOpenMobileStartupTransactionModal(); toast(authMode==='login'?'Signed in':'Account created'); }
async function logout() { try { await window.ExpensoAuth.logout(); } catch (error) { toast(error.message || 'Could not log out'); return; } currentUser = null; adminDirectoryState = null; data = { transactions: [], schedules: [], categories: [], habits: [], habitLogs: [], stockTrades: [], tradingFlows: [], creditCards: [], notes: [], timelineEvents: [], settings:defaultSettings }; $('#authForm').reset(); setAuthMode('login'); history.pushState({ page:'dashboard' }, '', '/dashboard'); showAuthGate(); toast('Logged out'); }

function totals() {
  const transactions = dashboardMonthTransactions();
  const expenses = transactions.filter(t => t.type === 'expense');
  const expenseTotal = expenses.reduce((sum, t) => sum + t.amount, 0);
  const real = expenses.filter(t => t.includeInReal !== false).reduce((sum, t) => sum + t.amount, 0);
  const loan = transactions.filter(t => t.type === 'loan').reduce((sum, t) => sum + t.amount, 0);
  const investment = transactions.filter(t => t.type === 'investment').reduce((sum, t) => sum + t.amount, 0);
  return { expenseTotal, real, loan, investment, total: expenseTotal + loan + investment, expenses };
}

function monthTotals(month, throughDay = null) {
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  const cutoffDay = throughDay == null ? lastDay : Math.min(lastDay, Math.max(1, Number(throughDay) || 1));
  const cutoff = `${month}-${String(cutoffDay).padStart(2, '0')}`;
  const transactions = data.transactions.filter(t => t.date?.startsWith(month) && t.date <= cutoff);
  const expenses = transactions.filter(t => t.type === 'expense');
  const expenseTotal = expenses.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const real = expenses.filter(t => t.includeInReal !== false).reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const loan = transactions.filter(t => t.type === 'loan').reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const investment = transactions.filter(t => t.type === 'investment').reduce((sum, t) => sum + Number(t.amount || 0), 0);
  return { expenseTotal, real, loan, investment, total:expenseTotal + loan + investment };
}

function summaryTrend(current, previous, positiveWhenUp = false) {
  const change = Number(current || 0) - Number(previous || 0);
  if (Math.abs(change) < 0.5) return { label:'→ 0%', tone:'neutral' };
  const direction = change > 0 ? '↑' : '↓';
  const label = previous > 0 ? `${direction} ${Math.round(Math.abs(change) / previous * 100)}%` : `${direction} New`;
  const positive = positiveWhenUp ? change > 0 : change < 0;
  return { label, tone:positive ? 'positive' : 'negative' };
}

function summarySparkline(values, color, id) {
  const width = 112, height = 52, pad = 5;
  const high = Math.max(...values, 1);
  const low = Math.min(...values, 0);
  const range = Math.max(1, high - low);
  const points = values.map((value, index) => ({
    x:pad + index * ((width - pad * 2) / Math.max(1, values.length - 1)),
    y:pad + (high - value) / range * (height - pad * 2)
  }));
  const path = points.reduce((result, point, index) => {
    if (!index) return `M ${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    const previous = points[index - 1];
    const middle = ((previous.x + point.x) / 2).toFixed(1);
    return `${result} C ${middle} ${previous.y.toFixed(1)}, ${middle} ${point.y.toFixed(1)}, ${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
  }, '');
  const area = `${path} L ${(width - pad).toFixed(1)} ${(height - pad).toFixed(1)} L ${pad} ${(height - pad).toFixed(1)} Z`;
  return `<svg viewBox="0 0 ${width} ${height}" role="presentation"><defs><linearGradient id="${id}Fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path class="summary-spark-area" d="${area}" fill="url(#${id}Fill)"/><path class="summary-spark-line" d="${path}" style="--spark-color:${color}"/><circle class="summary-spark-point" cx="${points.at(-1).x.toFixed(1)}" cy="${points.at(-1).y.toFixed(1)}" r="3" style="--spark-color:${color}"/></svg>`;
}

function renderSummaryCards(current, previous, selectedMonth = currentMonthKey()) {
  const currentStart = new Date(`${selectedMonth}-01T00:00:00`);
  const months = Array.from({ length:6 }, (_, index) => monthInputKey(addMonthsToDate(currentStart, index - 5)));
  const rows = [
    { value:'total', trend:'totalOutflowTrend', spark:'totalOutflowSparkline', current:current.total, previous:previous.total, color:'#ff6682' },
    { value:'real', trend:'realExpensesTrend', spark:'realExpensesSparkline', current:current.real, previous:previous.real, color:'#7952ef' },
    { value:'loan', trend:'loanTrend', spark:'loanSparkline', current:current.loan, previous:previous.loan, color:'#f0a328' },
    { value:'investment', trend:'investmentTrend', spark:'investmentSparkline', current:current.investment, previous:previous.investment, color:'#18b990', positiveWhenUp:true }
  ];
  rows.forEach(row => {
    const trend = summaryTrend(row.current, row.previous, row.positiveWhenUp);
    const badge = $(`#${row.trend}`);
    badge.textContent = trend.label;
    badge.className = `summary-trend-badge ${trend.tone}`;
    const values = months.map(month => monthTotals(month)[row.value]);
    $(`#${row.spark}`).innerHTML = summarySparkline(values, row.color, row.spark);
  });
}

function renderDashboard() {
  $('#currentDateLabel').textContent = longDateLabel();
  const thisMonth = currentMonthKey();
  const lastMonth = monthInputKey(addMonthsToDate(new Date(`${thisMonth}-01T00:00:00`), -1));
  const selectedMonth = dashboardMonthView === 'previous' ? lastMonth : thisMonth;
  const isCurrent = selectedMonth === thisMonth;
  const monthLabel = new Date(`${selectedMonth}-01T00:00:00`).toLocaleDateString('en-IN', { month:'long', year:'numeric' });
  $('#dashboardHeroSubtitle').textContent = isCurrent ? 'Here’s how your money is moving this month.' : `Your completed spending picture for ${monthLabel}.`;
  $$('#dashboardMonthSwitch button').forEach(button => {
    const active = button.dataset.dashboardMonth === dashboardMonthView;
    const month = button.dataset.dashboardMonth === 'previous' ? lastMonth : thisMonth;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
    button.title = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month:'long', year:'numeric' });
  });
  document.body.classList.toggle('dashboard-history-view', !isCurrent);
  const t = monthTotals(selectedMonth);
  const todayDate = new Date();
  const elapsedDay = todayDate.getDate();
  const previousMonth = monthInputKey(addMonthsToDate(new Date(`${selectedMonth}-01T00:00:00`), -1));
  const previous = monthTotals(previousMonth, isCurrent ? elapsedDay : null);
  const [previousYear, previousMonthNumber] = previousMonth.split('-').map(Number);
  const comparisonDay = isCurrent ? Math.min(elapsedDay, new Date(previousYear, previousMonthNumber, 0).getDate()) : new Date(previousYear, previousMonthNumber, 0).getDate();
  const comparisonLabel = new Date(previousYear, previousMonthNumber - 1, comparisonDay).toLocaleDateString('en-IN', { day:'numeric', month:'short' });
  $('#totalOutflow').textContent = money(t.total); $('#realExpenses').textContent = money(t.real); $('#loanTotal').textContent = money(t.loan); $('#investmentTotal').textContent = money(t.investment);
  renderSummaryCards(t, previous, selectedMonth);
  $$('.summary-trend small').forEach(label => { label.textContent = isCurrent ? `vs ${comparisonLabel}` : `vs ${new Date(`${previousMonth}-01T00:00:00`).toLocaleDateString('en-IN', { month:'short', year:'numeric' })}`; });
  $('#categoryPanelKicker').textContent = isCurrent ? 'THIS MONTH' : 'LAST MONTH';
  const trapsPanel = $('.spending-traps-panel');
  trapsPanel.hidden = !isCurrent;
  if (isCurrent) { renderDashboardForecast(); renderDashboardSpendingTraps(); renderUpcoming(); }
  else renderDashboardHistory(selectedMonth, t);
  renderCategories('real', selectedMonth);
}

function renderDashboardHistory(month, totals) {
  const target = $('#dashboardForecast');
  const label = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month:'long', year:'numeric' });
  const [year, monthNumber] = month.split('-').map(Number);
  const monthDays = new Date(year, monthNumber, 0).getDate();
  const weeks = Array.from({ length:Math.ceil(monthDays / 7) }, (_, index) => {
    const start = index * 7 + 1;
    const end = Math.min(monthDays, start + 6);
    const amount = (data.transactions || []).filter(item => item.type === 'expense' && item.includeInReal !== false && item.date >= `${month}-${String(start).padStart(2, '0')}` && item.date <= `${month}-${String(end).padStart(2, '0')}`).reduce((sum, item) => sum + Number(item.amount || 0), 0);
    return { start, end, amount };
  });
  const maxWeek = Math.max(1, ...weeks.map(week => week.amount));
  const budget = budgetForMonth(month);
  const difference = totals.real - budget;
  const usedPercent = budget > 0 ? Math.round(totals.real / budget * 100) : 0;
  target.innerHTML = `<article class="panel dashboard-history-panel"><div class="panel-heading"><div><p class="panel-kicker">COMPLETED MONTH</p><h3>${label} at a glance</h3><p class="panel-caption">A complete view of last month, without current-month projections.</p></div><span class="dashboard-history-status ${difference > 0 ? 'over' : 'under'}">${budget ? `${money(Math.abs(difference))} ${difference > 0 ? 'over' : 'under'} budget` : 'No budget set'}</span></div><div class="dashboard-history-metrics"><div><small>Real expenses</small><strong>${money(totals.real)}</strong></div><div><small>Monthly target</small><strong>${money(budget)}</strong></div><div><small>Budget used</small><strong>${budget ? `${usedPercent}%` : '—'}</strong></div></div><div class="dashboard-history-track" role="img" aria-label="${money(totals.real)} spent of ${money(budget)} monthly target"><span style="width:${Math.min(100, Math.max(0, usedPercent))}%"></span></div><div class="dashboard-history-week-heading"><h4>Spending by week</h4><small>Real expenses recorded in each part of ${label}</small></div><div class="dashboard-history-weeks">${weeks.map(week => `<div class="dashboard-history-week"><strong>${money(week.amount)}</strong><span class="dashboard-history-bar"><i style="height:${week.amount ? Math.max(5, week.amount / maxWeek * 100) : 0}%"></i></span><small>${week.start}–${week.end} ${new Date(year, monthNumber - 1, 1).toLocaleDateString('en-IN', { month:'short' })}</small></div>`).join('')}</div></article>`;
}

function paceRealTransactions(month, throughDay = 31) {
  return (data.transactions || []).filter(transaction => transaction.type === 'expense' && transaction.includeInReal !== false && transaction.date?.startsWith(`${month}-`) && Number(transaction.date.slice(8, 10)) <= throughDay);
}

function paceDailySeries(month, outputDays, throughDay = outputDays) {
  const totals = Array.from({ length:outputDays }, () => 0);
  paceRealTransactions(month, throughDay).forEach(transaction => {
    const day = Number(transaction.date.slice(8, 10));
    if (day >= 1 && day <= outputDays) totals[day - 1] += Number(transaction.amount || 0);
  });
  let running = 0;
  return { totals, cumulative:[0, ...totals.map(amount => (running += amount))], total:running };
}

function paceUpcomingCommitments(month, cutoffDay) {
  const cutoffKey = `${month}-${String(cutoffDay).padStart(2, '0')}`;
  return (data.schedules || []).flatMap(schedule => {
    if (schedule.type !== 'expense' || schedule.archived === true || typeof dashboardScheduleDatesInMonth !== 'function') return [];
    return dashboardScheduleDatesInMonth(schedule, month).filter(date => date > cutoffKey && !(schedule.skippedMonths || []).includes(date)).filter(date => !(data.transactions || []).some(transaction => transaction.scheduleId === schedule.id && (transaction.periodKey === date || transaction.date === date))).map(date => ({ schedule, date, day:Number(date.slice(8, 10)), amount:Number(schedule.amount || 0) }));
  }).sort((a, b) => a.date.localeCompare(b.date));
}

function paceCategoryDriver(month, previousMonth, throughDay) {
  const categoryTotals = rows => rows.reduce((totals, row) => { const key = row.category || 'Other'; totals[key] = (totals[key] || 0) + Number(row.amount || 0); return totals; }, {});
  const current = categoryTotals(paceRealTransactions(month, throughDay));
  const previous = categoryTotals(paceRealTransactions(previousMonth, Math.min(throughDay, dashboardForecastMonthDays(previousMonth))));
  return [...new Set([...Object.keys(current), ...Object.keys(previous)])].map(category => ({ category, delta:(current[category] || 0) - (previous[category] || 0) })).sort((a, b) => b.delta - a.delta)[0] || null;
}

function renderHomeVelocity() {
  const target = $('#homeVelocity');
  const select = $('#paceMonthSelect');
  if (!target || !select) return;
  const now = new Date();
  const thisMonth = currentMonthKey();
  const months = Array.from({ length:6 }, (_, offset) => monthInputKey(addMonthsToDate(new Date(now.getFullYear(), now.getMonth(), 1), -offset)));
  if (!months.includes(paceMonth)) paceMonth = thisMonth;
  select.innerHTML = months.map(month => `<option value="${month}">${new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month:'long', year:'numeric' })}</option>`).join('');
  select.value = paceMonth;
  const [year, monthNumber] = paceMonth.split('-').map(Number);
  const monthDays = new Date(year, monthNumber, 0).getDate();
  const isCurrent = paceMonth === thisMonth;
  const elapsedDays = isCurrent ? Math.min(now.getDate(), monthDays) : monthDays;
  const remainingDays = Math.max(0, monthDays - elapsedDays);
  const targetBudget = budgetForMonth(paceMonth);
  const currentSeries = paceDailySeries(paceMonth, monthDays, elapsedDays);
  const actual = currentSeries.cumulative.slice(0, elapsedDays + 1);
  const realSpend = currentSeries.total;
  const budget = Array.from({ length:monthDays + 1 }, (_, day) => targetBudget * day / monthDays);
  const budgetToDate = budget[elapsedDays];
  const difference = realSpend - budgetToDate;
  const rawProjection = isCurrent ? realSpend / Math.max(1, elapsedDays) * monthDays : realSpend;
  const commitments = isCurrent ? paceUpcomingCommitments(paceMonth, elapsedDays) : [];
  const scheduledRemaining = commitments.reduce((sum, item) => sum + item.amount, 0);
  const projected = isCurrent ? Math.max(rawProjection, realSpend + scheduledRemaining) : realSpend;
  const safeToSpend = Math.max(0, targetBudget - realSpend - scheduledRemaining);
  const dailyAllowance = remainingDays ? safeToSpend / remainingDays : 0;
  const projectedDelta = projected - targetBudget;
  const usedPercent = targetBudget > 0 ? Math.round(realSpend / targetBudget * 100) : 0;
  const elapsedPercent = Math.round(elapsedDays / monthDays * 100);
  const previousMonth = dashboardForecastShiftMonth(paceMonth, -1);
  const previousSeries = paceDailySeries(previousMonth, monthDays, dashboardForecastMonthDays(previousMonth));
  const previousThroughDay = previousSeries.cumulative[Math.min(elapsedDays, previousSeries.cumulative.length - 1)] || 0;
  const previousDifference = realSpend - previousThroughDay;
  const averageMonths = Array.from({ length:3 }, (_, index) => dashboardForecastShiftMonth(paceMonth, -(index + 1)));
  const averageSeries = Array.from({ length:monthDays + 1 }, (_, day) => {
    const values = averageMonths.map(month => {
      const series = paceDailySeries(month, dashboardForecastMonthDays(month), dashboardForecastMonthDays(month)).cumulative;
      return series[Math.min(day, series.length - 1)] || 0;
    });
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  });
  const status = !targetBudget ? { key:'neutral', label:'Set a budget' } : projected > targetBudget * 1.05 ? { key:'over', label:'Over pace' } : projected > targetBudget || difference > targetBudget * .05 ? { key:'watch', label:'Watch closely' } : { key:'on-track', label:'On track' };
  const driver = paceCategoryDriver(paceMonth, previousMonth, elapsedDays);
  const recoveryAllowance = remainingDays ? Math.max(0, targetBudget - realSpend - scheduledRemaining) / remainingDays : 0;
  const monthNameLabel = new Date(year, monthNumber - 1, 1).toLocaleDateString('en-IN', { month:'long' });
  const previousLabel = new Date(`${previousMonth}-01T00:00:00`).toLocaleDateString('en-IN', { month:'short' });
  const insightText = !isCurrent
    ? `${monthNameLabel} finished ${money(Math.abs(realSpend - targetBudget))} ${realSpend > targetBudget ? 'over' : 'under'} target${previousDifference ? ` and ${money(Math.abs(previousDifference))} ${previousDifference > 0 ? 'above' : 'below'} ${previousLabel}` : ''}.`
    : projectedDelta > 0
      ? `Keep new spending below ${money(recoveryAllowance)} per day to limit the overrun.${driver?.delta > 0 ? ` ${driver.category} is ${money(driver.delta)} higher than ${previousLabel}.` : ''}`
      : scheduledRemaining
        ? `After ${money(scheduledRemaining)} in upcoming commitments, you can spend about ${money(dailyAllowance)} per remaining day.${driver?.delta > 0 ? ` ${driver.category} is the largest increase versus ${previousLabel}.` : ''}`
        : `You can spend about ${money(dailyAllowance)} per remaining day and stay within target.${driver?.delta > 0 ? ` Watch ${driver.category}, up ${money(driver.delta)} versus ${previousLabel}.` : ''}`;
  const width = 700, height = 238, left = 53, right = 16, top = 22, bottom = 199;
  const visibleComparisonValues = [targetBudget, realSpend, projected, ...(paceChartOverlays.previous ? previousSeries.cumulative : []), ...(paceChartOverlays.average ? averageSeries : [])];
  const chartMax = Math.max(1, ...visibleComparisonValues) * 1.12;
  const x = day => left + (width - left - right) * day / Math.max(1, monthDays);
  const y = value => bottom - value / chartMax * (bottom - top);
  const path = (values, limit = values.length - 1) => values.slice(0, limit + 1).map((value, day) => `${day ? 'L' : 'M'}${x(day).toFixed(1)} ${y(value).toFixed(1)}`).join(' ');
  const grid = Array.from({ length:4 }, (_, index) => {
    const value = chartMax * index / 3;
    return `<line class="pace-cumulative-grid" x1="${left}" x2="${width - right}" y1="${y(value).toFixed(1)}" y2="${y(value).toFixed(1)}"/><text class="pace-cumulative-axis" x="4" y="${(y(value) + 4).toFixed(1)}">${compactMoney(value)}</text>`;
  }).join('');
  const tickDays = [...new Set([1, Math.ceil(monthDays / 2), monthDays])];
  const ticks = tickDays.map(day => `<text class="pace-cumulative-axis" x="${x(day).toFixed(1)}" y="229" text-anchor="${day === monthDays ? 'end' : day === 1 ? 'start' : 'middle'}">${day} ${new Date(year, monthNumber - 1, 1).toLocaleDateString('en-IN', { month:'short' })}</text>`).join('');
  const nonZeroDaily = currentSeries.totals.slice(0, elapsedDays).filter(Boolean);
  const averageActiveDay = nonZeroDaily.length ? nonZeroDaily.reduce((sum, value) => sum + value, 0) / nonZeroDaily.length : 0;
  const spikeThreshold = Math.max(targetBudget / monthDays * 1.5, averageActiveDay * 1.6);
  const spikes = currentSeries.totals.slice(0, elapsedDays).map((amount, index) => ({ day:index + 1, amount })).filter(item => item.amount > spikeThreshold).sort((a, b) => b.amount - a.amount).slice(0, 4);
  const spikeMarkers = spikes.map(item => `<circle class="pace-spike-marker" data-pace-day="${item.day}" cx="${x(item.day).toFixed(1)}" cy="${y(actual[item.day]).toFixed(1)}" r="6"><title>${item.day} ${monthNameLabel}: ${money(item.amount)} spent — open transactions</title></circle>`).join('');
  const commitmentMarkers = commitments.map((item, index) => `<g class="pace-commitment-marker" transform="translate(${x(item.day).toFixed(1)} ${top + 2 + index % 2 * 9})"><line y1="0" y2="13"/><circle cy="0" r="4"/><title>${item.day} ${monthNameLabel}: ${esc(item.schedule.subcategory || item.schedule.category)} ${money(item.amount)} due</title></g>`).join('');
  const differenceLabel = difference > 0 ? `${money(difference)} over pace to date` : `${money(Math.abs(difference))} below pace to date`;
  const panel = target.closest('.home-velocity-panel');
  panel?.classList.toggle('pace-over', status.key === 'over');
  panel?.classList.toggle('pace-under', status.key !== 'over');
  const metrics = isCurrent
    ? [
      ['real-expenses', 'Safe to spend', money(safeToSpend), scheduledRemaining ? `after ${money(scheduledRemaining)} still due` : 'remaining monthly budget', safeToSpend > 0 ? 'positive' : 'negative'],
      ['schedule-overview', 'Daily allowance', money(dailyAllowance), `${remainingDays} day${remainingDays === 1 ? '' : 's'} remaining`, 'purple'],
      ['insight-pattern', 'Projected finish', money(projected), `${money(Math.abs(projectedDelta))} ${projectedDelta > 0 ? 'over' : 'under'} target`, projectedDelta > 0 ? 'negative' : 'positive'],
      ['timeline-travel', `Vs ${previousLabel} to date`, `${previousDifference > 0 ? '+' : previousDifference < 0 ? '−' : ''}${money(Math.abs(previousDifference))}`, previousDifference > 0 ? 'spending is higher' : previousDifference < 0 ? 'spending is lower' : 'same spending', previousDifference > 0 ? 'negative' : 'positive']
    ]
    : [
      ['real-expenses', 'Unused budget', money(Math.max(0, targetBudget - realSpend)), realSpend > targetBudget ? `${money(realSpend - targetBudget)} over target` : 'at month end', realSpend > targetBudget ? 'negative' : 'positive'],
      ['schedule-overview', 'Daily average', money(realSpend / monthDays), `${monthDays}-day month`, 'purple'],
      ['insight-pattern', 'Final result', money(realSpend), `${usedPercent}% of target used`, realSpend > targetBudget ? 'negative' : 'positive'],
      ['timeline-travel', `Vs ${previousLabel}`, `${previousDifference > 0 ? '+' : previousDifference < 0 ? '−' : ''}${money(Math.abs(previousDifference))}`, previousDifference > 0 ? 'higher than prior month' : 'lower than prior month', previousDifference > 0 ? 'negative' : 'positive']
    ];
  target.innerHTML = `<div class="pace-runway-head"><div><div class="pace-status-line"><span>Real spend ${isCurrent ? 'so far' : 'in ' + monthNameLabel}</span><em class="pace-status ${status.key}">${status.label}</em></div><strong>${money(realSpend)}</strong><small>of ${money(targetBudget)} monthly target</small></div><div class="pace-runway-used"><strong>${usedPercent}% used</strong><span>${isCurrent ? `${elapsedPercent}% of month elapsed` : 'Full month'}</span></div></div><div class="pace-runway" role="img" aria-label="${money(realSpend)} spent of ${money(targetBudget)} target, ${usedPercent}% used"><span style="width:${Math.min(100, Math.max(0, usedPercent))}%"></span>${isCurrent ? `<i style="left:${elapsedPercent}%"></i>` : ''}</div><div class="pace-runway-labels"><span>${money(0)}</span><span>${isCurrent ? `Today · ${elapsedDays} ${monthNameLabel}` : `${monthNameLabel} complete`}</span><span>${money(targetBudget)}</span></div><div class="pace-decision-grid">${metrics.map(([icon, label, value, note, tone]) => `<article class="pace-decision-card ${tone}"><span>${richIcon(icon)}</span><div><small>${label}</small><strong>${value}</strong><p>${note}</p></div></article>`).join('')}</div><div class="pace-cumulative-heading"><div><h4>Cumulative spending</h4><p>Follow your daily path and upcoming commitments.</p></div><div class="pace-heading-actions"><span class="pace-cumulative-gap ${difference > 0 ? 'over' : 'under'}">${difference > 0 ? '↑' : '↓'} ${differenceLabel}</span><div class="pace-overlay-controls" aria-label="Chart comparison lines"><button type="button" data-pace-overlay="previous" aria-pressed="${paceChartOverlays.previous}">Last month</button><button type="button" data-pace-overlay="average" aria-pressed="${paceChartOverlays.average}">3-month avg</button></div></div></div><div class="pace-cumulative-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Cumulative real expenses ${money(realSpend)} versus a ${money(targetBudget)} budget for ${monthNameLabel} ${year}"><defs><linearGradient id="paceAreaGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9655ff" stop-opacity=".35"/><stop offset="1" stop-color="#9655ff" stop-opacity=".015"/></linearGradient></defs>${grid}<path class="pace-cumulative-area" d="${path(actual, elapsedDays)} L${x(elapsedDays).toFixed(1)} ${bottom} L${left} ${bottom}Z"/><path class="pace-cumulative-budget" d="${path(budget, monthDays)}"/>${paceChartOverlays.previous ? `<path class="pace-cumulative-previous" d="${path(previousSeries.cumulative, monthDays)}"/>` : ''}${paceChartOverlays.average ? `<path class="pace-cumulative-average" d="${path(averageSeries, monthDays)}"/>` : ''}<path class="pace-cumulative-actual" d="${path(actual, elapsedDays)}"/>${commitmentMarkers}${spikeMarkers}<circle class="pace-cumulative-end" cx="${x(elapsedDays).toFixed(1)}" cy="${y(realSpend).toFixed(1)}" r="5"/>${ticks}</svg></div><div class="pace-cumulative-footer"><div class="pace-cumulative-legend"><span><i class="actual"></i>Actual spend</span><span><i class="budget"></i>Budget pace</span>${paceChartOverlays.previous ? '<span><i class="previous"></i>Last month</span>' : ''}${paceChartOverlays.average ? '<span><i class="average"></i>3-month avg</span>' : ''}${commitments.length ? '<span><i class="commitment"></i>Upcoming</span>' : ''}</div><p>${isCurrent ? `Commitment-adjusted finish: <b>${money(projected)}</b>` : `Month ended at <b>${money(realSpend)}</b>`}</p></div><div class="pace-action-insight ${status.key}"><span>${richIcon(status.key === 'over' ? 'insight-alert' : 'insight-pattern')}</span><div><b>${isCurrent ? 'Your pace for the rest of the month' : `${monthNameLabel} summary`}</b><p>${insightText}</p></div>${isCurrent ? `<button type="button" data-pace-action="transactions">Review spend →</button>` : ''}</div>`;
  const chart = target.querySelector('.pace-cumulative-chart');
  const svg = chart.querySelector('svg');
  chart.insertAdjacentHTML('beforeend', `<div class="pace-hover-tooltip" hidden><strong class="pace-hover-date"></strong><span>Spent that day <b class="pace-hover-daily"></b></span><span>Actual to date <b class="pace-hover-spend"></b></span><span>Budget pace <b class="pace-hover-budget-value"></b></span>${paceChartOverlays.previous ? '<span>Last month <b class="pace-hover-previous"></b></span>' : ''}${paceChartOverlays.average ? '<span>3-month avg <b class="pace-hover-average"></b></span>' : ''}</div>`);
  const tooltip = chart.querySelector('.pace-hover-tooltip');
  const guide = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  guide.setAttribute('class', 'pace-hover-guide');
  guide.setAttribute('y1', top);
  guide.setAttribute('y2', bottom);
  svg.appendChild(guide);
  const marker = (className) => {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('class', className);
    circle.setAttribute('r', 6);
    svg.appendChild(circle);
    return circle;
  };
  const actualMarker = marker('pace-hover-marker pace-hover-actual');
  const budgetMarker = marker('pace-hover-marker pace-hover-budget');
  let activeDay = elapsedDays;
  const showDay = requestedDay => {
    const day = Math.max(1, Math.min(monthDays, requestedDay));
    activeDay = day;
    const px = x(day);
    const actualDay = Math.min(day, elapsedDays);
    guide.setAttribute('x1', px);
    guide.setAttribute('x2', px);
    actualMarker.setAttribute('cx', x(actualDay));
    actualMarker.setAttribute('cy', y(actual[actualDay]));
    budgetMarker.setAttribute('cx', px);
    budgetMarker.setAttribute('cy', y(budget[day]));
    guide.classList.add('is-visible');
    budgetMarker.classList.add('is-visible');
    actualMarker.classList.toggle('is-visible', day <= elapsedDays);
    tooltip.querySelector('.pace-hover-date').textContent = new Date(year, monthNumber - 1, day).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
    tooltip.querySelector('.pace-hover-daily').textContent = day <= elapsedDays ? money(currentSeries.totals[day - 1]) : 'Not reached';
    tooltip.querySelector('.pace-hover-spend').textContent = day <= elapsedDays ? money(actual[day]) : 'Not reached';
    tooltip.querySelector('.pace-hover-budget-value').textContent = money(budget[day]);
    if (paceChartOverlays.previous) tooltip.querySelector('.pace-hover-previous').textContent = money(previousSeries.cumulative[Math.min(day, previousSeries.cumulative.length - 1)] || 0);
    if (paceChartOverlays.average) tooltip.querySelector('.pace-hover-average').textContent = money(averageSeries[day] || 0);
    tooltip.hidden = false;
    const scale = svg.getBoundingClientRect().width / width;
    tooltip.style.left = `${Math.max(4, Math.min(chart.clientWidth - tooltip.offsetWidth - 4, px * scale - tooltip.offsetWidth / 2))}px`;
    const pointTop = Math.min(y(budget[day]), day <= elapsedDays ? y(actual[day]) : bottom) * svg.getBoundingClientRect().height / height;
    tooltip.style.top = `${pointTop >= tooltip.offsetHeight + 14 ? pointTop - tooltip.offsetHeight - 10 : pointTop + 12}px`;
  };
  const hideDay = () => { tooltip.hidden = true; [guide, actualMarker, budgetMarker].forEach(element => element.classList.remove('is-visible')); };
  svg.addEventListener('pointermove', event => {
    const bounds = svg.getBoundingClientRect();
    const svgX = (event.clientX - bounds.left) / bounds.width * width;
    if (svgX < left - 8 || svgX > width - right + 8) return hideDay();
    showDay(Math.round((svgX - left) / (width - left - right) * monthDays));
  });
  svg.addEventListener('pointerleave', hideDay);
  svg.setAttribute('tabindex', '0');
  svg.addEventListener('focus', () => showDay(activeDay));
  svg.addEventListener('blur', hideDay);
  svg.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showDay(activeDay + (event.key === 'ArrowRight' ? 1 : -1));
  });
}

function dashboardMonthTransactions(month = currentMonthKey()) {
  return data.transactions.filter(t => t.date?.startsWith(month));
}

function dashboardTransactions(view = dashboardView, source = data.transactions) {
  if (view === 'real') return source.filter(t => t.type === 'expense' && t.includeInReal !== false);
  return source;
}

function renderCategories(view = dashboardView, month = currentMonthKey()) {
  const monthTransactions = dashboardMonthTransactions(month);
  const transactions = view === 'real' ? dashboardTransactions('real', monthTransactions) : monthTransactions.filter(t => t.type === 'expense');
  const total = transactions.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const reasonTotals = transactions.reduce((totals, item) => {
    const key = transactionReasonLabels[item.expenseReason] ? item.expenseReason : 'unspecified';
    totals[key] = (totals[key] || 0) + Number(item.amount || 0);
    return totals;
  }, {});
  const reasonStyles = {
    essential:['#7950f6','lock'], planned:['#6099f5','tag'], holiday:['#28b6d9','calendar'],
    impulse:['#f56d98','shopping'], recurring:['#24c7a9','receipt'], emergency:['#ffad4d','bolt'],
    gift:['#a67bea','heart'], other:['#9ca8be','tag'], unspecified:['#aab4c8','tag']
  };
  const reasonRows = Object.entries(reasonTotals).filter(([, value]) => value > 0).map(([key, value]) => ({ key, name:transactionReasonLabels[key] || 'Not specified', value, color:reasonStyles[key][0], icon:reasonStyles[key][1] })).sort((a, b) => b.value - a.value);
  const byCategory = transactions.reduce((totals, item) => {
    const name = item.category || 'Uncategorized';
    totals[name] = (totals[name] || 0) + Number(item.amount || 0);
    return totals;
  }, {});
  const categoryEntries = Object.entries(byCategory).filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]);
  const primary = categoryEntries.slice(0, 6);
  const other = categoryEntries.slice(6).reduce((sum, [, value]) => sum + value, 0);
  const palette = ['#8054ef','#f45f9d','#ff9d2e','#19bca6','#ef4778','#5590ed','#8795c5'];
  const icons = {'Food & Dining':'fork','Transport':'car','Shopping':'shopping','Bills & Utilities':'bolt','Entertainment':'film','Health':'heart'};
  const categoryRows = (other ? [...primary, ['Others', other]] : primary).map(([name, value], index) => ({ name, value, color:palette[index % palette.length], icon:icons[name] || 'tag' }));
  const rows = dashboardBreakdownView === 'reasons' ? reasonRows : categoryRows;
  const max = rows[0]?.value || 1;
  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month:'long', year:'numeric' });
  $('#categoryPanelTitle').textContent = dashboardBreakdownView === 'reasons' ? 'Reasons for spending' : 'Expense breakdown';
  $('#categoryPanelSubtitle').textContent = dashboardBreakdownView === 'reasons' ? `Why you spent in ${monthLabel}; untagged expenses are shown separately.` : `Where your real expenses went in ${monthLabel}.`;
  $$('#dashboardBreakdownSwitch button').forEach(button => {
    const active = button.dataset.breakdownView === dashboardBreakdownView;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const topReason = reasonRows.find(row => row.key !== 'unspecified');
  const topReasonElement = $('#dashboardTopReason');
  topReasonElement.hidden = !topReason || dashboardBreakdownView === 'reasons';
  if (topReason) topReasonElement.innerHTML = `<span class="dashboard-top-reason-icon" style="--reason-color:${topReason.color}">${svgIcon(topReason.icon)}</span><span>Largest tagged reason <b>${esc(topReason.name)}</b></span><strong>${money(topReason.value)}</strong><em>${Math.round(topReason.value / total * 100)}%</em>`;
  if (!rows.length) {
    $('#categoryDonut').innerHTML = '<div class="home-category-donut empty"><div><strong>₹0</strong><small>No expenses</small></div></div>';
    $('#categoryList').innerHTML = '<p class="subtitle">Add an expense to see the breakdown.</p>';
    return;
  }
  let angle = 0;
  const segments = rows.map(row => {
    const start = angle;
    angle += row.value / total * 360;
    return `${row.color} ${start.toFixed(1)}deg ${angle.toFixed(1)}deg`;
  }).join(',');
  $('#categoryDonut').innerHTML = `<div class="home-category-donut" style="background:conic-gradient(${segments})"><div><strong>${money(total)}</strong><small>Real expenses</small></div></div>`;
  $('#categoryList').innerHTML = rows.map(row => `<div class="home-category-item" style="--category-color:${row.color}"><i class="home-category-dot"></i><span class="category-icon">${svgIcon(row.icon)}</span><div class="home-category-copy"><b>${esc(row.name)}</b><span><i style="width:${Math.max(10, row.value / max * 100)}%"></i></span></div><strong>${money(row.value)}</strong><em>${Math.round(row.value / total * 100)}%</em></div>`).join('');
}

function nextScheduleOccurrence(schedule, afterKey = today()) {
  if (schedule.archived === true || scheduleLoanIsClosed(schedule, afterKey)) return null;
  const after = dateFromKey(afterKey);
  const start = dateFromKey(schedule.startDate || afterKey);
  const end = schedule.endDate ? dateFromKey(schedule.endDate) : null;
  const valid = date => date > after && date >= start && (!end || date <= end);
  const frequency = schedule.frequency || 'Monthly';
  if (frequency === 'Daily') {
    const candidate = start > after ? start : addDays(after, 1);
    return valid(candidate) ? candidate : null;
  }
  if (frequency === 'Weekly') {
    if (start > after) return valid(start) ? start : null;
    const elapsedDays = Math.floor((after - start) / 86400000);
    const candidate = addDays(start, (Math.floor(elapsedDays / 7) + 1) * 7);
    return valid(candidate) ? candidate : null;
  }
  const interval = frequency === 'Quarterly' ? 3 : frequency === 'Yearly' ? 12 : 1;
  const dueDays = frequency === 'BiMonthly' ? dayList(schedule) : [Number(schedule.dueDay) || start.getDate()];
  const startMonthIndex = start.getFullYear() * 12 + start.getMonth();
  const afterMonthIndex = after.getFullYear() * 12 + after.getMonth();
  for (let monthIndex = Math.max(startMonthIndex, afterMonthIndex); monthIndex <= afterMonthIndex + Math.max(24, interval); monthIndex += 1) {
    if ((monthIndex - startMonthIndex) % interval) continue;
    const year = Math.floor(monthIndex / 12);
    const month = monthIndex % 12;
    const lastDay = new Date(year, month + 1, 0).getDate();
    for (const dueDay of dueDays) {
      const candidate = new Date(year, month, Math.min(Number(dueDay) || 1, lastDay));
      if (valid(candidate)) return candidate;
    }
  }
  return null;
}
function upcomingScheduleLabel(schedule, date) {
  const includeYear = date.getFullYear() !== new Date().getFullYear();
  const dateLabel = date.toLocaleDateString('en-IN', { day:'numeric', month:'short', ...(includeYear ? { year:'numeric' } : {}) });
  return `${schedule.frequency || 'Monthly'} · next ${dateLabel}`;
}
function renderUpcoming() {
  const color = { loan:'amber-bg', investment:'teal-bg', expense:'purple-bg' };
  const rich = { expense:'real-expenses', loan:'loans', investment:'investments' };
  const upcoming = data.schedules.map(schedule => ({ schedule, date:nextScheduleOccurrence(schedule) })).filter(item => item.date).sort((a, b) => a.date - b.date).slice(0, 4);
  $('#upcomingList').innerHTML = upcoming.length ? upcoming.map(({ schedule, date }) => `<div class="upcoming-item"><span class="upcoming-icon ${color[schedule.type]}">${richIcon(rich[schedule.type] || 'schedule')}</span><div class="upcoming-text"><b>${schedule.subcategory}</b><small>${upcomingScheduleLabel(schedule, date)}</small></div><div class="upcoming-right"><b>${money(schedule.amount)}</b><span class="tag">${schedule.autoAdd ? 'Auto-add' : 'Manual'}</span></div></div>`).join('') : '<p class="subtitle">No future scheduled payments.</p>';
}

function ordinal(n) { const s = ['th','st','nd','rd']; const v = n % 100; return s[(v - 20) % 10] || s[v] || s[0]; }
function remainingMonths(endDate) { if (!endDate) return 0; const end = new Date(`${endDate}T00:00:00`); const now = new Date(); let months = (end.getFullYear() - now.getFullYear()) * 12 + end.getMonth() - now.getMonth(); if (end.getDate() >= now.getDate()) months += 1; return Math.max(0, months); }
function loanProjection(schedule) { const principal = Number(schedule.remainingPrincipal); const annualRate = Number(schedule.annualRate); const months = remainingMonths(schedule.endDate); if (!principal || !months || !Number.isFinite(annualRate)) return null; const rate = annualRate / 1200; let balance = principal; const payment = Number(schedule.amount) || (rate ? principal * rate * Math.pow(1 + rate, months) / (Math.pow(1 + rate, months) - 1) : principal / months); let interest = 0; let principalPaid = 0; for (let i = 0; i < months && balance > 0; i += 1) { const monthInterest = rate ? balance * rate : 0; const monthPrincipal = Math.min(balance, Math.max(0, payment - monthInterest)); interest += monthInterest; principalPaid += monthPrincipal; balance -= monthPrincipal; if (monthPrincipal === 0) break; } return { months, payment, principalPaid, interest, balance }; }
function dateFromKey(value) { const date = new Date(`${value || today()}T00:00:00`); return Number.isNaN(date.getTime()) ? new Date(`${today()}T00:00:00`) : date; }
function daysBetween(start, end) { return Math.max(0, Math.round((end - start) / 86400000)); }
function monthsBetweenDates(start, end) { return Math.max(0, Math.round(daysBetween(start, end) / 30.4375)); }
function contributionGrowth(value, fromDate, toDate, annualRate) { const years = daysBetween(fromDate, toDate) / 365; return value * Math.pow(1 + annualRate / 100, years); }
function projectionEndFromSchedule(schedule, valuationDate) {
  if (schedule.projectionEndDate) return dateFromKey(schedule.projectionEndDate);
  const months = Number(schedule.projectionMonths) || 0;
  return months ? addMonthsToDate(valuationDate, months) : null;
}
function projectedContributionDates(schedule, valuationDate, projectionEndDate) {
  const amount = Number(schedule.amount) || 0;
  if (schedule.archived === true || !amount || projectionEndDate <= valuationDate) return [];
  const dates = [];
  const push = date => {
    if (date > valuationDate && date <= projectionEndDate && (!schedule.endDate || dateKey(date) <= schedule.endDate)) dates.push(new Date(date));
  };
  const start = dateFromKey(schedule.startDate || today());
  const frequency = schedule.frequency || 'Monthly';
  if (frequency === 'Daily') {
    for (let cursor = addDays(new Date(Math.max(start, valuationDate)), 1); cursor <= projectionEndDate && dates.length < 5000; cursor = addDays(cursor, 1)) push(cursor);
  }
  else if (frequency === 'Weekly') {
    for (let cursor = new Date(start); cursor <= projectionEndDate && dates.length < 1000; cursor = addDays(cursor, 7)) push(cursor);
  }
  else if (frequency === 'Quarterly' || frequency === 'Yearly' || frequency === 'Monthly') {
    const step = frequency === 'Quarterly' ? 3 : frequency === 'Yearly' ? 12 : 1;
    const dueDay = Number(schedule.dueDay) || start.getDate();
    for (let offset = 0; dates.length < 1000; offset += step) {
      const monthBase = new Date(start.getFullYear(), start.getMonth() + offset, 1);
      if (monthBase > projectionEndDate) break;
      const lastDay = new Date(monthBase.getFullYear(), monthBase.getMonth() + 1, 0).getDate();
      push(new Date(monthBase.getFullYear(), monthBase.getMonth(), Math.min(dueDay, lastDay)));
    }
  }
  else if (frequency === 'BiMonthly') {
    const days = dayList(schedule).length ? dayList(schedule) : [start.getDate(), 15];
    let cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    while (cursor <= projectionEndDate && dates.length < 1000) {
      days.forEach(day => push(new Date(cursor.getFullYear(), cursor.getMonth(), Math.min(day, new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate()))));
      cursor = addMonthsToDate(cursor, 1);
    }
  }
  return dates.sort((a, b) => a - b);
}
function investmentProjection(schedule) {
  const invested = Number(schedule.amountInvestedToDate) || 0;
  const hasCurrentValue = schedule.currentValue !== undefined && schedule.currentValue !== null && schedule.currentValue !== '';
  const currentValue = hasCurrentValue ? Math.max(0, Number(schedule.currentValue) || 0) : invested;
  const withdrawn = Number(schedule.amountWithdrawn) || 0;
  const netValue = Math.max(0, currentValue - withdrawn);
  const valuationDate = dateFromKey(schedule.investmentValuationDate || schedule.startDate || today());
  const projectionEndDate = projectionEndFromSchedule(schedule, valuationDate);
  const rate = Number(schedule.expectedAnnualRate);
  const gain = netValue - invested;
  if (!projectionEndDate || projectionEndDate <= valuationDate || !Number.isFinite(rate)) return { invested, currentValue, withdrawn, netValue, gain, valuationDate:dateKey(valuationDate), projected:false };
  const contributionDates = projectedContributionDates(schedule, valuationDate, projectionEndDate);
  const futureContributions = contributionDates.length * (Number(schedule.amount) || 0);
  const futureContributionValue = contributionDates.reduce((sum, date) => sum + contributionGrowth(Number(schedule.amount) || 0, date, projectionEndDate, rate), 0);
  const currentValueFuture = contributionGrowth(netValue, valuationDate, projectionEndDate, rate);
  const months = monthsBetweenDates(valuationDate, projectionEndDate);
  return { invested, currentValue, withdrawn, netValue, gain, projected:true, months, valuationDate:dateKey(valuationDate), projectionEndDate:dateKey(projectionEndDate), contributionCount:contributionDates.length, futureValue:currentValueFuture + futureContributionValue, futureContributions, futureContributionValue };
}
function investmentValuationHistory(schedule = {}) {
  const normalize = (point, index) => {
    const invested = Math.max(0, Number(point.invested ?? point.amountInvestedToDate) || 0);
    const hasCurrentValue = point.currentValue !== undefined && point.currentValue !== null && point.currentValue !== '';
    const currentValue = hasCurrentValue ? Math.max(0, Number(point.currentValue) || 0) : invested;
    const withdrawn = Math.max(0, Number(point.withdrawn ?? point.amountWithdrawn) || 0);
    const requestedDate = String(point.valuationDate || point.investmentValuationDate || '').trim();
    const valuationDate = /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) ? requestedDate : schedule.investmentValuationDate || schedule.startDate || today();
    return { id:point.id || `valuation-${index}`, valuationDate, invested, currentValue, withdrawn, recordedAt:point.recordedAt || '' };
  };
  const history = (Array.isArray(schedule.valuationHistory) ? schedule.valuationHistory : []).map(normalize);
  if (!history.length) history.push(normalize(schedule, 0));
  return history.sort((a, b) => a.valuationDate.localeCompare(b.valuationDate) || String(a.recordedAt).localeCompare(String(b.recordedAt)) || a.id.localeCompare(b.id));
}
function investmentGrowthDateLabel(value, withYear = true) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return value || '—';
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day:'numeric', month:'short', ...(withYear ? { year:'numeric' } : {}) });
}
function investmentGrowthRecordedLabel(point) {
  const recordedAt = point.recordedAt ? new Date(point.recordedAt) : null;
  if (!recordedAt || Number.isNaN(recordedAt.getTime())) return investmentGrowthDateLabel(point.valuationDate);
  return recordedAt.toLocaleString('en-IN', { day:'numeric', month:'short', year:'numeric', hour:'numeric', minute:'2-digit' });
}
function investmentGrowthNiceMaximum(value) {
  if (!Number.isFinite(value) || value <= 0) return 10000;
  const padded = value * 1.08;
  const magnitude = 10 ** Math.floor(Math.log10(padded));
  const normalized = padded / magnitude;
  const multiplier = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return multiplier * magnitude;
}
function renderInvestmentGrowthChart(history) {
  const width = 900;
  const height = 320;
  const padding = { left:72, right:24, top:26, bottom:52 };
  const plotWidth = width - padding.left - padding.right;
  const plotBottom = height - padding.bottom;
  const plotHeight = plotBottom - padding.top;
  const maxValue = investmentGrowthNiceMaximum(Math.max(0, ...history.flatMap(point => [point.invested, point.currentValue, point.withdrawn])));
  const x = index => history.length === 1 ? padding.left + plotWidth / 2 : padding.left + index / (history.length - 1) * plotWidth;
  const y = value => plotBottom - Math.max(0, value) / maxValue * plotHeight;
  const ticks = [4, 3, 2, 1, 0].map(step => maxValue * step / 4);
  const grid = ticks.map(value => `<g><line class="investment-growth-grid" x1="${padding.left}" x2="${width - padding.right}" y1="${y(value).toFixed(1)}" y2="${y(value).toFixed(1)}"></line><text class="investment-growth-axis" x="${padding.left - 10}" y="${(y(value) + 4).toFixed(1)}" text-anchor="end">${value ? compactMoney(value) : '₹0'}</text></g>`).join('');
  const labelStep = Math.max(1, Math.ceil(history.length / 7));
  const labels = history.map((point, index) => (index === 0 || index === history.length - 1 || index % labelStep === 0) ? `<text class="investment-growth-date" x="${x(index).toFixed(1)}" y="${height - 18}" text-anchor="middle">${esc(investmentGrowthDateLabel(point.valuationDate, false))}</text>` : '').join('');
  const series = [
    { key:'invested', className:'invested', label:'Invested' },
    { key:'currentValue', className:'value', label:'Current value' },
    { key:'withdrawn', className:'withdrawn', label:'Withdrawn' }
  ];
  const lines = series.map(item => {
    const points = history.map((point, index) => `${x(index).toFixed(1)},${y(point[item.key]).toFixed(1)}`).join(' ');
    const line = history.length > 1 ? `<polyline class="investment-growth-line ${item.className}" points="${points}"></polyline>` : '';
    const dots = history.map((point, index) => `<circle class="investment-growth-point ${item.className}" cx="${x(index).toFixed(1)}" cy="${y(point[item.key]).toFixed(1)}" r="5"><title>${esc(`${investmentGrowthDateLabel(point.valuationDate)} · ${item.label}: ${money(point[item.key])}`)}</title></circle>`).join('');
    return `${line}${dots}`;
  }).join('');
  return `<svg class="investment-growth-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Investment value history showing invested amount, current value, and withdrawals">${grid}${lines}${labels}</svg>`;
}
function openInvestmentGrowthModal(schedule, trigger = null) {
  const history = investmentValuationHistory(schedule);
  const first = history[0];
  const latest = history[history.length - 1];
  const valueChange = latest.currentValue - first.currentValue;
  const latestNet = Math.max(0, latest.currentValue - latest.withdrawn);
  investmentGrowthModalTrigger = trigger;
  $('#investmentGrowthModalTitle').textContent = `${schedule.subcategory || 'Investment'} growth`;
  $('#investmentGrowthModalDescription').textContent = `${history.length} valuation ${history.length === 1 ? 'checkpoint' : 'checkpoints'} · latest ${investmentGrowthDateLabel(latest.valuationDate)}`;
  $('#investmentGrowthSummary').innerHTML = `<article><span>Invested</span><strong>${money(latest.invested)}</strong></article><article><span>Current value</span><strong>${money(latest.currentValue)}</strong></article><article><span>Withdrawn</span><strong>${money(latest.withdrawn)}</strong></article><article class="${valueChange >= 0 ? 'positive' : 'negative'}"><span>Value change</span><strong>${valueChange >= 0 ? '+' : '−'}${money(Math.abs(valueChange))}</strong><small>Net value ${money(latestNet)}</small></article>`;
  $('#investmentGrowthChart').innerHTML = renderInvestmentGrowthChart(history);
  $('#investmentGrowthHistory').innerHTML = `<table><thead><tr><th>Valuation date</th><th>Invested</th><th>Current value</th><th>Withdrawn</th><th>Net value</th><th>Saved</th></tr></thead><tbody>${history.slice().reverse().map(point => `<tr><td><b>${investmentGrowthDateLabel(point.valuationDate)}</b></td><td>${money(point.invested)}</td><td>${money(point.currentValue)}</td><td>${money(point.withdrawn)}</td><td>${money(Math.max(0, point.currentValue - point.withdrawn))}</td><td>${esc(investmentGrowthRecordedLabel(point))}</td></tr>`).join('')}</tbody></table>${history.length === 1 ? '<p class="investment-growth-hint">Update this investment again to build its growth trend. The current position is your starting checkpoint.</p>' : ''}`;
  $('#investmentGrowthModalBackdrop').hidden = false;
  $('#closeInvestmentGrowthModal').focus();
}
function closeInvestmentGrowthModal() {
  $('#investmentGrowthModalBackdrop').hidden = true;
  investmentGrowthModalTrigger?.focus?.();
  investmentGrowthModalTrigger = null;
}
function scheduleSummary(schedule) { if (schedule.type === 'expense') return ''; if (schedule.type === 'loan') { const projection = loanProjection(schedule); return projection ? `<div class="schedule-summary"><b>Estimated remaining · ${schedule.interestType === 'floating' ? 'Floating' : 'Fixed'}</b><br>${money(projection.principalPaid)} principal + <strong>${money(projection.interest)}</strong> interest<br><small>${projection.months} months · approx. EMI ${money(projection.payment)}${schedule.interestType === 'floating' ? ' · uses current rate' : ''}</small></div>` : ''; } const projection = investmentProjection(schedule); if (!projection) return ''; if (!projection.projected) return `<div class="schedule-summary"><b>Current position</b><br>Invested ${money(projection.invested)} · Gross ${money(projection.currentValue)} · Withdrawn ${money(projection.withdrawn)}<br>Net value <strong>${money(projection.netValue)}</strong><br><small class="${projection.gain >= 0 ? 'positive' : 'negative'}">${projection.gain >= 0 ? 'Gain' : 'Loss'} ${money(Math.abs(projection.gain))} · valuation ${projection.valuationDate}</small></div>`; return `<div class="schedule-summary"><b>Net current value ${money(projection.netValue)}</b><br>Projected value <strong>${money(projection.futureValue)}</strong><br><small>${projection.valuationDate} to ${projection.projectionEndDate} · ${projection.contributionCount} contributions ${money(projection.futureContributions)} · expected return ${schedule.expectedAnnualRate}%</small></div>`; }

function activeCreditCards() { return (data.creditCards || []).filter(card => card.active !== false).sort((a, b) => (a.name || '').localeCompare(b.name || '')); }
function cleanPaymentMode(mode) { return ['cash', 'bank', 'upi', 'credit_card', 'mixed'].includes(mode) ? mode : 'upi'; }
function cleanExpenseReason(reason) { return ['essential','planned','holiday','impulse','recurring','emergency','gift','other'].includes(reason) ? reason : ''; }
function updateCreditCardSourceOptions(selectedId = '') {
  const select = $('#creditCardSourceInput');
  if (!select) return;
  const cards = activeCreditCards();
  select.innerHTML = cards.length ? cards.map(card => `<option value="${esc(card.id)}" ${card.id === selectedId ? 'selected' : ''}>${esc(card.name)}${card.issuer ? ` · ${esc(card.issuer)}` : ''}</option>`).join('') : '<option value="">No active cards added</option>';
}
function updatePaymentSourceVisibility() {
  const section = $('#paymentSourceSection');
  const cardRow = $('#creditCardSourceRow');
  if (!section || !cardRow) return;
  const showPaymentSource = activeType === 'expense';
  section.hidden = !showPaymentSource;
  cardRow.hidden = !showPaymentSource || $('[name="paymentMode"]')?.value !== 'credit_card';
  $('#expenseReasonRow').hidden = !showPaymentSource;
}
function openModal(type = 'expense', transaction = null) { editingTransactionId = transaction?.id || null; editingScheduleId = null; activeType = type; $('#modalBackdrop').hidden = false; $('#transactionForm').reset(); $('input[name="date"]').value = today(); updateCreditCardSourceOptions(transaction?.creditCardId || ''); setType(type); updateCategoryOptions(); $('#modalTitle').textContent = editingTransactionId ? 'Edit transaction' : 'Add transaction'; $('#transactionForm button[type="submit"]').textContent = editingTransactionId ? 'Save changes' : 'Save transaction'; updateDetailSections(); if (transaction) { $('input[name="amount"]').value=transaction.amount; $('input[name="subcategory"]').value=transaction.subcategory || ''; $('input[name="date"]').value=transaction.date; $('input[name="note"]').value=transaction.note || ''; $('input[name="includeInReal"]').checked=transaction.includeInReal !== false; setField('paymentMode', cleanPaymentMode(transaction.paymentMode)); setField('expenseReason', cleanExpenseReason(transaction.expenseReason)); updateCreditCardSourceOptions(transaction.creditCardId || ''); setField('creditCardId', transaction.creditCardId || ''); $('#categoryInput').value=transaction.category; updatePaymentSourceVisibility(); } initializeDatePickers($('#transactionForm')); }
function setField(name, value) { const field = $(`[name="${name}"]`); if (field) field.value = value ?? ''; }
function openScheduleModal(schedule) { const now = new Date(); const dueDate = schedule.startDate || `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(schedule.dueDay).padStart(2,'0')}`; const days = dayList(schedule); openModal(schedule.type); editingScheduleId = schedule.id; $('#modalTitle').textContent='Edit schedule'; $('#transactionForm button[type="submit"]').textContent='Save schedule'; setField('amount', schedule.amount); setField('subcategory', schedule.subcategory); setField('date', dueDate); setField('frequency', schedule.frequency || 'Monthly'); setField('biMonthlyDayOne', days[0] || schedule.dueDay); setField('biMonthlyDayTwo', days[1] || ''); setField('endDate', schedule.endDate); setField('originalAmount', schedule.originalAmount); setField('remainingPrincipal', schedule.remainingPrincipal); setField('annualRate', schedule.annualRate); setField('interestType', schedule.interestType || 'fixed'); setField('amountInvestedToDate', schedule.amountInvestedToDate); setField('currentValue', schedule.currentValue); setField('investmentValuationDate', schedule.investmentValuationDate || schedule.startDate || today()); setField('amountWithdrawn', schedule.amountWithdrawn); setField('expectedAnnualRate', schedule.expectedAnnualRate); setField('projectionEndDate', schedule.projectionEndDate || (schedule.projectionMonths ? dateKey(addMonthsToDate(dateFromKey(schedule.investmentValuationDate || schedule.startDate || today()), Number(schedule.projectionMonths))) : '')); setField('paymentMode', cleanPaymentMode(schedule.paymentMode)); setField('expenseReason', cleanExpenseReason(schedule.expenseReason)); updateCreditCardSourceOptions(schedule.creditCardId || ''); setField('creditCardId', schedule.creditCardId || ''); const recurring = $('[name="recurring"]'); if (recurring) recurring.checked = schedule.autoAdd !== false; if ($('#categoryInput')) $('#categoryInput').value=schedule.category; updateDetailSections(); initializeDatePickers($('#transactionForm')); }
function closeModal() { $('#modalBackdrop').hidden = true; }
function expenseReasonDateLabel(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return value || '';
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
}
function openExpenseReasonModal(reason, label, from, to, trigger = null) {
  const rows = (data.transactions || []).filter(item => item.type === 'expense' && item.includeInReal !== false && item.expenseReason === reason && item.date >= from && item.date <= to)
    .sort((a, b) => b.date.localeCompare(a.date) || Number(b.amount || 0) - Number(a.amount || 0));
  const total = sumAmount(rows);
  const paymentLabels = { upi:'UPI', cash:'Cash', bank:'Bank', credit_card:'Credit card', mixed:'Mixed' };
  expenseReasonModalTrigger = trigger;
  $('#expenseReasonModalTitle').textContent = `${label} expenses`;
  $('#expenseReasonModalDescription').textContent = `${expenseReasonDateLabel(from)} – ${expenseReasonDateLabel(to)}`;
  $('#expenseReasonModalSummary').innerHTML = `<div><span>Total spent</span><strong>${money(total)}</strong></div><div><span>Transactions</span><strong>${rows.length}</strong></div><div><span>Average</span><strong>${rows.length ? money(total / rows.length) : '—'}</strong></div>`;
  $('#expenseReasonModalList').innerHTML = rows.length ? rows.map(item => `<article class="expense-reason-modal-item"><span class="expense-reason-modal-icon">${richIcon('real-expenses')}</span><div><b>${esc(item.subcategory || item.category || 'Expense')}</b><small>${esc(item.category || 'Other')} · ${expenseReasonDateLabel(item.date)} · ${paymentLabels[item.paymentMode] || 'Payment source not set'}</small>${item.note ? `<p>${esc(item.note)}</p>` : ''}</div><strong>${money(item.amount)}</strong></article>`).join('') : '<p class="empty-state">No matching expenses were found for this period.</p>';
  $('#expenseReasonModalBackdrop').hidden = false;
  $('#closeExpenseReasonModal').focus();
}
function closeExpenseReasonModal() {
  $('#expenseReasonModalBackdrop').hidden = true;
  expenseReasonModalTrigger?.focus?.();
  expenseReasonModalTrigger = null;
}
function maybeOpenMobileStartupTransactionModal() {
  if (mobileStartupTransactionModalOpened || !isMobileViewport() || activeWorkspace !== 'expense') return;
  if (!$('#authGate').hidden || !$('#modalBackdrop').hidden) return;
  mobileStartupTransactionModalOpened = true;
  setTimeout(() => { if ($('#authGate').hidden && $('#modalBackdrop').hidden) openModal('expense'); }, 350);
}
function setType(type) { activeType = type; $$('.type-tabs button').forEach(button => button.classList.toggle('active', button.dataset.type === type)); $('input[name="includeInReal"]').checked = type === 'expense'; if (type !== 'expense' && !editingScheduleId) $('input[name="recurring"]').checked = false; updateDetailSections(); }
function updateDetailSections() { const showDetails = editingScheduleId || $('input[name="recurring"]').checked; const isBiMonthly = $('[name="frequency"]')?.value === 'BiMonthly'; $('#scheduleFrequencyRow').hidden = editingTransactionId || !showDetails; $('#biMonthlyDetails').hidden = editingTransactionId || !showDetails || !isBiMonthly; if (showDetails && isBiMonthly) { if (!$('[name="biMonthlyDayOne"]').value) $('[name="biMonthlyDayOne"]').value = Number($('[name="date"]').value.slice(-2)) || 1; if (!$('[name="biMonthlyDayTwo"]').value) $('[name="biMonthlyDayTwo"]').value = 15; } $('#scheduleEndDateRow').hidden = editingTransactionId || !showDetails; $('#loanDetails').hidden = !(showDetails && activeType === 'loan'); $('#investmentDetails').hidden = !(showDetails && activeType === 'investment'); updatePaymentSourceVisibility(); }
function updateCategoryOptions() { const categories = data.categories.filter(category => category.active !== false && category.kind === activeType).map(category => category.name).sort((a, b) => a.localeCompare(b)); $('#categoryInput').innerHTML = (categories.length ? categories : [activeType === 'loan' ? 'Loans' : activeType === 'investment' ? 'Investments' : 'Other']).map(c => `<option>${c}</option>`).join(''); }

async function addTransaction(event) {
  event.preventDefault(); const form = new FormData(event.target); const amount = Number(form.get('amount')); if (!amount) return;
  const paymentMode = activeType === 'expense' ? cleanPaymentMode(form.get('paymentMode')) : 'cash';
  const creditCardId = paymentMode === 'credit_card' ? form.get('creditCardId') || '' : '';
  const creditCard = creditCardId ? (data.creditCards || []).find(card => card.id === creditCardId) : null;
  const expenseReason = cleanExpenseReason(form.get('expenseReason'));
  const item = { id: editingTransactionId || clientTransactionId(), type: activeType, amount, category: form.get('category'), subcategory: form.get('subcategory') || form.get('category'), date: form.get('date'), note: form.get('note'), includeInReal: form.get('includeInReal') === 'on', ...(activeType === 'expense' ? { paymentMode, creditCardId, creditCardName:creditCard?.name || '', expenseReason } : {}) };
  const frequency = form.get('frequency') || 'Monthly';
  const dueDays = frequency === 'BiMonthly' ? [Number(form.get('biMonthlyDayOne')), Number(form.get('biMonthlyDayTwo'))].filter(day => day >= 1 && day <= 31).sort((a,b) => a - b) : [Number(item.date.slice(-2))];
  if (frequency === 'BiMonthly' && dueDays.length < 2) { toast('Select two bi-monthly dates'); return; }
  const investmentFields = { amountInvestedToDate:form.get('amountInvestedToDate') || null, currentValue:form.get('currentValue') || null, investmentValuationDate:form.get('investmentValuationDate') || null, amountWithdrawn:form.get('amountWithdrawn') || null, expectedAnnualRate:form.get('expectedAnnualRate') || null, projectionEndDate:form.get('projectionEndDate') || null };
  const scheduleFields = { amount, category:item.category, subcategory:item.subcategory, startDate:item.date, dueDay:dueDays[0], dueDays, frequency, autoAdd:form.get('recurring') === 'on', endDate:form.get('endDate') || null, originalAmount:form.get('originalAmount') || null, remainingPrincipal:form.get('remainingPrincipal') || null, annualRate:form.get('annualRate') || null, interestType:form.get('interestType') || 'fixed', ...(activeType === 'expense' ? { paymentMode, creditCardId, creditCardName:creditCard?.name || '', expenseReason } : {}), ...investmentFields };
  const recurring = form.get('recurring') === 'on';
  const transactionPayload = { transaction:item, recurring, frequency, dueDays, endDate:form.get('endDate') || null, originalAmount:form.get('originalAmount') || null, remainingPrincipal:form.get('remainingPrincipal') || null, annualRate:form.get('annualRate') || null, interestType:form.get('interestType') || 'fixed', ...investmentFields };
  try {
    const response = editingScheduleId ? await fetch(`/api/schedules/${editingScheduleId}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(scheduleFields) }) : editingTransactionId ? await fetch(`/api/transactions/${editingTransactionId}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(item) }) : await fetch('/api/transactions', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(transactionPayload) });
    if (!response.ok) throw new Error('Save failed');
    await loadData(); closeModal(); if (activePage === 'dashboard') renderDashboard(); else navigate(activePage, false); toast(editingScheduleId ? 'Schedule updated' : editingTransactionId ? 'Transaction updated' : 'Transaction saved'); editingTransactionId = null; editingScheduleId = null;
  } catch (error) {
    if (editingScheduleId || editingTransactionId || recurring) { toast('Could not save data. Offline queue supports new one-time transactions only.'); return; }
    await queueOfflineTransaction(transactionPayload);
    closeModal();
    if (activePage === 'dashboard') renderDashboard(); else navigate(activePage, false);
    toast('Saved offline. It will sync when connection returns.');
    editingTransactionId = null; editingScheduleId = null;
  }
}

function toast(message) { const el = $('#toast'); el.textContent = message; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2400); }
const pageTitles = { transactions:'Your transactions', creditCard:'Credit cards', calendar:'Spend calendar', schedule:'Plan your payments', outflow:'Outflow report', investments:'Investments', insights:'Spend insights', profile:'Profile', admin:'User management', settings:'Keep your data yours', guide:'App guide', habits:'Habit tracker', habitManage:'Manage habits', habitCheckins:'Habit check-ins', timeline:'Personal timeline' };

function navigate(page, updateUrl = true) {
  if (page === 'habitInsights') page = 'habits';
  if (page === 'admin' && !currentUser?.isAdmin) {
    page = 'profile';
    if (updateUrl) toast('Administrator access is required');
    else if (window.location.pathname === '/admin') window.history.replaceState({ page:'profile' }, '', '/profile');
  }
  transactionOpenMultiFilter = '';
  activePage = page; activeWorkspace = page === 'timeline' ? 'timeline' : ['habits','habitManage','habitCheckins'].includes(page) ? 'habits' : 'expense'; if (updateUrl) window.ExpensoRouter.push(page); document.body.classList.toggle('dashboard-mode', page === 'dashboard'); document.body.classList.toggle('dashboard-history-view', page === 'dashboard' && dashboardMonthView === 'previous'); document.body.classList.toggle('habits-mode', activeWorkspace === 'habits'); document.body.classList.toggle('timeline-mode', activeWorkspace === 'timeline'); $$('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.page === page)); $$('[data-workspace]').forEach(item => item.classList.toggle('active', item.dataset.workspace === activeWorkspace));
  const dashboardSections = $$('.hero-row,.summary-grid,.dashboard-forecast-section,.view-switch-row,.content-grid,.bottom-grid'); const subPage = $('#subPageView');
  if (page === 'habits') { dashboardSections.forEach(section => section.hidden = true); subPage.hidden = false; subPage.innerHTML = renderHabitsPage(); initializeDatePickers(subPage); return; }
  if (page === 'habitManage') { dashboardSections.forEach(section => section.hidden = true); subPage.hidden = false; subPage.innerHTML = renderHabitManagePage(); initializeDatePickers(subPage); return; }
  if (page === 'habitCheckins') { dashboardSections.forEach(section => section.hidden = true); subPage.hidden = false; subPage.innerHTML = renderHabitCheckinsPage(); initializeDatePickers(subPage); return; }
  if (page === 'timeline') { dashboardSections.forEach(section => section.hidden = true); subPage.hidden = false; subPage.innerHTML = renderTimelinePage(); $('#pageTitle').textContent = pageTitles.timeline; return; }
  if (page === 'dashboard') { dashboardSections.forEach(section => section.hidden = false); subPage.hidden = true; $('#pageTitle').innerHTML = dashboardGreeting(); renderDashboard(); return; }
  dashboardSections.forEach(section => section.hidden = true); subPage.hidden = false; subPage.innerHTML = renderSubPage(page); $('#pageTitle').textContent = pageTitles[page] || pageTitles.settings; initializeDatePickers(subPage); if (page === 'admin') loadAdminDirectory();
}

function renderSubPage(page) {
  if (page === 'transactions') return renderTransactionsPage();
  if (page === 'creditCard') return renderCreditCardPage();
  if (page === 'calendar') return renderCalendarPage();
  if (page === 'schedule') return renderSchedulePage();
  if (page === 'outflow') return renderOutflowReport();
  if (page === 'investments') return renderInvestmentsPage();
  if (page === 'insights') return renderInsightsPage();
  if (page === 'timeline') return renderTimelinePage();
  if (page === 'profile') return renderProfilePage();
  if (page === 'admin') return renderAdminPage();
  if (page === 'guide') return renderGuidePage();
  return renderSettingsPage();
}

function reportDates() { const dates = data.transactions.map(t => t.date).sort(); const now = new Date(); return { from:dates[0] || `${now.getFullYear()}-01-01`, to:dates[dates.length - 1] || today() }; }
function monthRange(offset = 0) { const now = new Date(); const start = new Date(now.getFullYear(), now.getMonth() + offset, 1); const end = offset === 0 ? now : new Date(now.getFullYear(), now.getMonth() + offset + 1, 0); return { from:dateKey(start), to:dateKey(end) }; }
function monthKeyRange(fromMonth, toMonth) {
  const from = fromMonth || currentMonthKey();
  const to = toMonth || from;
  const [startMonth, endMonth] = from <= to ? [from, to] : [to, from];
  const end = new Date(`${endMonth}-01T00:00:00`);
  return { from:`${startMonth}-01`, to:dateKey(new Date(end.getFullYear(), end.getMonth() + 1, 0)), label:startMonth === endMonth ? startMonth : `${startMonth} to ${endMonth}`, startMonth, endMonth };
}
function yearKeyRange(fromYear, toYear) {
  const from = Number(fromYear || currentYear());
  const to = Number(toYear || from);
  const startYear = Math.min(from, to);
  const endYear = Math.max(from, to);
  return { from:`${startYear}-01-01`, to:`${endYear}-12-31`, label:startYear === endYear ? String(startYear) : `${startYear} to ${endYear}`, startYear, endYear };
}
function monthSpanCount(startMonth, endMonth) {
  const start = new Date(`${startMonth}-01T00:00:00`);
  const end = new Date(`${endMonth}-01T00:00:00`);
  return (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1;
}
function insightRange(filter = insightFilter) {
  if (filter.mode === 'monthRange') return monthKeyRange(filter.fromMonth, filter.toMonth);
  if (filter.mode === 'yearRange') return yearKeyRange(filter.fromYear, filter.toYear);
  const range = monthKeyRange(currentMonthKey(), currentMonthKey());
  return { ...range, label:'This month' };
}
function previousInsightRange(filter = insightFilter, range = insightRange(filter)) {
  if (filter.mode === 'yearRange') {
    const span = range.endYear - range.startYear + 1;
    return yearKeyRange(range.startYear - span, range.startYear - 1);
  }
  const span = monthSpanCount(range.startMonth, range.endMonth);
  const previousEnd = addMonthsToDate(new Date(`${range.startMonth}-01T00:00:00`), -1);
  const previousStart = addMonthsToDate(previousEnd, -(span - 1));
  return monthKeyRange(monthInputKey(previousStart), monthInputKey(previousEnd));
}
function sumAmount(items) { return items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0); }
function categoryTotals(items) { return items.reduce((acc, item) => { const key = item.category || 'Other'; acc[key] = (acc[key] || 0) + (Number(item.amount) || 0); return acc; }, {}); }
function subcategoryTotals(items) { return items.reduce((acc, item) => { const key = item.subcategory || item.category || 'Other'; acc[key] = (acc[key] || 0) + (Number(item.amount) || 0); return acc; }, {}); }
function percent(value, total) { return total ? Math.round(value / total * 100) : 0; }
function weekOfMonth(dateString) { const date = new Date(`${dateString}T00:00:00`); return Math.min(5, Math.ceil(date.getDate() / 7)); }
function insightYearOptions(selectedYear) {
  const years = new Set([currentYear(), String(Number(currentYear()) - 1)]);
  data.transactions.forEach(transaction => { if (transaction.date) years.add(transaction.date.slice(0, 4)); });
  if (selectedYear) years.add(String(selectedYear));
  return [...years].sort((a, b) => Number(b) - Number(a)).map(year => `<option value="${year}" ${String(selectedYear) === year ? 'selected' : ''}>${year}</option>`).join('');
}
function openHabitModal(habit = null) {
  editingHabitId = habit?.id || null;
  const form = $('#habitForm');
  form.reset();
  $('#habitModalTitle').textContent = habit ? 'Edit habit' : 'Add habit';
  form.name.value = habit?.name || '';
  form.description.value = habit?.description || '';
  form.startDate.value = habit ? habitStartDate(habit) : today();
  form.goalType.value = habit?.goalType || 'checkbox';
  form.target.value = habit?.goalType === 'checkbox' ? '' : habit?.target || '';
  form.milestoneType.value = habit?.milestoneType || 'days';
  form.milestoneTarget.value = habit?.milestoneTarget || 30;
  form.growthTarget.value = habit?.growthTarget || '';
  form.growthTargetDate.value = habit?.growthTargetDate || '';
  form.growthStrategy.value = habit?.growthStrategy || 'manual';
  form.growthStep.value = habit?.growthStep || '';
  form.unit.value = habit?.unit || '';
  form.icon.value = habit?.icon || 'habit';
  form.color.value = habit?.color || 'purple-bg';
  form.active.checked = habit?.active !== false;
  updateHabitAppearancePreview();
  $('#habitModalBackdrop').hidden = false;
  initializeDatePickers($('#habitModalBackdrop'));
}
function closeHabitModal() { editingHabitId = null; $('#habitModalBackdrop').hidden = true; $('#habitForm').reset(); $('#habitModalTitle').textContent = 'Add habit'; }
function updateHabitAppearancePreview() {
  const form = $('#habitForm');
  const preview = $('#habitAppearancePreviewIcon');
  const label = $('#habitAppearancePreviewLabel');
  if (!form || !preview || !label) return;
  const color = form.color.value || 'purple-bg';
  const icon = form.icon.value || 'habit';
  preview.className = `map-icon ${color}`;
  preview.innerHTML = svgIcon(icon);
  label.textContent = `${form.color.options[form.color.selectedIndex]?.text || 'Purple'} · ${form.icon.options[form.icon.selectedIndex]?.text || 'Habit'}`;
}
function renderReadingFields(habit, log, checked, date) {
  const bookTitle = log?.bookTitle || currentReadingTitle(habit, date);
  const previousBookLog = (data.habitLogs || []).filter(item => item.habitId === habit.id && item.bookTitle?.trim().toLowerCase() === bookTitle.trim().toLowerCase() && item.date <= date).sort((a, b) => b.date.localeCompare(a.date))[0];
  const status = log?.bookStatus || 'inProgress';
  return `<div class="reading-fields"><label>Book / material<input name="bookTitle-${habit.id}" value="${esc(bookTitle)}" placeholder="Book title, article, course..." /></label><label>Pages read<input name="value-${habit.id}" type="number" step="1" min="0" value="${log?.value || ''}" placeholder="${habitTargetText(habit)}" /></label><label>Author (optional)<input name="bookAuthor-${habit.id}" value="${esc(log?.bookAuthor || previousBookLog?.bookAuthor || '')}" placeholder="Author's name" /></label><label>Total pages in book (optional)<input name="bookTotalPages-${habit.id}" type="number" step="1" min="1" value="${log?.bookTotalPages || previousBookLog?.bookTotalPages || ''}" placeholder="e.g. 320" /></label><label>Status<select name="bookStatus-${habit.id}" data-reading-status="${habit.id}"><option value="inProgress" ${status === 'inProgress' ? 'selected' : ''}>In progress</option><option value="reading" ${status === 'reading' ? 'selected' : ''}>Started / reading</option><option value="completed" ${status === 'completed' ? 'selected' : ''}>Completed</option><option value="paused" ${status === 'paused' ? 'selected' : ''}>Paused</option></select></label><label class="reading-rating-field ${status === 'completed' ? '' : 'hidden'}" data-reading-rating="${habit.id}">Rating<select name="bookRating-${habit.id}"><option value="">No rating</option>${[1,2,3,4,5].map(rating => `<option value="${rating}" ${Number(log?.bookRating || 0) === rating ? 'selected' : ''}>${'★'.repeat(rating)}${'☆'.repeat(5 - rating)} · ${rating}/5</option>`).join('')}</select></label><label class="reading-note-field">Completion note<textarea name="bookNote-${habit.id}" rows="2" placeholder="Summary, takeaway, or final note...">${esc(log?.bookNote || '')}</textarea></label></div>`;
}
function renderHabitCheckinRows(date, focusHabitId = '') {
  const habits = activeHabits().filter(habit => habitIsStarted(habit, date)).filter(habit => !focusHabitId || habit.id === focusHabitId);
  return habits.map(habit => {
    const log = habitLog(habit.id, date);
    const checked = log?.completed || false;
    const sleep = isSleepHabit(habit);
    const reading = isReadingHabit(habit);
    return `<div class="habit-checkin-row ${sleep ? 'sleep-row' : ''} ${reading ? 'reading-row' : ''} ${focusHabitId && focusHabitId !== habit.id ? 'muted' : ''}">
      <label class="habit-checkin-toggle"><input type="checkbox" name="completed-${habit.id}" ${checked ? 'checked' : ''} /><span class="map-icon ${habit.color}">${svgIcon(habit.icon)}</span><b>${esc(habit.name)}</b></label>
      ${sleep ? `<div class="sleep-time-fields"><label>Sleep from<input name="sleepStart-${habit.id}" type="text" data-picker="time" value="${log?.sleepStart || '02:00'}" placeholder="02:00 AM" /></label><label>Wake up<input name="sleepEnd-${habit.id}" type="text" data-picker="time" value="${log?.sleepEnd || '09:00'}" placeholder="09:00 AM" /></label><small>${log?.sleepStart && log?.sleepEnd ? sleepLogText(log) : `Target ${habitTargetText(habit)}`}</small><input name="value-${habit.id}" type="hidden" value="${log?.value || ''}" /></div>` : reading ? renderReadingFields(habit, log, checked, date) : habit.goalType !== 'checkbox' ? `<label>Value<input name="value-${habit.id}" type="number" step="0.1" min="0" value="${log?.value || ''}" placeholder="${habitTargetText(habit)}" /></label>` : `<input name="value-${habit.id}" type="hidden" value="${checked ? 1 : 0}" />`}
      <label>Note<textarea name="note-${habit.id}" rows="2" placeholder="Anything to remember for this day...">${esc(log?.note || '')}</textarea></label>
    </div>`;
  }).join('') || '<p class="empty-state">Add active habits before checking in.</p>';
}
function openHabitCheckinModal(date = today(), focusHabitId = '') {
  habitCheckinDate = date || today();
  habitCheckinFocusId = focusHabitId || '';
  const form = $('#habitCheckinForm');
  form.reset();
  form.date.value = habitCheckinDate;
  $('#habitCheckinList').innerHTML = renderHabitCheckinRows(habitCheckinDate, focusHabitId);
  $('#habitCheckinModalBackdrop').hidden = false;
  initializeDatePickers($('#habitCheckinModalBackdrop'));
}
function closeHabitCheckinModal() { habitCheckinFocusId = ''; $('#habitCheckinModalBackdrop').hidden = true; $('#habitCheckinForm').reset(); $('#habitCheckinList').innerHTML = ''; }
function openReadingBookModal(index) {
  const book = readingJournalBooks()[index];
  if (!book) { toast('Book details changed. Refresh and try again.'); return; }
  editingReadingBook = { habitId:book.habitId, originalTitle:book.title, logDates:book.logDates };
  const form = $('#readingBookForm');
  form.reset();
  form.elements.title.value = book.title;
  form.elements.author.value = book.author;
  form.elements.totalPages.value = book.totalPages || '';
  form.elements.comment.value = book.comment || '';
  $('#readingBookModalTitle').textContent = `Edit ${book.title}`;
  $('#readingBookModalBackdrop').hidden = false;
  form.elements.author.focus();
}
function closeReadingBookModal() { editingReadingBook = null; $('#readingBookModalBackdrop').hidden = true; $('#readingBookForm').reset(); }
async function submitReadingBook(event) {
  event.preventDefault();
  if (!editingReadingBook) return;
  const form = event.target;
  const response = await fetch('/api/reading-books', { method:'PUT', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ ...editingReadingBook, title:form.elements.title.value, author:form.elements.author.value, totalPages:form.elements.totalPages.value, comment:form.elements.comment.value }) });
  if (!response.ok) { const result = await response.json(); toast(result.error || 'Could not update book'); return; }
  closeReadingBookModal();
  await loadData();
  navigate('habits', false);
  toast('Book updated');
}
function openConfirmDeleteHabit(habit) {
  pendingHabitDeleteId = habit?.id || null;
  pendingScheduleDeleteId = null;
  $('#confirmModalTitle').textContent = `Delete ${habit?.name || 'habit'}?`;
  $('#confirmModalCopy').textContent = 'This removes the habit and all of its check-in history. This action cannot be undone.';
  $('#confirmArchiveButton').hidden = true;
  $('#confirmDeleteButton').textContent = 'Delete';
  $('#confirmModalBackdrop').hidden = false;
}
function openConfirmDeleteSchedule(schedule) {
  pendingScheduleDeleteId = schedule?.id || null;
  pendingHabitDeleteId = null;
  $('#confirmModalTitle').textContent = `Delete ${schedule?.subcategory || 'schedule'}?`;
  $('#confirmModalCopy').textContent = 'Archive pauses future auto-adds and keeps the schedule history. Delete permanently removes this schedule setup.';
  $('#confirmArchiveButton').hidden = false;
  $('#confirmDeleteButton').textContent = 'Delete permanently';
  $('#confirmModalBackdrop').hidden = false;
}
function closeConfirmModal() { pendingHabitDeleteId = null; pendingScheduleDeleteId = null; $('#confirmArchiveButton').hidden = true; $('#confirmDeleteButton').textContent = 'Delete'; $('#confirmModalBackdrop').hidden = true; }
function updateCategoryModalSpendVisibility() {
  const form = $('#categoryForm');
  $('#categorySpendGroupRow').hidden = form.kind.value !== 'expense';
}
function openCategoryModal(category = null) {
  editingCategoryId = category?.id || null;
  const form = $('#categoryForm');
  form.reset();
  $('#categoryModalTitle').textContent = category ? 'Edit category' : 'Add category';
  form.name.value = category?.name || '';
  form.kind.value = category?.kind || 'expense';
  form.spendGroup.value = category?.spendGroup || defaultSpendGroup(category?.name || '');
  updateCategoryModalSpendVisibility();
  $('#categoryModalBackdrop').hidden = false;
}
function closeCategoryModal() {
  editingCategoryId = null;
  $('#categoryModalBackdrop').hidden = true;
  $('#categoryForm').reset();
  updateCategoryModalSpendVisibility();
}
async function submitCategory(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const kind = form.get('kind') || 'expense';
  const payload = { name:form.get('name'), kind, ...(kind === 'expense' ? { spendGroup:form.get('spendGroup') } : {}) };
  const wasEditing = !!editingCategoryId;
  const response = await fetch(editingCategoryId ? `/api/categories/${editingCategoryId}` : '/api/categories', { method:editingCategoryId ? 'PUT' : 'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
  const result = await response.json();
  if (!response.ok) { toast(result.error || 'Could not save category'); return; }
  closeCategoryModal();
  data = await (await fetch('/api/data')).json(); data.settings = normalizeSettings(data.settings);
  updateCategoryOptions();
  navigate('settings', false);
  toast(wasEditing ? 'Category updated' : 'Category added');
}
function openStockTradeModal(seed = {}) {
  stockTradeSeed = seed || {};
  const form = $('#stockTradeForm');
  form.reset();
  const isValueUpdate = stockTradeSeed.tradeType === 'price';
  form.symbol.value = stockTradeSeed.symbol || '';
  form.companyName.value = stockTradeSeed.companyName || '';
  form.tradeType.value = stockTradeSeed.tradeType || 'buy';
  form.tradeDate.value = today();
  form.currentPrice.value = stockTradeSeed.currentPrice || '';
  form.currentPrice.required = isValueUpdate;
  form.quantity.required = !isValueUpdate;
  form.price.required = !isValueUpdate;
  form.quantity.disabled = isValueUpdate;
  form.price.disabled = isValueUpdate;
  form.fees.disabled = isValueUpdate;
  form.quantity.closest('label').hidden = isValueUpdate;
  form.price.closest('label').hidden = isValueUpdate;
  form.fees.closest('label').hidden = isValueUpdate;
  form.tradeType.closest('label').hidden = isValueUpdate;
  $('#stockTradeModalTitle').textContent = isValueUpdate ? `Update ${stockTradeSeed.symbol || 'stock'} value` : stockTradeSeed.symbol ? `Add ${stockTradeSeed.symbol} trade` : 'Add stock trade';
  $('#stockTradeModalBackdrop').hidden = false;
  initializeDatePickers($('#stockTradeModalBackdrop'));
}
function closeStockTradeModal() {
  const form = $('#stockTradeForm');
  form.quantity.disabled = false;
  form.price.disabled = false;
  form.fees.disabled = false;
  form.currentPrice.required = false;
  form.quantity.required = true;
  form.price.required = true;
  form.quantity.closest('label').hidden = false;
  form.price.closest('label').hidden = false;
  form.fees.closest('label').hidden = false;
  form.tradeType.closest('label').hidden = false;
  stockTradeSeed = null;
  $('#stockTradeModalBackdrop').hidden = true;
  form.reset();
}
async function submitStockTrade(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const payload = Object.fromEntries(form.entries());
  if (stockTradeSeed?.tradeType === 'price') payload.tradeType = 'price';
  const response = await fetch('/api/stock-trades', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
  const result = await response.json();
  if (!response.ok) { toast(result.error || 'Could not save stock trade'); return; }
  closeStockTradeModal();
  await loadData();
  investmentTab = 'stocks';
  navigate('investments', false);
  toast(payload.tradeType === 'price' ? 'Current value updated' : 'Stock trade saved');
}
function openTradingFlowModal(flow = null) {
  const form = $('#tradingFlowForm');
  editingTradingFlowId = flow?.id || null;
  form.reset();
  form.movementType.value = flow?.movementType || 'added';
  form.market.value = flow?.market || 'options';
  form.amount.value = flow?.amount ?? '';
  form.movementDate.value = flow?.movementDate || today();
  form.note.value = flow?.note || '';
  $('#tradingFlowModalTitle').textContent = flow ? 'Edit money movement' : 'Add money movement';
  $('#tradingFlowModalBackdrop').hidden = false;
  initializeDatePickers($('#tradingFlowModalBackdrop'));
}
function closeTradingFlowModal() {
  editingTradingFlowId = null;
  $('#tradingFlowModalBackdrop').hidden = true;
  $('#tradingFlowForm').reset();
}
async function submitTradingFlow(event) {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.target).entries());
  const response = await fetch(editingTradingFlowId ? `/api/trading-flows/${editingTradingFlowId}` : '/api/trading-flows', {
    method:editingTradingFlowId ? 'PUT' : 'POST',
    headers:{ 'Content-Type':'application/json' },
    body:JSON.stringify(payload)
  });
  const result = await response.json();
  if (!response.ok) { toast(result.error || 'Could not save money movement'); return; }
  const wasEditing = !!editingTradingFlowId;
  closeTradingFlowModal();
  await loadData();
  investmentTab = 'trading';
  navigate('investments', false);
  toast(wasEditing ? 'Money movement updated' : 'Money movement saved');
}
function openCreditCardModal(card = null) {
  const form = $('#creditCardForm');
  editingCreditCardId = card?.id || null;
  form.reset();
  form.cardId.value = editingCreditCardId || '';
  form.name.value = card?.name || '';
  form.issuer.value = card?.issuer || '';
  form.cycleStartDay.value = card?.cycleStartDay || 1;
  form.cycleEndDay.value = card?.cycleEndDay || 31;
  form.dueDay.value = card?.dueDay || 15;
  form.creditLimit.value = card?.creditLimit ?? '';
  form.annualFee.value = card?.annualFee ?? '';
  form.annualFeeDate.value = card?.annualFeeDate || '';
  form.feeFrequency.value = card?.feeFrequency || (card?.annualFee ? 'yearly' : 'free');
  form.waiverSpendLimit.value = card?.waiverSpendLimit ?? '';
  form.privileges.value = Array.isArray(card?.privileges) ? card.privileges.join('\n') : card?.privileges || '';
  form.benefitsSourceName.value = card?.benefitsSourceName || '';
  form.benefitsSourceUrl.value = card?.benefitsSourceUrl || '';
  $('#creditBenefitsSource').textContent = card?.benefitsSourceName ? `Benefits source: ${card.benefitsSourceName}` : 'Uses known official card pages when a match is available.';
  form.notes.value = card?.notes || '';
  $('#creditCardModalTitle').textContent = card ? 'Update credit card' : 'Add credit card';
  $('#creditCardModalBackdrop').hidden = false;
  initializeDatePickers($('#creditCardModalBackdrop'));
}
function closeCreditCardModal() {
  editingCreditCardId = null;
  $('#creditCardModalBackdrop').hidden = true;
  $('#creditCardForm').reset();
}
function openCreditCardProductChangeModal(card) {
  if (!card?.id) return;
  const form = $('#creditCardProductChangeForm');
  form.reset();
  form.cardId.value = card.id;
  form.currentName.value = card.name || 'Credit card';
  form.newName.value = '';
  form.effectiveDate.value = today();
  $('#creditCardProductChangeModalTitle').textContent = `Change ${card.name || 'credit card'}`;
  $('#creditCardProductChangeModalBackdrop').hidden = false;
  initializeDatePickers($('#creditCardProductChangeModalBackdrop'));
  form.newName.focus();
}
function closeCreditCardProductChangeModal() {
  $('#creditCardProductChangeModalBackdrop').hidden = true;
  $('#creditCardProductChangeForm').reset();
}
async function submitCreditCardProductChange(event) {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.target).entries());
  const cardId = payload.cardId;
  delete payload.cardId;
  if (!cardId) { toast('Could not find this card'); return; }
  const response = await fetch(`/api/credit-cards/${cardId}/product-change`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
  const result = await response.json();
  if (!response.ok) { toast(result.error || 'Could not update card'); return; }
  closeCreditCardProductChangeModal();
  await loadData();
  navigate('creditCard', false);
  toast(payload.changeType === 'downgrade' ? 'Card downgraded' : 'Card upgraded');
}
async function submitCreditCard(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const payload = Object.fromEntries(form.entries());
  const cardId = payload.cardId || editingCreditCardId;
  delete payload.cardId;
  const response = await fetch(cardId ? `/api/credit-cards/${cardId}` : '/api/credit-cards', { method:cardId ? 'PUT' : 'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
  const result = await response.json();
  if (!response.ok) { toast(result.error || 'Could not save card'); return; }
  closeCreditCardModal();
  await loadData();
  navigate('creditCard', false);
  toast(cardId ? 'Credit card updated' : 'Credit card saved');
}
async function fetchCreditCardBenefits() {
  const form = $('#creditCardForm');
  const response = await fetch('/api/credit-card-benefits', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ name:form.name.value, issuer:form.issuer.value }) });
  const result = await response.json();
  if (!response.ok) { toast(result.error || 'No benefits found'); return; }
  form.privileges.value = result.privileges.join('\n');
  if (result.annualFee !== null && result.annualFee !== undefined) form.annualFee.value = result.annualFee;
  if (result.waiverSpendLimit !== null && result.waiverSpendLimit !== undefined) form.waiverSpendLimit.value = result.waiverSpendLimit;
  form.feeFrequency.value = Number(result.annualFee || 0) > 0 ? 'yearly' : 'free';
  form.benefitsSourceName.value = result.sourceName || '';
  form.benefitsSourceUrl.value = result.sourceUrl || '';
  $('#creditBenefitsSource').textContent = result.sourceName ? `Benefits source: ${result.sourceName}` : 'Benefits filled from online source.';
  toast('Benefits filled from online source');
}
function openCreditCardBillModal(card, bill = null) {
  if (!card) return;
  const form = $('#creditCardBillForm');
  form.reset();
  form.cardId.value = card.id;
  form.cardName.value = card.name || 'Credit card';
  form.month.value = bill?.month || currentMonthKey();
  form.outstanding.value = bill?.outstanding ?? '';
  form.paid.value = bill?.paid ?? '';
  form.billDate.value = bill?.billDate || '';
  form.paymentDate.value = bill?.paymentDate || '';
  form.status.value = bill?.status || 'Upcoming';
  $('#creditCardBillModalTitle').textContent = `${bill ? 'Edit' : 'Add'} ${card.name || 'card'} bill`;
  $('#creditCardBillModalBackdrop').hidden = false;
  initializeDatePickers($('#creditCardBillModalBackdrop'));
}
function closeCreditCardBillModal() {
  $('#creditCardBillModalBackdrop').hidden = true;
  $('#creditCardBillForm').reset();
}
async function submitCreditCardBill(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const payload = Object.fromEntries(form.entries());
  const cardId = payload.cardId;
  const monthInput = event.target.querySelector('[name="month"]');
  payload.month = normalizeMonthValue(payload.month, monthInput?._flatpickr?.selectedDates?.[0]) || currentMonthKey();
  delete payload.cardId;
  delete payload.cardName;
  const response = await fetch(`/api/credit-cards/${cardId}/bills`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
  const result = await response.json();
  if (!response.ok) { toast(result.error || 'Could not save card bill'); return; }
  closeCreditCardBillModal();
  await loadData();
  navigate('creditCard', false);
  toast('Credit card bill saved');
}
async function submitProfile(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const response = await fetch('/api/profile', { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ name:form.get('name') }) });
  const result = await response.json();
  if (!response.ok) { toast(result.error || 'Could not save name'); return; }
  currentUser = result;
  updateAccountAvatar();
  navigate('profile', false);
  toast('Name updated');
}
async function submitHabit(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const goalType = form.get('goalType') || 'checkbox';
  const payload = { name:form.get('name'), description:form.get('description'), startDate:form.get('startDate') || today(), goalType, target:form.get('target'), unit:form.get('unit'), milestoneType:form.get('milestoneType') || 'days', milestoneTarget:form.get('milestoneTarget') || 30, growthTarget:form.get('growthTarget'), growthTargetDate:form.get('growthTargetDate'), growthStrategy:form.get('growthStrategy') || 'manual', growthStep:form.get('growthStep'), icon:form.get('icon'), color:form.get('color'), frequency:'Daily', active:event.target.active.checked };
  const wasEditing = !!editingHabitId;
  const response = await fetch(editingHabitId ? `/api/habits/${editingHabitId}` : '/api/habits', { method:editingHabitId ? 'PUT' : 'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
  const result = await response.json();
  if (!response.ok) { toast(result.error || 'Could not save habit'); return; }
  closeHabitModal();
  await loadData();
  navigate(activePage === 'habitManage' ? 'habitManage' : 'habits', false);
  toast(wasEditing ? 'Habit updated' : 'Habit added');
}
async function saveHabitLog(habit, value, completed = null, date = today(), note = '') {
  const numericValue = habit.goalType === 'checkbox' ? (completed ? 1 : 0) : Number(value || 0);
  const existing = habitLog(habit.id, date);
  const reading = isReadingHabit(habit);
  const payload = { habitId:habit.id, date, value:numericValue, completed:completed === null ? numericValue >= Number(habit.target || 1) : completed, note, ...(reading && existing ? { bookTitle:existing.bookTitle || '', bookAuthor:existing.bookAuthor || '', bookTotalPages:existing.bookTotalPages || '', bookStatus:existing.bookStatus || 'inProgress', bookNote:existing.bookNote || '', bookRating:existing.bookRating || '' } : {}) };
  const response = await fetch('/api/habit-logs', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
  const result = await response.json();
  if (!response.ok) { toast(result.error || 'Could not update habit'); return; }
  await loadData();
  navigate(activePage, false);
  toast('Habit updated');
}
async function submitHabitCheckin(event) {
  event.preventDefault();
  const form = event.target;
  const date = form.date.value || today();
  const habits = activeHabits().filter(habit => habitIsStarted(habit, date)).filter(habit => !habitCheckinFocusId || habit.id === habitCheckinFocusId);
  for (const habit of habits) {
    const completed = !!form.elements[`completed-${habit.id}`]?.checked;
    const sleep = isSleepHabit(habit);
    const reading = isReadingHabit(habit);
    const sleepStart = form.elements[`sleepStart-${habit.id}`]?.value || '';
    const sleepEnd = form.elements[`sleepEnd-${habit.id}`]?.value || '';
    const value = sleep ? sleepHours(sleepStart, sleepEnd) : habit.goalType === 'checkbox' ? (completed ? 1 : 0) : form.elements[`value-${habit.id}`]?.value || 0;
    const note = form.elements[`note-${habit.id}`]?.value || '';
    const bookTitle = form.elements[`bookTitle-${habit.id}`]?.value || '';
    const bookAuthor = form.elements[`bookAuthor-${habit.id}`]?.value || '';
    const bookTotalPages = form.elements[`bookTotalPages-${habit.id}`]?.value || '';
    const bookStatus = form.elements[`bookStatus-${habit.id}`]?.value || 'inProgress';
    const bookNote = form.elements[`bookNote-${habit.id}`]?.value || '';
    const bookRating = form.elements[`bookRating-${habit.id}`]?.value || '';
    const dailyCompleted = reading ? completed || Number(value || 0) >= Number(habit.target || 1) : habit.goalType === 'checkbox' ? completed : completed || Number(value || 0) >= Number(habit.target || 1);
    const response = await fetch('/api/habit-logs', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ habitId:habit.id, date, value, completed:dailyCompleted, note, ...(sleep ? { sleepStart, sleepEnd } : {}), ...(reading ? { bookTitle, bookAuthor, bookTotalPages, bookStatus, bookNote, bookRating:bookStatus === 'completed' ? bookRating : '' } : {}) }) });
    if (!response.ok) { const result = await response.json(); toast(result.error || 'Could not save check-in'); return; }
  }
  closeHabitCheckinModal();
  await loadData();
  navigate(activePage, false);
  toast('Check-in saved');
}
async function deleteHabit() {
  if (!pendingHabitDeleteId) return;
  const response = await fetch(`/api/habits/${pendingHabitDeleteId}`, { method:'DELETE' });
  if (!response.ok) { toast('Could not delete habit'); return; }
  closeConfirmModal();
  await loadData();
  navigate('habitManage', false);
  toast('Habit deleted');
}
async function archivePendingSchedule() {
  if (!pendingScheduleDeleteId) return;
  const response = await fetch(`/api/schedules/${pendingScheduleDeleteId}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ archived:true }) });
  if (!response.ok) { toast('Could not archive schedule'); return; }
  closeConfirmModal();
  await loadData();
  navigate('schedule', false);
  toast('Schedule archived');
}
async function deletePendingSchedule() {
  if (pendingHabitDeleteId) { await deleteHabit(); return; }
  if (!pendingScheduleDeleteId) return;
  const response = await fetch(`/api/schedules/${pendingScheduleDeleteId}`, { method:'DELETE' });
  if (!response.ok) { toast('Could not delete schedule'); return; }
  closeConfirmModal();
  await loadData();
  navigate('schedule', false);
  toast('Schedule deleted');
}

$('#heroAddButton').addEventListener('click', () => openModal()); $('#fabButton').addEventListener('click', () => openModal()); $('#topAddButton').addEventListener('click', () => openModal()); $('#closeModal').addEventListener('click', closeModal); $('#cancelModal').addEventListener('click', closeModal); $('#modalBackdrop').addEventListener('click', event => { if (event.target.id === 'modalBackdrop') closeModal(); }); $('#transactionForm').addEventListener('submit', addTransaction); $('#closeHabitModal').addEventListener('click', closeHabitModal); $('#cancelHabitModal').addEventListener('click', closeHabitModal); $('#habitModalBackdrop').addEventListener('click', event => { if (event.target.id === 'habitModalBackdrop') closeHabitModal(); }); $('#habitForm').addEventListener('submit', submitHabit); $('#habitForm').addEventListener('change', event => { if (event.target.matches('[name="icon"],[name="color"]')) updateHabitAppearancePreview(); }); $('#closeCategoryModal').addEventListener('click', closeCategoryModal); $('#cancelCategoryModal').addEventListener('click', closeCategoryModal); $('#categoryModalBackdrop').addEventListener('click', event => { if (event.target.id === 'categoryModalBackdrop') closeCategoryModal(); }); $('#categoryForm').addEventListener('submit', submitCategory); $('#categoryForm select[name="kind"]').addEventListener('change', updateCategoryModalSpendVisibility); $('#closeStockTradeModal').addEventListener('click', closeStockTradeModal); $('#cancelStockTradeModal').addEventListener('click', closeStockTradeModal); $('#stockTradeModalBackdrop').addEventListener('click', event => { if (event.target.id === 'stockTradeModalBackdrop') closeStockTradeModal(); }); $('#stockTradeForm').addEventListener('submit', submitStockTrade); $('#closeCreditCardModal').addEventListener('click', closeCreditCardModal); $('#cancelCreditCardModal').addEventListener('click', closeCreditCardModal); $('#creditCardModalBackdrop').addEventListener('click', event => { if (event.target.id === 'creditCardModalBackdrop') closeCreditCardModal(); }); $('#creditCardForm').addEventListener('submit', submitCreditCard); $('#fetchCreditBenefitsButton').addEventListener('click', fetchCreditCardBenefits); $('#closeCreditCardBillModal').addEventListener('click', closeCreditCardBillModal); $('#cancelCreditCardBillModal').addEventListener('click', closeCreditCardBillModal); $('#creditCardBillModalBackdrop').addEventListener('click', event => { if (event.target.id === 'creditCardBillModalBackdrop') closeCreditCardBillModal(); }); $('#creditCardBillForm').addEventListener('submit', submitCreditCardBill); $('#closeHabitCheckinModal').addEventListener('click', closeHabitCheckinModal); $('#cancelHabitCheckinModal').addEventListener('click', closeHabitCheckinModal); $('#habitCheckinModalBackdrop').addEventListener('click', event => { if (event.target.id === 'habitCheckinModalBackdrop') closeHabitCheckinModal(); }); $('#habitCheckinForm').addEventListener('submit', submitHabitCheckin); $('#closeConfirmModal').addEventListener('click', closeConfirmModal); $('#cancelConfirmModal').addEventListener('click', closeConfirmModal); $('#confirmModalBackdrop').addEventListener('click', event => { if (event.target.id === 'confirmModalBackdrop') closeConfirmModal(); }); $('#confirmArchiveButton').addEventListener('click', archivePendingSchedule); $('#confirmDeleteButton').addEventListener('click', deletePendingSchedule); $('#refreshButton').addEventListener('click', refreshData); $('#privacyButton').addEventListener('click', togglePrivacy);
$('#closeExpenseReasonModal').addEventListener('click', closeExpenseReasonModal); $('#doneExpenseReasonModal').addEventListener('click', closeExpenseReasonModal); $('#expenseReasonModalBackdrop').addEventListener('click', event => { if (event.target.id === 'expenseReasonModalBackdrop') closeExpenseReasonModal(); });
$('#closeInvestmentGrowthModal').addEventListener('click', closeInvestmentGrowthModal); $('#doneInvestmentGrowthModal').addEventListener('click', closeInvestmentGrowthModal); $('#investmentGrowthModalBackdrop').addEventListener('click', event => { if (event.target.id === 'investmentGrowthModalBackdrop') closeInvestmentGrowthModal(); });
$('#closeCreditCardProductChangeModal').addEventListener('click', closeCreditCardProductChangeModal); $('#cancelCreditCardProductChangeModal').addEventListener('click', closeCreditCardProductChangeModal); $('#creditCardProductChangeModalBackdrop').addEventListener('click', event => { if (event.target.id === 'creditCardProductChangeModalBackdrop') closeCreditCardProductChangeModal(); }); $('#creditCardProductChangeForm').addEventListener('submit', submitCreditCardProductChange);
$('#closeTimelineEventModal').addEventListener('click', closeTimelineEventModal); $('#cancelTimelineEventModal').addEventListener('click', closeTimelineEventModal); $('#timelineEventModalBackdrop').addEventListener('click', event => { if (event.target.id === 'timelineEventModalBackdrop') closeTimelineEventModal(); }); $('#timelineEventForm').addEventListener('submit', submitTimelineEvent);
$('#closeTradingFlowModal').addEventListener('click', closeTradingFlowModal); $('#cancelTradingFlowModal').addEventListener('click', closeTradingFlowModal); $('#tradingFlowModalBackdrop').addEventListener('click', event => { if (event.target.id === 'tradingFlowModalBackdrop') closeTradingFlowModal(); }); $('#tradingFlowForm').addEventListener('submit', submitTradingFlow);
$('#closeReadingBookModal').addEventListener('click', closeReadingBookModal); $('#cancelReadingBookModal').addEventListener('click', closeReadingBookModal); $('#readingBookModalBackdrop').addEventListener('click', event => { if (event.target.id === 'readingBookModalBackdrop') closeReadingBookModal(); }); $('#readingBookForm').addEventListener('submit', submitReadingBook);
$('#accountMenuButton').addEventListener('click', event => { event.stopPropagation(); $('#accountMenuPanel').hidden = !$('#accountMenuPanel').hidden; });
$('#accountMenuPanel').addEventListener('click', async event => { const target = event.target.closest('[data-account-page],[data-account-action]'); if (!target) return; $('#accountMenuPanel').hidden = true; if (target.dataset.accountPage) { navigate(target.dataset.accountPage); return; } if (target.dataset.accountAction === 'logout') await logout(); });
document.addEventListener('click', event => {
  if (!event.target.closest('.account-menu')) $('#accountMenuPanel').hidden = true;
  if (!event.target.closest('.multi-select-filter')) {
    transactionOpenMultiFilter = '';
    $$('.multi-select-filter[open]').forEach(dropdown => { dropdown.open = false; });
  }
});
$('#authForm').addEventListener('submit', submitAuth); $('#authToggle').addEventListener('click', () => setAuthMode(authMode === 'login' ? 'register' : 'login'));
$('#transactionForm input[name="recurring"]').addEventListener('change', () => updateDetailSections());
$('#transactionForm select[name="frequency"]').addEventListener('change', () => updateDetailSections());
$('#transactionForm select[name="paymentMode"]').addEventListener('change', updatePaymentSourceVisibility);
$$('.type-tabs button').forEach(button => button.addEventListener('click', () => { setType(button.dataset.type); updateCategoryOptions(); })); $$('[data-workspace]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.workspace === 'habits' ? 'habits' : button.dataset.workspace === 'timeline' ? 'timeline' : 'dashboard'))); $$('.nav-item,[data-page]').forEach(button => button.addEventListener('click', async event => { if (button.matches('a')) event.preventDefault(); navigate(button.dataset.page); if (button.dataset.page === 'dashboard') await refreshData(); })); $$('.segmented-control button').forEach(button => button.addEventListener('click', () => { dashboardView = button.dataset.view; $$('.segmented-control button').forEach(b => b.classList.remove('active')); button.classList.add('active'); renderDashboard(); }));
$('#dashboardMonthSwitch').addEventListener('click', event => {
  const button = event.target.closest('[data-dashboard-month]');
  if (!button || dashboardMonthView === button.dataset.dashboardMonth) return;
  dashboardMonthView = button.dataset.dashboardMonth;
  renderDashboard();
});
$('#dashboardBreakdownSwitch').addEventListener('click', event => {
  const button = event.target.closest('[data-breakdown-view]');
  if (!button || dashboardBreakdownView === button.dataset.breakdownView) return;
  dashboardBreakdownView = button.dataset.breakdownView;
  const month = dashboardMonthView === 'previous' ? monthInputKey(addMonthsToDate(new Date(`${currentMonthKey()}-01T00:00:00`), -1)) : currentMonthKey();
  renderCategories('real', month);
});
$('#stockTradesShortcut').addEventListener('click', () => { investmentTab = 'stocks'; navigate('investments'); });
document.addEventListener('click', event => {
  if (activePage !== 'dashboard') return;
  const link = event.target.closest('.summary-grid [data-page],.category-panel [data-page]');
  if (!link) return;
  if (link.dataset.page === 'investments') return;
  event.preventDefault();
  event.stopPropagation();
  const month = dashboardMonthView === 'previous' ? monthInputKey(addMonthsToDate(new Date(`${currentMonthKey()}-01T00:00:00`), -1)) : currentMonthKey();
  const card = link.closest('.summary-card');
  const type = card?.classList.contains('loan-card') ? 'loan' : card?.classList.contains('investment-card') ? 'investment' : card?.classList.contains('total-card') ? 'all' : 'expense';
  transactionFilter = { mode:dashboardMonthView === 'current' ? 'thisMonth' : 'monthRange', fromMonth:month, toMonth:month, fromYear:currentYear(), toYear:currentYear(), type, category:[], spendGroup:[], payment:'all', search:'', sort:'dateDesc' };
  navigate('transactions');
}, true);
$('#dashboardForecast').addEventListener('change', event => {
  if (event.target.id !== 'dashboardForecastRange') return;
  dashboardForecastHistoryMonths = Number(event.target.value) || 6;
  renderDashboardForecast();
  renderDashboardSpendingTraps();
});
$('#dashboardForecast').addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  if (target.dataset.action === 'dashboard-toggle-investments') {
    dashboardForecastIncludeInvestments = !dashboardForecastIncludeInvestments;
    renderDashboardForecast();
    return;
  }
  if (target.dataset.action === 'dashboard-view-insights') { navigate('insights'); return; }
  if (target.dataset.action === 'dashboard-view-schedule') { navigate('schedule'); return; }
  if (!['dashboard-view-transactions', 'dashboard-driver'].includes(target.dataset.action)) return;
  transactionFilter = {
    mode:'thisMonth',
    fromMonth:currentMonthKey(),
    toMonth:currentMonthKey(),
    fromYear:currentYear(),
    toYear:currentYear(),
    type:'expense',
    category:target.dataset.category ? [target.dataset.category] : [],
    spendGroup:[],
    payment:'all',
    search:'',
    sort:'dateDesc'
  };
  navigate('transactions');
});
$('#spendingTraps').addEventListener('click', event => {
  if (!event.target.closest('[data-action="dashboard-view-insights"]')) return;
  navigate('insights');
});
let transactionFilterTimer;
$('#subPageView').addEventListener('change', async event => {
  if (event.target.matches('[data-timeline-filter]')) {
    timelineCategory = event.target.value || 'all';
    $('#subPageView').innerHTML = renderTimelinePage();
    return;
  }
  if (event.target.matches('[data-timeline-background-filter]')) {
    timelineBackground = event.target.value || 'all';
    $('#subPageView').innerHTML = renderTimelinePage();
    return;
  }
  if (event.target.dataset.categorySpend) {
    const category = data.categories.find(item => item.id === event.target.dataset.categorySpend);
    if (!category) return;
    const response = await fetch(`/api/categories/${category.id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ spendGroup:event.target.value }) });
    if (!response.ok) { toast('Could not update spend group'); return; }
    await loadData();
    navigate('settings', false);
    toast('Spend group updated');
    return;
  }
  if (event.target.id === 'calendarMonthInput') {
    calendarFilter.month = normalizeMonthValue(event.target.value, event.target._flatpickr?.selectedDates?.[0]) || currentMonthKey();
    calendarFilter.selectedDate = `${calendarFilter.month}-01`;
    calendarComparisonOffset = 0;
    $('#subPageView').innerHTML = renderCalendarPage();
    return;
  }
  const form = event.target.closest('#transactionFilters');
  if (!form || !event.target.closest('.transaction-table-tools')) return;
  if (event.target.matches('.multi-select-filter input[type="checkbox"]')) {
    const group = event.target.closest('.multi-select-filter');
    transactionOpenMultiFilter = event.target.name;
    const boxes = [...group.querySelectorAll('input[type="checkbox"]')];
    const allBox = boxes.find(box => box.value === 'all');
    if (event.target.value === 'all' && event.target.checked) boxes.forEach(box => { if (box !== event.target) box.checked = false; });
    if (event.target.value !== 'all' && event.target.checked && allBox) allBox.checked = false;
    if (!boxes.some(box => box.checked) && allBox) allBox.checked = true;
  }
  else {
    transactionOpenMultiFilter = '';
  }
  applyTransactionFiltersFromForm(form);
});
$('#subPageView').addEventListener('input', event => { const form = event.target.closest('#transactionFilters'); if (!form || event.target.name !== 'search') return; clearTimeout(transactionFilterTimer); transactionFilterTimer = setTimeout(() => applyTransactionFiltersFromForm(form, transactionFilter.mode || 'thisMonth', { resultsOnly:true }), 250); });
$('#subPageView').addEventListener('input', event => {
  if (event.target.id !== 'adminUserSearch') return;
  adminDirectoryFilter.search = event.target.value;
  adminDirectoryFilter.page = 1;
  refreshAdminUserResults();
});
$('#subPageView').addEventListener('change', event => {
  if (event.target.id === 'adminUserStatus') adminDirectoryFilter.status = event.target.value;
  else if (event.target.id === 'adminUserSort') adminDirectoryFilter.sort = event.target.value;
  else return;
  adminDirectoryFilter.page = 1;
  refreshAdminUserResults();
});
$('#subPageView').addEventListener('click', async event => {
  const target = event.target.closest('[data-action="toggle-admin-user"],[data-action="admin-page"],[data-action="reload-admin-users"]');
  if (!target) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (target.dataset.action === 'admin-page') {
    adminDirectoryFilter.page = Number(target.dataset.page) || 1;
    refreshAdminUserResults();
    return;
  }
  if (target.dataset.action === 'reload-admin-users') {
    adminDirectoryState = null;
    $('#subPageView').innerHTML = renderAdminPage();
    await loadAdminDirectory();
    return;
  }
  const user = adminDirectoryState?.users?.find(item => item.id === target.dataset.id);
  if (!user) return;
  const isActive = target.dataset.nextActive === 'true';
  if (!isActive && !window.confirm(`Deactivate ${user.name || user.email}? They will be signed out and asked to contact the administrator.`)) return;
  target.disabled = true;
  const response = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}/status`, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ isActive }) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) { target.disabled = false; toast(result.error || 'Could not update user access'); return; }
  await loadAdminDirectory();
  toast(isActive ? 'User activated' : 'User deactivated');
}, true);
$('#habitCheckinForm').addEventListener('change', event => {
  if (event.target.name === 'date') {
    habitCheckinDate = event.target.value || today();
    $('#habitCheckinList').innerHTML = renderHabitCheckinRows(habitCheckinDate, habitCheckinFocusId);
    initializeDatePickers($('#habitCheckinList'));
    return;
  }
  if (event.target.dataset.readingStatus) {
    const ratingField = $(`[data-reading-rating="${event.target.dataset.readingStatus}"]`);
    if (ratingField) ratingField.classList.toggle('hidden', event.target.value !== 'completed');
  }
});
$('#subPageView').addEventListener('click', event => {
  const target = event.target.closest('[data-transaction-preset]');
  if (!target) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const form = $('#transactionFilters');
  transactionFilter = {
    ...transactionFilter,
    mode:'thisMonth',
    fromMonth:currentMonthKey(),
    toMonth:currentMonthKey(),
    fromYear:currentYear(),
    toYear:currentYear(),
    search:form?.search?.value || transactionFilter.search,
    type:form?.type?.value || transactionFilter.type,
    category:selectedTransactionFilterValues(form, 'category'),
    spendGroup:selectedTransactionFilterValues(form, 'spendGroup'),
    sort:form?.sort?.value || transactionFilter.sort
  };
  $('#subPageView').innerHTML = renderTransactionsPage();
}, true);
$('#subPageView').addEventListener('click', async event => {
  const target = event.target.closest('[data-timeline-action],[data-timeline-view],[data-timeline-nav],[data-timeline-density]');
  if (!target) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (target.dataset.timelineView) { timelineView = target.dataset.timelineView; $('#subPageView').innerHTML = renderTimelinePage(); return; }
  if (target.dataset.timelineNav) { shiftTimelinePeriod(target.dataset.timelineNav === 'next' ? 1 : -1); $('#subPageView').innerHTML = renderTimelinePage(); return; }
  if (target.dataset.timelineDensity) { changeTimelineDensity(target.dataset.timelineDensity); $('#subPageView').innerHTML = renderTimelinePage(); return; }
  if (target.dataset.timelineAction === 'add') { openTimelineEventModal(); return; }
  const timelineEvent = (data.timelineEvents || []).find(item => item.id === target.dataset.id);
  if (target.dataset.timelineAction === 'edit' && timelineEvent) { openTimelineEventModal(timelineEvent); return; }
  if (target.dataset.timelineAction === 'delete') await deleteTimelineEvent(target.dataset.id);
}, true);
$('#subPageView').addEventListener('click', async event => {
  const target = event.target.closest('[data-action="toggle-loan-closed"]');
  if (!target) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const schedule = data.schedules.find(item => item.id === target.dataset.id && item.type === 'loan');
  if (!schedule) return;
  const loanClosed = target.dataset.closed !== 'true';
  const response = await fetch(`/api/schedules/${schedule.id}`, {
    method:'PUT',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({ loanClosed, loanClosedAt:loanClosed ? today() : null })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) { toast(result.error || `Could not ${loanClosed ? 'close' : 'reopen'} loan`); return; }
  await loadData();
  navigate('schedule', false);
  toast(loanClosed ? 'Loan marked closed' : 'Loan reopened');
}, true);
$('#subPageView').addEventListener('click', async event => {
  const target = event.target.closest('[data-action="toggle-schedule-archive"],[data-action="confirm-delete-schedule"]');
  if (!target) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const schedule = data.schedules.find(item => item.id === target.dataset.id);
  if (!schedule) return;
  if (target.dataset.action === 'confirm-delete-schedule') {
    openConfirmDeleteSchedule(schedule);
    return;
  }
  const archived = schedule.archived !== true;
  const response = await fetch(`/api/schedules/${schedule.id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ archived }) });
  if (!response.ok) { toast(archived ? 'Could not archive schedule' : 'Could not unarchive schedule'); return; }
  await loadData();
  navigate('schedule', false);
  toast(archived ? 'Schedule archived' : 'Schedule unarchived');
}, true);
$('#subPageView').addEventListener('click', async event => {
  const target = event.target.closest('[data-action="delete"][data-pending="true"]');
  if (!target) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  await removeOfflineTransaction(target.dataset.id);
  data.transactions = (data.transactions || []).filter(transaction => transaction.id !== target.dataset.id);
  await updateSyncStatus();
  if (activePage === 'dashboard') renderDashboard();
  else navigate(activePage, false);
  toast('Pending transaction removed');
}, true);
$('#subPageView').addEventListener('click', event => {
  const reasonSegment = event.target.closest('[data-insight-reason]');
  if (!reasonSegment) return;
  event.preventDefault();
  openExpenseReasonModal(reasonSegment.dataset.insightReason, reasonSegment.dataset.reasonLabel, reasonSegment.dataset.reasonFrom, reasonSegment.dataset.reasonTo, reasonSegment);
});
$('#subPageView').addEventListener('click', event => {
  const pageTab = event.target.closest('[data-insights-page-tab]');
  if (!pageTab) return;
  insightPageTab = pageTab.dataset.insightsPageTab;
  $('#subPageView').innerHTML = renderInsightsPage();
  $(`[data-insights-page-tab="${insightPageTab}"]`)?.focus();
});
$('#subPageView').addEventListener('click', event => {
  const fingerprintTab = event.target.closest('[data-projection-fingerprint]');
  if (!fingerprintTab) return;
  insightProjectionFingerprint = fingerprintTab.dataset.projectionFingerprint === 'week' ? 'week' : 'date';
  $('#subPageView').innerHTML = renderInsightsPage();
  $(`[data-projection-fingerprint="${insightProjectionFingerprint}"]`)?.focus();
});
$('#subPageView').addEventListener('change', event => {
  if (event.target.id === 'tradingFlowYear') {
    tradingFlowYear = event.target.value;
    $('#subPageView').innerHTML = renderInvestmentsPage();
    $('#tradingFlowYear')?.focus();
    return;
  }
  if (event.target.id === 'insightComparisonRange') {
    insightComparisonRange = event.target.value;
    const section = $('#insightsComparisonSection');
    section.outerHTML = renderInsightsComparisonSection(section.dataset.anchorMonth);
    $('#insightComparisonRange')?.focus();
    return;
  }
  if (event.target.id !== 'insightProjectionRange') return;
  insightProjectionRange = event.target.value;
  $('#subPageView').innerHTML = renderInsightsPage();
  $('#insightProjectionRange')?.focus();
});
$('#subPageView').addEventListener('click', async event => {
  const target = event.target.closest('[data-action="open-trading-flow"],[data-action="edit-trading-flow"],[data-action="delete-trading-flow"]');
  if (!target) return;
  const flow = (data.tradingFlows || []).find(item => item.id === target.dataset.id);
  if (target.dataset.action === 'open-trading-flow') { openTradingFlowModal(); return; }
  if (target.dataset.action === 'edit-trading-flow') { if (flow) openTradingFlowModal(flow); return; }
  if (!flow || !window.confirm(`Delete this ${flow.movementType === 'withdrawn' ? 'withdrawal' : 'deposit'} of ${money(flow.amount)}?`)) return;
  const response = await fetch(`/api/trading-flows/${flow.id}`, { method:'DELETE' });
  if (!response.ok) { toast('Could not delete money movement'); return; }
  await loadData();
  investmentTab = 'trading';
  navigate('investments', false);
  toast('Money movement deleted');
});
$('#subPageView').addEventListener('click', async event => { const target = event.target.closest('[data-action],[data-page],[data-range],[data-insight-preset],[data-insight-category],[data-insight-back],[data-money-flow-history-nav],[data-transaction-preset],[data-investment-tab],[data-calendar-view],[data-calendar-type],[data-calendar-date],[data-calendar-nav]'); if (!target) return; if (target.dataset.calendarView) { calendarFilter.view = target.dataset.calendarView; calendarFilter.month = calendarFilter.month || currentMonthKey(); calendarFilter.selectedDate = calendarFilter.selectedDate || today(); $('#subPageView').innerHTML = renderCalendarPage(); return; } if (target.dataset.calendarType) { calendarFilter.type = target.dataset.calendarType; $('#subPageView').innerHTML = renderCalendarPage(); return; } if (target.dataset.calendarDate) { calendarFilter.selectedDate = target.dataset.calendarDate; calendarFilter.month = target.dataset.calendarDate.slice(0, 7); $('#subPageView').innerHTML = renderCalendarPage(); return; } if (target.dataset.calendarNav) { const current = new Date(`${calendarFilter.view === 'week' ? (calendarFilter.selectedDate || today()) : `${calendarFilter.month || currentMonthKey()}-01`}T00:00:00`); const direction = target.dataset.calendarNav === 'next' ? 1 : -1; const nextDate = calendarFilter.view === 'week' ? addDays(current, direction * 7) : addMonthsToDate(current, direction); calendarFilter.selectedDate = dateKey(nextDate); calendarFilter.month = monthInputKey(nextDate); $('#subPageView').innerHTML = renderCalendarPage(); return; } if (target.dataset.moneyFlowHistoryNav) { moneyFlowHistoryOffset = target.dataset.moneyFlowHistoryNav === 'back' ? Math.min(8, moneyFlowHistoryOffset + 3) : Math.max(0, moneyFlowHistoryOffset - 3); $('#subPageView').innerHTML = renderInsightsPage(); return; } if (target.dataset.insightCategory) { insightCategoryDrill = target.dataset.insightCategory; $('#subPageView').innerHTML = renderInsightsPage(); return; } if (target.dataset.insightBack) { insightCategoryDrill = ''; $('#subPageView').innerHTML = renderInsightsPage(); return; } if (target.dataset.insightPreset === 'thisMonth') { insightFilter = { mode:'thisMonth' }; insightCategoryDrill = ''; moneyFlowHistoryOffset = 0; $('#subPageView').innerHTML = renderInsightsPage(); return; } if (target.dataset.investmentTab) { investmentTab = target.dataset.investmentTab; $('#subPageView').innerHTML = renderInvestmentsPage(); return; } if (target.dataset.transactionPreset === 'thisMonth') { const form = $('#transactionFilters'); transactionFilter = { ...transactionFilter, mode:'thisMonth', fromMonth:currentMonthKey(), toMonth:currentMonthKey(), fromYear:currentYear(), toYear:currentYear(), search:form?.search?.value || transactionFilter.search, type:form?.type?.value || transactionFilter.type, category:selectedTransactionFilterValues(form, 'category'), spendGroup:selectedTransactionFilterValues(form, 'spendGroup'), payment:form?.payment?.value || transactionFilter.payment || 'all', sort:form?.sort?.value || transactionFilter.sort }; $('#subPageView').innerHTML = renderTransactionsPage(); return; } if (target.dataset.page) { navigate(target.dataset.page); if (target.dataset.page === 'dashboard') await refreshData(); return; } const action = target.dataset.action; if (!action) return; if (action === 'open-credit-card-modal') { openCreditCardModal(); return; } if (action === 'credit-card-view-all') { $('#creditCardHistoryPanel')?.scrollIntoView({ behavior:'smooth', block:'start' }); $('#creditCardHistoryPanel')?.classList.add('panel-highlight'); setTimeout(() => $('#creditCardHistoryPanel')?.classList.remove('panel-highlight'), 1200); return; } if (action === 'credit-card-manage') { openCreditCardModal(); return; } if (action === 'toggle-credit-card-active') { const card = data.creditCards.find(item => item.id === target.dataset.id); if (!card) return; const response = await fetch(`/api/credit-cards/${card.id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ active:card.active === false }) }); if (!response.ok) { toast('Could not update card'); return; } await loadData(); navigate('creditCard', false); toast(card.active === false ? 'Card activated' : 'Card deactivated'); return; } if (action === 'sleep-range') { habitSleepRange = target.dataset.range || 'daily'; $('#subPageView').innerHTML = renderHabitInsightsPage(); return; } if (action === 'open-habit-modal') { openHabitModal(); return; } if (action === 'open-habit-checkin') { openHabitCheckinModal(target.dataset.date || today(), target.dataset.id || ''); return; } if (action === 'edit-habit') { const habit = data.habits.find(item => item.id === target.dataset.id); if (habit) openHabitModal(habit); return; } if (action === 'toggle-habit-active') { const habit = data.habits.find(item => item.id === target.dataset.id); if (!habit) return; const response = await fetch(`/api/habits/${habit.id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ active:habit.active === false }) }); if (!response.ok) { toast('Could not update habit'); return; } await loadData(); navigate('habitManage', false); toast(habit.active === false ? 'Habit activated' : 'Habit paused'); return; } if (action === 'confirm-delete-habit') { const habit = data.habits.find(item => item.id === target.dataset.id); if (habit) openConfirmDeleteHabit(habit); return; } if (action === 'delete-habit-log') { const response = await fetch(`/api/habit-logs/${target.dataset.id}/${target.dataset.date}`, { method:'DELETE' }); if (!response.ok) { toast('Could not delete check-in'); return; } await loadData(); navigate('habitCheckins', false); toast('Check-in deleted'); return; } if (action === 'toggle-habit') { const habit = data.habits.find(item => item.id === target.dataset.id); if (!habit) return; const done = habitCompleted(habit); await saveHabitLog(habit, done ? 0 : Number(habit.target || 1), !done); return; } if (action === 'log-habit') { const habit = data.habits.find(item => item.id === target.dataset.id); if (!habit) return; const current = habitLog(habit.id)?.value || ''; const value = window.prompt(`Enter ${habit.name} value (${habit.unit || 'value'})`, current); if (value === null) return; await saveHabitLog(habit, value); return; } if (action === 'open-stock-trade') { openStockTradeModal({ symbol:target.dataset.symbol || '', companyName:target.dataset.company || '', tradeType:target.dataset.tradeType || 'buy', currentPrice:target.dataset.currentPrice || '' }); return; } if (action === 'delete-stock-trade') { if (!window.confirm('Delete this stock trade?')) return; const response = await fetch(`/api/stock-trades/${target.dataset.id}`, { method:'DELETE' }); if (!response.ok) { toast('Could not delete stock trade'); return; } await loadData(); investmentTab='stocks'; navigate('investments', false); toast('Stock trade deleted'); return; } if (action === 'schedule-tab') { scheduleTab = target.dataset.tab || 'expense'; $('#subPageView').innerHTML = renderSubPage('schedule'); return; } if (action === 'logout') { await logout(); return; } if (action === 'refresh-profile') { await refreshData(); return; } if (action === 'open-add' || action === 'open-schedule') { openModal(activePage === 'investments' ? 'investment' : activePage === 'schedule' ? scheduleTab : 'expense'); if (activePage === 'investments' || action === 'open-schedule') { $('[name="recurring"]').checked = true; updateDetailSections(); } } if (action === 'export') exportData(); if (action === 'skip-schedule') toast('This schedule was skipped once'); if (action === 'edit') { const transaction = data.transactions.find(item => item.id === target.dataset.id); if (transaction) openModal(transaction.type, transaction); } if (action === 'delete') { const transaction = data.transactions.find(item => item.id === target.dataset.id); if (!transaction || !window.confirm(`Delete ${transaction.subcategory || transaction.category} for ${money(transaction.amount)}?`)) return; const response = await fetch(`/api/transactions/${transaction.id}`, { method:'DELETE' }); if (!response.ok) { toast('Could not delete transaction'); return; } data = await (await fetch('/api/data')).json(); navigate('transactions', false); toast('Transaction deleted'); } if (action === 'edit-schedule') { const response = await fetch(`/api/schedules/${target.dataset.id}`); if (!response.ok) { toast('Could not load the latest schedule'); return; } openScheduleModal(await response.json()); } if (action === 'open-category-modal') { openCategoryModal(); return; } if (action === 'edit-category') { const category = data.categories.find(item => item.id === target.dataset.id); if (category) openCategoryModal(category); return; } });
$('#subPageView').addEventListener('click', event => {
  const target = event.target.closest('[data-action="habit-activity-range"]');
  if (!target) return;
  habitActivityRange = ['last7','last30','all'].includes(target.dataset.range) ? target.dataset.range : 'last7';
  $('#subPageView').innerHTML = renderHabitsPage();
});
$('#subPageView').addEventListener('click', event => {
  const target = event.target.closest('[data-action="edit-reading-book"]');
  if (!target) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  openReadingBookModal(Number(target.dataset.bookIndex));
}, true);
$('#subPageView').addEventListener('click', event => {
  const target = event.target.closest('[data-action="credit-card-view-all"]');
  if (!target) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  $('#creditCardHistoryPanel')?.scrollIntoView({ behavior:'smooth', block:'start' });
  $('#creditCardHistoryPanel')?.classList.add('panel-highlight');
  setTimeout(() => $('#creditCardHistoryPanel')?.classList.remove('panel-highlight'), 1200);
}, true);
$('#subPageView').addEventListener('click', event => {
  const target = event.target.closest('[data-calendar-comparison-nav]');
  if (!target) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  calendarComparisonOffset = target.dataset.calendarComparisonNav === 'back' ? Math.min(8, calendarComparisonOffset + 3) : Math.max(0, calendarComparisonOffset - 3);
  $('#subPageView').innerHTML = renderCalendarPage();
}, true);
$('#subPageView').addEventListener('click', event => {
  const target = event.target.closest('[data-action="edit-credit-card"],[data-action="change-credit-card-product"],[data-action="update-credit-card-bill"],[data-action="edit-credit-card-bill"]');
  if (!target) return;
  const card = data.creditCards.find(item => item.id === target.dataset.id);
  if (!card) return;
  if (target.dataset.action === 'change-credit-card-product') openCreditCardProductChangeModal(card);
  else if (target.dataset.action === 'update-credit-card-bill') openCreditCardBillModal(card);
  else if (target.dataset.action === 'edit-credit-card-bill') openCreditCardBillModal(card, creditCardBills(card).find(bill => bill.month === target.dataset.month));
  else openCreditCardModal(card);
});
function updateBareMinimumBufferEditor(form) {
  if (!form) return;
  const mode = form.elements.bareMinimumBufferMode?.value || 'none';
  const valueInput = form.elements.bareMinimumBufferValue;
  const value = Math.max(0, Number(valueInput?.value || 0));
  const label = $('#bareMinimumBufferValueLabel');
  const preview = $('#bareMinimumBufferPreview');
  if (valueInput) {
    valueInput.disabled = mode === 'none';
    if (mode === 'percentage') valueInput.max = '100';
    else valueInput.removeAttribute('max');
  }
  if (label) label.childNodes[0].textContent = mode === 'fixed' ? 'Buffer amount (₹)' : 'Buffer percentage (%)';
  if (preview) preview.textContent = mode === 'percentage'
    ? `A ₹60,000 required baseline becomes ${money(60000 * (1 + Math.min(100, value) / 100))}.`
    : mode === 'fixed'
      ? `A ₹60,000 required baseline becomes ${money(60000 + value)}.`
      : 'No buffer is currently added to the required baseline.';
}
$('#subPageView').addEventListener('submit', async event => {
  if (!['budgetSettingsForm','minimumReasonsSettingsForm','profileForm'].includes(event.target.id)) return;
  event.preventDefault();
  if (event.target.id === 'profileForm') { await submitProfile(event); return; }
  const form = new FormData(event.target);
  if (event.target.id === 'minimumReasonsSettingsForm') {
    const settings = normalizeSettings(data.settings);
    const bareMinimumExpenseReasons = form.getAll('bareMinimumExpenseReasons').map(value => String(value));
    const bareMinimumBufferMode = String(form.get('bareMinimumBufferMode') || 'none');
    const bareMinimumBufferValue = Math.max(0, Number(form.get('bareMinimumBufferValue') || 0));
    const response = await fetch('/api/settings', { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ ...settings, bareMinimumExpenseReasons, bareMinimumBufferMode, bareMinimumBufferValue }) });
    const result = await response.json();
    if (!response.ok) { toast(result.error || 'Could not save bare minimum settings'); return; }
    await loadData();
    navigate('settings', false);
    toast('Bare minimum calculation updated');
    return;
  }
  if (event.target.id === 'budgetSettingsForm') {
    const settings = normalizeSettings(data.settings);
    const overrideMonthInput = event.target.querySelector('[name="overrideMonth"]');
    const overrideMonth = normalizeMonthValue(form.get('overrideMonth'), overrideMonthInput?._flatpickr?.selectedDates?.[0]);
    const overrideAmount = Number(form.get('overrideAmount'));
    const monthlyBudgetOverrides = { ...settings.monthlyBudgetOverrides };
    if (overrideMonth) {
      if (overrideAmount > 0) monthlyBudgetOverrides[overrideMonth] = overrideAmount;
      else delete monthlyBudgetOverrides[overrideMonth];
    }
    const response = await fetch('/api/settings', { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ monthlyExpenseBudget:Number(form.get('monthlyExpenseBudget')), monthlyBudgetOverrides, bareMinimumExpenseReasons:settings.bareMinimumExpenseReasons, bareMinimumBufferMode:settings.bareMinimumBufferMode, bareMinimumBufferValue:settings.bareMinimumBufferValue }) });
    const result = await response.json();
    if (!response.ok) { toast(result.error || 'Could not save budget settings'); return; }
    await loadData();
    navigate('settings', false);
    toast('Budget target saved');
    return;
  }
});
$('#subPageView').addEventListener('change', event => {
  if (event.target.matches('#minimumReasonsSettingsForm input[name="bareMinimumExpenseReasons"]')) {
    const form = event.target.form;
    const count = form?.querySelectorAll('input[name="bareMinimumExpenseReasons"]:checked').length || 0;
    const label = $('#bareMinimumReasonCount');
    if (label) label.textContent = `${count} selected`;
    return;
  }
  if (event.target.matches('#minimumReasonsSettingsForm select[name="bareMinimumBufferMode"]')) updateBareMinimumBufferEditor(event.target.form);
});
$('#subPageView').addEventListener('input', event => {
  if (event.target.matches('#minimumReasonsSettingsForm input[name="bareMinimumBufferValue"]')) updateBareMinimumBufferEditor(event.target.form);
});
$('#subPageView').addEventListener('click', event => { const target = event.target.closest('[data-range]'); if (!target || target.dataset.action || activePage !== 'outflow') return; const range = target.dataset.range; const now = new Date(); const month = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`; const dates = reportDates(); const from = range === 'this-month' ? `${month}-01` : dates.from; const to = range === 'this-month' ? `${month}-${String(new Date(now.getFullYear(), now.getMonth()+1, 0).getDate()).padStart(2,'0')}` : dates.to; $('#subPageView').innerHTML = renderOutflowReport(from, to); });
$('#subPageView').addEventListener('submit', event => { if (!['outflowFilters','insightFilters','transactionFilters'].includes(event.target.id)) return; event.preventDefault(); const form = new FormData(event.target); if (event.target.id === 'transactionFilters') { applyTransactionFiltersFromForm(event.target, event.submitter?.dataset.transactionMode || transactionFilter.mode || 'thisMonth'); return; } if (event.target.id === 'insightFilters') { const mode = event.submitter?.dataset.insightMode || 'monthRange'; const fromMonth = form.get('fromMonth'); const toMonth = form.get('toMonth'); const fromYear = form.get('fromYear'); const toYear = form.get('toYear'); insightFilter = mode === 'yearRange' ? { mode, fromYear, toYear, fromMonth, toMonth } : { mode, fromMonth, toMonth, fromYear, toYear }; insightCategoryDrill = ''; moneyFlowHistoryOffset = 0; $('#subPageView').innerHTML = renderInsightsPage(); return; } $('#subPageView').innerHTML = renderOutflowReport(form.get('from'), form.get('to')); });
$('#subPageView').addEventListener('click', event => {
  const target = event.target.closest('[data-action="open-investment-growth"]');
  if (!target) return;
  const schedule = (data.schedules || []).find(item => item.id === target.dataset.id && item.type === 'investment');
  if (schedule) openInvestmentGrowthModal(schedule, target);
});
new MutationObserver(() => initializeDatePickers($('#subPageView'))).observe($('#subPageView'), { childList:true, subtree:true });
window.addEventListener('popstate', () => navigate(window.ExpensoRouter.pageFromLocation(), false));
const topbar = document.querySelector('.topbar');
function updateTopbarScrollState() { topbar?.classList.toggle('is-scrolled', window.scrollY > 12); }
window.addEventListener('scroll', updateTopbarScrollState, { passive:true });
updateTopbarScrollState();
window.addEventListener('online', async () => {
  await syncPendingTransactions();
  if (activePage === 'dashboard') renderDashboard();
  else navigate(activePage, false);
});
window.addEventListener('offline', () => updateSyncStatus());

async function bootstrap() {
  showBootGate();
  try {
    const auth = await checkAuth();
    if (!auth.authenticated) { showAuthGate(); if (auth.error) $('#authError').textContent = auth.error; return; }
    currentUser = auth.user;
    await syncPendingTransactions({ silent:true, skipReload:true });
    await loadData();
    updateCategoryOptions();
    renderDashboard();
    navigate(window.ExpensoRouter.pageFromLocation(), false);
    showAppShell();
    maybeOpenMobileStartupTransactionModal();
  }
  catch (error) {
    console.error(error);
    $('#syncLabel').textContent = 'Authentication unavailable';
    showAuthGate();
    $('#authError').textContent='Start the API and check the sync connection.';
  }
}

updateCategoryOptions(); updatePrivacyButton(); initializeDatePickers(document); bootstrap();
