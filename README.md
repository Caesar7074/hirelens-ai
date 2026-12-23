# HireLens AI

A privacy-first, explainable resume-to-job matching tool. Job seekers can compare a resume against a target role, identify detected skill overlap and review potential gaps. The first version is a fully browser-based NLP/keyword matching prototype and does not call an LLM or external API.

## Features

- Upload a text-based PDF or TXT resume (10 MB maximum), or paste resume text.
- Paste a job description, with optional role and company names.
- Calculate a reproducible text match estimate from skill and keyword coverage.
- Review skill gaps, matched terms, and practical, truthful resume suggestions.
- Download a plain-text report or print the report to PDF.
- Optionally save up to 30 derived reports in browser storage.
- Explore a fictional sample and a transparent scoring methodology.

## Run locally

Requires Python 3 and a modern browser. Node.js 22+ is optional for tests.

```bash
python -m http.server 8080 --directory dist
```

On some systems use `python3` instead of `python`. Open http://localhost:8080 and select "Try sample resume" to explore the example. Internet access is not required for the analyzer when served locally; PDF.js is bundled.

Do not open the HTML file directly from disk: JavaScript modules and the PDF worker need an HTTP server.

## Technology

HTML5, CSS3, JavaScript ES modules, browser File API and localStorage. PDF text is extracted using the bundled PDF.js 5.6.205 library (Apache 2.0; see `dist/vendor/LICENSE` and included third-party asset licenses). The scoring engine uses deterministic text normalization, alias-based skill extraction, word tokenization, stop-word filtering and logarithmically weighted keyword coverage.

## Architecture

```mermaid
flowchart TD
    A[PDF / TXT / pasted resume] --> B[Browser-local text extraction]
    C[Job description] --> D[Analyzer]
    B --> D
    D --> E[Skill matching]
    D --> F[Weighted keyword coverage]
    E --> G[Composite score and report]
    F --> G
    G --> H[Visual feedback and download]
    G --> I[Optional local history]
```

```text
hirelens-ai/
  dist/
    index.html          # Application interface
    styles.css          # Responsive dashboard styling
    app.mjs             # File handling, UI state, reports and storage
    analyzer.mjs        # Pure matching and recommendation logic
    vendor/             # PDF.js files and associated licenses
  tests/
    analyzer.test.mjs   # Automated matching tests
  .github/workflows/
    ci.yml              # Run tests on commits and pull requests
    pages.yml           # Optional manual static demo deployment
  package.json
  README.md
```

## Scoring

Let S be the percentage of recognized job skills found in the resume. Skill aliases are normalized to shared names. Let K be the percentage of weighted job terms found in the resume: each unique term has weight 1 + ln(frequency in the job description). Common English words are excluded.

**Match estimate = round(0.70 × S + 0.30 × K)**.

If the job description has no recognized skills, the estimate uses K alone. Detected skills are equally weighted, and a skill mentioned in a negative context might still be detected. A missing term isn't proof of a missing ability. This is a lexical-alignment heuristic, not a calibrated ATS score or prediction of a hiring outcome.

## Tests

```bash
npm test
```

Unit tests cover aliases, Java-vs-JavaScript matching, absent skills, identical documents, a vocabulary fallback, tokenization and validation. Manual verification: load a text PDF and TXT, paste a job, run comparison, inspect the score and gaps, save/reopen/delete a report, download and print, then verify mobile layout. Scanned image-only PDFs require external OCR; paste the resulting text instead.

## Deploy with GitHub Pages

1. Create a public repository named `hirelens-ai` and upload this project's files.
2. In the repository open Settings → Pages → Build and deployment, choose GitHub Actions.
3. In Actions, choose "Deploy static demo" and Run workflow.
4. Once deployed, add the Pages URL to the repository About section.

## Privacy and limitations

All matching and extraction happen on-device, without external services. Uploading means selecting a local file; it is not transferred to a server. Reports are saved locally only when requested; they retain derived scores, skills, keywords, recommendations and role/company metadata, not the raw resume. Reports may contain sensitive derived details, so do not save them on a shared device. The app is intended for self-assessment, not automated hiring decisions.

The vocabulary is limited and English-focused. Scoring does not establish proficiency, recognize every synonym, infer context or reliably identify negative mentions. Resume layout and images are not scored.

## Roadmap

- Add a FastAPI backend and comparative TF-IDF/cosine similarity or sentence embeddings.
- Measure performance on a manually labeled resume/job data set and document the evaluation.
- Expand the skill taxonomy and improve phrase and negation detection.
- Introduce a secure, consent-based account/history system if needed.

## Learning outcomes

Text processing, explainable algorithms, privacy-preserving design, file parsing, responsive frontend development, automated testing and continuous integration.
