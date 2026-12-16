import type {PrintJobStatus} from '../generated/prisma/client.js';
import type {printZService} from '../services/index.js';
import type {PrintJobsFilter} from '../validation/schemas.js';

type PrintJob = Awaited<ReturnType<typeof printZService.getPrintJobs>>[number];

const steps: {status: PrintJobStatus; label: string}[] = [
    {status: 'RECEIVED', label: 'Ontvangen'},
    {status: 'PRINTING', label: 'Printen'},
    {status: 'QUALITY_CHECK', label: 'Controle'},
    {status: 'READY_TO_SHIP', label: 'Verzendklaar'},
];

const labels: Record<PrintJobStatus, string> = {
    RECEIVED: 'Ontvangen',
    PRINTING: 'Printen',
    QUALITY_CHECK: 'Kwaliteitscontrole',
    READY_TO_SHIP: 'Klaar voor verzending',
    FAILED: 'Mislukt',
};

// Waarden uit de database kunnen van buiten komen (POST /printz), dus altijd escapen.
function escape(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

function formatDate(value: Date | null | undefined): string {
    if (!value) return '—';
    return value.toLocaleString('nl-NL', {
        timeZone: 'Europe/Amsterdam',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });
}

type HistoryEntry = PrintJob['statusHistory'][number];

// De laatste regel in de geschiedenis die aan de voorwaarde voldoet (history staat oud → nieuw).
function lastEntry(job: PrintJob, match: (entry: HistoryEntry) => boolean): HistoryEntry | undefined {
    return [...job.statusHistory].reverse().find(match);
}

function reachedAt(job: PrintJob, status: PrintJobStatus): Date | null {
    return lastEntry(job, (entry) => entry.status === status)?.changedAt ?? null;
}

// Index van de huidige stap. Bij FAILED is dat de laatste stap voor de fout.
function currentStep(job: PrintJob): number {
    const status = job.status === 'FAILED'
        ? (lastEntry(job, (entry) => entry.status !== 'FAILED')?.status ?? 'RECEIVED')
        : job.status;
    return steps.findIndex((step) => step.status === status);
}

function renderSteps(job: PrintJob): string {
    const failed = job.status === 'FAILED';
    const current = currentStep(job);

    return steps.map((step, i) => {
        const error = failed && i === current;
        const done = !error && (i < current || (i === current && step.status === 'READY_TO_SHIP'));
        const active = !failed && i === current && !done;
        const state = error ? 'error' : done ? 'done' : active ? 'active' : 'todo';
        const line = i === 0 ? '' : `<span class="line ${error ? 'error' : i <= current ? 'done' : ''}"></span>`;
        const time = i <= current ? formatDate(reachedAt(job, step.status)) : '&nbsp;';

        return `<li class="${state}">${line}<span class="dot"></span><span class="label">${step.label}</span><span class="time">${time}</span></li>`;
    }).join('');
}

function renderFailure(job: PrintJob): string {
    if (job.status !== 'FAILED') return '';
    const failedEntry = lastEntry(job, (entry) => entry.status === 'FAILED');
    const step = steps[currentStep(job)];
    const stepStart = reachedAt(job, step.status);
    const minutes = failedEntry && stepStart
        ? Math.round((failedEntry.changedAt.getTime() - stepStart.getTime()) / 60000)
        : null;

    return `<p class="failure"><strong>Mislukt tijdens ${labels[step.status].toLowerCase()}</strong>
        op ${formatDate(failedEntry?.changedAt)}${minutes !== null ? `, ${minutes} min na de start van die stap` : ''}${failedEntry ? `. Gemeld door ${escape(failedEntry.changedById)}` : ''}.</p>
        ${failedEntry?.description ? `<p class="failure-description">${escape(failedEntry.description)}</p>` : ''}`;
}

function renderHistory(job: PrintJob): string {
    const rows = job.statusHistory.map((entry) => `
        <tr class="${entry.status === 'FAILED' ? 'error' : ''}">
            <td>${labels[entry.status]}</td>
            <td>${formatDate(entry.changedAt)}</td>
            <td>${escape(entry.changedById)}</td>
            <td>${entry.description ? escape(entry.description) : ''}</td>
        </tr>`).join('');

    return `<details><summary>Geschiedenis (${job.statusHistory.length})</summary><table>${rows}</table></details>`;
}

// Keuzelijst met alle statussen uit de enum; de huidige staat geselecteerd.
// Een verzendklare opdracht is afgerond: die krijgt geen formulier meer.
function renderStatusForm(job: PrintJob): string {
    if (job.status === 'READY_TO_SHIP') {
        return '<p class="locked">Afgerond</p>';
    }

    const options = (Object.keys(labels) as PrintJobStatus[]).map((status) =>
        `<option value="${status}"${status === job.status ? ' selected' : ''}>${labels[status]}</option>`).join('');

    return `<form class="status-form" method="post" action="/printz/${encodeURIComponent(job.id)}/status">
            <select name="status" aria-label="Status van ${escape(job.sku)}">${options}</select>
            <button type="submit">Opslaan</button>
            ${job.status === 'FAILED' ? '' : `<textarea name="description" maxlength="500" rows="2" placeholder="Wat ging er mis? (optioneel)"
                aria-label="Beschrijving van de fout bij ${escape(job.sku)}"></textarea>`}
        </form>`;
}

function renderJob(job: PrintJob): string {
    return `
    <li class="job ${job.status === 'FAILED' ? 'failed' : ''}">
        <div class="row">
            <div>
                <p class="sku">${escape(job.sku)}</p>
                <p class="ids">${escape(job.orderId)} / ${escape(job.itemId)}</p>
            </div>
            <ol class="steps">${renderSteps(job)}</ol>
            ${renderStatusForm(job)}
        </div>
        ${renderFailure(job)}
        ${renderHistory(job)}
    </li>`;
}

// Twee tabs: 'bezig' is alles wat nog niet verzendklaar is (ook mislukt), 'afgerond' is verzendklaar.
function renderFilterTabs(filter: PrintJobsFilter, busy: number, failed: number, done: number): string {
    const tab = (value: PrintJobsFilter, label: string, extra = '') =>
        `<a href="?filter=${value}"${filter === value ? ' aria-current="page"' : ''}>${label} (${extra})</a>`;

    return `<nav class="tabs" aria-label="Filter printopdrachten">
            ${tab('bezig', 'Bezig', `${busy}${failed > 0 ? `, <strong>${failed} mislukt</strong>` : ''}`)}
            ${tab('afgerond', 'Afgerond', String(done))}
        </nav>`;
}

export function renderPrintJobsPage(printJobs: PrintJob[], filter: PrintJobsFilter): string {
    // Mislukte opdrachten bovenaan, daarna de meest recent bijgewerkte.
    const sorted = [...printJobs].sort((a, b) =>
        Number(b.status === 'FAILED') - Number(a.status === 'FAILED') ||
        b.updatedAt.getTime() - a.updatedAt.getTime());

    const busyJobs = sorted.filter((job) => job.status !== 'READY_TO_SHIP');
    const doneJobs = sorted.filter((job) => job.status === 'READY_TO_SHIP');
    const failed = busyJobs.filter((job) => job.status === 'FAILED').length;
    const jobs = filter === 'afgerond' ? doneJobs : busyJobs;

    return `<!doctype html>
<html lang="nl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Printz · Printopdrachten</title>
    <style>
        :root {
            --bg: #faf8f5; --ink: #1f2428; --muted: #5b5f63; --border: #e4dfd7;
            --green: #059669; --red: #dc2626; --red-text: #b91c1c; --red-bg: #fef2f2;
        }
        * { box-sizing: border-box; }
        body { margin: 0; background: var(--bg); color: var(--ink); font: 15px/1.4 system-ui, 'Segoe UI', Arial, sans-serif; }
        main { max-width: 64rem; margin: 0 auto; padding: 2rem 1rem; }
        header { border-bottom: 1px solid var(--border); padding-bottom: 1rem; margin-bottom: 1.5rem; }
        h1 { margin: 0; font-size: 1.5rem; }
        .tabs { display: flex; gap: 1.25rem; margin-top: .75rem; font-size: .875rem; }
        .tabs a { color: var(--muted); text-decoration: none; padding-bottom: .25rem; border-bottom: 2px solid transparent; }
        .tabs a:hover { color: var(--ink); }
        .tabs a[aria-current="page"] { color: var(--ink); font-weight: 600; border-bottom-color: var(--ink); }
        .tabs strong { color: var(--red-text); }
        ul.jobs { list-style: none; margin: 0; padding: 0; display: grid; gap: .75rem; }
        .job { background: #fff; border: 1px solid var(--border); border-radius: 8px; padding: 1rem; }
        .job.failed { background: var(--red-bg); border-left: 4px solid var(--red); }
        .row { display: grid; gap: 1rem; align-items: center; }
        @media (min-width: 768px) { .row { grid-template-columns: 13rem 1fr auto; } }
        .status-form { display: flex; flex-wrap: wrap; gap: .5rem; }
        /* Het tekstvak alleen tonen als "Mislukt" gekozen is (zonder JavaScript, via :has). */
        .status-form textarea { display: none; flex-basis: 100%; font: inherit; font-size: .875rem; padding: .375rem .5rem; border: 1px solid var(--border); border-radius: 6px; resize: vertical; }
        .status-form:has(option[value="FAILED"]:checked) textarea { display: block; }
        .failure-description { margin: .25rem 0 0; font-size: .875rem; color: var(--ink); white-space: pre-wrap; }
        .status-form select, .status-form button { font: inherit; font-size: .875rem; padding: .375rem .5rem; border: 1px solid var(--border); border-radius: 6px; background: #fff; color: var(--ink); }
        .status-form button { cursor: pointer; font-weight: 600; }
        .status-form button:hover { border-color: var(--ink); }
        .locked { margin: 0; font-size: .875rem; font-weight: 600; color: var(--green); }
        .sku { margin: 0; font-weight: 600; }
        .ids { margin: 0; font: .75rem ui-monospace, Consolas, monospace; color: var(--muted); }
        .steps { display: flex; list-style: none; margin: 0; padding: 0; }
        .steps li { position: relative; flex: 1; display: flex; flex-direction: column; align-items: center; text-align: center; }
        .line { position: absolute; top: 5px; right: 50%; width: 100%; height: 2px; background: var(--border); }
        .line.done { background: var(--green); }
        .line.error { background: var(--red); }
        .dot { position: relative; z-index: 1; width: 12px; height: 12px; border-radius: 50%; background: #fff; border: 2px solid var(--border); }
        .done .dot { background: var(--green); border-color: var(--green); }
        .active .dot { border-color: var(--green); }
        .error .dot { background: var(--red); border-color: var(--red); }
        .label { margin-top: 6px; font-size: .75rem; color: var(--muted); }
        .done .label, .active .label { color: var(--ink); }
        .error .label { color: var(--red-text); font-weight: 600; }
        .time { font-size: 11px; color: var(--muted); }
        .failure { margin: .75rem 0 0; font-size: .875rem; color: var(--red-text); }
        details { margin-top: .5rem; font-size: .75rem; }
        summary { cursor: pointer; color: var(--muted); }
        summary:hover { color: var(--ink); }
        table { margin-top: .5rem; border-collapse: collapse; }
        td { padding: 2px 1rem 2px 0; color: var(--muted); }
        td:first-child { color: var(--ink); }
        tr.error td { color: var(--red-text); font-weight: 600; }
        .empty { padding: 2.5rem 0; text-align: center; color: var(--muted); }
    </style>
</head>
<body>
<main>
    <header>
        <h1>Printopdrachten</h1>
        ${renderFilterTabs(filter, busyJobs.length, failed, doneJobs.length)}
    </header>
    ${jobs.length === 0
        ? `<p class="empty">${filter === 'afgerond' ? 'Nog geen afgeronde printopdrachten.' : 'Er zijn geen printopdrachten in behandeling.'}</p>`
        : `<ul class="jobs">${jobs.map(renderJob).join('')}</ul>`}
</main>
</body>
</html>`;
}
