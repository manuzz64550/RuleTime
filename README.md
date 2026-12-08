# RuleTime

### Intelligent University Regulation Conflict Detection, Temporal Reasoning and Resolution System

> Every regulation. Every amendment. One clear answer.

![React](https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.2-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-12-FF0055?style=for-the-badge&logo=framer&logoColor=white)
![PDF.js](https://img.shields.io/badge/PDF.js-Text_Extraction-F40F02?style=for-the-badge)
![React Flow](https://img.shields.io/badge/React_Flow-Knowledge_Graph-FF0072?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-Functional_Prototype-22C55E?style=for-the-badge)
![Dataset](https://img.shields.io/badge/Dataset-Synthetic-F59E0B?style=for-the-badge)

---

## Project Overview

**RuleTime** is an intelligent, interactive academic regulation intelligence platform designed to identify, analyse, explain and assist in resolving contradictions between university regulations, circulars, amendments, academic schemes and examination notices.

Traditional university regulation management depends heavily on manually searching lengthy PDF documents, comparing circulars and interpreting changes introduced at different points in time.

RuleTime addresses this challenge through structured clause extraction, deterministic regulation reasoning, temporal applicability analysis, authority-based amendment validation, conflict detection, personalised eligibility evaluation, interactive knowledge graphs and amendment impact simulation.

Unlike a conventional document management system, RuleTime focuses on understanding the relationships between regulations, identifying which rules apply to a particular student or academic batch, and explaining why a regulatory conflict exists.

The application combines functional browser-based algorithms with a modern, animated, responsive user interface.

**Important:** RuleTime is an academic software prototype. All bundled university regulations, student records and demonstration scenarios are synthetic and must not be interpreted as official university policies.

---

## Application Preview

### RuleTime Dashboard

![RuleTime Dashboard](./verification-screenshots/production-dashboard.png)

*Actual production-browser screenshot included in the project.*

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Proposed Solution](#proposed-solution)
- [Project Objectives](#project-objectives)
- [Research and Innovation](#research-and-innovation)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Application Workflow](#application-workflow)
- [User Roles and Permissions](#user-roles-and-permissions)
- [Application Modules](#application-modules)
- [Core Algorithms](#core-algorithms)
- [Data Model](#data-model)
- [Sample Datasets](#sample-datasets)
- [UI and UX Design](#ui-and-ux-design)
- [Responsive Design](#responsive-design)
- [Project Structure](#project-structure)
- [Installation and Setup](#installation-and-setup)
- [Demo Credentials](#demo-credentials)
- [Demonstration Guide](#demonstration-guide)
- [Testing and Verification](#testing-and-verification)
- [Security and Privacy](#security-and-privacy)
- [Performance Optimisation](#performance-optimisation)
- [Current Limitations](#current-limitations)
- [Future Enhancements](#future-enhancements)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [Disclaimer](#disclaimer)

---

## Problem Statement

Universities frequently publish academic regulations through multiple sources, including:

- Academic regulations.
- Revised academic schemes.
- Official circulars.
- Examination notifications.
- Amendment documents.
- Academic calendars.
- Administrative decisions.
- Transitional academic provisions.

Over time, these documents can contain overlapping requirements, inconsistent eligibility conditions or contradictory numerical thresholds.

For example, one regulation may specify a minimum attendance requirement of 75%, while another circular may specify 85% for an overlapping group of students.

Determining the applicable regulation requires understanding:

- Which academic scheme applies.
- Which admission batch is affected.
- When the regulation became effective.
- Whether the original regulation was superseded.
- Whether the issuing authority has amendment power.
- Whether exceptions or transitional provisions apply.
- Whether an authorised resolution already exists.

Manual interpretation is time-consuming and can introduce inconsistent decisions, confusion and administrative errors.

---

## Proposed Solution

RuleTime introduces a structured, explainable academic regulation intelligence system capable of transforming document-level information into machine-processable regulatory clauses.

The system evaluates regulations using:

- Academic scheme applicability.
- Admission batch applicability.
- Department and branch applicability.
- Semester restrictions.
- Publication dates.
- Effective dates.
- Expiry dates.
- Issuing authority.
- Amendment relationships.
- Supersession relationships.
- Explicit exceptions.
- Numerical eligibility conditions.
- Existing administrative decisions.

Instead of presenting a document without interpretation, RuleTime connects applicable clauses, identifies disagreements and provides traceable evidence supporting its conclusions.

---

## Project Objectives

1. Centralise synthetic university regulations and amendment documents.
2. Automatically identify potentially contradictory regulatory clauses.
3. Determine applicable regulations using historical and academic context.
4. Explain regulatory conflicts using structured reasoning.
5. Support students with personalised eligibility analysis.
6. Provide faculty with document review and conflict analysis tools.
7. Provide administrators with regulation management and conflict-resolution workflows.
8. Visualise regulatory relationships through interactive knowledge graphs.
9. Evaluate the potential consequences of proposed amendments.
10. Maintain traceable administrative decisions and audit histories.
11. Provide accessible, responsive and professionally animated interfaces.
12. Demonstrate explainable regulation intelligence without requiring an external LLM service.

---

## Research and Innovation

RuleTime explores the combination of several computational approaches within the academic regulation management domain.

| Proposed contribution | Description |
|---|---|
| Temporal regulation intelligence | Determines which clauses were applicable at a specified historical date. |
| Context-aware conflict detection | Detects disagreements only after examining relevant scope and validity. |
| Authority-aware amendment validation | Evaluates whether an issuing authority can legitimately amend another provision within the synthetic model. |
| Explainable regulation reasoning | Provides supporting clauses, source references and reasoning traces. |
| Personalised academic eligibility | Evaluates individual student information against applicable regulatory conditions. |
| Regulatory dependency intelligence | Represents interconnected regulations, clauses, amendments and exceptions as a graph. |
| Amendment impact simulation | Estimates downstream effects of proposed regulatory changes on synthetic students. |
| Human-in-the-loop resolution | Allows authorised users to review conflicts and record decisions. |

These are proposed project contributions and areas of innovation, not claims of verified worldwide first inventions.

---

## Key Features

| Feature | Implementation |
|---|---|
| Intelligent dashboard | Functional |
| Regulation question answering | Deterministic rule-based engine |
| Regulation document library | Functional |
| PDF text extraction | PDF.js |
| TXT and Markdown ingestion | Browser file reading |
| Clause extraction | Heuristic pattern matching |
| Regulation conflict detection | Functional rule-based algorithms |
| Authority hierarchy evaluation | Functional |
| Historical regulation reasoning | Functional |
| Amendment and supersession analysis | Functional |
| Interactive knowledge graph | React Flow |
| Regulation comparison | Functional |
| Student eligibility checker | Functional |
| Amendment impact simulation | Functional |
| Conflict resolution workflow | Role-restricted |
| Document verification | Role-restricted |
| User management | Simulated local accounts |
| Audit history | Browser-persisted |
| Bookmarks | Functional |
| Notifications | Functional local notifications |
| Report exports | CSV, JSON and Markdown, depending on report |
| Authentication | Simulated browser authentication |
| Email verification | Simulated |
| Password recovery | Simulated |
| Animated user interface | Framer Motion and CSS |
| Responsive layouts | Functional |
| Dark and light themes | Functional |
| Reduced-motion preferences | Functional |
| Local persistence | Browser localStorage |
| External AI service | Not connected |
| Backend server | Not connected |
| OCR | Not implemented |

---

## Technology Stack

### Frontend Technologies

| Technology | Version range | Purpose |
|---|---|---|
| React | 19.2 | Component-based application development |
| TypeScript | 5.9 | Type-safe application logic |
| Vite | 7.3 | Development server and production bundling |
| Tailwind CSS | 4.2 | Responsive styling and design utilities |
| React Router DOM | 7.13 | Client-side routing |
| Framer Motion | 12.35 | Animations and interactive transitions |
| Lucide React | 0.577 | Interface icons |
| Recharts | 3.10 | Charts and analytical visualisations |
| React Flow | 13.0 | Interactive regulatory knowledge graph |
| Dagre | 3.1 | Directed graph layout |
| PDF.js | 6.5 | Browser-based PDF text extraction |
| ESLint | 9.39 | Static code quality checks |
| Class Variance Authority | 0.7 | Reusable component variants |
| clsx | 2.1 | Conditional CSS class composition |
| tailwind-merge | 3.7 | Tailwind class merging |

Exact dependency versions are controlled by `package-lock.json`.

### Intelligence and Reasoning

- Deterministic rule-based reasoning.
- Regular-expression-based clause analysis.
- Keyword and inverse document frequency retrieval.
- Temporal applicability filtering.
- Authority precedence analysis.
- Clause relationship analysis.
- Conflict classification.
- Graph traversal.
- Numerical threshold evaluation.
- Before-and-after simulation.
- Human-reviewed administrative decisions.

### Storage and Security Technologies

- Browser localStorage.
- Browser sessionStorage.
- Web Crypto API.
- PBKDF2-SHA-256 password hashing.
- React Context API.
- Reducer-based application state.

---

## System Architecture

RuleTime follows a modular, client-side architecture.

All currently implemented application logic executes within the browser. No external database, backend server or AI API is required.

### High-Level System Architecture

```mermaid
flowchart TB
    U["Users"]

    U --> S["Student"]
    U --> F["Faculty"]
    U --> A["Administrator"]

    S --> UI
    F --> UI
    A --> UI

    subgraph Presentation["Presentation Layer"]
        UI["React + TypeScript UI"]
        NAV["HashRouter and Navigation"]
        MOTION["Framer Motion UI System"]
        CHART["Recharts and React Flow"]

        UI --> NAV
        UI --> MOTION
        UI --> CHART
    end

    subgraph Application["Application Layer"]
        AUTH["Simulated Authentication"]
        ACCESS["Role and Permission Checks"]
        STATE["React Context and Reducer"]
        MODULES["Application Modules"]

        AUTH --> ACCESS
        ACCESS --> MODULES
        MODULES <--> STATE
    end

    UI --> AUTH
    NAV --> MODULES

    subgraph Intelligence["Regulation Intelligence Layer"]
        PDF["PDF and Text Extraction"]
        ING["Clause Ingestion"]
        NLI["Pattern-Based Analysis"]
        RET["Lexical Retrieval"]
        TEMP["Temporal Reasoning"]
        PREC["Authority and Precedence"]
        CON["Conflict Detection"]
        QA["Question Answering"]
        EL["Eligibility Evaluation"]
        GRAPH["Graph Construction"]
        DIFF["Regulation Comparison"]
        IMP["Impact Simulation"]

        PDF --> ING
        ING --> NLI
        TEMP --> PREC
        PREC --> CON
        PREC --> QA
        PREC --> EL
        RET --> QA
        CON --> GRAPH
        EL --> IMP
    end

    MODULES --> PDF
    MODULES --> QA
    MODULES --> CON
    MODULES --> EL
    MODULES --> GRAPH
    MODULES --> DIFF
    MODULES --> IMP

    subgraph Persistence["Browser Data Layer"]
        SEED["Baseline Synthetic Dataset"]
        EXT["Supplemental Dataset"]
        LOCAL["LocalStorage"]
        SESSION["SessionStorage"]
    end

    SEED --> STATE
    EXT --> STATE
    STATE <--> LOCAL
    AUTH <--> LOCAL
    AUTH <--> SESSION
    STATE <--> Intelligence
```

### Architectural Layers

| Layer | Responsibility |
|---|---|
| Presentation layer | Displays application interfaces, charts, graphs, forms and animations. |
| Application layer | Handles routing, authentication context, permissions and application state. |
| Intelligence layer | Processes regulatory clauses and executes deterministic reasoning algorithms. |
| Data layer | Stores documents, clauses, schemes, batches and synthetic student information. |
| Persistence layer | Saves application state, preferences and simulated sessions locally. |

---

## Application Workflow

```mermaid
flowchart TD
    START([Start RuleTime]) --> AUTH["Login or demo account"]
    AUTH --> ROLE{"Authenticated role"}

    ROLE -->|Student| STUDENT["Student workspace"]
    ROLE -->|Faculty| FACULTY["Faculty workspace"]
    ROLE -->|Administrator| ADMIN["Administrator workspace"]

    STUDENT --> QUERY["Ask regulation questions"]
    STUDENT --> ELIG["Check academic eligibility"]
    STUDENT --> LIB["Explore document library"]

    FACULTY --> UPLOAD["Upload documents"]
    FACULTY --> REVIEW["Review clauses and conflicts"]
    FACULTY --> REPORT["Generate reports"]

    ADMIN --> APPROVE["Approve regulations"]
    ADMIN --> RESOLVE["Resolve conflicts"]
    ADMIN --> SIM["Simulate amendments"]

    UPLOAD --> EXTRACT["Extract text"]
    EXTRACT --> CLAUSE["Identify structured clauses"]
    CLAUSE --> VERIFY["Human verification"]
    VERIFY --> APPROVE

    APPROVE --> ENGINE["Regulation intelligence engine"]
    QUERY --> ENGINE
    ELIG --> ENGINE
    REVIEW --> ENGINE
    RESOLVE --> ENGINE
    SIM --> ENGINE

    ENGINE --> RESULT["Evidence-based result"]
    RESULT --> STORE["Persist supported state locally"]
    STORE --> DASH["Dashboard and visualisations"]
```

---

## User Roles and Permissions

RuleTime supports three primary user roles.

### Student

Students can:

- Access the dashboard.
- Ask academic regulation questions.
- Browse regulation documents.
- Check personal academic eligibility.
- Explore historical regulations.
- View regulation relationships.
- Compare regulation versions.
- Bookmark documents and answers.
- Manage personal account preferences.

### Faculty

Faculty members can:

- Access shared academic intelligence modules.
- Upload regulation documents.
- Review documents and extracted clauses.
- Analyse detected regulatory conflicts.
- Request administrative clarification.
- View impact analysis.
- Access reports.
- Inspect supported administrative review information.

### Administrator

Administrators can:

- Perform supported faculty review actions.
- Manage regulatory clauses.
- Resolve regulatory conflicts.
- Record administrative rulings.
- Manage simulated user accounts.
- Execute what-if amendment simulations.
- Submit supported amendment proposals.
- Review audit histories.
- Generate reports.

### Permission Matrix

| Permission | Student | Faculty | Administrator |
|---|---:|---:|---:|
| View regulations | Yes | Yes | Yes |
| Ask questions | Yes | Yes | Yes |
| Eligibility evaluation | Yes | Yes | Yes |
| Bookmarks | Yes | Yes | Yes |
| Upload documents | No | Yes | Yes |
| Document review | No | Yes | Yes |
| Conflict review | No | Yes | Yes |
| Conflict resolution | No | No | Yes |
| Rule management | No | No | Yes |
| User management | No | No | Yes |
| What-if simulation | No | No | Yes |
| Reports | No | Yes | Yes |

These restrictions are enforced within the client-side application and are not equivalent to server-side security.

---

## Application Modules

### 1. Landing Page

**Route:** `/#/`

The landing page introduces RuleTime and provides entry points to its authentication and demonstration workflows.

It presents the application's purpose, regulation intelligence capabilities and academic problem-solving approach.

**Main capabilities:**

- Product introduction.
- Feature presentation.
- Navigation to login and registration.
- Responsive interface.

<!-- Screenshot pending: verification-screenshots/landing.png -->

### 2. Authentication Module

**Routes:**

- `/#/login`
- `/#/register`
- `/#/verify-email`
- `/#/forgot-password`
- `/#/reset-password`

The authentication module provides simulated browser-based account management.

Features include:

- Login and registration.
- Demo account selection.
- Password strength evaluation.
- Simulated email verification.
- Simulated password recovery.
- Remember-me sessions.
- Session expiration.
- Password visibility controls.
- Account security settings.
- Animated introductory phrases.
- Animated authentication illustrations.
- Interactive form validation.

#### Authentication Workflow

```mermaid
flowchart TD
    A["Login page"] --> B{"Existing account?"}
    B -->|No| C["Registration"]
    C --> D["Simulated verification code"]
    D --> E{"Valid code?"}
    E -->|No| D
    E -->|Yes| F["Create verified session"]

    B -->|Yes| G["Enter credentials"]
    G --> H["Verify password hash"]
    H --> I{"Valid credentials?"}
    I -->|No| J["Display validation error"]
    I -->|Yes| F

    F --> K["Store simulated session"]
    K --> L["Check role permissions"]
    L --> M["Application dashboard"]

    A --> N["Demo account selection"]
    N --> F
```

<!-- Screenshots pending: login.png, register.png, verify-email.png, forgot-password.png and reset-password.png -->

### 3. Intelligent Dashboard

**Route:** `/#/overview`

The dashboard provides an overview of the regulation intelligence system using the current application dataset.

Features include:

- Regulation document statistics.
- Clause statistics.
- Conflict summaries.
- Academic scheme information.
- Admission batch information.
- Conflict severity visualisations.
- Recent activities.
- Pending reviews.
- Interactive charts.
- Regulation relationship previews.
- Animated numerical counters.
- Quick navigation controls.
- Responsive cards.

Dashboard values are derived from application data rather than purely decorative statistics.

#### Actual Dashboard Screenshot

![Intelligent RuleTime Dashboard](./verification-screenshots/production-dashboard.png)

### 4. Ask RuleTime — Intelligent Regulation Assistant

**Route:** `/#/ask`

Ask RuleTime enables users to submit natural-language questions about academic regulations.

The system uses topic recognition, clause retrieval, academic context and temporal reasoning to produce explainable answers.

Example questions:

- What is the minimum attendance for the 2023 admission batch?
- Am I eligible for semester registration?
- Can I register with four backlogs in semester seven?
- How many credits are needed for promotion?
- What was the attendance rule for the 2019 batch as of 1 January 2020?
- Who can amend the regulations?

The assistant supports:

- Natural-language question input.
- Suggested questions.
- Academic context selection.
- Historical date reasoning.
- Source citations.
- Effective-date information.
- Regulation page references.
- Conflict explanations.
- Confidence indicators.
- Expandable reasoning traces.
- Attachment-based lexical retrieval.
- Conversation history.
- Bookmarking answers.

#### Question-Answering Architecture

```mermaid
flowchart TD
    Q["User question"] --> TOPIC["Recognise regulatory topic"]
    Q --> CONTEXT["Extract academic and date context"]

    TOPIC --> SEARCH["Retrieve relevant clauses"]
    CONTEXT --> FILTER["Determine applicable scope"]

    SEARCH --> FILTER
    FILTER --> DATE["Filter by effective date"]
    DATE --> VERIFY["Exclude unsupported or unverified evidence"]
    VERIFY --> PREC["Apply valid amendments and exceptions"]
    PREC --> DECISION["Consider existing conflict decisions"]

    DECISION --> CHECK{"Sufficient evidence?"}

    CHECK -->|No| INSUFF["Insufficient evidence response"]
    CHECK -->|Yes| CONFLICT{"Unresolved contradiction?"}

    CONFLICT -->|Yes| EXPLAIN["Explain competing regulations"]
    CONFLICT -->|No| ANSWER["Generate rule-based answer"]

    ANSWER --> EVIDENCE["Sources, confidence and reasoning trace"]
    EXPLAIN --> EVIDENCE
    INSUFF --> EVIDENCE
    EVIDENCE --> UI["Answer card"]
```

Ask RuleTime does not use ChatGPT, an external LLM or a trained generative AI model.

#### Actual Ask RuleTime Screenshot

![Ask RuleTime Interface](./verification-screenshots/production-ask.png)

### 5. Regulation Document Library

**Route:** `/#/library`

The document library manages regulatory documents and their associated metadata.

Supported document categories include:

- Regulations.
- Amendments.
- Circulars.
- Examination notices.
- Academic calendars.

Features include:

- Document searching.
- Metadata filtering.
- Table and grid views.
- Document status indicators.
- Academic scheme classification.
- Issuing authority information.
- Document version history.
- Bookmarking.
- Document uploads for authorised roles.

<!-- Screenshot pending: verification-screenshots/document-library.png -->

### 6. Document Viewer

**Route:** `/#/library/:docId`

The document viewer provides access to regulation content, structured clauses and related information.

It supports:

- Page navigation.
- Text size controls.
- Document metadata.
- Extracted page content.
- Regulatory clause navigation.
- Amendment relationships.
- Source references.
- Verification status.
- Bookmarks.
- Clarification requests where permitted.

For uploaded documents, the viewer displays actual extracted text.

For baseline synthetic regulations, authored clause extracts are combined with explicitly identified placeholder body text. Placeholder paragraphs have no regulatory meaning.

<!-- Screenshot pending: verification-screenshots/document-viewer.png -->

### 7. Intelligent Document Ingestion

Document ingestion converts supported files into structured regulatory information.

Supported file formats:

| Format | Support |
|---|---|
| Text-based PDF | Supported |
| TXT | Supported |
| Markdown | Supported |
| Other recognised text files | Supported where accepted by the reader |
| Scanned image-only PDF | No OCR support |
| DOCX | Not supported |

#### Document Processing Pipeline

```mermaid
flowchart TD
    A["Upload regulation file"] --> B{"Supported file format?"}

    B -->|No| ERROR["Reject unsupported input"]
    B -->|Yes| C["PDF.js or browser text reader"]

    C --> D{"Extractable text available?"}

    D -->|No| ERROR2["Report extraction failure"]
    D -->|Yes| E["Identify numbered clauses"]

    E --> F["Detect regulatory topics"]
    F --> G["Extract thresholds and conditions"]
    G --> H["Determine stance and metadata"]
    H --> I["Infer document relationships"]
    I --> J["Pending verification"]

    J --> K{"Human review"}
    K -->|Rejected| L["Rejected document"]
    K -->|Approved| M["Verified clause index"]

    M --> N["Conflict detection and reasoning"]
```

Text extraction is functional. Clause interpretation and relationship inference are heuristic and require verification.

Sample upload file:

[`SYN-CIR-2027-01.pdf`](./public/samples/SYN-CIR-2027-01.pdf)

<!-- Screenshot pending: verification-screenshots/document-upload.png -->

### 8. Regulation Conflict Detection

**Route:** `/#/conflicts`

This module identifies potentially incompatible academic regulations.

Supported conflict categories include:

| Conflict category | Description |
|---|---|
| Direct contradiction | Clauses express incompatible obligations or permissions. |
| Numerical threshold conflict | Similar conditions specify different numerical requirements. |
| Eligibility conflict | Competing regulations affect academic eligibility. |
| Overlapping validity | Different provisions operate within overlapping effective periods. |
| Ambiguous applicability | The applicable scheme or student scope is unclear. |
| Missing amendment reference | A document appears to modify another provision without a clear relationship. |

Conflict severity levels:

- Critical.
- High.
- Medium.
- Low.

#### Conflict Detection Architecture

```mermaid
flowchart TD
    A["Structured regulatory clauses"] --> B["Apply amendment validity windows"]
    B --> C["Generate candidate clause pairs"]
    C --> D{"Related topic and aspect?"}

    D -->|No| SKIP["Ignore unrelated pair"]
    D -->|Yes| E{"Academic scope overlaps?"}

    E -->|No| SKIP
    E -->|Yes| F{"Effective periods overlap?"}

    F -->|No| HISTORY["Separate historical applicability"]
    F -->|Yes| G["Compare stance and thresholds"]

    G --> H{"Material disagreement?"}

    H -->|No| SAFE["No conflict"]
    H -->|Yes| I["Evaluate authority and amendment links"]

    I --> J{"Valid supersession or exception?"}

    J -->|Yes| RESOLVED["Record supersession or carve-out"]
    J -->|No| K["Classify regulatory conflict"]

    K --> L["Calculate heuristic confidence and severity"]
    L --> M["Identify affected academic batches"]
    M --> N["Display evidence and explanation"]
```

<!-- Screenshot pending: verification-screenshots/conflict-detection.png -->

### 9. Conflict Detail and Resolution

**Route:** `/#/conflicts/:conflictId`

The conflict detail module explains competing regulations and supports authorised review decisions.

It presents:

- Source clauses.
- Competing document information.
- Issuing authorities.
- Effective dates.
- Academic applicability.
- Amendment relationships.
- Conflict severity.
- Confidence explanations.
- Affected batches.
- Existing resolutions.
- Audit history.

Supported conflict statuses include open, acknowledged, resolved, rejected and ambiguous.

Authorised administrative decisions may identify a prevailing clause, neither clause, or a date-based resolution. The reasoning engine applies supported recorded decisions when appropriate.

#### Human-in-the-Loop Resolution

```mermaid
flowchart LR
    A["Detected conflict"] --> B["Faculty or administrator review"]
    B --> C["Inspect source evidence"]
    C --> D["Compare authority and scope"]
    D --> E{"Administrator decision"}
    E --> F["Record ruling and rationale"]
    F --> G["Persist decision"]
    G --> H["Update applicable reasoning"]
    F --> I["Audit history"]
```

<!-- Screenshot pending: verification-screenshots/conflict-detail.png -->

### 10. Regulation Timeline

**Route:** `/#/timeline`

The timeline module visualises the evolution of academic regulations over time.

Features include:

- Publication date markers.
- Effective date periods.
- Regulation expiry.
- Historical applicability.
- Academic scheme filters.
- Amendment history.
- Date navigation.
- Active rule inspection.
- Animated timeline details.

#### Synthetic Historical Example

A baseline demonstration illustrates an attendance rule changing from 70% to 75% under a valid amendment effective on 1 March 2020.

```mermaid
flowchart LR
    A["Original synthetic rule: 70%"] --> B["Amendment published"]
    B --> C["1 March 2020: amendment effective"]
    C --> D["Revised synthetic rule: 75%"]
```

This allows users to distinguish a valid historical regulation from a later amendment rather than automatically treating the newest publication as applicable.

<!-- Screenshot pending: verification-screenshots/regulation-timeline.png -->

### 11. Interactive Knowledge Graph

**Route:** `/#/graph`

The knowledge graph represents connections between regulations, clauses, schemes, batches, conflicts and eligibility conditions.

The implementation uses React Flow and Dagre.

Graph relationships include:

- Amends.
- Supersedes.
- References.
- Exempts.
- Depends on.
- Contradicts.

Features include:

- Interactive nodes and edges.
- Graph navigation.
- Zooming and panning.
- Graph filtering.
- Node selection.
- Clause-level exploration.
- Relationship highlighting.
- Animated selected-path edges.
- Contextual node information.

#### Conceptual Regulation Relationship Graph

```mermaid
graph LR
    SCHEME["Academic Scheme"] --> BATCH["Student Batch"]
    REG["University Regulation"] --> CLAUSE["Attendance Clause"]
    AMEND["Valid Amendment"] -->|Amends| CLAUSE
    CIRC["Circular"] -->|Contains| OTHER["Competing Clause"]
    OTHER -->|Contradicts| CLAUSE
    EXCEPT["Exception Clause"] -->|Exempts| CLAUSE
    CLAUSE --> ELIG["Eligibility Condition"]
    ELIG --> BATCH
```

This diagram is illustrative. The actual graph is generated dynamically from regulatory data.

#### Actual Knowledge Graph Screenshot

![RuleTime Knowledge Graph](./verification-screenshots/production-graph.png)

### 12. Rule Comparison

**Route:** `/#/compare`

The comparison module identifies differences between two regulation documents or versions.

It compares:

- Clause text.
- Structured conditions.
- Numerical thresholds.
- Clause stance.
- Effective dates.
- Applicable scope.
- Relevant exceptions and relationships represented by the comparison engine.

Supported change classifications:

- Added.
- Removed.
- Modified.
- Unchanged.

The interface provides unified and structured-field comparison views.

#### Example Comparison

| Condition | Original regulation | Revised regulation |
|---|---|---|
| Minimum attendance | 75% | 85% |
| Effective date | Earlier date | Revised date |
| Change category | Original | Modified |

The example is synthetic and illustrates the comparison concept.

<!-- Screenshot pending: verification-screenshots/rule-comparison.png -->

### 13. Student Eligibility Checker

**Route:** `/#/eligibility`

The eligibility checker evaluates a student's academic information against applicable regulatory clauses.

It supports three core checks:

1. End-semester examination eligibility.
2. Semester registration eligibility.
3. Promotion to the next academic year.

Evaluation inputs include relevant student information such as:

- Academic scheme.
- Admission batch.
- Branch.
- Current semester.
- Attendance.
- Earned credits.
- Backlog count.
- Registration timing.
- Fee payment status.

Possible results:

| Result | Meaning |
|---|---|
| Eligible | Applicable evaluated requirements are satisfied. |
| Not eligible | A required condition is not satisfied. |
| Conditional | Eligibility depends on exceptions, conditions or unresolved factors. |
| Insufficient evidence | Available data does not justify a reliable conclusion. |

#### Eligibility Reasoning Workflow

```mermaid
flowchart TD
    A["Student academic profile"] --> B["Select eligibility check"]
    B --> C["Find applicable regulatory clauses"]
    C --> D["Apply temporal and scope filters"]
    D --> E["Evaluate precedence and decisions"]
    E --> F["Compare student values with conditions"]
    F --> G["Evaluate applicable exceptions"]
    G --> H{"Evaluation outcome"}
    H --> I["Eligible"]
    H --> J["Not eligible"]
    H --> K["Conditional"]
    H --> L["Insufficient evidence"]

    I --> M["Supporting clauses and explanation"]
    J --> M
    K --> M
    L --> M
```

#### Numerical Evaluation Example

If a verified applicable synthetic rule requires minimum attendance of 75%, a student with 80% attendance satisfies that numerical condition.

This alone does not establish overall examination eligibility when other requirements or conflicts apply.

<!-- Screenshot pending: verification-screenshots/eligibility-checker.png -->

### 14. Amendment Impact Analysis

**Route:** `/#/impact`

The impact module analyses how regulatory changes may influence dependent clauses, academic batches and student eligibility.

Features include:

- Amendment relationship analysis.
- Dependency paths.
- Affected academic batches.
- Department-level impact.
- Changed regulatory conditions.
- Related conflict identification.
- Before-and-after eligibility analysis.
- Synthetic cohort evaluation.
- Interactive result charts.

Administrators can perform what-if simulations without directly modifying approved rules.

#### What-If Simulation Architecture

```mermaid
flowchart TD
    A["Select existing clause"] --> B["Identify dependent regulations"]
    B --> C["Create proposed condition change"]

    C --> D["Original regulation context"]
    C --> E["Temporary modified context"]

    D --> F["Evaluate original eligibility"]
    E --> G["Recompute modified reasoning"]

    G --> H["Evaluate modified eligibility"]
    F --> I["Compare student outcomes"]
    H --> I

    I --> J["Affected student statistics"]
    I --> K["Batch-level changes"]
    I --> L["Impact visualisations"]
```

Example simulation:

- Original attendance requirement: 75%.
- Proposed attendance requirement: 85%.
- Evaluate the same synthetic student cohort before and after the change.
- Identify students whose eligibility changes.

Simulation outputs are calculated dynamically from the available dataset.

<!-- Screenshot pending: verification-screenshots/impact-analysis.png -->

### 15. Bookmarks

**Route:** `/#/bookmarks`

The bookmarks module enables users to save relevant information for later access.

Supported bookmark types include:

- Regulation documents.
- Regulatory clauses.
- Conflicts.
- Question-answering results.

Bookmarks persist in browser storage.

<!-- Screenshot pending: verification-screenshots/bookmarks.png -->

### 16. Reports and Analytics

**Route:** `/#/reports`

The reports module provides structured academic regulation reports for authorised users.

Available reports include:

- Conflict reports.
- Amendment histories.
- Affected-batch summaries.
- Administrative audit logs.

Supported export formats:

| Report | Export formats |
|---|---|
| Conflict report | CSV, JSON and Markdown |
| Amendment history | CSV |
| Affected batches | CSV |
| Audit log | CSV |

Report exports explicitly identify the synthetic demonstration dataset.

#### Actual Reports Screenshot

![RuleTime Reports Interface](./verification-screenshots/production-reports.png)

### 17. Administration Module

**Route:** `/#/administration`

The administration module provides document review and management tools.

Available sections:

| Section | Function |
|---|---|
| Document approval | Review pending regulatory documents. |
| Clause verification | Review extracted regulatory clauses. |
| Rule management | Manage structured regulatory conditions. |
| Conflict review | Inspect regulatory conflicts and recorded decisions. |
| Clarifications | Manage academic clarification requests. |
| Users | Inspect and manage supported user information. |
| Audit log | Review administrative activities. |
| Engine tests | Inspect reasoning regression results. |
| System | Display implemented services and integration limitations. |

Faculty access is restricted to supported review permissions. Rule management, conflict resolution and user management require administrator permissions.

<!-- Screenshot pending: verification-screenshots/administration.png -->

### 18. Settings

**Route:** `/#/settings`

Settings provides centralised application preferences.

Available categories:

- Account.
- Security.
- Appearance.
- Notifications.
- Data.
- About.

Supported functionality includes:

- Profile updates.
- Password changes.
- Session management.
- Theme preferences.
- Motion preferences.
- Confidence display preferences.
- Reasoning trace preferences.
- Notification preferences.
- Data import.
- Data export.
- Demo dataset reset.

The weekly email digest preference is stored locally but is not connected to a real email service.

<!-- Screenshots pending: verification-screenshots/settings.png and verification-screenshots/settings-data.png -->

### 19. Global Search, Notifications and Navigation

The shared application shell provides:

- Sidebar navigation.
- Active page indicators.
- Responsive mobile navigation.
- Global search palette.
- Contextual navigation.
- Notification controls.
- Animated toast messages.
- Keyboard interactions.
- Accessible popup behaviour.
- User account controls.

These shared components maintain consistent navigation and interaction throughout the application.

<!-- Screenshots pending: verification-screenshots/global-search.png and verification-screenshots/notifications.png -->

### 20. Access Denied and Protected Routes

**Route:** `/#/unauthorized`

RuleTime prevents unsupported navigation through client-side role checks.

For example, a student attempting to open the administration route is redirected to the unauthorised page.

These controls demonstrate role-based access concepts but do not provide production-grade authorisation.

<!-- Screenshot pending: verification-screenshots/unauthorized.png -->

---

## Core Algorithms

### 1. Temporal Applicability Algorithm

**Implementation:** `src/services/reasoning/temporal.ts`

The temporal engine determines whether a regulation applies to a specified academic context and date.

Conceptual validity condition:

```text
Applicable =
    ScopeMatches
    AND EffectiveStart <= SelectedDate
    AND (
        EffectiveEnd is null
        OR SelectedDate <= EffectiveEnd
    )
```

The system considers valid amendment windows, academic schemes, batches, branches and semester restrictions.

### 2. Authority-Based Precedence Algorithm

**Implementation:** `src/services/reasoning/precedence.ts`

This algorithm evaluates amendment validity using:

- Issuing authority rank.
- Explicit amendment relationships.
- Delegated amendment authority.
- Effective dates.
- Existing clause status.
- Previous validity periods.

A lower-ranked authority cannot automatically replace a higher-ranked regulation unless the relevant delegation conditions are satisfied.

A later publication date alone does not establish regulatory precedence.

### 3. Conflict Detection Algorithm

**Implementation:** `src/services/reasoning/conflictEngine.ts`

The conflict engine evaluates regulatory clause pairs and identifies disagreements using structured conditions and contextual analysis.

Simplified conceptual pseudocode:

```text
INPUT:
    Regulatory documents
    Regulatory clauses
    Administrative decisions
    Evaluation date

APPLY valid amendment windows

FOR each relevant candidate clause pair:

    Compare regulatory topics and aspects

    Evaluate academic scope overlap

    Evaluate validity period overlap

    Compare stance and structured conditions

    IF material disagreement exists:

        Analyse authority hierarchy

        Analyse amendment relationships

        Analyse exceptions and supersession

        Classify applicable conflict

        Calculate severity and heuristic confidence

        Identify affected batches

        Attach supporting evidence

        Consider existing administrative decisions

RETURN generated conflict records
```

This pseudocode summarises the approach rather than reproducing every implementation branch.

### 4. Pattern-Based Natural Language Analysis

**Implementation:** `src/services/nli/pattern.ts`

The text analysis service recognises regulatory language patterns.

Examples:

| Regulatory expression | Structured interpretation |
|---|---|
| At least 75% attendance | Attendance greater than or equal to 75 |
| Minimum of 22 credits | Earned credits greater than or equal to 22 |
| At most 4 backlogs | Backlog count less than or equal to 4 |
| Within 14 days | Time window less than or equal to 14 days |

The engine recognises four clause stances:

- Mandatory.
- Permissive.
- Prohibitive.
- Informational.

It uses lexical cues and regular expressions, not a neural natural language inference model.

### 5. Lexical Retrieval Algorithm

**Implementation:** `src/services/retrieval/lexical.ts`

The retrieval engine searches attachment page text using keyword presence and inverse document frequency weighting.

The implemented scoring approach can be summarised as:

```text
Score(page) =
    SUM over matching unique query tokens:
        log(1 + N / (1 + df(token)))
```

Where:

- `N` is the number of pages being searched.
- `df(token)` is the number of pages containing the token.

The engine ranks pages and returns relevant snippets.

This is lexical retrieval, not semantic embedding search or vector-based RAG.

### 6. Eligibility Evaluation Algorithm

**Implementation:** `src/services/reasoning/eligibility.ts`

Structured regulatory conditions are compared against student profile values.

Supported numerical operators:

```text
>=
<=
>
<
==
```

The engine combines individual checks, exceptions, relevant conflicts and available evidence to determine the supported eligibility status.

### 7. Regulation Comparison Algorithm

**Implementation:** `src/services/reasoning/diff.ts`

The comparison engine evaluates clause text and structured field differences.

It classifies changes as added, removed, modified or unchanged and produces explanatory difference information.

### 8. Knowledge Graph Construction

**Implementation:** `src/services/reasoning/graph.ts`

The graph service converts regulation data into nodes and relationship edges.

Dagre calculates directed graph layouts, while React Flow provides interactive rendering.

Selected relationship paths can be highlighted and animated.

### 9. Dependency Impact Algorithm

**Implementation:** `src/services/reasoning/impact.ts`

The impact service analyses clause relationships and downstream dependencies.

Its dependency-path analysis uses breadth-first traversal with a depth limit of three.

Conceptual workflow:

```text
Select clause
    -> Identify direct relationships
    -> Traverse related clauses
    -> Identify affected conditions
    -> Identify affected batches
    -> Generate dependency impact report
```

### 10. What-If Simulation Algorithm

The simulation engine creates a temporary regulatory context containing proposed changes.

It compares eligibility results between the original and modified contexts.

```text
OriginalResults = Evaluate(original rules, synthetic cohort)

ModifiedResults = Evaluate(temporary modified rules, synthetic cohort)

Impact = Compare(OriginalResults, ModifiedResults)
```

Approved regulations remain unchanged during simulation.

### 11. Confidence Evaluation

RuleTime produces heuristic confidence indicators based on evidence and reasoning factors.

Depending on the operation, relevant factors include:

- Topic recognition.
- Scope clarity.
- Date applicability.
- Amendment validity.
- Relationship evidence.
- Regulatory contradictions.
- Missing student information.

Confidence values are explanatory heuristic scores, not statistically calibrated machine learning probabilities.

---

## Data Model

RuleTime uses strongly typed TypeScript data structures rather than a connected relational database.

### Principal Entities

| Entity | Responsibility |
|---|---|
| Scheme | Academic scheme configuration. |
| Batch | Admission year, branch and scheme information. |
| RegulationDocument | Document metadata, authority, status and relationships. |
| Clause | Structured regulatory provision. |
| ClauseCondition | Metric, operator, threshold and unit. |
| ClauseException | Exception information associated with a clause. |
| Conflict | Generated regulatory contradiction. |
| ConflictDecision | Recorded administrative resolution. |
| StudentProfile | Student-specific eligibility inputs. |
| CohortStudent | Synthetic student information for simulation. |
| AuditEntry | Recorded administrative activity. |
| Bookmark | Saved regulatory information. |
| ChatSession | Question-answering history. |
| ClarificationRequest | Academic clarification workflow. |
| AuthAccount | Simulated authentication account. |
| AuthSession | Simulated login session. |
| Settings | Personal application preferences. |

### Conceptual Entity Relationship Diagram

```mermaid
erDiagram
    SCHEME ||--o{ BATCH : contains
    BATCH ||--o{ COHORT_STUDENT : includes
    REGULATION_DOCUMENT ||--o{ CLAUSE : contains
    CLAUSE ||--o| CONDITION : defines
    CLAUSE ||--o{ EXCEPTION : provides
    CLAUSE ||--o{ CONFLICT : participates
    CONFLICT ||--o| DECISION : receives
    AUTH_ACCOUNT ||--o{ AUTH_SESSION : owns
    AUTH_ACCOUNT ||--o{ AUDIT_ENTRY : performs
    AUTH_ACCOUNT ||--o{ CLARIFICATION_REQUEST : requests

    REGULATION_DOCUMENT {
        string id
        string code
        string title
        string authority
        number authorityRank
        string publicationDate
        string effectiveStart
        string effectiveEnd
        string status
    }

    CLAUSE {
        string id
        string docId
        string number
        string topic
        string stance
        string effectiveStart
        string effectiveEnd
        string verification
    }

    CONDITION {
        string metric
        string operator
        number value
        string unit
    }

    BATCH {
        string id
        string schemeId
        string branch
        number admissionYear
        number currentSemester
    }

    COHORT_STUDENT {
        string id
        string batchId
    }

    CONFLICT {
        string id
        string kind
        string severity
        number confidence
        string status
    }

    DECISION {
        string status
        string rationale
        string prevailing
        string actor
        string at
    }
```

The diagram describes logical application relationships. It is not an implemented SQL database schema.

### Browser Persistence

Application state is stored using browser storage.

Important storage keys include:

```text
ruletime-state-v1
ruletime-supplemental-cohort-v1
ruletime-auth-accounts-v1
ruletime-auth-sessions-v1
ruletime-auth-session-v1
ruletime-auth-codes-v1
ruletime-auth-resets-v1
```

The application persists supported data such as documents, clauses, settings, bookmarks, conversations and administrative decisions.

Storage is isolated by browser origin. Different ports, browsers or devices do not automatically share data.

---

## Sample Datasets

RuleTime includes a baseline synthetic dataset and an independently generated supplemental dataset.

### Dataset Statistics

| Dataset category | Baseline | Supplemental | Combined |
|---|---:|---:|---:|
| Regulation documents | 23 | 30 | 53 |
| Regulatory clauses | 57 | 150 | 207 |
| Academic schemes | 3 | — | 3 |
| Academic batches | 12 | — | 12 |
| Synthetic student cohort profiles | 320 | 500 | 820 |

Other baseline records include:

- Six application user records.
- Three bookmarks.
- Five notifications.
- One clarification request.
- Four seeded conflict decisions.
- Seven audit entries.

The baseline execution report records 16 detected conflicts. Conflict totals are calculated by the engine and may change with dataset updates or different evaluation conditions.

### Supplemental Testing Scenarios

| Scenario category | Quantity |
|---|---:|
| Conflict scenarios | 25 |
| Question-answering scenarios | 50 |
| Eligibility scenarios | 30 |
| Amendment history scenarios | 15 |
| Administrative resolution scenarios | 10 |
| Document comparison scenarios | 10 |

### Academic Schemes

- 2019 Academic Scheme.
- 2021 Academic Scheme.
- 2024 Academic Scheme.

### Engineering Branches

- Computer Science and Engineering.
- Electronics and Communication Engineering.
- Mechanical Engineering.
- Electrical and Electronics Engineering.
- Civil Engineering.

### Supported Regulatory Topics

- Attendance.
- Attendance condonation.
- Semester registration.
- Academic promotion.
- Backlog restrictions.
- Revaluation.
- Supplementary examinations.
- Internship duration.
- Honours requirements.
- Examination schedules.
- Amendment authority.

The baseline reasoning dataset uses 2 December 2026 as its synthetic reference date.

### Importing the Supplemental Dataset

1. Start RuleTime.
2. Login using a demo account.
3. Open Settings.
4. Select the Data tab.
5. Choose Import state.
6. Select the following file:

```text
sample-datasets/supplemental-bundle.json
```

7. Complete the import.
8. Open the dashboard or relevant modules to inspect the expanded dataset.

The import process skips existing identifiers to avoid duplicating records when the same supplemental dataset is imported again.

To return to the original dataset, use the Reset demo data option in Settings.

### Dataset Generation

The supplemental dataset uses a deterministic, fixed-seed generation process.

Execute:

```bash
node local-tools/generate-sample-datasets.cjs
```

Validate the generated data:

```bash
node local-tools/validate-sample-datasets.cjs
```

Execute the supplemental reasoning checks:

```bash
node local-tools/check-sample-datasets.cjs
```

### Available Dataset Files

```text
sample-datasets/
├── documents.json
├── clauses.json
├── student-profiles.json
├── student-profiles.csv
├── supplemental-bundle.json
├── conflict-scenarios.json
├── question-answer-cases.json
├── eligibility-scenarios.json
├── amendment-history.json
├── administrative-resolution-scenarios.json
├── comparison-scenarios.json
├── documents/
├── test-inputs/
└── README.txt
```

The documents directory includes:

- 30 Markdown sample documents.
- 30 TXT sample documents.
- 10 text-based PDF sample documents.

The test-inputs directory contains invalid and unsupported file fixtures for testing ingestion error handling.

---

## UI and UX Design

RuleTime incorporates a professional academic intelligence interface with a reusable motion design system.

### Visual Design

- Responsive application layouts.
- Frosted-glass card surfaces.
- Subtle shadows and depth.
- Theme-aware colours.
- Distinct navigation icon glows.
- Interactive data visualisations.
- Responsive content spacing.
- Consistent status indicators.
- Dark and light themes.

### Motion Design System

The application uses Framer Motion and CSS transitions.

Implemented enhancements include:

- Animated sidebar icons.
- Active navigation animations.
- Route entrance transitions.
- Staggered card entrances.
- Animated numerical counters.
- Hover-lift card effects.
- Animated action buttons.
- Animated tabs.
- Animated switches.
- Dropdown transitions.
- Accessible modal transitions.
- Animated notification toasts.
- Pausable rotating authentication phrases.
- Animated password visibility controls.
- Theme icon transitions.
- Animated timeline details.
- Selected knowledge graph edge animations.
- Animated eligibility results.
- Animated comparison statistics.
- Animated impact simulation results.

### Motion Architecture

```mermaid
flowchart TD
    A["MotionProvider"] --> B["Motion preferences"]
    B --> C["System preference"]
    B --> D["Full motion"]
    B --> E["Reduced motion"]
    B --> F["Essential-only motion"]

    A --> G["Shared motion tokens"]
    G --> H["Animated buttons"]
    G --> I["Animated cards"]
    G --> J["Route transitions"]
    G --> K["Animated icons"]
    G --> L["Animated text and counters"]
    G --> M["Modals and notifications"]
    G --> N["Analytical visualisations"]

    B --> O["Persistent appearance settings"]
```

### Accessibility Features

- Keyboard navigation.
- Visible focus handling.
- Reduced-motion support.
- System motion preference detection.
- Modal focus management.
- Escape-key dismissal.
- Focus restoration.
- Accessible toast status announcements.
- Body-scroll locking for supported overlays.
- Pausable introductory text.
- Responsive mobile navigation.

These features support accessibility-oriented interaction. A complete independent WCAG conformance audit has not been established.

---

## Responsive Design

RuleTime is designed for desktop, laptop, tablet and smartphone browsers.

### Desktop Interface

![RuleTime Desktop Interface](./verification-screenshots/production-desktop.png)

### Tablet Interface

![RuleTime Tablet Interface](./verification-screenshots/production-tablet.png)

### Mobile Interface

![RuleTime Mobile Interface](./verification-screenshots/production-mobile.png)

The above screenshots are genuine archived production-browser captures.

Some captures include an onboarding or informational overlay visible during the original verification session.

### Responsive Verification

The archived motion implementation report records dashboard overflow checks at multiple viewport widths, including:

| Screen width | Device category |
|---:|---|
| 360 px | Small smartphone |
| 390 px | Smartphone |
| 768 px | Tablet |
| 1024 px | Large tablet |
| 1366 px | Laptop |
| 1440 px | Desktop |
| 1920 px | Full HD desktop |
| 2560 px | Wide desktop |

These checks concern the tested dashboard layouts, not exhaustive testing of every application page at every resolution.

---

## Project Structure

```text
RuleTime/
│
├── public/
│   ├── favicon.svg
│   └── samples/
│       └── SYN-CIR-2027-01.pdf
│
├── src/
│   ├── assets/
│   │
│   ├── components/
│   │   ├── ask/
│   │   │   └── AnswerCard.tsx
│   │   ├── auth/
│   │   │   ├── AuthLayout.tsx
│   │   │   ├── RequireAuth.tsx
│   │   │   └── fields.tsx
│   │   ├── common/
│   │   │   ├── AnimatedIcon.tsx
│   │   │   └── Common.tsx
│   │   ├── graph/
│   │   │   └── RtNode.tsx
│   │   ├── layout/
│   │   │   ├── AppShell.tsx
│   │   │   ├── CommandPalette.tsx
│   │   │   └── Onboarding.tsx
│   │   ├── library/
│   │   │   └── UploadModal.tsx
│   │   ├── motion/
│   │   │   └── MotionSystem.tsx
│   │   └── ui/
│   │       ├── badges.tsx
│   │       └── primitives.tsx
│   │
│   ├── data/
│   │   ├── clauses.ts
│   │   ├── cohort.ts
│   │   ├── documents.ts
│   │   ├── schemes.ts
│   │   └── seed.ts
│   │
│   ├── hooks/
│   │   └── useConflictScan.ts
│   │
│   ├── lib/
│   │   ├── access.ts
│   │   ├── labels.ts
│   │   ├── pages.ts
│   │   └── utils.ts
│   │
│   ├── pages/
│   │   ├── Administration.tsx
│   │   ├── Ask.tsx
│   │   ├── Bookmarks.tsx
│   │   ├── Compare.tsx
│   │   ├── ConflictDetail.tsx
│   │   ├── Conflicts.tsx
│   │   ├── DocumentViewer.tsx
│   │   ├── Eligibility.tsx
│   │   ├── Graph.tsx
│   │   ├── Impact.tsx
│   │   ├── Landing.tsx
│   │   ├── Library.tsx
│   │   ├── Login.tsx
│   │   ├── Overview.tsx
│   │   ├── Register.tsx
│   │   ├── Reports.tsx
│   │   ├── ResetPassword.tsx
│   │   ├── Settings.tsx
│   │   ├── Timeline.tsx
│   │   ├── Unauthorized.tsx
│   │   └── VerifyEmail.tsx
│   │
│   ├── services/
│   │   ├── auth/
│   │   │   ├── authService.ts
│   │   │   ├── password.ts
│   │   │   └── types.ts
│   │   ├── ingestion/
│   │   │   └── ingest.ts
│   │   ├── nli/
│   │   │   └── pattern.ts
│   │   ├── pdf/
│   │   │   └── extraction.ts
│   │   ├── reasoning/
│   │   │   ├── conflictEngine.ts
│   │   │   ├── diff.ts
│   │   │   ├── eligibility.ts
│   │   │   ├── graph.ts
│   │   │   ├── impact.ts
│   │   │   ├── precedence.ts
│   │   │   ├── queryEngine.ts
│   │   │   ├── resolution.ts
│   │   │   ├── temporal.ts
│   │   │   └── tests.ts
│   │   ├── retrieval/
│   │   │   └── lexical.ts
│   │   └── interfaces.ts
│   │
│   ├── store/
│   │   ├── auth.tsx
│   │   ├── metrics.ts
│   │   └── store.tsx
│   │
│   ├── types/
│   │   └── index.ts
│   │
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
│
├── sample-datasets/
├── verification-screenshots/
│   ├── production-ask.png
│   ├── production-dashboard.png
│   ├── production-desktop.png
│   ├── production-graph.png
│   ├── production-mobile.png
│   ├── production-reports.png
│   └── production-tablet.png
│
├── local-tools/
│   ├── check-engine.cjs
│   ├── check-sample-datasets.cjs
│   ├── engine-smoke.ts
│   ├── generate-sample-datasets.cjs
│   ├── isolated-preview-proxy.cjs
│   ├── sample-dataset-smoke.ts
│   ├── validate-sample-datasets.cjs
│   └── tsconfig.json
│
├── .vscode/
│   └── tasks.json
├── .gitignore
├── package.json
├── package-lock.json
├── index.html
├── eslint.config.js
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
├── start-local.cmd
├── verify-local.cmd
├── LOCAL-SETUP.md
├── LOCAL-EXECUTION-REPORT.txt
├── MOTION-IMPLEMENTATION-REPORT.txt
└── README.md
```

Generated dependency and build directories are omitted from this source structure.

---

## Installation and Setup

### Prerequisites

Install the following software:

- Node.js 24 LTS, as used in the archived Windows verification environment.
- npm.
- Git.
- Visual Studio Code.
- A modern web browser.

Download links:

- [Node.js](https://nodejs.org/)
- [Visual Studio Code](https://code.visualstudio.com/)
- [Git](https://git-scm.com/)

No external AI API key, backend server, GPU configuration or database installation is required.

### Step 1 — Clone the Repository

```bash
git clone https://github.com/manuzz64550/RuleTime.git
```

Replace the repository URL if it differs from your GitHub repository.

### Step 2 — Enter the Project Directory

```bash
cd RuleTime
```

### Step 3 — Install Dependencies

```bash
npm ci
```

### Step 4 — Start the Development Server

```bash
npm run dev
```

Open:

[http://localhost:5173](http://localhost:5173)

### Windows One-Click Startup

The project includes:

```text
start-local.cmd
```

Run this file to launch the supported local startup workflow.

### Visual Studio Code Tasks

Open the project in VS Code.

Navigate to:

```text
Terminal → Run Task
```

Select the appropriate RuleTime startup or verification task if `.vscode/tasks.json` is present in the checkout.

### Windows PowerShell Alternative

If PowerShell prevents `npm.ps1` from executing, use:

```powershell
npm.cmd ci
npm.cmd run dev
```

### Available npm Commands

| Command | Function |
|---|---|
| `npm ci` | Install locked dependencies. |
| `npm run dev` | Start the development server. |
| `npm run build` | Compile TypeScript and generate the production build. |
| `npm run preview` | Preview the production build locally. |
| `npm run lint` | Execute ESLint code checks. |

There is no standalone `npm test` script in the current package configuration.

---

## Demo Credentials

RuleTime includes three built-in demonstration accounts.

| Role | Demo email | Password |
|---|---|---|
| Student | ardra.nair@ruletime.demo | Demo@RuleTime2026 |
| Faculty | vivek.krishnan@ruletime.demo | Demo@RuleTime2026 |
| Administrator | ananya.menon@ruletime.demo | Demo@RuleTime2026 |

Users can also select the available demo login buttons.

These accounts are fictional and intentionally provided for demonstration.

Do not reuse the demo password for personal or production accounts.

---

## Demonstration Guide

### Recommended Student Demonstration

1. Login as a demo student.
2. Explore the intelligent dashboard.
3. Open Ask RuleTime.
4. Ask about the minimum attendance for the 2023 admission batch.
5. Inspect the answer and supporting regulatory evidence.
6. Open the referenced regulation document.
7. Explore the regulation timeline.
8. Examine related knowledge graph nodes.
9. Run the eligibility checker.
10. Compare two regulation versions.
11. Bookmark a useful result.

### Recommended Faculty Demonstration

1. Login as demo faculty.
2. Open the document library.
3. Upload the provided synthetic PDF.
4. Inspect extracted regulatory information.
5. Open Conflict Detection.
6. Review competing clauses.
7. Inspect source documents and affected batches.
8. Submit a supported clarification request.
9. Open reports.

### Recommended Administrator Demonstration

1. Login as demo administrator.
2. Open Administration.
3. Review pending regulatory documents.
4. Verify supported extracted clauses.
5. Inspect detected conflicts.
6. Record an appropriate conflict decision.
7. Open Impact Analysis.
8. Select a regulatory clause.
9. Modify its threshold within the simulation interface.
10. Compare before-and-after student eligibility.
11. Inspect audit information and reports.
12. Import the supplemental dataset for an expanded demonstration.

---

## Testing and Verification

The project contains local verification tools and archived execution reports.

### Reasoning Regression Tests

```bash
node local-tools/check-engine.cjs
```

The archived execution report records 17 out of 17 passing reasoning regressions.

The tests cover scenarios such as:

- Effective-date precedence.
- Expired regulations.
- Authority hierarchy.
- Valid amendments.
- Invalid amendments.
- Transitional exceptions.
- Ambiguous applicability.
- Unverified documents.
- Eligibility reasoning.
- Insufficient evidence.

### Supplemental Dataset Validation

```bash
node local-tools/validate-sample-datasets.cjs
```

### Supplemental Engine Smoke Tests

```bash
node local-tools/check-sample-datasets.cjs
```

The archived report records execution of:

| Test category | Executed quantity |
|---|---:|
| Question-answering cases | 50 |
| Eligibility profiles | 30 |
| Amendment validations | 15 |
| Document comparisons | 10 |
| Impact simulation profiles | 40 |

These smoke-test counts do not imply exhaustive correctness across every possible regulation or user workflow.

### Production Build

```bash
npm run build
```

The production build is generated in:

```text
dist/
```

Start the production preview:

```bash
npm run preview -- --host localhost --port 4173 --strictPort
```

Open:

[http://localhost:4173](http://localhost:4173)

### Isolated Production Preview

The project also includes a local testing proxy to block the original external tracking and font requests.

With the production preview running on port 4173, open another terminal:

```bash
node local-tools/isolated-preview-proxy.cjs
```

Open:

[http://localhost:4174](http://localhost:4174)

This proxy is a local testing utility, not a deployed application backend.

### Archived Verification Results

| Verification | Archived status |
|---|---|
| Dependency installation | Passed |
| TypeScript and Vite production build | Passed |
| ESLint | Passed |
| Reasoning regression tests | 17/17 passed |
| Dataset validation | Passed |
| Deterministic dataset regeneration | Passed |
| Production preview HTTP response | Passed |
| Production browser route smoke tests | Passed for observed routes |
| Student administration access restriction | Passed |
| Responsive dashboard overflow checks | Passed at tested widths |
| Motion preference persistence | Passed in observed test |
| Mobile navigation interactions | Passed in observed test |
| PDF text ingestion | Passed for tested supported samples |
| Knowledge graph interaction | Passed in observed test |
| What-if simulation | Passed in observed test |
| Exported file content verification | Incomplete |
| Exhaustive authentication testing | Incomplete |
| Complete browser-restart persistence testing | Incomplete |
| Comprehensive automated browser test suite | Not included |

Verification evidence is based on reports shipped with the project, not a guarantee that every environment or future modification will behave identically.

### Detailed Verification Reports

- [Local Execution Report](./LOCAL-EXECUTION-REPORT.txt)
- [Motion Implementation Report](./MOTION-IMPLEMENTATION-REPORT.txt)
- [Local Setup Instructions](./LOCAL-SETUP.md)
- [Sample Dataset Documentation](./sample-datasets/README.txt)

### Verification Workflow

```mermaid
flowchart TD
    A["Install dependencies"] --> B["Run reasoning regressions"]
    B --> C["Validate supplemental datasets"]
    C --> D["Run supplemental engine tests"]
    D --> E["Execute ESLint"]
    E --> F["Compile production build"]
    F --> G["Start production preview"]
    G --> H["Run browser smoke checks"]
    H --> I["Inspect screenshots and results"]
```

---

## Security and Privacy

RuleTime implements simulated authentication and local account management.

### Implemented Demonstration Controls

- PBKDF2-SHA-256 password hashing.
- Per-account random password salts.
- 120,000 PBKDF2 iterations.
- Web Crypto API.
- Simulated session expiration.
- Remember-me functionality.
- Simulated verification code expiration.
- Password recovery workflows.
- Login attempt restrictions.
- Client-side role checks.
- Session management.

### Authentication Parameters

| Parameter | Configured value |
|---|---|
| Standard session duration | 8 hours |
| Remember-me duration | 30 days |
| Demo session duration | 4 hours |
| Verification code validity | 10 minutes |
| Verification resend interval | 30 seconds |
| Maximum login attempts before lockout | 5 |
| Lockout duration | 60 seconds |

### Security Limitations

The current application does not implement:

- Server-side authentication.
- Server-side authorisation.
- Secure server-managed HttpOnly sessions.
- Production CSRF protection.
- Real email verification.
- Centralised security auditing.
- Tamper-resistant administrative logs.
- Multi-user database isolation.

Client-side data and permission checks can be modified by someone with control of the browser environment.

### External Tracking Notice

The original `index.html` contains external DesignArena recording and tracking scripts and external font references.

The isolated preview proxy blocks these during local isolated testing. Direct development access or ordinary public deployment may still attempt external requests.

Review and remove unnecessary tracking integrations before public deployment.

Do not enter real credentials, confidential regulations or personal student information into this prototype.

---

## Performance Optimisation

The current implementation incorporates:

- Lazy-loaded route components.
- On-demand PDF.js imports.
- Deferred PDF worker loading.
- Reusable animation components.
- Selected-path graph animation.
- Reduced-motion preferences.
- Responsive layout constraints.
- Shared application state.
- Efficient transform-based visual effects where appropriate.
- Exclusion of generated ZIP archives from Vite watching.

### Archived Build Improvements

The motion implementation report records:

| Measurement | Reported value |
|---|---:|
| Earlier main application chunk | Approximately 929 kB |
| Updated main application chunk | 593.29 kB |
| PDF worker asset | Approximately 1.27 MB |

The initial application chunk was reduced through route-level lazy loading.

The PDF worker is loaded when required rather than during initial dashboard rendering.

These are archived build measurements and may change after dependency updates or code modifications.

---

## Current Limitations

RuleTime is a functional research-oriented prototype, not a complete production university administration system.

Current limitations include:

1. No connected backend API.
2. No PostgreSQL or other relational database.
3. No Neo4j graph database.
4. No trained generative AI model.
5. No semantic embedding retrieval.
6. No optical character recognition for scanned PDFs.
7. Heuristic clause and metadata extraction.
8. Browser-local data persistence.
9. Simulated authentication and email verification.
10. Client-side permission enforcement.
11. Non-calibrated confidence scores.
12. Synthetic demonstration regulations rather than official university datasets.
13. Incomplete exhaustive browser and administrative workflow verification.
14. Original external tracking integrations requiring review.
15. Potential limitations when processing very large regulatory datasets.

Administrative or academic decisions must not rely solely on this prototype.

---

## Future Enhancements

Potential future development includes:

### Backend Development

- FastAPI or equivalent backend services.
- PostgreSQL database integration.
- Server-side regulation processing.
- Secure REST API.
- Centralised user authentication.
- Real email verification.
- Server-side role-based authorisation.

### Advanced Intelligence

- Semantic document retrieval.
- Retrieval-augmented generation.
- Vector embeddings.
- Neural natural language inference.
- Multilingual regulatory analysis.
- OCR for scanned documents.
- Improved automated clause segmentation.
- Advanced uncertainty modelling.
- Expert-reviewed conflict classification.

### Graph Intelligence

- Neo4j integration.
- Persistent regulation relationship graphs.
- Advanced dependency traversal.
- Cross-university regulation relationship analysis.
- Interactive historical graph evolution.

### Administrative Improvements

- Multi-user collaboration.
- Version-controlled regulatory updates.
- Tamper-resistant audit history.
- Approval notifications.
- Institution-level access control.
- Secure regulatory document storage.

### Academic Research Improvements

- Evaluation against expert-annotated regulations.
- Precision and recall analysis.
- Conflict detection accuracy benchmarking.
- Human interpretation comparison.
- Algorithm scalability assessment.
- Accessibility and usability studies.

These are proposed future developments and are not part of the currently implemented feature set.

### Proposed Future Architecture

```mermaid
flowchart TB
    UI["React RuleTime Interface"] --> API["Proposed FastAPI Backend"]

    API --> AUTH["Secure Authentication Service"]
    API --> INGEST["Document Processing Service"]
    API --> REASON["Regulation Reasoning Service"]
    API --> SEARCH["Semantic Retrieval Service"]
    API --> GRAPH["Graph Intelligence Service"]

    INGEST --> OCR["Proposed OCR and Extraction"]
    SEARCH --> VECTOR["Proposed Vector Index"]
    REASON --> AI["Optional Advanced AI Integration"]

    API --> DB["Proposed PostgreSQL Database"]
    GRAPH --> NEO["Proposed Neo4j Database"]
    INGEST --> FILES["Secure Document Storage"]
```

This architecture is a future proposal, not the current implementation.

---

## Deployment

RuleTime can be built as a static frontend application.

Possible hosting platforms include:

- Vercel.
- Netlify.
- GitHub Pages.

### Vercel Build Configuration

| Setting | Value |
|---|---|
| Framework | Vite |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Backend service | Not required for the current prototype |

The application uses hash-based client-side routing through `HashRouter`.

Subdirectory hosting, including GitHub Pages, may require an appropriate Vite base-path configuration.

Public deployment should occur only after reviewing the external tracking scripts and recognising the limitations of browser-local authentication.

### Deployment Workflow

```mermaid
flowchart LR
    A["Local VS Code Workspace"] --> B["Git Commit"]
    B --> C["GitHub Repository"]
    C --> D["Static Hosting Provider"]
    D --> E["Install Dependencies"]
    E --> F["Production Build"]
    F --> G["Deploy dist"]
    G --> H["Public Demo URL"]
```

A live deployment URL is not included because a successful public deployment has not been independently established.

---

## Troubleshooting

### npm Is Not Recognised

Install Node.js and restart VS Code.

Verify:

```bash
node --version
npm --version
```

### PowerShell Execution Policy Error

Use:

```powershell
npm.cmd ci
npm.cmd run dev
```

### Dependencies Are Missing

Execute:

```bash
npm ci
```

### Production Build Errors

Run:

```bash
npm run lint
npm run build
```

Inspect the reported error before making dependency or source code changes.

Avoid uncontrolled major-version dependency upgrades.

### Port 5173 Is Already in Use

Start the development server on another port:

```bash
npm run dev -- --port 5174
```

### Supplemental Dataset Is Missing

Import:

```text
sample-datasets/supplemental-bundle.json
```

through Settings → Data → Import state.

### PDF Extraction Fails

Ensure the document:

- Is a supported file format.
- Is not corrupt.
- Contains extractable text.
- Does not duplicate an existing document code.

Scanned image-only PDFs are not supported because OCR is unavailable.

### Login or Password Hashing Fails

Use localhost or a secure HTTPS origin because the authentication implementation depends on the Web Crypto API.

### Data Does Not Appear on Another Device

RuleTime stores data locally in each browser.

A shared backend database is not implemented.

### Resetting the Dataset

Use Settings → Data → Reset demo data.

Export any required local state before resetting.

---

## Screenshot Gallery and Documentation Coverage

The project currently includes the following genuine screenshots:

| Interface | Screenshot |
|---|---|
| Dashboard | [View screenshot](./verification-screenshots/production-dashboard.png) |
| Ask RuleTime | [View screenshot](./verification-screenshots/production-ask.png) |
| Knowledge Graph | [View screenshot](./verification-screenshots/production-graph.png) |
| Reports | [View screenshot](./verification-screenshots/production-reports.png) |
| Desktop layout | [View screenshot](./verification-screenshots/production-desktop.png) |
| Tablet layout | [View screenshot](./verification-screenshots/production-tablet.png) |
| Mobile layout | [View screenshot](./verification-screenshots/production-mobile.png) |

Additional screenshots should be captured from the running application for the remaining interfaces.

Recommended screenshot filenames:

```text
verification-screenshots/
├── landing.png
├── login.png
├── register.png
├── verify-email.png
├── forgot-password.png
├── reset-password.png
├── document-library.png
├── document-viewer.png
├── document-upload.png
├── conflict-detection.png
├── conflict-detail.png
├── regulation-timeline.png
├── rule-comparison.png
├── eligibility-checker.png
├── impact-analysis.png
├── bookmarks.png
├── administration.png
├── settings.png
├── settings-data.png
├── global-search.png
├── notifications.png
└── unauthorized.png
```

These additional images are not currently present in the project archive.

Corresponding screenshot locations are identified using hidden Markdown comments within the relevant README sections.

Once an actual screenshot is captured and saved, replace its associated comment with a Markdown image reference.

Example:

```markdown
![RuleTime Eligibility Checker](./verification-screenshots/eligibility-checker.png)
```

Only genuine screenshots from the running application should be used as implementation evidence.

---

## Contributing

Contributions and improvements can focus on:

- Regulation reasoning correctness.
- Additional regression tests.
- Dataset validation.
- Accessibility.
- UI improvements.
- Performance optimisation.
- Security improvements.
- Backend architecture.
- Documentation.

### Development Workflow

Create a new branch:

```bash
git checkout -b feature/new-improvement
```

Implement and verify changes:

```bash
npm run lint
npm run build
node local-tools/check-engine.cjs
```

Commit the changes:

```bash
git add .
git commit -m "Implement RuleTime improvement"
```

Push the branch:

```bash
git push -u origin feature/new-improvement
```

Avoid committing:

- `node_modules/`
- `dist/`
- Private environment files.
- Personal credentials.
- Temporary caches.
- Unnecessary ZIP archives.
- Confidential student information.

---

## Project Documentation

| Document | Description |
|---|---|
| [README.md](./README.md) | Complete project documentation. |
| [LOCAL-SETUP.md](./LOCAL-SETUP.md) | Windows and VS Code setup instructions. |
| [LOCAL-EXECUTION-REPORT.txt](./LOCAL-EXECUTION-REPORT.txt) | Archived execution and verification evidence. |
| [MOTION-IMPLEMENTATION-REPORT.txt](./MOTION-IMPLEMENTATION-REPORT.txt) | Animation and interface enhancement report. |
| [Sample Dataset README](./sample-datasets/README.txt) | Supplemental dataset documentation. |

---

## License

No standalone project license file was identified in the supplied project archive.

Review the ownership and licensing requirements of the project and its third-party dependencies before publishing, redistributing or licensing the repository.

---

## Acknowledgements

RuleTime uses the following open-source technologies:

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- Framer Motion.
- Lucide.
- React Flow.
- Dagre.
- Recharts.
- Mozilla PDF.js.
- React Router.

The project demonstrates the application of software engineering, explainable rule-based intelligence, temporal reasoning, data visualisation and human-in-the-loop decision support within the academic regulation management domain.

---

## Disclaimer

RuleTime is an educational and research-oriented software prototype.

All bundled academic regulations, student information, administrative decisions and demonstration scenarios are synthetic.

The application is not affiliated with or officially endorsed by any university unless separately established.

Its outputs must not be treated as official academic, legal or administrative decisions.

The system is intended to demonstrate computational approaches to regulation intelligence, conflict detection, explainable reasoning and academic eligibility analysis.

---

# RuleTime

**Understand Regulations. Detect Conflicts. Resolve Ambiguities. Make Informed Decisions.**

*Every regulation. Every amendment. One clear answer.*