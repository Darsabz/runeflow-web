// Capture the information available when a specialist picks up this assignment.
// Later edits to a practice, lesson, or direction belong to subsequent work.
function captureProjectContext(room, task, now = Date.now()) {
  const direction = executiveDirections().find(item => item.id === task.directionId);
  const worker = W(task.owner);
  const profile = OP().profiles[task.owner];
  const prior = (room.reports || []).find(report =>
    report.taskId === task.dependsOn && report.directionId === task.directionId);
  const workerKnowledge = worker?.memory ? OP().memories
    .filter(memory => memory.worker === task.owner && memory.status === 'Active' && (!memory.expires || memory.expires > now))
    .map(({id, title, text, source}) => ({id, title, text, source})) : [];
  const latest = projectLatestMeasurement(executivePriority(room.priorityId));
  return {
    at: now,
    measurement: latest ? {...latest.measurement, recordId:latest.recordId} : null,
    direction: direction?.text || '',
    leadershipContext: strategyNotes(room.priorityId)
      .filter(note => note.at <= now && (!note.to || note.to === task.owner))
      .map(({id, text, to, at, fromRoom}) => ({id, text, to, at, ...(fromRoom ? {fromRoom} : {})})),
    objective: room.objective,
    priorReportId: prior?.id || '',
    lessons: projectTaskContext(room, task.owner).filter(lesson => lesson.scope === 'room' || worker?.memory),
    practices: projectPracticesSnapshot(),
    workerKnowledge,
    runbook: profile?.runbook || '',
    scope: profile?.scope || ''
  };
}

// Store percentages in percentage points (97.8 means 97.8%), just like the source records.
function projectMeasurementMax(priority) {
  return priority.unitFormat === 'percentage' ? 100 : priority.maxValue;
}

function executiveMetricNumber(priority, value, compact = false) {
  const format = priority.unitFormat;
  const options = {maximumFractionDigits:2, minimumFractionDigits:0};
  if (compact && value >= 1000) options.notation = 'compact';
  if (format === 'currency') Object.assign(options, {style:'currency', currency:'USD'});
  if (format === 'percentage') options.style = 'percent';
  return new Intl.NumberFormat('en-US', options).format(format === 'percentage' ? value / 100 : value);
}

function projectMeasurement(priority, input) {
  if (!input) return null;
  const raw = String(input.value ?? '').trim();
  const source = String(input.source || '').trim();
  const day = String(input.day || '').trim();
  if (!raw && !source && !day) return null;
  const value = Number(raw);
  const count = priority.unitFormat === 'count';
  const validNumber = count ? /^\d+$/.test(raw) : /^\d+(?:\.\d{1,2})?$/.test(raw);
  const max = projectMeasurementMax(priority);
  if (!validNumber || !Number.isFinite(value) || value > Number.MAX_SAFE_INTEGER) {
    throw new Error(count ? 'Enter a nonnegative whole number.' : 'Enter a nonnegative number with up to two decimal places.');
  }
  if (max != null && value > max) throw new Error('Enter a value from 0 to ' + max + '.');
  const stamp = new Date(day + 'T12:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(stamp.getTime()) || stamp.toISOString().slice(0,10) !== day ||
      day < priority.asOf || day > execToday() || (priority.goalDate && day > priority.goalDate)) {
    throw new Error('Choose an elapsed observation date within this reporting period, on or after the published snapshot.');
  }
  if (source.length < 3 || source.length > 240) throw new Error('Identify the report or record behind this measurement (3–240 characters).');
  return {value, source, day};
}

function projectMeasurementText(priority, value, compact = false) {
  const number = executiveMetricNumber(priority, value, compact);
  if (priority.unitFormat !== 'count') return number;
  const unit = value === 1 && priority.unitSingular ? priority.unitSingular : priority.unit;
  return number + ' ' + unit;
}

function projectTargetGap(priority, value) {
  const higher = priority.targetDirection === 'higher';
  if (higher ? value >= priority.target : value <= priority.target) return 'Meets the target';
  const gap = Math.abs(priority.target - value);
  let amount;
  if (priority.unitFormat === 'percentage') {
    // Limit binary floating-point subtraction to the supported measurement precision.
    const points = Number(gap.toFixed(2));
    amount = points.toLocaleString('en-US') + (points === 1 ? ' percentage point' : ' percentage points');
  } else if (priority.gapUnit) {
    amount = executiveMetricNumber(priority, gap) + ' ' + (gap === 1 && priority.gapUnitSingular ? priority.gapUnitSingular : priority.gapUnit);
  } else {
    amount = projectMeasurementText(priority, gap);
  }
  return amount + (higher ? ' below target' : ' above target');
}

function projectLatestMeasurement(priority) {
  let latest;
  for (const record of executiveDirections(priority.id)) {
    for (const update of record.updates || []) {
      if (!update.measurement) continue;
      const {day} = update.measurement;
      if (!latest || day > latest.measurement.day || (day === latest.measurement.day && update.at > latest.at))
        latest = {...update, recordId:record.id};
    }
  }
  return latest;
}

function projectOutcomeView(priority) {
  const update = projectLatestMeasurement(priority);
  if (!update) return '';
  const {value, source, day} = update.measurement;
  const status = projectTargetGap(priority, value);
  return `<section class="panel project-outcome" aria-label="Latest team measurement">
    <div><span class="ex-kicker">Team check-in · ${esc(execDayLabel(day))}</span>
    <h2>${esc(projectMeasurementText(priority,value))}</h2><strong>${esc(status)}</strong>
    <p>${esc(update.text)}</p><small>Reported source · ${esc(source)}</small></div>
    ${button('Read check-in','exec-log-item','quiet',update.recordId,'file')}</section>`;
}

function projectMeasurementFields(priority) {
  const max = projectMeasurementMax(priority);
  let label = priority.metric;
  if (priority.unitFormat === 'percentage') label += ' (%)';
  if (priority.unitFormat === 'currency') label += ' (USD)';
  return `<details class="measurement-entry"><summary>Add a measured outcome</summary><div class="ex-fields">
    <label class="field">${esc(label)}<input type="number" name="measureValue" min="0" ${max != null ? `max="${esc(max)}"` : ''} step="${priority.unitFormat === 'count' ? '1' : '0.01'}"></label>
    <label class="field">Observed on<input type="date" name="measureDay" min="${esc(priority.asOf)}" max="${esc(priority.goalDate && priority.goalDate < execToday() ? priority.goalDate : execToday())}"></label>
    <label class="field">Source report or record<input name="measureSource" maxlength="240" placeholder="${esc(priority.sourceHint || 'Source report and observation period')}"></label>
  </div></details>`;
}
