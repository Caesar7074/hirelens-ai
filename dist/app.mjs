
import { analyzeResume, wordCount } from './analyzer.mjs';

const $ = id => document.getElementById(id);

const safe = value => String(value ?? '').replace(
    /[&<>"']/g,
    c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[c]
);

const readHistory = () => {
    try {
        const data = JSON.parse(
            localStorage.getItem('hirelens.saved.v1') || '[]'
        );

        return Array.isArray(data)
            ? data.filter(x => x && x.report && x.id &&
                Array.isArray(x.report.matched))
            : [];
    } catch {
        return [];
    }
};

let history = readHistory();
let current = null;
let parsing = false;
let fileVersion = 0;
let fromSample = false;
let analysisVersion = 0;

const SAMPLE_RESUME = `Alex Morgan
Computer Science Undergraduate

SUMMARY
Aspiring software engineer with academic project experience in web development and cloud computing.

TECHNICAL SKILLS
JavaScript, React, Node.js, Express.js, MongoDB, Python, Git, HTML, CSS, AWS

PROJECTS
Campus planner — built a responsive React application with Node.js and REST APIs to track 120 assignments. Designed MongoDB schemas and implemented input validation.
Cloud deployment — published a static website using AWS S3 and demonstrated IAM access policies.
Data analysis — used Python and Pandas to clean and visualize 500 records.

EDUCATION
Bachelor of Technology, Computer Science — 2027`;

const SAMPLE_JOB = `Junior Full-Stack Developer
We are seeking an entry-level developer to build and maintain responsive web applications. Work with designers and engineers to deliver reliable features.
Required skills: JavaScript, React, Node.js, REST APIs, HTML, CSS, MongoDB, Git and SQL. Familiarity with Docker and automated testing is preferred. Experience with AWS cloud services is a plus.
Responsibilities: develop scalable backend services, write unit tests, troubleshoot bugs, collaborate on Agile projects and communicate technical decisions. Familiarity with database design and security best practices is desirable.`;

// Navigation

function setView(view, scroll = true) {
    ['analyze', 'history', 'guide'].forEach(v => {
        $(v + '-view').hidden = v !== view;
    });

    document.querySelectorAll('.nav').forEach(b => {
        b.classList.toggle('active', b.dataset.nav === view);

        if (b.dataset.nav === view) {
            b.setAttribute('aria-current', 'page');
        } else {
            b.removeAttribute('aria-current');
        }
    });

    $('crumb').textContent = {
        analyze: 'Analyzer',
        history: 'Saved reports',
        guide: 'How scoring works'
    }[view];

    if (view === 'history') renderHistory();

    if (scroll) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

function openAnalyzer() {
    if ($('analyze-view').hidden) {
        setView('analyze', false);
    }

    requestAnimationFrame(() => {
        $('workspace').scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    });
}

document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', e => {
        e.preventDefault();

        if (
            el.classList.contains('nav') &&
            el.dataset.nav === 'analyze'
        ) {
            openAnalyzer();
        } else {
            setView(el.dataset.nav);
        }
    });
});

$('start-analysis').addEventListener('click', openAnalyzer);
$('header-start').addEventListener('click', openAnalyzer);

// Homepage preview

function renderHeroPreview() {
    const r = analyzeResume(SAMPLE_RESUME, SAMPLE_JOB);

    $('preview-percentage').textContent = r.score + '%';

    $('preview-score').style.setProperty(
        '--preview-progress',
        r.score + '%'
    );

    $('preview-skills').textContent =
        r.skillScore === null ? 'N/A' : r.skillScore + '%';

    $('preview-skills-bar').style.width =
        (r.skillScore ?? 0) + '%';

    $('preview-keywords').textContent = r.keywordScore + '%';
    $('preview-keywords-bar').style.width = r.keywordScore + '%';

    $('preview-matches').textContent =
        r.matched.length + ' / ' + r.jobSkills.length;

    $('preview-gaps').textContent = r.missing.length;

    $('preview-overlap').textContent =
        r.coveredKeywordCount + ' / ' + r.keywordCount;

    const tags = (list, count) =>
        list.slice(0, count)
            .map(s => '<span>' + safe(s.name) + '</span>')
            .join('');

    $('preview-matched-tags').innerHTML = tags(r.matched, 4);
    $('preview-missing-tags').innerHTML = tags(r.missing, 3);
}

renderHeroPreview();

// Word count

function updateCounts() {
    const counts = {
        resume: wordCount($('resume').value),
        job: wordCount($('job').value)
    };

    for (const [key, count] of Object.entries(counts)) {
        $(key + '-count').textContent = count + ' words';

        const status = $(key + '-ready');

        status.textContent =
            count >= 20
                ? 'Ready'
                : count > 0
                    ? '20 words min.'
                    : 'Required';

        status.classList.toggle('ready', count >= 20);
    }

    const ready = Object.values(counts)
        .filter(count => count >= 20).length;

    $('input-readiness').textContent =
        ready + ' of 2 inputs ready';

    $('input-readiness').classList.toggle(
        'complete',
        ready === 2
    );
}

// Theme management

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;

    const toggle = $('theme-toggle');
    const light = theme === 'light';

    toggle.setAttribute(
        'aria-label',
        light ? 'Switch to dark theme' : 'Switch to light theme'
    );

    toggle.title = toggle.getAttribute('aria-label');
    toggle.firstElementChild.textContent = light ? '☾' : '☀';

    document.querySelector('meta[name="theme-color"]').content =
        light ? '#f7f7f7' : '#050505';
}

let initialTheme = 'dark';

try {
    if (localStorage.getItem('hirelens.theme') === 'light') {
        initialTheme = 'light';
    }
} catch {}

applyTheme(initialTheme);

$('theme-toggle').addEventListener('click', () => {
    const next =
        document.documentElement.dataset.theme === 'light'
            ? 'dark'
            : 'light';

    applyTheme(next);

    try {
        localStorage.setItem('hirelens.theme', next);
    } catch {}
});

// Error handling

function clearError() {
    $('error').hidden = true;
    $('error').textContent = '';
}

function showError(message) {
    $('error').textContent = message;
    $('error').hidden = false;
}

function markDirty() {
    analysisVersion++;
    fromSample = false;

    updateCounts();
    clearError();

    $('report-caption').textContent = current
        ? 'Inputs changed — analyze again'
        : 'Your results will appear here';
}

// Input event listeners

$('resume').addEventListener('input', markDirty);
$('job').addEventListener('input', markDirty);
$('role').addEventListener('input', markDirty);
$('company').addEventListener('input', markDirty);

$('clear-resume').addEventListener('click', () => {
    fileVersion++;
    parsing = false;

    $('resume').value = '';
    $('file').value = '';
    $('file-status').textContent = '';
    $('analyze-btn').disabled = false;

    markDirty();
});

$('clear-job').addEventListener('click', () => {
    $('job').value = '';
    $('role').value = '';
    $('company').value = '';

    markDirty();
});

// File upload

$('dropzone').addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        $('file').click();
    }
});

['dragenter', 'dragover'].forEach(event => {
    $('dropzone').addEventListener(event, e => {
        e.preventDefault();
        $('dropzone').classList.add('dragging');
    });
});

['dragleave', 'drop'].forEach(event => {
    $('dropzone').addEventListener(event, e => {
        e.preventDefault();
        $('dropzone').classList.remove('dragging');
    });
});

$('dropzone').addEventListener('drop', e => {
    const file = e.dataTransfer.files[0];

    if (file) loadFile(file);
});

$('file').addEventListener('change', () => {
    if ($('file').files[0]) {
        loadFile($('file').files[0]);
    }
});

// PDF and TXT extraction

async function loadFile(file) {
    const version = ++fileVersion;

    clearError();

    parsing = true;
    $('analyze-btn').disabled = true;
    $('file-status').textContent = 'Reading ' + file.name + '…';

    try {
        if (file.size > 10 * 1024 * 1024) {
            throw Error(
                'This file is too large. Choose a file under 10 MB.'
            );
        }

        let extracted = '';

        if (/\.txt$/i.test(file.name)) {
            extracted = await file.text();

        } else if (/\.pdf$/i.test(file.name)) {

            const pdfjs = await import('./vendor/pdf.min.mjs');

            pdfjs.GlobalWorkerOptions.workerSrc =
                new URL(
                    './vendor/pdf.worker.min.mjs',
                    import.meta.url
                ).href;

            const doc = await pdfjs.getDocument({
                data: new Uint8Array(await file.arrayBuffer()),
                isEvalSupported: false,
                disableFontFace: true,
                useSystemFonts: true,
                stopAtErrors: true,

                cMapUrl: new URL(
                    './vendor/cmaps/',
                    import.meta.url
                ).href,

                cMapPacked: true,

                standardFontDataUrl: new URL(
                    './vendor/standard_fonts/',
                    import.meta.url
                ).href,

                wasmUrl: new URL(
                    './vendor/wasm/',
                    import.meta.url
                ).href,

                iccUrl: new URL(
                    './vendor/iccs/',
                    import.meta.url
                ).href

            }).promise;

            try {
                if (doc.numPages > 30) {
                    throw Error(
                        'Please choose a resume with 30 pages or fewer.'
                    );
                }

                const chunks = [];

                for (let page = 1; page <= doc.numPages; page++) {
                    const p = await doc.getPage(page);
                    const content = await p.getTextContent();

                    chunks.push(
                        content.items.map(item =>
                            item.str !== undefined
                                ? item.str + (item.hasEOL ? '\n' : ' ')
                                : ''
                        ).join('')
                    );

                    p.cleanup();
                }

                extracted = chunks.join('\n\n');

            } finally {
                await doc.destroy();
            }

        } else {
            throw Error(
                'Supported formats are PDF and TXT.'
            );
        }

        if (wordCount(extracted) < 5) {
            throw Error(
                'No readable text detected. Scanned PDFs may require OCR.'
            );
        }

        if (version !== fileVersion) return;

        $('resume').value = extracted.trim();

        $('file-status').textContent =
            '✓ ' + file.name + ' — text extracted.';

        markDirty();

    } catch (error) {
        if (version === fileVersion) {
            $('file-status').textContent = '';

            showError(
                error.message || 'Could not read this file.'
            );
        }

    } finally {
        if (version === fileVersion) {
            parsing = false;
            $('analyze-btn').disabled = false;
            $('file').value = '';
        }
    }
}

// Main analysis and FastAPI integration

async function runAnalysis(scroll = true) {
    if (parsing) return;

    const version = ++analysisVersion;

    clearError();

    try {
        const resume = $('resume').value;
        const job = $('job').value;

        const result = analyzeResume(resume, job);

        const entry = {
            id: globalThis.crypto?.randomUUID?.()
                || String(Date.now()),

            created: new Date().toISOString(),

            role: $('role').value.trim() || 'Untitled job',

            company: $('company').value.trim(),

            sample: fromSample,

            report: result
        };

        result.nlpScore = null;
        result.nlpStatus =
            'Run the local frontend and backend to calculate this score.';

        if (
            ['localhost', '127.0.0.1'].includes(location.hostname)
        ) {

            $('report-caption').textContent =
                'Calculating NLP similarity…';

            result.nlpStatus =
                'Backend unavailable — check port 8001.';

            try {
                const response = await fetch(
                    'http://127.0.0.1:8001/analyze',
                    {
                        method: 'POST',

                        headers: {
                            'Content-Type': 'application/json'
                        },

                        body: JSON.stringify({
                            resume: resume,
                            job_description: job
                        }),

                        signal: AbortSignal.timeout(5000)
                    }
                );

                if (response.ok) {
                    const data = await response.json();

                    if (
                        Number.isFinite(data.similarity_score) &&
                        data.similarity_score >= 0 &&
                        data.similarity_score <= 100
                    ) {
                        result.nlpScore = data.similarity_score;
                        result.nlpStatus = '';
                    } else {
                        result.nlpStatus =
                            'Backend returned an invalid score.';
                    }

                } else {
                    result.nlpStatus =
                        'Backend error: HTTP ' + response.status;
                }

            } catch (error) {
                console.warn('Backend unavailable:', error);
            }
        }

        if (version !== analysisVersion) return;

        current = entry;

        renderReport(entry);

        if (scroll) {
            $('report-caption').parentElement.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }

    } catch (error) {
        if (version === analysisVersion) {
            showError(error.message || 'Analysis failed.');
        }
    }
}

$('analyze-btn').addEventListener('click', () => {
    runAnalysis();
});

// Sample resume

function useSample() {
    fileVersion++;
    parsing = false;

    $('analyze-btn').disabled = false;
    $('file-status').textContent = '';
    $('file').value = '';

    $('resume').value = SAMPLE_RESUME;
    $('job').value = SAMPLE_JOB;
    $('role').value = 'Junior Full-Stack Developer';
    $('company').value = 'Example company';

    fromSample = true;

    updateCounts();
    runAnalysis();
}

$('sample').addEventListener('click', useSample);
$('empty-sample').addEventListener('click', useSample);

// Skill tags

const skillTags = (skills, type) => skills.length

    ? skills.map(s =>
        '<span class="tag ' + type + '">' +
        '<span aria-hidden="true">' +
        (type === 'match' ? '✓' : '+') +
        '</span>' +
        safe(s.name) +
        '</span>'
    ).join('')

    : '<span class="muted">' +
        (type === 'match'
            ? 'No recognized overlap found.'
            : 'No detected skill gaps in our vocabulary.') +
        '</span>';

// Render analysis report

function renderReport(item) {
    const r = item.report;

    const band = r.score >= 75
        ? ['Strong text alignment', 'var(--good)']
        : r.score >= 45
            ? ['Some alignment', 'var(--teal)']
            : ['Limited alignment', 'var(--warning)'];

    const reportTitle =
        safe(item.role) +
        (item.company ? ' · ' + safe(item.company) : '');

    const isSaved = history.some(x => x.id === item.id);

    $('empty-results').hidden = true;
    $('results').hidden = false;

    $('report-caption').textContent = item.sample
        ? 'Sample report · fictional data'
        : 'Based on your supplied text';

    $('results').innerHTML = `

    <div class="report-top">
        <div class="report-title">
            <h3>${reportTitle}</h3>

            <p>
                ${safe(new Date(item.created).toLocaleString(
                    undefined,
                    { dateStyle: 'medium', timeStyle: 'short' }
                ))}
                · ${r.words.resume} resume words /
                ${r.words.job} job words
            </p>
        </div>

        <div class="report-actions">

            <button id="save-report"
                class="btn secondary"
                ${isSaved ? 'disabled' : ''}>
                ${isSaved ? '✓ Report saved' : 'Save report'}
            </button>

            <button id="download-report"
                class="btn secondary">
                Download text
            </button>

            <button id="print-report"
                class="btn primary">
                Print / PDF
            </button>

        </div>
    </div>

    <div class="panel result-hero">

        <div class="score-area">

            <div class="ring"
                style="--progress:${r.score}%;
                --ring-color:${band[1]}"
                role="img"
                aria-label="${r.score} percent match">

                <div class="ring-value">
                    ${r.score}
                    <span style="font-size:19px">%</span>
                    <small>TEXT MATCH</small>
                </div>
            </div>

            <div class="score-copy">
                <span class="muted">Overall match</span>
                <h3>${band[0]}</h3>
                <p>Estimated resume-to-job alignment.</p>
            </div>

        </div>

        <div class="breakdown">

            <div>
                <div class="bar-title">
                    <span>Detected skill coverage</span>

                    <span>
                        ${r.skillScore === null
                            ? 'Not available'
                            : r.skillScore + '%'}
                    </span>
                </div>

                <div class="bar">
                    <i style="width:${r.skillScore ?? 0}%"></i>
                </div>
            </div>

            <div>
                <div class="bar-title">
                    <span>Weighted keyword coverage</span>
                    <span>${r.keywordScore}%</span>
                </div>

                <div class="bar kw">
                    <i style="width:${r.keywordScore}%"></i>
                </div>
            </div>

            <p class="method">
                ${safe(r.method)}
                ·
                <button class="text-btn" id="score-guide">
                    See methodology
                </button>
            </p>

        </div>

    </div>

    <div class="panel result-card" style="margin-top:15px">

        <h3>NLP Similarity Analysis</h3>

        <p>TF-IDF and Cosine Similarity · FastAPI backend</p>

        <h2 style="font-size:32px">
            ${Number.isFinite(r.nlpScore)
                ? r.nlpScore.toFixed(2) + '%'
                : 'Unavailable'}
        </h2>

        <p style="margin-top:8px">
            ${Number.isFinite(r.nlpScore)
                ? 'Textual similarity between your resume and job description. This is separate from the overall match estimate.'
                : safe(r.nlpStatus || 'Run a new analysis with the backend running.')}
        </p>

    </div>

    <div class="stats">

        <div class="panel stat">
            <div class="stat-label">Matched skills</div>

            <strong class="green">
                ${r.matched.length}
                <span style="font-size:16px;color:var(--muted)">
                    / ${r.jobSkills.length}
                </span>
            </strong>

            <small>Detected in job + resume</small>
        </div>

        <div class="panel stat">
            <div class="stat-label">Skills to review</div>
            <strong class="orange">${r.missing.length}</strong>
            <small>Not found in resume text</small>
        </div>

        <div class="panel stat">
            <div class="stat-label">Keyword overlap</div>

            <strong>
                ${r.coveredKeywordCount}
                <span style="font-size:16px;color:var(--muted)">
                    / ${r.keywordCount}
                </span>
            </strong>

            <small>Unique job terms covered</small>
        </div>

    </div>

    <div class="skills-grid">

        <div class="panel result-card">
            <h3><span class="green">✓</span> Matched skills</h3>
            <p>Skills recognized in both documents.</p>

            <div class="tags">
                ${skillTags(r.matched, 'match')}
            </div>
        </div>

        <div class="panel result-card">
            <h3><span class="orange">+</span> Skills to review</h3>
            <p>Job skills not detected in your resume. Add them only if accurate.</p>

            <div class="tags">
                ${r.jobSkills.length
                    ? skillTags(r.missing, 'miss')
                    : '<span class="muted">No job skills were recognized. Review the posting manually.</span>'}
            </div>
        </div>

    </div>

    <div class="panel result-card keywords">

        <h3>Top job keywords</h3>

        <p>
            Highlighted terms are present in your resume;
            amber terms may need evidence.
        </p>

        <div class="kw-grid">
            ${r.keywords.map(k =>
                '<span class="tag ' +
                (k.matched ? 'match' : 'miss') +
                '">' +
                (k.matched ? '✓ ' : '+ ') +
                safe(k.keyword) +
                '</span>'
            ).join('')}
        </div>

    </div>

    <div class="panel result-card">

        <h3>Improve your resume</h3>

        <p>Practical next steps based on this comparison.</p>

        <div class="tips">
            ${r.tips.map(t =>
                '<div class="tip">' +
                '<span class="tip-icon">✦</span>' +
                '<div><strong>' + safe(t.title) +
                '</strong><p>' + safe(t.description) +
                '</p></div></div>'
            ).join('') ||
            '<p class="muted">Review the match and verify your experience.</p>'}
        </div>

    </div>

    <div class="notice">
        This report estimates text overlap with a limited skills
        vocabulary. It is not a certified ATS score, a screening
        decision or a prediction of interview success.
        Review the extracted resume text and role requirements manually.
    </div>

    `;

    $('score-guide').addEventListener('click', () => {
        setView('guide');
    });

    $('save-report').addEventListener('click', saveCurrent);

    $('download-report').addEventListener('click', () => {
        downloadReport(item);
    });

    $('print-report').addEventListener('click', () => {
        window.print();
    });
}

// Save report history

function writeHistory(next) {
    try {
        localStorage.setItem(
            'hirelens.saved.v1',
            JSON.stringify(next)
        );

        history = next;

        $('history-count').textContent = history.length;

        return true;

    } catch {
        alert(
            'This browser could not save your report. You can still download it.'
        );

        return false;
    }
}

function saveCurrent() {
    if (!current || history.some(x => x.id === current.id)) {
        return;
    }

    if (history.length >= 30) {
        alert(
            'You have saved 30 reports. Delete an old report first.'
        );
        return;
    }

    if (writeHistory([current, ...history])) {
        const btn = $('save-report');

        btn.disabled = true;
        btn.textContent = '✓ Report saved';
    }
}

// Download report

function downloadReport(item) {
    const r = item.report;

    const text = [
        'HIRELENS AI — RESUME MATCH REPORT',

        item.role + (item.company ? ' | ' + item.company : ''),

        new Date(item.created).toLocaleString(),

        item.sample ? 'Fictional sample data' : '',

        '',

        'Overall match: ' + r.score + '%',

        'Skill coverage: ' +
            (r.skillScore === null ? 'N/A' : r.skillScore + '%'),

        'Keyword coverage: ' + r.keywordScore + '%',

        'NLP similarity (TF-IDF and Cosine Similarity): ' +
            (Number.isFinite(r.nlpScore)
                ? r.nlpScore.toFixed(2) + '%'
                : 'Unavailable'),

        'Methodology: ' + r.method,

        '',
        'MATCHED SKILLS',
        r.matched.map(x => x.name).join(', ') || 'None detected',

        '',
        'SKILLS TO REVIEW',
        r.missing.map(x => x.name).join(', ') || 'None detected',

        '',
        'TOP JOB KEYWORDS',

        r.keywords.map(x =>
            (x.matched ? '[matched] ' : '[review] ') +
            x.keyword
        ).join('\n'),

        '',
        'RECOMMENDATIONS',

        ...r.tips.map(t => t.title + ': ' + t.description),

        '',
        'Disclaimer: This report estimates text alignment, not an ATS score, employability, selection likelihood or actual competence.'

    ].join('\n');

    const url = URL.createObjectURL(
        new Blob([text], {
            type: 'text/plain;charset=utf-8'
        })
    );

    const a = document.createElement('a');

    a.href = url;
    a.download = 'hirelens-match-report.txt';

    a.click();

    setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// Display saved reports

function renderHistory() {
    const container = $('history-list');

    $('history-count').textContent = history.length;
    $('clear-history').disabled = !history.length;

    if (!history.length) {

        container.innerHTML = `
            <div class="panel empty">

                <div class="icon-square indigo">◷</div>

                <h3>No saved reports yet</h3>

                <p>
                    Run an analysis and choose Save report
                    to keep the derived result on this device.
                </p>

                <button class="text-btn" id="go-analyzer">
                    Go to analyzer
                </button>

            </div>
        `;

        $('go-analyzer').addEventListener('click', () => {
            setView('analyze');
        });

        return;
    }

    container.innerHTML = history.map((x, i) => `

        <div class="panel history-row">

            <div class="history-score">
                ${x.report.score}%
            </div>

            <div class="history-info">

                <h3>${safe(x.role)}</h3>

                <p>
                    ${safe(x.company || 'No company')}
                    · ${safe(new Date(x.created).toLocaleDateString())}
                    ${x.sample ? ' · Sample' : ''}
                </p>

            </div>

            <div class="report-actions">

                <button class="btn secondary"
                    data-index="${i}"
                    data-command="view">
                    View report
                </button>

                <button class="btn secondary"
                    data-index="${i}"
                    data-command="delete">
                    Delete
                </button>

            </div>

        </div>

    `).join('');

    container.querySelectorAll('[data-command]').forEach(btn => {

        btn.addEventListener('click', () => {

            const item = history[Number(btn.dataset.index)];

            if (!item) return;

            if (btn.dataset.command === 'view') {

                analysisVersion++;
                current = item;

                setView('analyze');
                renderReport(item);

                $('report-caption').textContent =
                    'Viewing saved report — inputs are unchanged';

                $('report-caption').parentElement.scrollIntoView({
                    behavior: 'smooth'
                });

            } else if (confirm('Delete this saved report?')) {

                if (
                    writeHistory(
                        history.filter(x => x.id !== item.id)
                    )
                ) {
                    renderHistory();
                }
            }
        });
    });
}

$('clear-history').addEventListener('click', () => {

    if (confirm('Delete all saved analysis reports?')) {
        if (writeHistory([])) {
            renderHistory();
        }
    }
});

$('history-count').textContent = history.length;

updateCounts();
