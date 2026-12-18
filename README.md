# Review Conflict Resolver

> **AI-Powered Product Intelligence Platform for Investigating Customer Experience Disagreements.**

[![FastAPI](https://img.shields.io/badge/FastAPI-0.111+-009688.svg?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-19-61DAFB.svg?style=flat&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5+-3178C6.svg?style=flat&logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3+-38B2AC.svg?style=flat&logo=tailwind-css)](https://tailwindcss.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16+pgvector-336791.svg?style=flat&logo=postgresql)](https://github.com/pgvector/pgvector)
[![Gemini](https://img.shields.io/badge/LLM-Google%20Gemini%20API-4285F4.svg?style=flat&logo=google)](https://ai.google.dev)

---

## Why Review Conflict Resolver?

Traditional e-commerce platforms average customer reviews into a single score (e.g. `4.1 / 5` stars) or offer shallow positive/negative summaries. When customers leave sharply contradictory reviews—such as:
- *"Battery backup is excellent, lasts almost 10 hours!"* (5 stars)
- *"Battery performance is terrible, barely lasts 3 hours!"* (1 star)

traditional tools label this as simple "mixed feedback". **Review Conflict Resolver investigates why.**

By analyzing product hardware variants (RAM, CPU, 3.5K/4K OLED vs FHD+ displays, GPU tier), customer usage profiles (4K rendering / gaming vs lightweight office work), environmental conditions, and expectation benchmarks, the system resolves contradictions using **traceable review evidence**—and explicitly reports when evidence is insufficient rather than fabricating explanations.

---

## Working Methodology

The platform operates as an **8-stage end-to-end intelligence pipeline**, transforming raw customer text into evidence-backed conflict explanations and personalized buyer advisories.

```
[1] Product Discovery & Ingestion (ProviderManager + Deduplication)
       │
       ▼
[2] Text Sanitization & Segmentation (TextPreprocessor)
       │
       ▼
[3] Clause-Level Aspect-Based Sentiment Analysis (AspectExtractor)
       │
       ▼
[4] Context, Variant & Workload Profiling (ContextExtractor)
       │
       ▼
[5] 384-D Vector Representation (EmbeddingService)
       │
       ▼
[6] Aspect-Isolated Conflict Detection & Divergence Analysis (ConflictDetectionEngine)
       │
       ▼
[7] Zero-Hallucination Forensic Explanation (Gemini → OpenAI → Grounded Fallback)
       │
       ▼
[8] Personalized Buying Advisory (PersonalizedInsightService)
```

---

### Stage 1: Product Discovery & Normalized Data Acquisition
- **Provider Abstraction (`backend/collectors/`):**
  - `ProviderManager` queries registered `BaseReviewCollector` adapters (`CuratedDatasetCollector`, `AmazonCollector`, `FlipkartCollector`) while enforcing per-source rate limits (`RateLimiter`).
  - `CuratedDatasetCollector` supplies pre-curated laptop conflict datasets (`Dell XPS 15 9530`, `Apple MacBook Air M2`, `Lenovo Legion 5 Pro`). `AmazonCollector` and `FlipkartCollector` are compliant non-scraping stubs ready for official PA-API / Affiliate API credentials without bypassing CAPTCHAs or platform Terms of Service.
- **Normalization & Deduplication:** Raw reviews are preserved verbatim alongside normalized metadata (`source`, `external_product_id`, `rating`, `variant`, `review_date`) and cross-provider duplicate hashes are filtered out. AI outputs are stored in separate child tables and **never overwrite original review records**.

---

### Stage 2: Text Preprocessing & Spam Validation
Implemented in `backend/ai/preprocessing.py` (`TextPreprocessor`):
1. **Sanitization (`clean_text`):** Unescapes HTML entities, strips HTML tags (`<.*?>`), removes URLs, collapses repeated punctuation (`!!!!` → `!`), and normalizes whitespace.
2. **Spam / Quality Filtering (`is_spam_or_invalid`):** Flags inputs shorter than 10 characters, fewer than 3 words, or containing repetitive character gibberish (`(.)\1{5,}`).
3. **Span-Preserving Sentence Segmentation (`segment_sentences`):** Splits reviews on sentence boundaries (`(?<=[.!?])\s+`) while tracking `start` and `end` character offsets so every extracted aspect links directly back to its source span.

---

### Stage 3: Clause-Level Aspect-Based Sentiment Analysis (ABSA)
Implemented in `backend/ai/aspect_extractor.py` (`AspectExtractor`):
- Instead of assigning one sentiment score to an entire review, each sentence is split on **contrastive and compound sub-clause boundaries** (`;`, `but`, `however`, `although`, `though`, `whereas`, `while`, `yet`, `on the other hand`, `and the/it/this/that/its`).
  - *Example:* `"The laptop performs excellently, but battery backup is disappointing."` splits into two clauses so `performance` receives positive sentiment and `battery` receives negative sentiment independently.
- **8 Laptop Aspect Categories Evaluated:**
  - `battery`, `performance`, `thermals_and_noise`, `display`, `build_quality`, `keyboard_and_trackpad`, `audio_and_webcam`, `value_for_money`
- **Polarity Scoring (`analyze_text_sentiment`):**
  - Counts domain positive/negative term hits inside the matched sub-clause and flips polarity when negation cues (`not`, `never`, `barely`, `hardly`, `doesn't`, etc.) appear:
    $$\text{raw\_score} = \frac{\text{pos\_hits} - \text{neg\_hits}}{\text{pos\_hits} + \text{neg\_hits}}$$
  - Thresholds: `raw_score >= 0.15` → **positive**, `raw_score <= -0.15` → **negative**, otherwise **neutral** (falling back to full-sentence polarity only when the sub-clause itself carries no sentiment signal).
  - Exact matching sub-clauses are saved as `evidence_snippet` in `review_aspects`.

---

### Stage 4: Context, Hardware Variant & Expectation Extraction
Implemented in `backend/ai/context_extractor.py` (`ContextExtractor`):
- Extracts contextual signals across five dimensions while tracking whether each attribute is **`explicit`**, **`inferred`**, or **`unknown`** (never promoting an inference to an explicit fact):
  1. **Hardware Variant Cues (Explicit Regex):** Detects RAM (`8GB`/`16GB`/`32GB`/`64GB`), display specs (`OLED`, `IPS`, `3.5K`, `4K`, `FHD+`, `120Hz`–`240Hz`), GPUs (`RTX \d{4}`, `Iris Xe`, `Radeon`, `Integrated`), and links declared SKU variants.
  2. **Primary Use Case:** Classifies reviews into `gaming`, `content_creation`, `software_development`, `office_work`, `college_study`, `casual`, or `general`.
  3. **Usage Intensity:** Classifies workload intensity as `high` (e.g., 4K export, Premiere, rendering, gaming, Docker, compilation), `low` (e.g., browsing, Zoom, notes, streaming), or `medium` fallback.
  4. **Environmental Conditions:** Identifies `travel`, `lap`, `desk`, or `hot_climate` cues.
  5. **Expectation Benchmarks:** Captures baseline comparisons (e.g., comparing against an Apple MacBook or upgrading from older hardware).

---

### Stage 5: 384-Dimensional Vector Representation
Implemented in `backend/ai/embedding_service.py` (`EmbeddingService`):
- Every review is converted into a normalized **384-dimensional** float vector (`VECTOR_DIMENSION = 384`) and stored in `review_embeddings`:
  - **Semantic Transformer Mode (`USE_LOCAL_TRANSFORMERS=True`):** Uses Hugging Face `sentence-transformers/all-MiniLM-L6-v2` to generate true semantic embeddings capturing contextual meaning and synonymy.
  - **Offline Deterministic Fallback (`USE_LOCAL_TRANSFORMERS=False`, default for fast local dev):** Uses multi-seed SHA-256 hash projection to produce normalized 384-d vectors in sub-millisecond time without requiring PyTorch model loading or downloads. *(Note: the hash fallback preserves vector dimensionality and determinism rather than linguistic semantics.)*

---

### Stage 6: Aspect-Isolated Conflict Detection & Divergence Analysis
Implemented in `backend/ai/conflict_engine.py` (`ConflictDetectionEngine`):
1. **Strict Same-Aspect Grouping:** Groups review aspect extractions by `aspect_category`. Unrelated aspects (e.g., positive *display* vs. negative *battery*) are **never** treated as contradictory.
2. **Contradiction Gate & Conflict Scoring:**
   - An aspect forms a conflict candidate only if both positive (`pos_count > 0`) and negative (`neg_count > 0`) stances exist.
   - Computes two normalized terms:
     - **Polarity Balance:** $\text{balance} = \frac{2 \cdot \min(\text{pos}, \text{neg})}{\text{pos} + \text{neg}}$ (equals `1.0` for an even 50/50 split)
     - **Volume Confidence:** $\text{volume\_factor} = \min\left(1.0, \frac{\sqrt{\text{pos} + \text{neg}}}{1.5}\right)$
     - **Conflict Score:** $\text{conflict\_score} = \text{balance} \times \text{volume\_factor}$
   - Aspects meeting `conflict_score >= 0.35` (`MIN_CONFLICT_SCORE_THRESHOLD`) are promoted to `ConflictGroup` records.
3. **Contextual Divergence Comparison (`_analyze_contextual_divergence`):**
   - Compares positive vs. negative cohorts along three dimensions:
     - `product_variant` (e.g., positive cohort uses `FHD+` while negative cohort uses `3.5K OLED`)
     - `usage_intensity` (negative cohort reports `high` intensity while positive cohort reports `low` intensity)
     - `primary_use_case` (satisfied task domain vs. dissatisfied task domain)
4. **Evidence Attribution:** Preserves up to 3 representative positive and 3 representative negative `ConflictEvidence` items per conflict, recording `review_id`, `stance`, `excerpt`, `relevance_weight`, `variant_context`, and `usage_context`.

---

### Stage 7: Zero-Hallucination Forensic Explanation Generation
Implemented across `backend/ai/prompts/explanation_prompt.py`, `backend/ai/services/ai_manager.py`, and `backend/ai/services/explanation_service.py`:
- **Resilient Provider Chain (`AIManager`):**
  1. **Primary LLM:** Google Gemini (`gemini-3.8-flash` via the `google-genai` SDK).
  2. **Automatic Secondary Fallback:** OpenAI (`gpt-4o-mini` via `openai` SDK) if the primary provider errors or is unconfigured.
  3. **Deterministic Forensic Fallback (`_synthesize_grounded_heuristic`):** If neither external LLM is reachable (e.g., offline mode or exhausted credits), a rule-based grounded synthesizer builds the report strictly from extracted divergence hypotheses and raw evidence quotes.
- **Strict Grounding Guardrails:** Prompts explicitly instruct the model to:
  - Cite only provided excerpts and detected divergence notes (never invent facts).
  - Distinguish **correlation** from **causation**.
  - Output `"The available review evidence is insufficient to explain this disagreement with high confidence."` when context divergence is absent (mirrored by the heuristic fallback returning `confidence_score = 0.42` when no divergence factors exist).
  - Return structured JSON containing `summary`, `contributing_factors`, `supporting_evidence_summary`, `opposing_evidence_summary`, `missing_information`, and `confidence_score`.

---

### Stage 8: Personalized Buyer Insights
Implemented in `backend/ai/services/personalized_insight_service.py` (`PersonalizedInsightService`):
- Evaluates a buyer's submitted profile (`intended_use_case`, `usage_intensity`, `target_variant`, `priority_aspects`) against detected `ConflictGroup` records and their `AIExplanation` factors:
  - Matches each priority aspect against conflict `contributing_factors`:
    - **`high` risk:** User runs `high` intensity or selects a variant matching negative factors → warns of degraded experience and surfaces opposing evidence quotes.
    - **`moderate` risk:** Conflict exists on the aspect without a direct negative-factor match.
    - **`low` risk:** No significant polarity conflict exists for that aspect.
  - Aggregates aspect risks into an overall recommendation tier (`highly_recommended`, `conditionally_recommended`, or `proceed_with_caution`) with a transparent disclaimer.

---

## System Architecture

```
[ User Browser / Client ]
            │
            ▼
[ React 19 + TypeScript + Tailwind Dashboard ]
            │  REST / JSON (/api/v1)
            ▼
[ FastAPI Backend + Background Analysis Jobs ]
            │
    ┌───────┴───────────────────────────────┐
    ▼                                       ▼
[ Data Acquisition Layer ]           [ AI / NLP Pipeline ]
  • ProviderManager (Curated,          • TextPreprocessor & Spam Filter
    Amazon/Flipkart stubs)             • Clause-Level ABSA (8 Aspects)
  • RateLimiter & Deduplication        • Context & Variant Extractor
                                       • 384-D Vector Embeddings
                                       • Conflict & Divergence Engine
                                       • Gemini → OpenAI → Grounded Fallback
    │                                       │
    └───────────────────┬───────────────────┘
                        ▼
        [ SQLite (Dev) / PostgreSQL 16 + pgvector (Prod) ]
```

---

## Quick Start (Windows PowerShell)

1. **Configure `.env` in project root** (copy from `.env.example` and add your `GEMINI_API_KEY` and optional `OPENAI_API_KEY`).
2. **Initialize & seed the database** (already pre-seeded in SQLite for dev):
   ```powershell
   .\venv\Scripts\python -m backend.scripts.seed_data
   ```
3. **Start the Backend API:**
   ```powershell
   .\venv\Scripts\uvicorn backend.main:app --reload --port 8000
   ```
   - API Docs (Swagger): `http://localhost:8000/docs`
   - Health Check: `http://localhost:8000/health`
4. **Start the Frontend Dashboard (second terminal):**
   ```powershell
   cd frontend
   npm run dev
   ```
   - Web App: `http://localhost:5173`
5. **Run Automated Tests:**
   ```powershell
   .\venv\Scripts\python -m pytest backend/tests/ -v
   ```

---

## Documentation Links

- [System Architecture Specification](file:///c:/Review_Conflict_Resolver_AI_Project/docs/architecture.md)
- [Database Schema & ER Design](file:///c:/Review_Conflict_Resolver_AI_Project/docs/database_design.md)
- [AI Processing Pipeline Details](file:///c:/Review_Conflict_Resolver_AI_Project/docs/ai_pipeline.md)
- [REST API Documentation](file:///c:/Review_Conflict_Resolver_AI_Project/docs/api_documentation.md)
- [Setup & Installation Guide](file:///c:/Review_Conflict_Resolver_AI_Project/docs/setup_guide.md)
- [Development Log & Milestones](file:///c:/Review_Conflict_Resolver_AI_Project/docs/development_log.md)

---

## License

Proprietary — Built for Review Conflict Resolver AI Project.
