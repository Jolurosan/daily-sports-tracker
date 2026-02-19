const STORAGE_KEYS = {
  sportTypes: 'sportTracker.sportTypes',
  activities: 'sportTracker.activities',
  theme: 'sportTracker.theme',
};

const DEFAULT_SPORT_TYPES = [
  { name: 'Personal Training', pointsPerMinute: 3 },
  { name: 'Running', pointsPerMinute: 2 },
  { name: 'Walk', pointsPerMinute: 1 },
  { name: 'Ring Fit', pointsPerMinute: 2 },
];

const DEFAULT_POINTS_BY_NAME = DEFAULT_SPORT_TYPES.reduce(
  (accumulator, sportType) => {
    accumulator[sportType.name.toLowerCase()] = sportType.pointsPerMinute;
    return accumulator;
  },
  {},
);

const form = document.getElementById('activity-form');
const themeToggleButton = document.getElementById('themeToggle');
const dateInput = document.getElementById('activityDate');
const datePickerWrapper = document.getElementById('datePickerWrapper');
const openDatePickerButton = document.getElementById('openDatePicker');
const datePickerPanel = document.getElementById('datePickerPanel');
const datePickerPrevMonthButton = document.getElementById('datePickerPrevMonth');
const datePickerNextMonthButton = document.getElementById('datePickerNextMonth');
const datePickerMonthLabel = document.getElementById('datePickerMonthLabel');
const datePickerGrid = document.getElementById('datePickerGrid');
const sportTypeSelect = document.getElementById('sportType');
const durationInput = document.getElementById('duration');
const newSportNameInput = document.getElementById('newSportName');
const newSportPointsInput = document.getElementById('newSportPoints');
const addSportButton = document.getElementById('add-sport-btn');

const viewSwitch = document.getElementById('viewSwitch');
const summaryDateLabel = document.getElementById('summaryDateLabel');
const totalActivitiesElement = document.getElementById('totalActivities');
const totalMinutesElement = document.getElementById('totalMinutes');
const totalPointsElement = document.getElementById('totalPoints');
const prevMonthButton = document.getElementById('prevMonth');
const nextMonthButton = document.getElementById('nextMonth');
const calendarMonthLabel = document.getElementById('calendarMonthLabel');
const calendarGrid = document.getElementById('calendarGrid');
const activityListTitle = document.getElementById('activityListTitle');
const activitiesContainer = document.getElementById('activities');
const DISPLAY_LOCALE = 'en-GB';

let selectedDate = toIsoDate(new Date());
let selectedView = 'day';
let currentCalendarMonth = new Date(
  new Date(selectedDate).getFullYear(),
  new Date(selectedDate).getMonth(),
  1,
);
let datePickerMonth = new Date(
  new Date(selectedDate).getFullYear(),
  new Date(selectedDate).getMonth(),
  1,
);

function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getSavedTheme() {
  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  if (savedTheme === 'light' || savedTheme === 'dark') {
    return savedTheme;
  }

  return 'dark';
}

function applyTheme(theme) {
  const resolvedTheme = theme === 'light' ? 'light' : 'dark';
  document.body.setAttribute('data-theme', resolvedTheme);
  localStorage.setItem(STORAGE_KEYS.theme, resolvedTheme);

  if (themeToggleButton) {
    themeToggleButton.textContent =
      resolvedTheme === 'dark' ? '☀ Light mode' : '🌙 Dark mode';
  }
}

function createActivityId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `activity-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

function normalizePoints(value, fallback = 1) {
  const points = Number(value);
  if (!Number.isFinite(points) || points <= 0) {
    return fallback;
  }

  return points;
}

function toIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDate(value) {
  const parts = value.split('-').map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) {
    return null;
  }

  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

function formatIsoToEuropean(isoDate) {
  const date = parseIsoDate(isoDate);
  if (!date) {
    return isoDate;
  }

  return `${String(date.getDate()).padStart(2, '0')}/${String(
    date.getMonth() + 1,
  ).padStart(2, '0')}/${date.getFullYear()}`;
}

function parseEuropeanDate(value) {
  const input = String(value || '').trim();
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input);
  if (!match) {
    return null;
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return toIsoDate(date);
}

function weekStringToDate(value) {
  const match = /^(\d{4})-W(\d{2})$/.exec(value || '');
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const week = Number(match[2]);
  if (!Number.isFinite(year) || !Number.isFinite(week) || week < 1 || week > 53) {
    return null;
  }

  const januaryFourth = new Date(year, 0, 4);
  const januaryFourthDay = januaryFourth.getDay() || 7;
  const mondayOfFirstWeek = new Date(januaryFourth);
  mondayOfFirstWeek.setDate(januaryFourth.getDate() - januaryFourthDay + 1);

  const target = new Date(mondayOfFirstWeek);
  target.setDate(mondayOfFirstWeek.getDate() + (week - 1) * 7);
  return target;
}

function showDatePicker() {
  datePickerPanel.hidden = false;
  renderDatePicker();
}

function hideDatePicker() {
  datePickerPanel.hidden = true;
}

function setDateInputFromIso(isoDate) {
  dateInput.value = formatIsoToEuropean(isoDate);
}

function renderDatePicker() {
  const year = datePickerMonth.getFullYear();
  const month = datePickerMonth.getMonth();
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);
  const firstDayIndex = (monthStart.getDay() + 6) % 7;

  datePickerMonthLabel.textContent = monthStart.toLocaleDateString(DISPLAY_LOCALE, {
    year: 'numeric',
    month: 'long',
  });

  datePickerGrid.innerHTML = '';

  for (let index = 0; index < firstDayIndex; index += 1) {
    const empty = document.createElement('div');
    empty.className = 'date-picker-empty';
    datePickerGrid.appendChild(empty);
  }

  const inputIsoDate = parseEuropeanDate(dateInput.value) || selectedDate;

  for (let day = 1; day <= monthEnd.getDate(); day += 1) {
    const date = new Date(year, month, day);
    const iso = toIsoDate(date);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'date-picker-day';
    button.textContent = String(day);
    if (iso === inputIsoDate) {
      button.classList.add('is-selected');
    }

    button.addEventListener('click', () => {
      setDateInputFromIso(iso);
      hideDatePicker();
    });

    datePickerGrid.appendChild(button);
  }
}

function getSportTypes() {
  const savedTypes = readJson(STORAGE_KEYS.sportTypes, []);
  let normalized;

  if (!Array.isArray(savedTypes) || savedTypes.length === 0) {
    normalized = [...DEFAULT_SPORT_TYPES];
    saveJson(STORAGE_KEYS.sportTypes, normalized);
    return normalized;
  }

  if (typeof savedTypes[0] === 'string') {
    normalized = savedTypes
      .map((name) => String(name || '').trim())
      .filter((name) => Boolean(name))
      .map((name) => ({
        name,
        pointsPerMinute: normalizePoints(DEFAULT_POINTS_BY_NAME[name.toLowerCase()], 1),
      }));
  } else {
    normalized = savedTypes
      .map((item) => ({
        name: String(item?.name || '').trim(),
        pointsPerMinute: normalizePoints(item?.pointsPerMinute, 1),
      }))
      .filter((item) => Boolean(item.name));
  }

  if (normalized.length === 0) {
    normalized = [...DEFAULT_SPORT_TYPES];
  }

  saveJson(STORAGE_KEYS.sportTypes, normalized);
  return normalized;
}

function getSportTypeByName(name) {
  const target = String(name || '').toLowerCase();
  const sportTypes = getSportTypes();
  return sportTypes.find((sportType) => sportType.name.toLowerCase() === target) || null;
}

function getActivities() {
  const saved = readJson(STORAGE_KEYS.activities, []);
  if (!Array.isArray(saved)) {
    return [];
  }

  const normalized = saved
    .map((activity) => {
      const sportType = String(activity?.sportType || '').trim();
      if (!sportType) {
        return null;
      }

      let date = String(activity?.date || '').trim();
      if (!date && activity?.week) {
        const convertedWeekDate = weekStringToDate(String(activity.week));
        date = convertedWeekDate ? toIsoDate(convertedWeekDate) : '';
      }

      if (!date) {
        return null;
      }

      const parsedDate = parseIsoDate(date);
      if (!parsedDate) {
        return null;
      }

      const duration = Number(activity?.duration);
      if (!Number.isFinite(duration) || duration < 1) {
        return null;
      }

      const storedSportType = getSportTypeByName(sportType);
      const pointsPerMinute = normalizePoints(
        activity?.pointsPerMinute,
        storedSportType?.pointsPerMinute || 1,
      );
      const id =
        typeof activity?.id === 'string' && activity.id.trim()
          ? activity.id.trim()
          : createActivityId();

      return {
        id,
        date: toIsoDate(parsedDate),
        sportType,
        duration,
        pointsPerMinute,
        totalPoints: Math.round(duration * pointsPerMinute),
      };
    })
    .filter((activity) => activity !== null);

  saveJson(STORAGE_KEYS.activities, normalized);
  return normalized;
}

function deleteActivityById(activityId) {
  const activities = getActivities();
  const updated = activities.filter((activity) => activity.id !== activityId);
  saveJson(STORAGE_KEYS.activities, updated);
}

function renderSportTypes() {
  const sportTypes = getSportTypes();
  sportTypeSelect.innerHTML = '';

  sportTypes.forEach((sportType) => {
    const option = document.createElement('option');
    option.value = sportType.name;
    option.textContent = `${sportType.name} (${sportType.pointsPerMinute} pts/min)`;
    sportTypeSelect.appendChild(option);
  });
}

function getRangeForView(view, anchorDate) {
  const date = parseIsoDate(anchorDate);
  if (!date) {
    return null;
  }

  if (view === 'day') {
    const iso = toIsoDate(date);
    return {
      start: iso,
      end: iso,
      label: date.toLocaleDateString(DISPLAY_LOCALE, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    };
  }

  if (view === 'week') {
    const day = date.getDay() || 7;
    const startDate = new Date(date);
    startDate.setDate(date.getDate() - day + 1);

    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);

    return {
      start: toIsoDate(startDate),
      end: toIsoDate(endDate),
      label: `${startDate.toLocaleDateString(DISPLAY_LOCALE)} - ${endDate.toLocaleDateString(DISPLAY_LOCALE)}`,
    };
  }

  const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
  const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);

  return {
    start: toIsoDate(startDate),
    end: toIsoDate(endDate),
    label: date.toLocaleDateString(DISPLAY_LOCALE, { year: 'numeric', month: 'long' }),
  };
}

function renderSummaryAndList() {
  const activities = getActivities();
  const range = getRangeForView(selectedView, selectedDate);
  if (!range) {
    return;
  }

  const filteredActivities = activities
    .filter((activity) => activity.date >= range.start && activity.date <= range.end)
    .sort((a, b) => b.date.localeCompare(a.date));

  const totalMinutes = filteredActivities.reduce(
    (accumulator, activity) => accumulator + activity.duration,
    0,
  );
  const totalPoints = filteredActivities.reduce(
    (accumulator, activity) => accumulator + activity.totalPoints,
    0,
  );

  summaryDateLabel.textContent =
    selectedView.charAt(0).toUpperCase() + selectedView.slice(1) + `: ${range.label}`;
  totalActivitiesElement.textContent = String(filteredActivities.length);
  totalMinutesElement.textContent = String(totalMinutes);
  totalPointsElement.textContent = String(totalPoints);

  activityListTitle.textContent =
    selectedView.charAt(0).toUpperCase() + selectedView.slice(1) + ' Activities';
  activitiesContainer.innerHTML = '';

  if (filteredActivities.length === 0) {
    activitiesContainer.textContent = 'No activities for this period.';
    return;
  }

  filteredActivities.forEach((activity) => {
    const weekGroup = document.createElement('div');
    weekGroup.className = 'week-group';

    const title = document.createElement('strong');
    title.textContent = `${formatIsoToEuropean(activity.date)} - ${activity.sportType}`;

    const list = document.createElement('ul');
    const listItem = document.createElement('li');
    listItem.textContent = `${activity.duration} min × ${activity.pointsPerMinute} pts/min = ${activity.totalPoints} points`;
    list.appendChild(listItem);

    weekGroup.appendChild(title);
    weekGroup.appendChild(list);

    if (selectedView === 'day') {
      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'delete-activity-btn';
      deleteButton.textContent = 'Delete';
      deleteButton.addEventListener('click', () => {
        deleteActivityById(activity.id);
        renderCalendar();
        renderSummaryAndList();
      });
      weekGroup.appendChild(deleteButton);
    }

    activitiesContainer.appendChild(weekGroup);
  });
}

function renderViewSwitch() {
  const buttons = viewSwitch.querySelectorAll('button[data-view]');
  buttons.forEach((button) => {
    if (button.dataset.view === selectedView) {
      button.classList.add('is-active');
    } else {
      button.classList.remove('is-active');
    }
  });
}

function renderCalendar() {
  const year = currentCalendarMonth.getFullYear();
  const month = currentCalendarMonth.getMonth();
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);
  const firstDayIndex = (monthStart.getDay() + 6) % 7;

  calendarMonthLabel.textContent = monthStart.toLocaleDateString(DISPLAY_LOCALE, {
    year: 'numeric',
    month: 'long',
  });

  const activities = getActivities();
  const dayStats = activities.reduce((accumulator, activity) => {
    if (!accumulator[activity.date]) {
      accumulator[activity.date] = { activities: 0, points: 0 };
    }

    accumulator[activity.date].activities += 1;
    accumulator[activity.date].points += activity.totalPoints;
    return accumulator;
  }, {});

  calendarGrid.innerHTML = '';

  for (let index = 0; index < firstDayIndex; index += 1) {
    const empty = document.createElement('div');
    empty.className = 'calendar-empty';
    calendarGrid.appendChild(empty);
  }

  for (let day = 1; day <= monthEnd.getDate(); day += 1) {
    const date = new Date(year, month, day);
    const iso = toIsoDate(date);
    const stats = dayStats[iso];

    const dayButton = document.createElement('button');
    dayButton.type = 'button';
    dayButton.className = 'calendar-day';
    if (iso === selectedDate) {
      dayButton.classList.add('is-selected');
    }
    if (stats) {
      dayButton.classList.add('has-activity');
    }

    const dayNumber = document.createElement('span');
    dayNumber.className = 'day-number';
    dayNumber.textContent = String(day);

    const dayMeta = document.createElement('span');
    dayMeta.className = 'day-meta';
    dayMeta.textContent = stats
      ? `${stats.activities} act · ${stats.points} pts`
      : 'No activity';

    dayButton.appendChild(dayNumber);
    dayButton.appendChild(dayMeta);

    dayButton.addEventListener('click', () => {
      selectedDate = iso;
      renderCalendar();
      renderSummaryAndList();
    });

    calendarGrid.appendChild(dayButton);
  }
}

addSportButton.addEventListener('click', () => {
  const normalized = String(newSportNameInput.value || '').trim();
  if (!normalized) {
    window.alert('Please enter a sport name.');
    return;
  }

  const pointsPerMinute = normalizePoints(newSportPointsInput.value, 0);
  if (pointsPerMinute <= 0) {
    window.alert('Points per minute must be a number greater than 0.');
    return;
  }

  const sportTypes = getSportTypes();
  const exists = sportTypes.some(
    (sportType) => sportType.name.toLowerCase() === normalized.toLowerCase(),
  );

  if (exists) {
    window.alert('This sport type already exists.');
    return;
  }

  const updated = [...sportTypes, { name: normalized, pointsPerMinute }];
  saveJson(STORAGE_KEYS.sportTypes, updated);
  renderSportTypes();
  sportTypeSelect.value = normalized;
  newSportNameInput.value = '';
  newSportPointsInput.value = '';
});

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const date = parseEuropeanDate(dateInput.value);
  const sportTypeName = sportTypeSelect.value;
  const duration = Number(durationInput.value);
  const sportType = getSportTypeByName(sportTypeName);

  if (!date || !sportType || !Number.isFinite(duration) || duration < 1) {
    if (!date) {
      window.alert('Please enter the date in dd/MM/yyyy format.');
    }
    return;
  }

  const activities = getActivities();
  activities.push({
    id: createActivityId(),
    date,
    sportType: sportType.name,
    duration,
    pointsPerMinute: sportType.pointsPerMinute,
    totalPoints: Math.round(duration * sportType.pointsPerMinute),
  });

  saveJson(STORAGE_KEYS.activities, activities);
  selectedDate = date;
  currentCalendarMonth = new Date(
    new Date(date).getFullYear(),
    new Date(date).getMonth(),
    1,
  );
  durationInput.value = '';
  renderCalendar();
  renderSummaryAndList();
});

viewSwitch.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-view]');
  if (!button) {
    return;
  }

  const nextView = button.dataset.view;
  if (!nextView || nextView === selectedView) {
    return;
  }

  selectedView = nextView;
  renderViewSwitch();
  renderSummaryAndList();
});

prevMonthButton.addEventListener('click', () => {
  currentCalendarMonth = new Date(
    currentCalendarMonth.getFullYear(),
    currentCalendarMonth.getMonth() - 1,
    1,
  );
  renderCalendar();
});

nextMonthButton.addEventListener('click', () => {
  currentCalendarMonth = new Date(
    currentCalendarMonth.getFullYear(),
    currentCalendarMonth.getMonth() + 1,
    1,
  );
  renderCalendar();
});

if (themeToggleButton) {
  themeToggleButton.addEventListener('click', () => {
    const nextTheme = document.body.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    applyTheme(nextTheme);
  });
}

openDatePickerButton.addEventListener('click', () => {
  const currentInputDate = parseEuropeanDate(dateInput.value) || selectedDate;
  const parsed = parseIsoDate(currentInputDate);
  if (parsed) {
    datePickerMonth = new Date(parsed.getFullYear(), parsed.getMonth(), 1);
  }

  showDatePicker();
});

dateInput.addEventListener('focus', () => {
  const currentInputDate = parseEuropeanDate(dateInput.value) || selectedDate;
  const parsed = parseIsoDate(currentInputDate);
  if (parsed) {
    datePickerMonth = new Date(parsed.getFullYear(), parsed.getMonth(), 1);
  }

  showDatePicker();
});

datePickerPrevMonthButton.addEventListener('click', () => {
  datePickerMonth = new Date(datePickerMonth.getFullYear(), datePickerMonth.getMonth() - 1, 1);
  renderDatePicker();
});

datePickerNextMonthButton.addEventListener('click', () => {
  datePickerMonth = new Date(datePickerMonth.getFullYear(), datePickerMonth.getMonth() + 1, 1);
  renderDatePicker();
});

document.addEventListener('click', (event) => {
  if (!datePickerWrapper.contains(event.target)) {
    hideDatePicker();
  }
});

function setCurrentDate() {
  setDateInputFromIso(selectedDate);
}

renderSportTypes();
renderViewSwitch();
renderCalendar();
renderSummaryAndList();
setCurrentDate();
applyTheme(getSavedTheme());

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch(() => {
      return null;
    });
  });
}
