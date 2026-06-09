document.addEventListener("DOMContentLoaded", () => {
    // DOM Elements
    const card = document.getElementById("flashcard");
    const flipBackBtn = document.getElementById("flipBackBtn");
    const markLearnedBtn = document.getElementById("markLearnedBtn");
    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    const themeToggle = document.getElementById("themeToggle");
    const moonIcon = document.getElementById("moonIcon");
    const sunIcon = document.getElementById("sunIcon");
    const deckContainer = document.querySelector(".deck-container");
    const cardsViewBtn = document.getElementById("cardsViewBtn");
    const overviewViewBtn = document.getElementById("overviewViewBtn");
    const overviewPanel = document.getElementById("overviewPanel");
    const overviewContent = document.getElementById("overviewContent");
    const overviewSubtitle = document.getElementById("overviewSubtitle");
    const overviewTabs = document.querySelectorAll(".overview-tab");
    const comicLinkBtn = document.getElementById("comicLinkBtn");
    const comicBackLinkBtn = document.getElementById("comicBackLinkBtn");
    const comicModal = document.getElementById("comicModal");
    const comicTitle = document.getElementById("comicTitle");
    const comicPage = document.getElementById("comicPage");
    const comicPrintBtn = document.getElementById("comicPrintBtn");
    const comicSvgModeBtn = document.getElementById("comicSvgModeBtn");
    const comicRasterModeBtn = document.getElementById("comicRasterModeBtn");

    // Filter Menu Elements
    const btnFilterAll = document.querySelector('[data-filter="all"]');
    const btnFilterLearning = document.querySelector('[data-filter="learning"]');
    const btnFilterLearned = document.querySelector('[data-filter="learned"]');
    const countAll = document.getElementById('countAll');
    const countLearning = document.getElementById('countLearning');
    const countLearned = document.getElementById('countLearned');
    const deckSwitcher = document.getElementById('deckSwitcher');
    const deckSubtitle = document.getElementById('deckSubtitle');

    // Content Elements Front
    const cardName = document.getElementById("cardName");
    const cardYears = document.getElementById("cardYears");
    const cardConcept = document.getElementById("cardConcept");
    const cardPortrait = document.getElementById("cardPortrait");
    const imageLoader = document.getElementById("imageLoader");
    const cardDiscipline = document.getElementById('cardDiscipline');
    const cardModel = document.getElementById('cardModel');
    const cardModelContainer = document.getElementById('cardModelContainer');
    const cardMotto = document.getElementById('cardMotto');
    const cardMottoContainer = document.getElementById('cardMottoContainer');

    // Content Elements Back
    const cardContext = document.getElementById("cardContext");
    const cardQuestion = document.getElementById("cardQuestion");
    const cardAnswer = document.getElementById("cardAnswer");
    const cardTacit = document.getElementById("cardTacit");
    const cardIfThen = document.getElementById("cardIfThen");
    const cardRoleplay = document.getElementById("cardRoleplay");

    // Progress
    const progressFill = document.getElementById("progressFill");
    const progressText = document.getElementById("progressText");

    // State
    let learnedCards = JSON.parse(localStorage.getItem('flashdeck_learned')) || [];
    let currentFilter = 'all'; // 'all', 'learning', 'learned'
    let currentTheorists = window.theorists || [];
    let currentIndex = 0;
    let currentView = 'cards';
    let currentOverview = 'mindmap';
    let mindmapZoom = 1;
    let mindmapPanX = 0;
    let mindmapPanY = 0;
    let mindmapClickSuppressed = false;
    let activeComicTheorist = null;
    let activeComicMode = "svg";
    const rasterComics = window.rasterComics || {
        "Ralph W. Tyler": "comics/ralph-w-tyler.png"
    };

    // --- State Management & Filters ---
    function updateFilterCounts() {
        const total = window.theorists.length;
        const learned = learnedCards.length;
        const learning = total - learned;

        countAll.textContent = total;
        countLearning.textContent = learning;
        countLearned.textContent = learned;
    }

    function applyFilter() {
        if (currentFilter === 'all') {
            currentTheorists = window.theorists;
        } else if (currentFilter === 'learning') {
            currentTheorists = window.theorists.filter(t => !learnedCards.includes(t.name));
        } else if (currentFilter === 'learned') {
            currentTheorists = window.theorists.filter(t => learnedCards.includes(t.name));
        }

        currentIndex = 0;
        updateFilterCounts();

        // Update active class on buttons
        [btnFilterAll, btnFilterLearning, btnFilterLearned].forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-filter="${currentFilter}"]`).classList.add('active');

        if (currentTheorists.length === 0) {
            renderEmptyState();
        } else {
            renderCard(currentIndex);
        }

        renderOverview();
    }

    function switchMainView(view) {
        currentView = view;
        cardsViewBtn.classList.toggle("active", view === "cards");
        overviewViewBtn.classList.toggle("active", view === "overview");
        deckContainer.classList.toggle("overview-mode", view === "overview");
        if (view === "overview") {
            card.classList.remove("is-flipped");
            renderOverview();
        }
    }

    function groupByDiscipline(items) {
        return items.reduce((groups, item) => {
            const key = item.discipline || "Ukategoriseret";
            if (!groups[key]) groups[key] = [];
            groups[key].push(item);
            return groups;
        }, {});
    }

    function parseStartYear(years) {
        if (!years || years === "Moderne") return 2000;
        const match = String(years).match(/\d+/);
        if (!match) return 2000;
        const value = Number(match[0]);
        return /f\.Kr|f.Kr|BCE/i.test(years) ? -value : value;
    }

    function getPeriod(year) {
        if (year < 0) return "Antikken";
        if (year < 1700) return "Tidlig moderne";
        if (year < 1900) return "Oplysning og 1800-tal";
        if (year < 1950) return "Tidligt 1900-tal";
        return "Samtid og efterkrigstid";
    }

    function makeChip(theorist) {
        const button = document.createElement("button");
        button.className = "theory-chip";
        button.type = "button";
        button.dataset.name = theorist.name;
        const fallbackPortrait = window.avatarFallback ? window.avatarFallback(theorist.name) : "";
        const portraitUrl = theorist._imageUrl || fallbackPortrait;
        button.innerHTML = `
            <img class="chip-portrait" src="${escapeHtml(portraitUrl)}" alt="Portræt af ${escapeHtml(theorist.name)}" loading="lazy">
            <span class="chip-copy">
                <span class="chip-name">${escapeHtml(theorist.name)}</span>
                <span class="chip-concept">${escapeHtml(theorist.concept)}</span>
            </span>`;
        const portrait = button.querySelector(".chip-portrait");
        portrait.addEventListener("error", () => {
            if (fallbackPortrait && portrait.src !== fallbackPortrait) {
                portrait.src = fallbackPortrait;
            }
        });
        if (!theorist._imageUrl && window.fetchWikiImage) {
            window.fetchWikiImage(theorist.portraitKey || theorist.name).then(url => {
                theorist._imageUrl = url;
                if (portrait.isConnected) portrait.src = url;
            }).catch(() => {
                if (fallbackPortrait && portrait.isConnected) portrait.src = fallbackPortrait;
            });
        }
        button.addEventListener("click", () => openTheorist(theorist.name));
        return button;
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function stripHtml(value) {
        const template = document.createElement("template");
        template.innerHTML = String(value || "");
        return template.content.textContent || template.content.innerText || "";
    }

    function comicText(value, maxLength = 210) {
        return shorten(stripHtml(value).replace(/\s+/g, " ").trim(), maxLength);
    }

    function getCurrentTheorist() {
        return currentTheorists[currentIndex] || null;
    }

    function slugifyComicName(value) {
        return String(value || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/&/g, " og ")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 72);
    }

    function getRasterComicUrl(theorist) {
        if (!theorist) return "";
        return rasterComics[theorist.name] || rasterComics[slugifyComicName(theorist.name)] || "";
    }

    async function openComic(theorist) {
        if (!theorist || !comicModal || !comicPage) return;
        if (!theorist._imageUrl && window.fetchWikiImage) {
            try {
                theorist._imageUrl = await window.fetchWikiImage(theorist.portraitKey || theorist.name);
            } catch (err) {
                theorist._imageUrl = window.avatarFallback ? window.avatarFallback(theorist.name) : "";
            }
        }

        activeComicTheorist = theorist;
        activeComicMode = getRasterComicUrl(theorist) ? "raster" : "svg";
        comicTitle.textContent = `${theorist.name}: problemet og løsningen`;
        renderActiveComic();
        comicModal.classList.add("is-open");
        comicModal.setAttribute("aria-hidden", "false");
        document.body.classList.add("comic-open");
    }

    function renderActiveComic() {
        if (!activeComicTheorist || !comicPage) return;
        const rasterUrl = getRasterComicUrl(activeComicTheorist);
        if (comicRasterModeBtn) {
            comicRasterModeBtn.hidden = !rasterUrl;
            comicRasterModeBtn.classList.toggle("active", activeComicMode === "raster");
        }
        if (comicSvgModeBtn) {
            comicSvgModeBtn.classList.toggle("active", activeComicMode === "svg");
        }

        if (activeComicMode === "raster" && rasterUrl) {
            comicPage.innerHTML = `
                <figure class="raster-comic-frame">
                    <img src="${escapeHtml(rasterUrl)}" alt="Raster-tegneserie om ${escapeHtml(activeComicTheorist.name)}">
                </figure>`;
            return;
        }

        comicPage.innerHTML = renderRichComicPage(activeComicTheorist);
    }

    function closeComic() {
        if (!comicModal) return;
        comicModal.classList.remove("is-open");
        comicModal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("comic-open");
    }

    function renderComicPage(theorist) {
        const portrait = theorist._imageUrl || (window.avatarFallback ? window.avatarFallback(theorist.name) : "");
        const problem = comicText(theorist.context, 230);
        const question = comicText(theorist.question, 180);
        const answer = comicText(theorist.answer, 230);
        const tacit = comicText(theorist.tacit, 190);
        const rule = comicText(theorist.ifThen || theorist.motto || theorist.model, 190);
        const motto = comicText(theorist.motto || theorist.concept, 120);
        const discipline = escapeHtml(theorist.discipline || "Teori");
        const model = escapeHtml(theorist.model || theorist.concept || "");

        return `
            <article class="comic-sheet">
                <header class="comic-sheet__header">
                    <div>
                        <div class="comic-series">Flashdeck Comics</div>
                        <h3>${escapeHtml(theorist.name)}</h3>
                        <p>${escapeHtml(theorist.concept)}</p>
                    </div>
                    <div class="comic-stamp">
                        <span>${escapeHtml(theorist.years || "")}</span>
                        <strong>${discipline}</strong>
                    </div>
                </header>

                <div class="comic-grid">
                    ${comicPanel("01", "Verden knirker", problem, "wide", portrait, theorist.name)}
                    ${comicPanel("02", "Spørgsmålet", question, "", "", "", "Hvad er det egentlige problem her?")}
                    ${comicPanel("03", "Teoretikeren træder ind", `“${motto}”`, "portrait-panel", portrait, theorist.name)}
                    ${comicPanel("04", "Fundet", answer, "wide")}
                    ${comicPanel("05", "Det usynlige grundlag", tacit)}
                    ${comicPanel("06", "Mulig løsning", rule, "", "", "", model)}
                </div>
            </article>`;
    }

    function comicPanel(number, title, text, extraClass = "", imageUrl = "", imageAlt = "", bubble = "") {
        const imageMarkup = imageUrl
            ? `<div class="comic-character"><img src="${escapeHtml(imageUrl)}" alt="Portræt af ${escapeHtml(imageAlt)}"></div>`
            : `<div class="comic-symbol" aria-hidden="true">${number}</div>`;
        const bubbleMarkup = bubble ? `<div class="comic-bubble">${escapeHtml(bubble)}</div>` : "";
        return `
            <section class="comic-panel ${extraClass}">
                <div class="comic-panel__number">${number}</div>
                <h4>${escapeHtml(title)}</h4>
                <div class="comic-scene">
                    ${imageMarkup}
                    ${bubbleMarkup}
                </div>
                <p>${escapeHtml(text)}</p>
            </section>`;
    }

    function renderRichComicPage(theorist) {
        const portrait = theorist._imageUrl || (window.avatarFallback ? window.avatarFallback(theorist.name) : "");
        const era = getComicEra(theorist);
        const problem = comicText(theorist.context, 230);
        const question = comicText(theorist.question, 180);
        const answer = comicText(theorist.answer, 230);
        const tacit = comicText(theorist.tacit, 190);
        const rule = comicText(theorist.ifThen || theorist.motto || theorist.model, 190);
        const motto = comicText(theorist.motto || theorist.concept, 120);
        const discipline = escapeHtml(theorist.discipline || "Teori");
        const model = escapeHtml(theorist.model || theorist.concept || "");

        return `
            <article class="comic-sheet comic-sheet--illustrated">
                <header class="comic-sheet__header">
                    <div>
                        <div class="comic-series">Flashdeck Comics</div>
                        <h3>${escapeHtml(theorist.name)}</h3>
                        <p>${escapeHtml(theorist.concept)} · ${escapeHtml(era.label)}</p>
                    </div>
                    <div class="comic-stamp">
                        <span>${escapeHtml(theorist.years || "")}</span>
                        <strong>${discipline}</strong>
                    </div>
                </header>

                <div class="comic-grid">
                    ${richComicPanel("01", "Verden knirker", problem, "wide", "problem", theorist, portrait, "Der er noget galt i praksis!")}
                    ${richComicPanel("02", "Sporgsmalet", question, "", "question", theorist, portrait, "Hvad er det egentlige problem her?")}
                    ${richComicPanel("03", "Teoretikeren traeder ind", `"${motto}"`, "portrait-panel", "theorist", theorist, portrait, motto)}
                    ${richComicPanel("04", "Fundet", answer, "wide", "insight", theorist, portrait, "Aha! Sadan haenger det sammen.")}
                    ${richComicPanel("05", "Det usynlige grundlag", tacit, "", "assumption", theorist, portrait, "Skjult antagelse")}
                    ${richComicPanel("06", "Mulig losning", rule, "", "solution", theorist, portrait, model || "Ny praksis")}
                </div>
            </article>`;
    }

    function richComicPanel(number, title, text, extraClass, sceneType, theorist, portrait, bubble) {
        const era = getComicEra(theorist);
        return `
            <section class="comic-panel comic-panel--${sceneType} ${extraClass}">
                <div class="comic-panel__number">${number}</div>
                <h4>${escapeHtml(title)} <span>${escapeHtml(era.shortLabel)}</span></h4>
                <div class="comic-scene comic-scene--drawn">
                    ${comicIllustration(sceneType, theorist, portrait)}
                    <div class="comic-bubble">${escapeHtml(shorten(bubble || "", 92))}</div>
                </div>
                <p>${escapeHtml(text)}</p>
            </section>`;
    }

    function comicHue(value) {
        return String(value || "").split("").reduce((sum, char) => sum + char.charCodeAt(0), 0) % 360;
    }

    function comicIllustration(type, theorist, portrait) {
        const hue = comicHue(theorist.name);
        const accent = `hsl(${hue}, 82%, 54%)`;
        const accent2 = `hsl(${(hue + 86) % 360}, 78%, 50%)`;
        const sky = `hsl(${(hue + 190) % 360}, 88%, 88%)`;
        const era = getComicEra(theorist);
        const clipId = `portraitClip-${Math.abs(comicHue(theorist.name + type))}`;
        const portraitMarkup = portrait
            ? `<image href="${escapeHtml(portrait)}" x="118" y="18" width="72" height="72" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})"></image>`
            : "";
        const prop = comicProp(theorist);
        const setting = comicEraSetting(era, type);
        const scenes = {
            problem: `
                <rect width="260" height="150" fill="${sky}"/>
                ${setting}
                <path d="M0 115 L260 96 L260 150 L0 150Z" fill="#fde68a"/>
                <rect x="18" y="28" width="74" height="54" rx="4" fill="#fff" stroke="#111827" stroke-width="3"/>
                <path d="M25 46 h58 M25 61 h38" stroke="#ef4444" stroke-width="4"/>
                ${comicPerson(118, 98, "#38bdf8", "worried")}
                ${comicPerson(178, 101, "#f97316", "worried")}
                <path d="M112 34 l20 16 l-15 20 l28 -26 l-19 -14 z" fill="#f43f5e" stroke="#111827" stroke-width="3"/>
                <text x="130" y="24" font-size="15" font-weight="900" fill="#111827">PROBLEM!</text>
                ${prop}`,
            question: `
                <rect width="260" height="150" fill="#dbeafe"/>
                ${setting}
                <circle cx="124" cy="68" r="38" fill="#fff" stroke="#111827" stroke-width="5"/>
                <line x1="153" y1="96" x2="193" y2="132" stroke="#111827" stroke-width="10" stroke-linecap="round"/>
                <text x="112" y="82" font-size="54" font-weight="950" fill="${accent}">?</text>
                ${comicPerson(44, 110, "#a78bfa", "point")}
                <rect x="178" y="27" width="54" height="38" rx="5" fill="#fef3c7" stroke="#111827" stroke-width="3"/>
                <path d="M187 43 h34 M187 54 h22" stroke="#111827" stroke-width="3"/>`,
            theorist: `
                <rect width="260" height="150" fill="#dcfce7"/>
                ${setting}
                <defs><clipPath id="${clipId}"><circle cx="154" cy="54" r="36"/></clipPath></defs>
                <circle cx="154" cy="54" r="40" fill="#fff" stroke="#111827" stroke-width="5"/>
                ${portraitMarkup}
                <path d="M102 136 c10 -35 34 -52 52 -52 s42 17 52 52" fill="${accent}" stroke="#111827" stroke-width="4"/>
                <path d="M32 92 h68 l10 18 l10 -18 h18" fill="#fff" stroke="#111827" stroke-width="4"/>
                <text x="45" y="74" font-size="14" font-weight="900" fill="#111827">TEORI</text>
                ${comicPerson(54, 123, "#facc15", "point")}`,
            insight: `
                <rect width="260" height="150" fill="#fef9c3"/>
                ${setting}
                <circle cx="130" cy="44" r="24" fill="#fde047" stroke="#111827" stroke-width="4"/>
                <path d="M130 6 v16 M130 66 v17 M92 44 h18 M150 44 h18 M103 17 l12 12 M157 17 l-12 12" stroke="#111827" stroke-width="4" stroke-linecap="round"/>
                <rect x="42" y="96" width="176" height="30" rx="15" fill="#fff" stroke="#111827" stroke-width="4"/>
                <path d="M65 111 h38 l20 -18 l25 30 l22 -15 h28" fill="none" stroke="${accent2}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
                ${comicPerson(31, 120, "#38bdf8", "point")}
                ${comicPerson(211, 120, "#fb7185", "point")}`,
            assumption: `
                <rect width="260" height="150" fill="#e0e7ff"/>
                ${setting}
                <path d="M30 112 h200" stroke="#111827" stroke-width="5"/>
                <rect x="72" y="32" width="116" height="70" rx="8" fill="#fff" stroke="#111827" stroke-width="4"/>
                <circle cx="104" cy="68" r="18" fill="${accent}" stroke="#111827" stroke-width="4"/>
                <circle cx="148" cy="68" r="18" fill="${accent2}" stroke="#111827" stroke-width="4"/>
                <path d="M104 50 v36 M86 68 h36 M148 50 v36 M130 68 h36" stroke="#111827" stroke-width="3"/>
                <path d="M56 112 c16 -32 132 -32 148 0" fill="none" stroke="#64748b" stroke-width="4" stroke-dasharray="8 7"/>
                <text x="72" y="25" font-size="13" font-weight="900" fill="#111827">UNDER OVERFLADEN</text>`,
            solution: `
                <rect width="260" height="150" fill="#cffafe"/>
                ${setting}
                <path d="M0 124 h260 v26 h-260z" fill="#bbf7d0"/>
                <path d="M45 111 C88 62 172 62 215 111" fill="none" stroke="#111827" stroke-width="12" stroke-linecap="round"/>
                <path d="M45 111 C88 62 172 62 215 111" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>
                ${comicPerson(54, 122, "#f97316", "point")}
                ${comicPerson(195, 122, "#22c55e", "point")}
                <path d="M124 42 l13 27 l30 4 l-22 21 l6 30 l-27 -14 l-27 14 l6 -30 l-22 -21 l30 -4z" fill="#fde047" stroke="#111827" stroke-width="4"/>`
        };

        return `<svg class="comic-illustration" viewBox="0 0 260 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Tegneseriescene">${comicTexture()}${scenes[type] || scenes.problem}</svg>`;
    }

    function getComicEra(theorist) {
        const year = parseStartYear(theorist.years);
        if (year < 0) {
            return {
                key: "antiquity",
                label: "Antikken",
                shortLabel: "Antikken",
                prompt: "ancient Greek polis, marble columns, clay tablets, scrolls, sandals, agora light"
            };
        }
        if (year < 1650) {
            return {
                key: "renaissance",
                label: "Renæssance og tidlig moderne tid",
                shortLabel: "Tidlig moderne",
                prompt: "early modern study, candles, wooden desks, parchment, ink, maps, heavy books"
            };
        }
        if (year < 1820) {
            return {
                key: "enlightenment",
                label: "Oplysningstid",
                shortLabel: "Oplysningstid",
                prompt: "Enlightenment-era salon and schoolroom, quills, candlelight, waistcoats, manuscripts, classical shelves"
            };
        }
        if (year < 1900) {
            return {
                key: "nineteenth",
                label: "1800-tallet",
                shortLabel: "1800-tal",
                prompt: "19th-century classroom, chalk slate, dark wood benches, oil lamps, frock coats, school primers"
            };
        }
        if (year < 1945) {
            return {
                key: "early20",
                label: "Tidligt 1900-tal",
                shortLabel: "Tidligt 1900-tal",
                prompt: "early 20th-century school and university office, blackboards, typewriter, wool clothing, paper folders"
            };
        }
        if (year < 1980) {
            return {
                key: "postwar",
                label: "Efterkrigstid og velfærdsstat",
                shortLabel: "Efterkrigstid",
                prompt: "postwar mid-century classroom, chalkboards, filing cabinets, lesson plans, warm lamps, modest modern furniture"
            };
        }
        return {
            key: "contemporary",
            label: "Samtid",
            shortLabel: "Samtid",
            prompt: "contemporary Nordic classroom, laptops, whiteboards, sticky notes, inclusive seating, modern school materials"
        };
    }

    function comicEraSetting(era, type) {
        if (era.key === "antiquity") {
            return `<g opacity="0.8"><path d="M0 116 h260 v34 h-260z" fill="#e9d5a1"/><rect x="18" y="30" width="16" height="72" fill="#f8fafc" stroke="#111827" stroke-width="2"/><rect x="48" y="26" width="16" height="76" fill="#f8fafc" stroke="#111827" stroke-width="2"/><path d="M10 26 h70 l-8 -12 h-54z" fill="#fef3c7" stroke="#111827" stroke-width="2"/><path d="M180 34 q24 -14 48 0 v50 q-24 -13 -48 0z" fill="#fff7ed" stroke="#111827" stroke-width="2"/></g>`;
        }
        if (era.key === "renaissance" || era.key === "enlightenment") {
            return `<g opacity="0.78"><rect x="0" y="0" width="260" height="150" fill="#7c5a3a" opacity="0.18"/><rect x="20" y="92" width="92" height="18" fill="#7c2d12" stroke="#111827" stroke-width="2"/><path d="M196 82 h36 l-8 36 h-20z" fill="#fde68a" stroke="#111827" stroke-width="2"/><path d="M214 42 c10 16 10 27 0 38 c-10 -11 -10 -22 0 -38z" fill="#f59e0b" stroke="#111827" stroke-width="2"/><path d="M55 62 q28 -16 56 0 v38 q-28 -12 -56 0z" fill="#fff7ed" stroke="#111827" stroke-width="2"/></g>`;
        }
        if (era.key === "nineteenth") {
            return `<g opacity="0.78"><rect x="0" y="112" width="260" height="38" fill="#8b5e34"/><rect x="26" y="30" width="92" height="54" fill="#1f2937" stroke="#111827" stroke-width="3"/><path d="M38 50 h64 M38 65 h42" stroke="#f8fafc" stroke-width="3"/><rect x="166" y="88" width="72" height="16" fill="#92400e" stroke="#111827" stroke-width="2"/><path d="M178 104 v30 M226 104 v30" stroke="#111827" stroke-width="4"/></g>`;
        }
        if (era.key === "early20" || era.key === "postwar") {
            return `<g opacity="0.78"><rect x="0" y="112" width="260" height="38" fill="#a16207"/><rect x="18" y="24" width="86" height="56" rx="3" fill="#334155" stroke="#111827" stroke-width="3"/><path d="M30 43 h58 M30 58 h37" stroke="#f8fafc" stroke-width="3"/><rect x="185" y="36" width="38" height="56" fill="#d6d3d1" stroke="#111827" stroke-width="2"/><path d="M192 48 h24 M192 60 h24 M192 72 h24" stroke="#111827" stroke-width="2"/></g>`;
        }
        return `<g opacity="0.76"><rect x="0" y="112" width="260" height="38" fill="#94a3b8"/><rect x="20" y="25" width="94" height="54" rx="4" fill="#e0f2fe" stroke="#111827" stroke-width="3"/><path d="M34 45 h60 M34 60 h42" stroke="#0284c7" stroke-width="3"/><rect x="182" y="46" width="42" height="30" rx="4" fill="#111827"/><rect x="188" y="52" width="30" height="16" fill="#38bdf8"/></g>`;
    }

    function buildRasterComicPrompt(theorist) {
        const era = getComicEra(theorist);
        return [
            "Use case: illustration-story",
            "Asset type: one-page educational comic page for a Danish flashcard app",
            `Primary request: Create a finished raster one-page comic about ${theorist.name} and the educational problem behind ${theorist.concept}.`,
            `Historical setting: ${era.prompt}. The clothing, classroom, props, architecture, furniture and technology must match ${era.label}, not the present day unless the theorist is contemporary.`,
            "Style/medium: richly illustrated hand-drawn graphic novel page, warm muted colors, expressive faces, realistic props, painterly shading, visible ink lines.",
            "Composition/framing: one vertical page with 6 panels arranged 2 columns x 3 rows, thick black borders, cinematic angles, narrative progression.",
            `Problem source: ${comicText(theorist.context, 260)}`,
            `Theorist insight: ${comicText(theorist.answer, 260)}`,
            `Possible solution: ${comicText(theorist.ifThen || theorist.motto || theorist.model, 220)}`,
            "Text constraints: Danish text only, short captions and speech bubbles, legible, no watermark, no logos.",
            "Avoid: anachronistic props, abstract boxes, flat icon infographic style, photorealism."
        ].join("\\n");
    }

    window.buildRasterComicPrompt = buildRasterComicPrompt;

    function comicTexture() {
        return `
            <defs>
                <filter id="comicInk" x="-10%" y="-10%" width="120%" height="120%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" result="noise"/>
                    <feColorMatrix in="noise" type="saturate" values="0"/>
                    <feComponentTransfer>
                        <feFuncA type="table" tableValues="0 0.07"/>
                    </feComponentTransfer>
                </filter>
            </defs>
            <rect width="260" height="150" fill="transparent" filter="url(#comicInk)" opacity="0.45"/>`;
    }

    function comicPerson(x, y, color, pose = "stand") {
        const arm = pose === "point"
            ? `<path d="M${x + 7} ${y - 34} L${x + 38} ${y - 48}" stroke="#111827" stroke-width="5" stroke-linecap="round"/>`
            : `<path d="M${x - 16} ${y - 32} L${x + 16} ${y - 32}" stroke="#111827" stroke-width="5" stroke-linecap="round"/>`;
        const mouth = pose === "worried"
            ? `<path d="M${x - 5} ${y - 52} q5 -5 10 0" fill="none" stroke="#111827" stroke-width="2"/>`
            : `<path d="M${x - 5} ${y - 51} q5 5 10 0" fill="none" stroke="#111827" stroke-width="2"/>`;
        return `
            <g>
                <circle cx="${x}" cy="${y - 60}" r="14" fill="#fed7aa" stroke="#111827" stroke-width="3"/>
                <path d="M${x - 5} ${y - 63} h1 M${x + 6} ${y - 63} h1" stroke="#111827" stroke-width="3" stroke-linecap="round"/>
                ${mouth}
                <path d="M${x} ${y - 45} v33" stroke="#111827" stroke-width="7" stroke-linecap="round"/>
                <path d="M${x - 18} ${y} L${x} ${y - 15} L${x + 18} ${y}" fill="none" stroke="#111827" stroke-width="6" stroke-linecap="round"/>
                <path d="M${x - 15} ${y - 39} h30 l8 29 h-46z" fill="${color}" stroke="#111827" stroke-width="3"/>
                ${arm}
            </g>`;
    }

    function comicProp(theorist) {
        const text = `${theorist.concept || ""} ${theorist.model || ""} ${theorist.discipline || ""}`.toLowerCase();
        if (/magt|kritisk|marx|foucault|bourdieu|habermas|freire/.test(text)) {
            return `<g><rect x="202" y="30" width="34" height="58" fill="#475569" stroke="#111827" stroke-width="3"/><path d="M198 88 h42" stroke="#111827" stroke-width="5"/><text x="208" y="60" font-size="18" font-weight="900" fill="#fff">!</text></g>`;
        }
        if (/didaktik|undervis|curriculum|klasse/.test(text)) {
            return `<g><rect x="196" y="36" width="48" height="36" fill="#111827"/><path d="M202 46 h35 M202 58 h24" stroke="#fff" stroke-width="3"/><path d="M196 74 h48" stroke="#111827" stroke-width="4"/></g>`;
        }
        if (/relation|etik|tillid|omsorg|anerkend/.test(text)) {
            return `<g><path d="M216 52 c-18 -18 -44 5 -10 29 c34 -24 8 -47 -10 -29" fill="#fb7185" stroke="#111827" stroke-width="3"/></g>`;
        }
        if (/kognitiv|laering|læring|udvikling|psykologi|neuro/.test(text)) {
            return `<g><path d="M202 42 c-18 0 -28 15 -23 31 c-12 8 -3 29 14 25 c9 13 34 9 38 -7 c18 -2 24 -24 8 -35 c1 -13 -12 -22 -37 -14z" fill="#c4b5fd" stroke="#111827" stroke-width="3"/><path d="M197 62 h32 M203 80 h24" stroke="#111827" stroke-width="3"/></g>`;
        }
        return `<g><rect x="202" y="48" width="32" height="40" fill="#fff" stroke="#111827" stroke-width="3"/><path d="M208 59 h20 M208 70 h15" stroke="#111827" stroke-width="3"/></g>`;
    }

    function openTheorist(name) {
        const index = window.theorists.findIndex(t => t.name === name);
        if (index < 0) return;
        currentFilter = "all";
        currentTheorists = window.theorists;
        currentIndex = index;
        updateFilterCounts();
        [btnFilterAll, btnFilterLearning, btnFilterLearned].forEach(btn => btn.classList.remove('active'));
        btnFilterAll.classList.add('active');
        switchMainView("cards");
        renderCard(currentIndex);
    }

    function renderOverview() {
        if (!overviewPanel || currentView !== "overview") return;

        const deckLabel = deckSwitcher.value === "paedagogik" ? "pædagogik" : "pædagogisk psykologi";
        overviewSubtitle.textContent = `${window.theorists.length} teoretikere i ${deckLabel}. Klik på en teoretiker for at åbne kortet.`;

        overviewContent.classList.toggle("mindmap-scroll-hidden", currentOverview === "mindmap");

        if (currentOverview === "mindmap") renderMindmap();
        if (currentOverview === "clusters") {
            clearMindmapInteraction();
            renderClusters();
        }
        if (currentOverview === "timeline") {
            clearMindmapInteraction();
            renderTimeline();
        }
        if (currentOverview === "matrix") {
            clearMindmapInteraction();
            renderMatrix();
        }
    }

    function clearMindmapInteraction() {
        overviewContent.classList.remove("is-dragging-mindmap");
        overviewContent.onpointerdown = null;
        overviewContent.onpointermove = null;
        overviewContent.onpointerup = null;
        overviewContent.onpointercancel = null;
        overviewContent.onpointerleave = null;
    }

    function applyMindmapTransform(svg) {
        const baseWidth = Number(svg.dataset.baseWidth);
        const baseHeight = Number(svg.dataset.baseHeight);
        svg.style.width = `${baseWidth}px`;
        svg.style.height = `${baseHeight}px`;
        svg.style.transform = `translate(${mindmapPanX}px, ${mindmapPanY}px) scale(${mindmapZoom})`;
    }

    function bindMindmapZoom(svg) {
        applyMindmapTransform(svg);
        svg.addEventListener("wheel", event => {
            event.preventDefault();
            const previousZoom = mindmapZoom;
            const zoomStep = event.deltaY > 0 ? 0.9 : 1.1;
            mindmapZoom = Math.min(2.8, Math.max(0.45, mindmapZoom * zoomStep));
            if (mindmapZoom === previousZoom) return;

            const rect = overviewContent.getBoundingClientRect();
            const pointerX = event.clientX - rect.left;
            const pointerY = event.clientY - rect.top;
            const mapX = (pointerX - mindmapPanX) / previousZoom;
            const mapY = (pointerY - mindmapPanY) / previousZoom;

            mindmapPanX = pointerX - mapX * mindmapZoom;
            mindmapPanY = pointerY - mapY * mindmapZoom;
            applyMindmapTransform(svg);
        }, { passive: false });
    }

    function bindMindmapDrag(svg) {
        let isDragging = false;
        let hasMoved = false;
        let startX = 0;
        let startY = 0;
        let startPanX = 0;
        let startPanY = 0;

        overviewContent.onpointerdown = event => {
            if (event.button !== 0) return;
            isDragging = true;
            hasMoved = false;
            startX = event.clientX;
            startY = event.clientY;
            startPanX = mindmapPanX;
            startPanY = mindmapPanY;
            overviewContent.classList.add("is-dragging-mindmap");
            overviewContent.setPointerCapture(event.pointerId);
        };

        overviewContent.onpointermove = event => {
            if (!isDragging) return;
            const dx = event.clientX - startX;
            const dy = event.clientY - startY;
            if (Math.abs(dx) + Math.abs(dy) > 4) hasMoved = true;
            mindmapPanX = startPanX + dx;
            mindmapPanY = startPanY + dy;
            applyMindmapTransform(svg);
        };

        const endDrag = event => {
            if (!isDragging) return;
            isDragging = false;
            overviewContent.classList.remove("is-dragging-mindmap");
            if (overviewContent.hasPointerCapture(event.pointerId)) {
                overviewContent.releasePointerCapture(event.pointerId);
            }
            if (hasMoved) {
                mindmapClickSuppressed = true;
                window.setTimeout(() => {
                    mindmapClickSuppressed = false;
                }, 0);
            }
        };

        overviewContent.onpointerup = endDrag;
        overviewContent.onpointercancel = endDrag;
        overviewContent.onpointerleave = endDrag;
    }

    function renderMindmap() {
        const items = window.theorists;
        const groups = Object.entries(groupByDiscipline(items)).sort((a, b) => b[1].length - a[1].length);
        const width = 1120;
        const height = Math.max(650, groups.length * 78);
        const cx = width / 2;
        const cy = height / 2;
        const radius = Math.min(390, Math.max(260, groups.length * 24));
        const palette = ["#38bdf8", "#10b981", "#f59e0b", "#f43f5e", "#a78bfa", "#22c55e", "#fb7185", "#06b6d4"];

        let links = "";
        let nodes = `
            <g class="mindmap-node">
                <circle cx="${cx}" cy="${cy}" r="76"></circle>
                <text class="mindmap-label" x="${cx}" y="${cy - 4}" text-anchor="middle">Pensum</text>
                <text class="mindmap-small" x="${cx}" y="${cy + 16}" text-anchor="middle">${items.length} teoretikere</text>
            </g>`;

        groups.forEach(([discipline, theorists], groupIndex) => {
            const angle = (-Math.PI / 2) + (groupIndex * 2 * Math.PI / groups.length);
            const gx = cx + Math.cos(angle) * radius;
            const gy = cy + Math.sin(angle) * radius;
            const color = palette[groupIndex % palette.length];
            links += `<line class="mindmap-link" x1="${cx}" y1="${cy}" x2="${gx}" y2="${gy}"></line>`;
            nodes += `
                <g class="mindmap-node">
                    <rect x="${gx - 84}" y="${gy - 26}" width="168" height="52" rx="12" style="stroke:${color}"></rect>
                    <text class="mindmap-label" x="${gx}" y="${gy - 4}" text-anchor="middle">${escapeSvg(shorten(discipline, 25))}</text>
                    <text class="mindmap-small" x="${gx}" y="${gy + 15}" text-anchor="middle">${theorists.length} kort</text>
                </g>`;

            theorists.slice(0, 8).forEach((theorist, itemIndex) => {
                const spread = theorists.length === 1 ? 0 : (itemIndex - (Math.min(theorists.length, 8) - 1) / 2) * 0.17;
                const itemAngle = angle + spread;
                const tx = gx + Math.cos(itemAngle) * 145;
                const ty = gy + Math.sin(itemAngle) * 88;
                links += `<line class="mindmap-link" x1="${gx}" y1="${gy}" x2="${tx}" y2="${ty}"></line>`;
                nodes += `
                    <g class="mindmap-node" data-name="${escapeHtml(theorist.name)}">
                        <rect x="${tx - 70}" y="${ty - 21}" width="140" height="42" rx="9"></rect>
                        <text class="mindmap-label" x="${tx}" y="${ty - 2}" text-anchor="middle">${escapeSvg(shorten(theorist.name, 19))}</text>
                        <text class="mindmap-small" x="${tx}" y="${ty + 13}" text-anchor="middle">${escapeSvg(shorten(theorist.concept, 20))}</text>
                    </g>`;
            });
        });

        overviewContent.innerHTML = `<svg class="mindmap-canvas" data-base-width="${width}" data-base-height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Mindmap over teoretikere">${links}${nodes}</svg>`;
        const svg = overviewContent.querySelector(".mindmap-canvas");
        bindMindmapZoom(svg);
        bindMindmapDrag(svg);
        overviewContent.querySelectorAll("[data-name]").forEach(node => {
            node.addEventListener("click", () => {
                if (mindmapClickSuppressed) return;
                openTheorist(node.dataset.name);
            });
        });
    }

    function renderClusters() {
        const groups = Object.entries(groupByDiscipline(window.theorists)).sort((a, b) => b[1].length - a[1].length);
        const grid = document.createElement("div");
        grid.className = "cluster-grid";
        groups.forEach(([discipline, theorists]) => {
            const section = document.createElement("section");
            section.className = "cluster-group";
            section.innerHTML = `<div class="cluster-heading"><h3>${escapeHtml(discipline)}</h3><span class="cluster-count">${theorists.length} kort</span></div>`;
            theorists.forEach(theorist => section.appendChild(makeChip(theorist)));
            grid.appendChild(section);
        });
        overviewContent.replaceChildren(grid);
    }

    function renderTimeline() {
        const items = window.theorists.map(t => ({ ...t, startYear: parseStartYear(t.years) }));
        const groups = Object.entries(groupByDiscipline(items)).sort((a, b) => a[0].localeCompare(b[0], "da"));
        const minYear = Math.min(...items.map(t => t.startYear), -400);
        const maxYear = Math.max(...items.map(t => t.startYear), 2025);
        const start = Math.floor(minYear / 100) * 100;
        const end = Math.ceil(maxYear / 100) * 100;
        const span = end - start || 1;
        const ticks = [];
        for (let year = start; year <= end; year += 500) ticks.push(year);
        if (!ticks.includes(end)) ticks.push(end);

        const timeline = document.createElement("div");
        timeline.className = "timeline";
        const axis = document.createElement("div");
        axis.className = "timeline-axis";
        ticks.forEach(year => {
            const tick = document.createElement("span");
            tick.className = "timeline-tick";
            tick.style.left = `${((year - start) / span) * 100}%`;
            tick.textContent = year < 0 ? `${Math.abs(year)} f.Kr.` : year;
            axis.appendChild(tick);
        });
        timeline.appendChild(axis);

        groups.forEach(([discipline, theorists]) => {
            const lane = document.createElement("div");
            lane.className = "timeline-lane";
            lane.innerHTML = `<div class="timeline-lane-label">${escapeHtml(discipline)}</div><div class="timeline-track"></div>`;
            const track = lane.querySelector(".timeline-track");
            theorists.sort((a, b) => a.startYear - b.startYear).forEach((theorist, index) => {
                const item = document.createElement("button");
                item.className = "timeline-item";
                item.type = "button";
                item.style.setProperty("--x-pos", `${((theorist.startYear - start) / span) * 100}%`);
                item.style.setProperty("--row-offset", `${(index % 3) * 22}px`);
                item.textContent = theorist.name;
                item.title = `${theorist.name}: ${theorist.concept}`;
                item.addEventListener("click", () => openTheorist(theorist.name));
                track.appendChild(item);
            });
            timeline.appendChild(lane);
        });

        overviewContent.replaceChildren(timeline);
    }

    function renderMatrix() {
        const periods = ["Antikken", "Tidlig moderne", "Oplysning og 1800-tal", "Tidligt 1900-tal", "Samtid og efterkrigstid"];
        const matrix = document.createElement("div");
        matrix.className = "matrix-grid";
        periods.forEach(period => {
            const periodBox = document.createElement("section");
            periodBox.className = "matrix-period";
            periodBox.innerHTML = `<div class="matrix-period-title">${period}</div><div class="matrix-period-body"></div>`;
            const body = periodBox.querySelector(".matrix-period-body");
            window.theorists
                .filter(t => getPeriod(parseStartYear(t.years)) === period)
                .sort((a, b) => parseStartYear(a.years) - parseStartYear(b.years))
                .forEach(theorist => body.appendChild(makeChip(theorist)));
            matrix.appendChild(periodBox);
        });
        overviewContent.replaceChildren(matrix);
    }

    function shorten(text, maxLength) {
        const value = String(text);
        return value.length > maxLength ? `${value.slice(0, maxLength - 1)}…` : value;
    }

    function escapeSvg(value) {
        return escapeHtml(value).replace(/…/g, "...");
    }

    // --- Render Logic ---
    function renderEmptyState() {
        cardName.textContent = "Ingen kort i denne kategori";
        cardConcept.textContent = "Skift filter for at fortsætte";
        cardYears.textContent = "";
        cardDiscipline.style.display = 'none';
        cardModelContainer.style.display = 'none';
        cardMottoContainer.style.display = 'none';
        cardPortrait.src = "";
        imageLoader.style.display = "none";

        progressText.textContent = `0 af 0`;
        progressFill.style.width = `0%`;
        prevBtn.disabled = true;
        nextBtn.disabled = true;

        cardContext.textContent = "";
        cardQuestion.textContent = "";
        cardAnswer.textContent = "";
        cardTacit.textContent = "";
        cardIfThen.textContent = "";
        cardRoleplay.innerHTML = "";
        markLearnedBtn.style.display = "none";
        if (comicLinkBtn) comicLinkBtn.style.display = "none";
        if (comicBackLinkBtn) comicBackLinkBtn.style.display = "none";
    }

    async function renderCard(index) {
        if (currentTheorists.length === 0) return;

        const theorist = currentTheorists[index];
        markLearnedBtn.style.display = "flex"; // Ensure visible if coming from empty state
        if (comicLinkBtn) comicLinkBtn.style.display = "inline-flex";
        if (comicBackLinkBtn) comicBackLinkBtn.style.display = "inline-flex";

        // Front
        cardName.textContent = theorist.name;
        cardYears.textContent = theorist.years;
        cardConcept.textContent = theorist.concept;

        if (theorist.discipline) {
            cardDiscipline.textContent = theorist.discipline;
            cardDiscipline.style.display = 'inline-block';
        } else {
            cardDiscipline.style.display = 'none';
        }

        if (theorist.model) {
            cardModel.textContent = theorist.model;
            cardModelContainer.style.display = 'flex';
        } else {
            cardModelContainer.style.display = 'none';
        }

        if (theorist.motto) {
            cardMotto.textContent = theorist.motto;
            cardMottoContainer.style.display = 'block';
        } else {
            cardMottoContainer.style.display = 'none';
        }

        // Back
        cardContext.textContent = theorist.context;
        cardQuestion.textContent = theorist.question;
        cardAnswer.textContent = theorist.answer;
        cardTacit.textContent = theorist.tacit;
        cardIfThen.textContent = theorist.ifThen || 'If/Then regel ikke defineret.';
        cardRoleplay.innerHTML = theorist.roleplay || 'Rollespil ikke defineret.';

        // Check Learned Status
        if (learnedCards.includes(theorist.name)) {
            markLearnedBtn.classList.add('is-learned');
            markLearnedBtn.querySelector('span').textContent = 'Lært ✓';
        } else {
            markLearnedBtn.classList.remove('is-learned');
            markLearnedBtn.querySelector('span').textContent = 'Marker som lært';
        }

        // Load image
        cardPortrait.style.opacity = 0;
        imageLoader.style.display = "block";

        if (!theorist._imageUrl) {
            const url = await window.fetchWikiImage(theorist.portraitKey || theorist.name);
            theorist._imageUrl = url;
        }

        cardPortrait.onerror = () => {
            cardPortrait.onerror = null;
            cardPortrait.src = window.avatarFallback ? window.avatarFallback(theorist.name) : "";
            cardPortrait.style.opacity = 1;
            imageLoader.style.display = "none";
        };

        cardPortrait.onload = () => {
            cardPortrait.style.opacity = 1;
            imageLoader.style.display = "none";
        };
        cardPortrait.src = theorist._imageUrl;

        // Update Progress
        const percent = ((index + 1) / currentTheorists.length) * 100;
        progressFill.style.width = `${percent}%`;
        progressText.textContent = `${index + 1} af ${currentTheorists.length}`;

        prevBtn.disabled = index === 0;
        nextBtn.disabled = index === currentTheorists.length - 1;

        // Reset scroll on back
        const scrollContainer = document.querySelector('.back-content-scroll');
        if (scrollContainer) scrollContainer.scrollTop = 0;
    }

    // --- Navigation ---
    function nextCard() {
        if (currentIndex < currentTheorists.length - 1) {
            if (card.classList.contains("is-flipped")) {
                card.classList.remove("is-flipped");
                setTimeout(() => {
                    currentIndex++;
                    renderCard(currentIndex);
                }, 300);
            } else {
                currentIndex++;
                renderCard(currentIndex);
            }
        }
    }

    function prevCard() {
        if (currentIndex > 0) {
            if (card.classList.contains("is-flipped")) {
                card.classList.remove("is-flipped");
                setTimeout(() => {
                    currentIndex--;
                    renderCard(currentIndex);
                }, 300);
            } else {
                currentIndex--;
                renderCard(currentIndex);
            }
        }
    }

    // --- Events ---
    // Mark as Learned Toggle
    markLearnedBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (currentTheorists.length === 0) return;

        const theoristName = currentTheorists[currentIndex].name;

        if (learnedCards.includes(theoristName)) {
            // Remove
            learnedCards = learnedCards.filter(name => name !== theoristName);
            markLearnedBtn.classList.remove('is-learned');
            markLearnedBtn.querySelector('span').textContent = 'Marker som lært';
        } else {
            // Add
            learnedCards.push(theoristName);
            markLearnedBtn.classList.add('is-learned');
            markLearnedBtn.querySelector('span').textContent = 'Lært ✓';
        }

        localStorage.setItem('flashdeck_learned', JSON.stringify(learnedCards));
        updateFilterCounts();

        // Note: We deliberately do not trigger applyFilter() here so reading isn't interrupted.
        // The card disappears from the subset only when the user reswitches tabs.
    });

    // Filter Buttons
    btnFilterAll.addEventListener("click", () => {
        if (currentFilter !== 'all') {
            currentFilter = 'all';
            card.classList.remove("is-flipped");
            setTimeout(applyFilter, 150);
        }
    });

    btnFilterLearning.addEventListener("click", () => {
        if (currentFilter !== 'learning') {
            currentFilter = 'learning';
            card.classList.remove("is-flipped");
            setTimeout(applyFilter, 150);
        }
    });

    btnFilterLearned.addEventListener("click", () => {
        if (currentFilter !== 'learned') {
            currentFilter = 'learned';
            card.classList.remove("is-flipped");
            setTimeout(applyFilter, 150);
        }
    });

    cardsViewBtn.addEventListener("click", () => switchMainView("cards"));
    overviewViewBtn.addEventListener("click", () => switchMainView("overview"));

    comicLinkBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        openComic(getCurrentTheorist());
    });

    comicBackLinkBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        openComic(getCurrentTheorist());
    });

    comicModal?.querySelectorAll("[data-comic-close]").forEach(closeControl => {
        closeControl.addEventListener("click", closeComic);
    });

    comicPrintBtn?.addEventListener("click", () => {
        window.print();
    });

    comicSvgModeBtn?.addEventListener("click", () => {
        activeComicMode = "svg";
        renderActiveComic();
    });

    comicRasterModeBtn?.addEventListener("click", () => {
        activeComicMode = "raster";
        renderActiveComic();
    });

    overviewTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            currentOverview = tab.dataset.overview;
            overviewTabs.forEach(item => item.classList.remove("active"));
            tab.classList.add("active");
            renderOverview();
        });
    });

    // Deck Switcher
    deckSwitcher.addEventListener("change", (e) => {
        const selectedDeck = e.target.value;
        if (selectedDeck === 'paedagogik') {
            window.theorists = window.theorists_paedagogik;
            deckSubtitle.textContent = window.theorists_paedagogik.length + " Teoretikere, deres spørgsmål og stiltiende antagelser.";
        } else {
            window.theorists = window.theorists_psykologi;
            deckSubtitle.textContent = window.theorists_psykologi.length + " Teoretikere, deres spørgsmål og stiltiende antagelser.";
        }

        currentFilter = 'all';
        card.classList.remove("is-flipped");
        setTimeout(applyFilter, 150);
        setTimeout(renderOverview, 160);
    });

    card.addEventListener("click", (e) => {
        if (e.target.closest('.comic-link-btn') || e.target.closest('.comic-back-link')) return;
        if (e.target === flipBackBtn || e.target === markLearnedBtn || e.target.closest('.mark-learned-btn') || e.target.closest('.back-content-scroll')) {
            // Do not flip if interacting with back buttons or scrolling content
            const isFront = e.target.closest('.card__face--front');
            if (isFront) {
                card.classList.add("is-flipped");
            }
        } else {
            if (e.target.closest('.card__face--front')) card.classList.add("is-flipped");
        }
    });

    flipBackBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        card.classList.remove("is-flipped");
    });

    nextBtn.addEventListener("click", nextCard);
    prevBtn.addEventListener("click", prevCard);

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && comicModal?.classList.contains("is-open")) {
            closeComic();
            return;
        }
        if (comicModal?.classList.contains("is-open")) return;
        if (currentView === "overview") return;
        if (e.key === "ArrowRight") nextCard();
        if (e.key === "ArrowLeft") prevCard();
        if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            card.classList.toggle("is-flipped");
        }
    });

    // Theme Toggle
    themeToggle.addEventListener("click", () => {
        document.body.classList.toggle("light-theme");
        document.body.classList.toggle("dark-theme");
        if (document.body.classList.contains("light-theme")) {
            moonIcon.style.display = "none";
            sunIcon.style.display = "block";
        } else {
            moonIcon.style.display = "block";
            sunIcon.style.display = "none";
        }
    });

    // Initial boot
    applyFilter();

    // Preload next image quietly
    async function preloadNext() {
        if (currentIndex + 1 < currentTheorists.length) {
            const t = currentTheorists[currentIndex + 1];
            if (!t._imageUrl) {
                t._imageUrl = await window.fetchWikiImage(t.portraitKey || t.name);
            }
        }
    }
    setInterval(preloadNext, 4000);
});
