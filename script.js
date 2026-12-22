'use strict';

const STORAGE_KEY = 'classRescueState_v1';
const SLOTS = [10, 11, 12];
const TEACHER_QUALIFICATIONS = {
  Patil: ['DSA'],
  Deshmukh: ['DSA', 'Maths'],
  Joshi: ['Maths'],
  Kulkarni: ['DBMS Lab']
};
const TEACHER_AVAILABILITY = {
  Joshi: [[10, 12]],
  Deshmukh: [[11, 13]],
  Kulkarni: [[12, 13]]
};
const ROOM_AVAILABILITY = {
  'Room 303': [[10, 13]],
  'Lab 1': [[12, 13]]
};
const INITIAL_TIMETABLE = [
  { id: 'class-1', start: 10, end: 11, className: 'SY-A', subject: 'DSA', teacher: 'Patil', room: 'Room 301', modified: false },
  { id: 'class-2', start: 11, end: 12, className: 'SY-A', subject: 'DBMS Lab', teacher: 'Kulkarni', room: 'Lab 2', modified: false },
  { id: 'class-3', start: 11, end: 12, className: 'SY-B', subject: 'DSA', teacher: 'Patil', room: 'Room 302', modified: false },
  { id: 'class-4', start: 12, end: 13, className: 'SY-B', subject: 'Maths', teacher: 'Joshi', room: 'Room 302', modified: false }
];
const DEMOS = {
  patil: 'Patil sir is on leave after 11',
  lab: 'Lab 2 PCs are down today',
  room: 'Room 301 is unavailable today'
};

function freshState() {
  return {
    timetable: INITIAL_TIMETABLE.map((entry) => ({ ...entry })),
    notifications: [],
    activity: [
      { title: 'Today’s timetable is ready', detail: '4 classes · 10:00 AM–1:00 PM', time: 'Just now', kind: 'blue' },
      { title: 'Free periods confirmed', detail: '3 teachers and 2 rooms available', time: 'Today', kind: 'green' }
    ],
    disruptions: []
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshState();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.timetable) || !Array.isArray(parsed.notifications) ||
        !Array.isArray(parsed.activity) || !Array.isArray(parsed.disruptions)) {
      throw new Error('Saved timetable data is incomplete.');
    }
    return parsed;
  } catch (error) {
    console.error('Could not load saved ClassRescue data:', error);
    return freshState();
  }
}

let state = loadState();
let currentPlan = null;
let toastTimer;

const elements = {
  views: [...document.querySelectorAll('.view')],
  navLinks: [...document.querySelectorAll('[data-nav]')],
  input: document.getElementById('disruption-input'),
  form: document.getElementById('disruption-form'),
  formStatus: document.getElementById('form-status'),
  preview: document.getElementById('recovery-preview'),
  toastRegion: document.getElementById('toast-region')
};

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error('Could not save ClassRescue data:', error);
    showToast('Changes are active for this session, but local storage could not save them.', 'error');
    return false;
  }
}

function showToast(message, type = '') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`.trim();
  toast.textContent = message;
  elements.toastRegion.append(toast);
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.remove(), 3800);
}

function setFormStatus(message, type = '') {
  elements.formStatus.textContent = message;
  elements.formStatus.className = `form-status ${type}`.trim();
}

function formatHour(hour) {
  if (hour === 12) return '12:00 PM';
  if (hour === 13) return '1:00 PM';
  return `${hour}:00 AM`;
}

function formatRange(start, end) {
  return `${formatHour(start)} – ${formatHour(end)}`;
}

function formatShortRange(start, end) {
  const startLabel = start === 12 ? '12' : start > 12 ? `${start - 12}` : `${start}`;
  const endLabel = end === 12 ? '12' : end > 12 ? `${end - 12}` : `${end}`;
  return `${startLabel}–${endLabel}`;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

function navigate(viewName) {
  if (!document.getElementById(`view-${viewName}`)) return;
  elements.views.forEach((view) => view.classList.toggle('active', view.id === `view-${viewName}`));
  document.querySelectorAll('.nav-link[data-nav]').forEach((button) => {
    button.classList.toggle('active', button.dataset.nav === viewName);
    if (button.dataset.nav === viewName) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  const crumb = document.getElementById('page-crumb');
  crumb.textContent = viewName.charAt(0).toUpperCase() + viewName.slice(1);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderSchedule() {
  const schedule = [...state.timetable].sort((a, b) => a.start - b.start || a.className.localeCompare(b.className));
  const dashboard = document.getElementById('dashboard-schedule');
  const palette = ['blue', 'purple', 'cyan', 'green'];
  dashboard.innerHTML = schedule.map((entry, index) => `
    <div class="schedule-item ${entry.modified ? 'is-modified' : ''}">
      <span class="schedule-time">${formatShortRange(entry.start, entry.end)}</span>
      <span class="schedule-marker ${palette[index % palette.length]}"></span>
      <span class="schedule-main"><strong>${escapeHTML(entry.className)} · ${escapeHTML(entry.subject)}</strong><small>${escapeHTML(entry.teacher)} · ${escapeHTML(entry.room)}</small></span>
      <span class="schedule-room">${escapeHTML(entry.room.replace('Room ', 'Rm '))}</span>
    </div>`).join('');
  document.querySelector('.schedule-foot .foot-end').textContent = `${schedule.length} classes scheduled`;
  document.getElementById('metric-classes').textContent = schedule.length;
  document.getElementById('timetable-count').textContent = `${schedule.length} ${schedule.length === 1 ? 'class' : 'classes'}`;
  document.getElementById('timetable-body').innerHTML = schedule.map((entry) => `
    <tr class="${entry.modified ? 'modified-row' : ''}">
      <td class="time-cell">${formatRange(entry.start, entry.end)}</td>
      <td><span class="class-pill">${escapeHTML(entry.className)}</span></td>
      <td>${escapeHTML(entry.subject)}</td>
      <td>${escapeHTML(entry.teacher)}</td>
      <td class="room-cell">${escapeHTML(entry.room)}</td>
      <td><span class="status-pill ${entry.modified ? 'recovered' : ''}">${entry.modified ? 'Recovered' : 'Scheduled'}</span></td>
    </tr>`).join('');
}

function renderActivity() {
  const activity = document.getElementById('activity-list');
  if (!state.activity.length) {
    activity.innerHTML = '<div class="empty-activity">No activity yet.<br>Try a demo recovery to get started.</div>';
    return;
  }
  activity.innerHTML = state.activity.slice(0, 4).map((item) => `
    <div class="activity-item">
      <span class="activity-bullet ${escapeHTML(item.kind || 'blue')}">${item.kind === 'green' ? '✓' : item.kind === 'amber' ? '!' : '↗'}</span>
      <div class="activity-copy"><strong>${escapeHTML(item.title)}</strong><br>${escapeHTML(item.detail)}<small>${escapeHTML(item.time || 'Today')}</small></div>
    </div>`).join('');
}

function renderNotifications() {
  const list = document.getElementById('notifications-list');
  const notifications = [...state.notifications].reverse();
  document.getElementById('nav-notification-count').textContent = state.notifications.length;
  if (!notifications.length) {
    list.innerHTML = '<div class="empty-state"><div class="empty-symbol">♧</div><strong>No student notices yet</strong><p>Approved recovery plans will automatically create copy-ready notices here.</p></div>';
    return;
  }
  list.innerHTML = notifications.map((item) => `
    <article class="panel notification-card">
      <div class="notification-card-top"><div class="notification-label"><span>✓</span> Schedule update ready</div><time class="notification-time">${escapeHTML(item.time)}</time></div>
      <p class="notice-text">${escapeHTML(item.notice)}</p>
      <div class="notification-meta"><span>${escapeHTML(item.className)} · ${escapeHTML(item.subject)}</span><button type="button" class="copy-button" data-copy="${escapeHTML(item.id)}">Copy notice</button></div>
    </article>`).join('');
}

function renderResources() {
  const timeRange = (periods) => periods.map(([start, end]) => formatRange(start, end)).join(', ');
  document.getElementById('teacher-resources').innerHTML = Object.entries(TEACHER_AVAILABILITY).map(([name, periods]) => `
    <div class="resource-row"><span class="resource-name">${escapeHTML(name)}</span><span class="resource-window">${timeRange(periods)}</span><span class="availability-tag">AVAILABLE</span></div>`).join('');
  document.getElementById('room-resources').innerHTML = Object.entries(ROOM_AVAILABILITY).map(([name, periods]) => `
    <div class="resource-row"><span class="resource-name">${escapeHTML(name)}</span><span class="resource-window">${timeRange(periods)}</span><span class="availability-tag">AVAILABLE</span></div>`).join('');
  document.getElementById('qualification-list').innerHTML = Object.entries(TEACHER_QUALIFICATIONS).map(([name, subjects]) => `
    <div class="qualification-chip"><strong>${escapeHTML(name)}</strong><span>${subjects.map(escapeHTML).join(' · ')}</span></div>`).join('');
}

function renderDashboardStats() {
  document.getElementById('metric-disruptions').textContent = state.disruptions.filter((item) => item.status === 'open').length;
  document.getElementById('metric-recovered').textContent = state.timetable.filter((entry) => entry.modified).length;
  document.getElementById('nav-disruption-count').textContent = state.disruptions.filter((item) => item.status === 'open').length;
}

function renderAll() {
  renderSchedule();
  renderActivity();
  renderNotifications();
  renderResources();
  renderDashboardStats();
}

function normalizeResourceName(name, type) {
  if (type === 'teacher') return name;
  const labMatch = name.match(/lab\s*(\d+)/i);
  if (labMatch) return `Lab ${labMatch[1]}`;
  const roomMatch = name.match(/(?:room\s*)?(\d{3})/i);
  return roomMatch ? `Room ${roomMatch[1]}` : name;
}

function parseHour(token) {
  const hour = Number(token.replace(/\D/g, ''));
  if (hour === 1) return 13;
  return hour;
}

function parseDisruption(text) {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return { error: 'Describe a teacher or room disruption to get started.' };
  const teachers = Object.keys(TEACHER_QUALIFICATIONS).filter((teacher) =>
    new RegExp(`\\b${teacher.toLowerCase()}\\b`, 'i').test(normalized));
  const resourceMatches = [...normalized.matchAll(/\b(?:lab\s*\d+|(?:room\s*)?\d{3})\b/gi)].map((match) => match[0]);
  const rooms = [...new Set(resourceMatches.map((name) => normalizeResourceName(name, 'room')))];
  if (teachers.length + rooms.length === 0) {
    return { error: 'I couldn’t identify a teacher or room. Name one resource, such as Patil, Room 301, or Lab 2.' };
  }
  if (teachers.length + rooms.length > 1) {
    return { error: 'I found more than one resource. Please report one teacher or room at a time so the right classes are affected.' };
  }
  const resourceType = teachers.length ? 'teacher' : 'room';
  const resource = teachers[0] || rooms[0];
  let window = null;
  const range = normalized.match(/\b(?:from|between)\s+(10|11|12|13|1)\s*(?:am|pm)?\s*(?:to|and|until|through|till|[-–])\s*(10|11|12|13|1)\s*(?:am|pm)?\b/i);
  if (range) {
    const start = parseHour(range[1]);
    let end = parseHour(range[2]);
    if (end <= start) end = Math.min(13, end + 12);
    if (start < 10 || end > 13 || end <= start) {
      return { error: 'Please use a time window within the sample timetable, such as “from 11 to 1”.' };
    }
    window = { start, end, label: `${formatShortRange(start, end)}` };
  }
  if (!window) {
    const after = normalized.match(/\b(?:after|post|from|starting\s+at|since)\s+(10|11|12|13|1)\s*(?:am|pm)?\b/i);
    const before = normalized.match(/\b(?:before|until|through)\s+(10|11|12|13|1)\s*(?:am|pm)?\b/i);
    const at = normalized.match(/\bat\s+(10|11|12|13|1)\s*(?:am|pm)?\b/i);
    if (after) {
      const start = parseHour(after[1]);
      if (start >= 13) return { error: 'That time is outside the sample timetable. Try a time between 10 and 1.' };
      window = { start, end: 13, label: `after ${formatShortHour(start)}` };
    } else if (before) {
      const end = parseHour(before[1]);
      if (end <= 10) return { error: 'That time is outside the sample timetable. Try a time between 10 and 1.' };
      window = { start: 10, end, label: `before ${formatShortHour(end)}` };
    } else if (at) {
      const start = parseHour(at[1]);
      if (start >= 13) return { error: 'That time is outside the sample timetable. Try a time between 10 and 1.' };
      window = { start, end: start + 1, label: `at ${formatShortHour(start)}` };
    }
  }
  if (!window && /\b(today|all day|whole day|entire day)\b/i.test(normalized)) {
    window = { start: 10, end: 13, label: 'today (all scheduled hours)' };
  }
  if (!window) {
    return { error: 'I found the resource, but not the time. Add a period such as “after 11” or say “today” for all scheduled hours.' };
  }
  return { resourceType, resource, window, sourceText: text.trim() };
}

function formatShortHour(hour) {
  return hour > 12 ? `${hour - 12}` : `${hour}`;
}

function overlaps(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

function intervalAvailable(periods, start, end) {
  return (periods || []).some(([freeStart, freeEnd]) => start >= freeStart && end <= freeEnd);
}

function outageBlocks(resourceType, resource, start, end, outages) {
  return outages.some((outage) => outage.resourceType === resourceType &&
    outage.resource.toLowerCase() === resource.toLowerCase() &&
    overlaps(start, end, outage.window.start, outage.window.end));
}

function resourceMatchesEntry(outage, entry) {
  if (outage.resourceType === 'teacher') return entry.teacher.toLowerCase() === outage.resource.toLowerCase();
  return entry.room.toLowerCase() === outage.resource.toLowerCase();
}

function hasConflict(candidate, schedule) {
  return schedule.some((other) => overlaps(candidate.start, candidate.end, other.start, other.end) &&
    (other.className === candidate.className || other.teacher === candidate.teacher || other.room === candidate.room));
}

function isLab(subject) {
  return /lab/i.test(subject);
}

function roomIsLab(room) {
  return /^lab\s*\d+$/i.test(room);
}

function candidateAssignments(entry, outages) {
  const assignments = [];
  for (const start of SLOTS) {
    const end = start + 1;
    for (const teacher of Object.keys(TEACHER_QUALIFICATIONS)) {
      if (!TEACHER_QUALIFICATIONS[teacher].includes(entry.subject)) continue;
      if (outageBlocks('teacher', teacher, start, end, outages)) continue;
      const keepsTeacherSlot = teacher === entry.teacher && start === entry.start;
      if (!keepsTeacherSlot && !intervalAvailable(TEACHER_AVAILABILITY[teacher], start, end)) continue;
      for (const room of new Set([entry.room, ...Object.keys(ROOM_AVAILABILITY), ...state.timetable.map((item) => item.room)])) {
        if (isLab(entry.subject) !== roomIsLab(room)) continue;
        if (outageBlocks('room', room, start, end, outages)) continue;
        const keepsRoomSlot = room === entry.room && start === entry.start;
        if (!keepsRoomSlot && !intervalAvailable(ROOM_AVAILABILITY[room], start, end)) continue;
        const changedFields = Number(start !== entry.start) + Number(teacher !== entry.teacher) + Number(room !== entry.room);
        const preference = (start === entry.start ? 0 : 1) +
          (teacher === entry.teacher ? 0 : 1) + (room === entry.room ? 0 : 1);
        assignments.push({ ...entry, start, end, teacher, room, modified: true, changedFields, preference });
      }
    }
  }
  return assignments.sort((a, b) => a.preference - b.preference || a.start - b.start || a.teacher.localeCompare(b.teacher) || a.room.localeCompare(b.room));
}

function buildRecovery(disruption) {
  const newDisruption = {
    id: `disruption-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    resourceType: disruption.resourceType,
    resource: disruption.resource,
    window: disruption.window,
    sourceText: disruption.sourceText,
    status: 'open',
    time: new Date().toLocaleString()
  };
  const outages = [...state.disruptions, newDisruption];
  const impacted = state.timetable.filter((entry) => outages.some((outage) =>
    resourceMatchesEntry(outage, entry) && overlaps(entry.start, entry.end, outage.window.start, outage.window.end)));
  if (!impacted.length) {
    return {
      disruption: newDisruption,
      outages,
      affected: [],
      proposed: [],
      reasons: [],
      errors: [],
      summary: `No scheduled classes currently use ${disruption.resource} during ${disruption.window.label}. The disruption can be recorded without changing the timetable.`
    };
  }

  const impactedIds = new Set(impacted.map((entry) => entry.id));
  const fixed = state.timetable.filter((entry) => !impactedIds.has(entry.id)).map((entry) => ({ ...entry }));
  const choices = impacted.map((entry) => ({ entry, assignments: candidateAssignments(entry, outages) }));
  const noOptions = choices.filter((choice) => !choice.assignments.length);
  if (noOptions.length) {
    return {
      disruption: newDisruption, outages, affected: impacted, proposed: [], reasons: [],
      errors: noOptions.map(({ entry }) => `${entry.className} · ${entry.subject} has no qualified teacher and suitable free ${isLab(entry.subject) ? 'laboratory' : 'room'} available in the sample schedule.`),
      summary: 'The current availability data does not contain a valid replacement for every affected class.'
    };
  }

  choices.sort((a, b) => a.assignments.length - b.assignments.length);
  const selected = [];
  function search(index, occupied) {
    if (index >= choices.length) return true;
    const { entry, assignments } = choices[index];
    for (const assignment of assignments) {
      if (hasConflict(assignment, occupied)) continue;
      selected.push(assignment);
      if (search(index + 1, [...occupied, assignment])) return true;
      selected.pop();
    }
    return false;
  }
  if (!search(0, fixed)) {
    return {
      disruption: newDisruption, outages, affected: impacted, proposed: [], reasons: [],
      errors: ['The available replacement options conflict with another class, teacher, or room. No changes were made.'],
      summary: 'No conflict-free combination exists for all affected classes.'
    };
  }

  const proposed = selected.map((assignment) => {
    const original = state.timetable.find((entry) => entry.id === assignment.id);
    return { original: { ...original }, assignment };
  });
  const reasons = proposed.map(({ original, assignment }) => {
    const teacherReason = assignment.teacher === original.teacher
      ? `${assignment.teacher} keeps the original assignment.`
      : `${assignment.teacher} is qualified for ${original.subject}${intervalAvailable(TEACHER_AVAILABILITY[assignment.teacher], assignment.start, assignment.end) ? ` and free ${formatShortRange(assignment.start, assignment.end)}` : ''}.`;
    const roomReason = assignment.room === original.room
      ? `${assignment.room} remains suitable and has no room clash.`
      : `${assignment.room} is an available ${isLab(original.subject) ? 'laboratory' : 'room'} for ${formatShortRange(assignment.start, assignment.end)}.`;
    const timeReason = assignment.start === original.start ? '' : ` The class moves to ${formatShortRange(assignment.start, assignment.end)}.`;
    const disruptionReason = outages.filter((outage) => resourceMatchesEntry(outage, original) &&
      overlaps(original.start, original.end, outage.window.start, outage.window.end))
      .map((outage) => `${outage.resource} is unavailable ${outage.window.label}`)
      .join('; ');
    return `${teacherReason} ${roomReason}${timeReason}${disruptionReason ? ` ${disruptionReason}.` : ''}`;
  });
  return {
    disruption: newDisruption, outages, affected: impacted, proposed, reasons, errors: [],
    summary: proposed.length
      ? `${proposed.length} affected ${proposed.length === 1 ? 'class' : 'classes'} checked against teacher qualifications, free periods, room type, and timetable clashes.`
      : 'No schedule changes are required.'
  };
}

function renderPreview(plan) {
  currentPlan = plan;
  const preview = elements.preview;
  const affected = plan.affected;
  const statusTag = plan.errors.length ? 'NO VALID PLAN' : 'PREVIEW READY';
  let body = `<div class="preview-head"><div><div class="section-kicker">RECOVERY PREVIEW</div><h2>${plan.errors.length ? 'No valid solution found' : 'Review proposed changes'}</h2></div><span class="preview-tag">${statusTag}</span></div>
    <div class="preview-summary">${escapeHTML(plan.summary)}</div>`;
  if (plan.errors.length) {
    body += plan.errors.map((error) => `<div class="preview-error">${escapeHTML(error)}</div>`).join('');
    body += `<div class="preview-no-solution">Your timetable has not been changed. The disruption is saved as open so a later report can try to repair it with the updated availability constraints.</div>`;
  } else if (!affected.length) {
    body += `<div class="preview-item"><div class="preview-item-title"><strong>No classes overlap this disruption</strong><span>Nothing to reschedule</span></div><div class="preview-reason">${escapeHTML(plan.summary)}</div></div>`;
  } else {
    body += plan.proposed.map(({ original, assignment }, index) => `
      <div class="preview-item">
        <div class="preview-item-title"><strong>${escapeHTML(original.className)} · ${escapeHTML(original.subject)}</strong><span>Affected class</span></div>
        <div class="preview-schedule">
          <div class="preview-slot"><small>ORIGINAL SCHEDULE</small><strong>${formatShortRange(original.start, original.end)} · ${escapeHTML(original.teacher)}</strong><span>${escapeHTML(original.room)}</span></div>
          <span class="preview-arrow">→</span>
          <div class="preview-slot proposed"><small>PROPOSED SCHEDULE</small><strong>${formatShortRange(assignment.start, assignment.end)} · ${escapeHTML(assignment.teacher)}</strong><span>${escapeHTML(assignment.room)}</span></div>
        </div>
        <p class="preview-reason"><strong>Why this works:</strong> ${escapeHTML(plan.reasons[index])}</p>
      </div>`).join('');
  }
  if (!plan.errors.length) {
    body += `<div class="preview-actions"><p>Review carefully. The timetable changes only after you apply this plan.</p><button class="button button-primary" type="button" id="apply-plan-button">Apply changes <span aria-hidden="true">→</span></button></div>`;
  }
  preview.innerHTML = body;
  preview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function makeNotice(original, assignment, reason) {
  const teacherChange = original.teacher !== assignment.teacher;
  const roomChange = original.room !== assignment.room;
  const timeChange = original.start !== assignment.start;
  let update;
  if (teacherChange && roomChange) update = `new teacher ${assignment.teacher} and room ${assignment.room}`;
  else if (teacherChange) update = `new teacher ${assignment.teacher}; room ${assignment.room}`;
  else if (roomChange) update = `new room ${assignment.room}; teacher ${assignment.teacher}`;
  else update = `new time ${formatShortRange(assignment.start, assignment.end)}; teacher ${assignment.teacher}; room ${assignment.room}`;
  const newTime = timeChange ? ` New time: ${formatRange(assignment.start, assignment.end)}.` : '';
  return `${original.className} · ${original.subject}: originally scheduled ${formatRange(original.start, original.end)}. Now ${update}.${newTime} Reason: ${reason}`;
}

function applyPlan() {
  if (!currentPlan || currentPlan.errors.length) return;
  const plan = currentPlan;
  plan.proposed.forEach(({ original, assignment }, index) => {
    const position = state.timetable.findIndex((entry) => entry.id === assignment.id);
    if (position === -1) return;
    state.timetable[position] = { ...assignment, modified: true };
    state.notifications.push({
      id: `notice-${Date.now()}-${index}-${Math.random().toString(16).slice(2, 6)}`,
      className: original.className,
      subject: original.subject,
      notice: makeNotice(original, assignment, plan.reasons[index]),
      time: new Date().toLocaleString()
    });
  });
  state.disruptions.push({ ...plan.disruption, status: 'recovered' });
  state.disruptions = state.disruptions.map((item) => item.status === 'open' ? { ...item, status: 'recovered' } : item);
  state.activity.unshift({
    title: plan.proposed.length ? `${plan.proposed.length} ${plan.proposed.length === 1 ? 'class' : 'classes'} recovered` : `${plan.disruption.resource} disruption recorded`,
    detail: plan.proposed.length ? `${plan.disruption.resource} · ${plan.proposed.map(({ original }) => `${original.className} ${original.subject}`).join(', ')}` : plan.summary,
    time: 'Just now',
    kind: 'green'
  });
  const persisted = saveState();
  renderAll();
  elements.preview.innerHTML = '';
  currentPlan = null;
  setFormStatus(persisted ? 'Changes applied and saved. Student notices are ready in Notifications.' : 'Changes applied for this session, but could not be saved to local storage.', persisted ? 'success' : 'error');
  showToast(persisted ? 'Recovery applied. Student notices generated.' : 'Recovery applied for this session only.', persisted ? 'success' : 'error');
}

function recordNoSolution(plan) {
  state.disruptions.push(plan.disruption);
  state.activity.unshift({
    title: `${plan.disruption.resource} disruption needs attention`,
    detail: plan.summary,
    time: 'Just now',
    kind: 'amber'
  });
  saveState();
  renderAll();
}

function submitDisruption() {
  const parsed = parseDisruption(elements.input.value);
  if (parsed.error) {
    currentPlan = null;
    elements.preview.innerHTML = '';
    setFormStatus(parsed.error, 'error');
    elements.input.focus();
    return;
  }
  setFormStatus(`Detected ${parsed.resourceType}: ${parsed.resource} · ${parsed.window.label}. Checking affected classes and free resources…`);
  const button = document.getElementById('analyze-button');
  button.disabled = true;
  button.innerHTML = '<span class="loading-spinner"></span> Checking availability…';
  window.setTimeout(() => {
    const plan = buildRecovery(parsed);
    button.disabled = false;
    button.innerHTML = '<span class="button-plus">✦</span> Find recovery plan';
    if (plan.errors.length) {
      recordNoSolution(plan);
      setFormStatus('No valid solution is available with the current resource data. The timetable is unchanged.', 'error');
    } else {
      setFormStatus('Recovery analysis complete. Review the preview before applying changes.', 'success');
    }
    renderPreview(plan);
  }, 280);
}

function resetTimetable() {
  state = freshState();
  currentPlan = null;
  elements.preview.innerHTML = '';
  elements.input.value = '';
  setFormStatus('');
  const persisted = saveState();
  renderAll();
  showToast(persisted ? 'Timetable reset to the original sample data.' : 'Timetable reset for this session only.', persisted ? 'success' : 'error');
}

async function copyNotice(id) {
  const item = id ? state.notifications.find((notice) => notice.id === id) : state.notifications[state.notifications.length - 1];
  if (!item) {
    showToast('There is no student notice to copy yet.', 'error');
    return;
  }
  try {
    await navigator.clipboard.writeText(item.notice);
    showToast('Student notice copied to clipboard.', 'success');
  } catch (error) {
    console.error('Clipboard write failed:', error);
    const helper = document.createElement('textarea');
    helper.value = item.notice;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.append(helper);
    helper.select();
    const copied = document.execCommand('copy');
    helper.remove();
    if (copied) showToast('Student notice copied to clipboard.', 'success');
    else showToast('Clipboard access is unavailable in this browser. Select and copy the notice text.', 'error');
  }
}

function handleDemo(name) {
  const message = DEMOS[name];
  if (!message) return;
  navigate('disruptions');
  elements.input.value = message;
  submitDisruption();
}

function initialize() {
  document.getElementById('today-label').textContent = new Intl.DateTimeFormat(undefined, {
    weekday: 'short', month: 'short', day: 'numeric'
  }).format(new Date());

  elements.navLinks.forEach((button) => {
    button.addEventListener('click', (event) => {
      if (button.tagName === 'A') event.preventDefault();
      navigate(button.dataset.nav);
    });
  });
  elements.form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitDisruption();
  });
  elements.preview.addEventListener('click', (event) => {
    if (event.target.closest('#apply-plan-button')) applyPlan();
  });
  document.querySelectorAll('[data-demo]').forEach((button) => {
    button.addEventListener('click', () => handleDemo(button.dataset.demo));
  });
  document.querySelectorAll('[data-example]').forEach((button) => {
    button.addEventListener('click', () => {
      elements.input.value = button.dataset.example;
      elements.input.focus();
      navigate('disruptions');
    });
  });
  document.getElementById('reset-button').addEventListener('click', resetTimetable);
  document.getElementById('reset-button-disruptions').addEventListener('click', resetTimetable);
  document.getElementById('copy-latest-button').addEventListener('click', () => copyNotice());
  document.getElementById('notifications-list').addEventListener('click', (event) => {
    const button = event.target.closest('[data-copy]');
    if (button) copyNotice(button.dataset.copy);
  });
  renderAll();
}

initialize();
