/* ==========================================================================
   INSIGHT — MODERN INTERACTIVE PREVIEW CONTROLLER
   ========================================================================== */

(function () {
    'use strict';

    var PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    function toPersian(num) {
        return String(num).replace(/\d/g, function (d) {
            return PERSIAN_DIGITS[Number(d)];
        });
    }

    var SAMPLE_QUESTIONS = [
        { key: 'q23', text: 'برای شما، رسیدن به حقیقت خیلی مهم‌تر از برنده شدن در یک بحث است.' },
        { key: 'q20', text: 'جذب مفاهیم انتزاعی می‌شوید و اغلب ذهنتان درگیر کشف معانی پنهان است.' },
        { key: 'q40', text: 'برای حل مشکلات، ترجیح می‌دهید از دیگران فاصله بگیرید و به تنهایی فکر کنید.' },
        { key: 'q56', text: 'اگر اطلاعات جدید با منطق‌تان ناسازگار باشد، چارچوب‌های ذهنی‌تان را اصلاح می‌کنید.' },
        { key: 'q65', text: 'در میان انبوهی از جزئیات، تصویر کلی را می‌بینید.' }
    ];

    var FUNCTIONS_DATA = [
        { key: 'ni', code: 'Ni', fa: 'الگویابی', score: 38.4, rank: 1, desc: 'مسیر اصلی ذهن تو؛ اطلاعات پراکنده را به یک تصویر یکپارچه تبدیل می‌کند و پیش از حرکت، پیامدهای بعدی را می‌سنجد.' },
        { key: 'ne', code: 'Ne', fa: 'امکان‌سنجی', score: 29.1, rank: 4, desc: 'راه‌های جایگزین و احتمالات تازه را باز نگه می‌دارد، اما فقط تا جایی که انسجام تصویر اصلی را به هم نریزد.' },
        { key: 'fi', code: 'Fi', fa: 'ارزش درونی', score: 24.5, rank: 5, desc: 'فیلتر بی‌صدا برای اینکه تصمیمی که می‌گیری با معیار شخصی‌ات سازگار بماند یا نه.' },
        { key: 'fe', code: 'Fe', fa: 'هم‌نوایی', score: 19.2, rank: 7, desc: 'فضای احساسی جمع را متوجه می‌شوی، اما در لحظهٔ تضاد، وضوح و درستی ساختار را بر رضایت فوری ترجیح می‌دهی.' },
        { key: 'ti', code: 'Ti', fa: 'منطق درونی', score: 36.0, rank: 2, desc: 'اجازه نمی‌دهد با جواب‌های سطحی قانع شوی؛ تا چراییِ درونی یک موضوع روشن نشود، پرونده‌اش در ذهنت بسته نمی‌شود.' },
        { key: 'te', code: 'Te', fa: 'ساختار اجرا', score: 34.2, rank: 3, desc: 'ایدهٔ ذهنی را به ترتیب اجرا، معیار ملموس و قدم عملی تبدیل می‌کند تا طرح فقط روی کاغذ نماند.' },
        { key: 'si', code: 'Si', fa: 'تجربه زیسته', score: 21.8, rank: 6, desc: 'به تجربهٔ قبلی رجوع می‌کنی، اما تکرار روش قدیمی برایت تنها وقتی معتبر است که منطقش هنوز کار کند.' },
        { key: 'se', code: 'Se', fa: 'حضور حسی', score: 17.6, rank: 8, desc: 'در شرایط آرام محیط را خوب حس می‌کنی، ولی زیر شلوغی لحظه‌ای و فشارِ بیرونی سریع‌تر انرژی‌ات افت می‌کند.' }
    ];

    var INNER_CHAPTERS = [
        {
            num: '۰۱',
            title: 'آن‌سوی چیزی که می‌بینی',
            lead: 'در نگاه اول به نظر می‌رسد تو فقط آدم دقیقی هستی که قبل از تصمیم فکر می‌کند؛ اما زاویهٔ پنهان این است که ذهن تو مسئلهٔ حل‌نشده را به شکل یک فشار باز نگه می‌دارد.',
            body: [
                'وقتی چیزی در پس‌زمینه ذهن ناتمام می‌ماند، حتی وسط کارهای عادی بخش کوچکی از توجهت درگیر بستنِ منطقی آن موضوع است و تا تکلیفش روشن نشود، آرام نمی‌شود.'
            ],
            quote: '«آنچه دیگران آرامشِ تو می‌بینند، گاهی تنها سکوتِ پیش از چیدن آخرین قطعهٔ پازل است.»'
        },
        {
            num: '۰۲',
            title: 'وقتی چیزی که کمکت می‌کند، جلویت را می‌گیرد',
            lead: 'دقت در یافتن ایراد پیش از اجرا، در پروژه‌های پیچیده یک مزیت جدی است؛ اما در کارهای کوتاه و کم‌ریسک می‌تواند زمان تصمیم ساده را بی‌جهت طولانی کند.',
            body: [
                'در چنین لحظه‌ای، همان معیار سخت‌گیرانه‌ای که جلوی اشتباه بزرگ را می‌گیرد، مانع برداشتن قدم کوچک می‌شود.'
            ]
        },
        {
            num: '۰۳',
            title: 'چیزهایی برای دیدن و خواندن',
            image: '../fantastic.webp',
            caption: 'روایت‌هایی دربارهٔ تنش میان کامل دیدنِ تصویر و اقدام در لحظه',
            lead: 'در کتاب‌ها یا فیلم‌هایی که شخصیت اصلی میان پیش‌بینی تمام پیامدها و تصمیم در لحظه گیر می‌افتد، معمولاً یک نکته برایت آشناست.',
            body: [
                'مسئله نداشتنِ راه‌حل نیست؛ مسئله پذیرشِ ناتمام بودنِ اطلاعات در لحظهٔ حرکت است.'
            ]
        },
        {
            num: '۰۴',
            title: 'یک بار این را امتحان کن',
            lead: 'تغییر در الگوهای ذهنی با نصیحت اتفاق نمی‌افتد؛ با یک مشاهدهٔ کوچک و کم‌هزینه شروع می‌شود.',
            experiment: 'امروز در یک تصمیم کم‌ریسک محدودیت ۹۰ ثانیه‌ای بگذار و بدون بازبینی دوم انجامش بده؛ فقط ببین چه اتفاقی می‌افتد.',
            body: [
                'این آزمایش قرار نیست سرعت تو را زیاد کند؛ فقط نشان می‌دهد در تصمیم‌های کوچک، هزینهٔ «تقریباً کافی بودن» چقدر کمتر از توقف کامل است.'
            ]
        }
    ];

    var COMPARISON_LENSES = {
        synergy: {
            title: 'وقتی این دو ذهن هم‌مسیر می‌شوند',
            lead: 'سارا معمولاً جهت کلی و چارچوب را زودتر می‌بیند و امیر با دیدن مسیرهای تازه، اجازه نمی‌دهد تصویر بسته و خشک بماند.',
            body: 'در پروژه‌های مشترک، یکی مانع پراکندگی می‌شود و دیگری مانع قفل‌شدن روی اولین ایده.'
        },
        rhythm: {
            title: 'تفاوت سرعت در لحظه تصمیم',
            lead: 'سارا وقتی چند نشانه کنار هم نشست، دنبال بستن تصمیم است تا ذهنش آزاد شود؛ امیر درست همان موقع تازه کنجکاو می‌شود که «اگر جور دیگری امتحان کنیم چه؟».',
            body: 'این اختلاف به معنی مخالفت نیست؛ فقط یکی با قطعیت آرام می‌شود و دیگری با باز نگه داشتن گزینه.'
        },
        friction: {
            title: 'جایی که سکوت، دو معنا پیدا می‌کند',
            lead: 'وقتی بحثی مبهم می‌ماند، سکوت سارا برای مرتب‌کردن منطق درونی است، اما امیر ممکن است آن را نشانهٔ سرد شدن یا بستن درهای گفت‌وگو برداشت کند.',
            body: 'یک جملهٔ کوتاه مثل «دارم مرورش می‌کنم، الان برمی‌گردم» کل این سوءتفاهم را خنثی می‌کند.'
        }
    };

    var state = {
        activeView: 'intro',
        quizIndex: 0,
        answers: {},
        resultTab: 'story',
        resultSlide: 0,
        selectedFuncIndex: 0,
        showCodes: false,
        innerIndex: 0,
        experimentDone: false,
        comparisonLens: 'synergy',
        isMuted: false
    };

    var views = {
        intro: document.getElementById('view-intro'),
        quiz: document.getElementById('view-quiz'),
        result: document.getElementById('view-result'),
        inner: document.getElementById('view-inner'),
        comparison: document.getElementById('view-comparison')
    };
    var dockTabs = document.querySelectorAll('.dock-tab');

    function switchView(target) {
        if (!views[target]) return;
        state.activeView = target;

        Object.keys(views).forEach(function (key) {
            var el = views[key];
            var active = key === target;
            el.hidden = !active;
            el.classList.toggle('is-active', active);
        });

        dockTabs.forEach(function (tab) {
            tab.classList.toggle('is-active', tab.getAttribute('data-target') === target);
        });

        if (target === 'result') {
            renderResultView();
        } else if (target === 'inner') {
            renderInnerChapter();
        } else if (target === 'comparison') {
            renderComparisonLens();
        }
    }

    /* ---------------- Reusable RTL Touch Swipe Helper ---------------- */
    function attachRtlSwipe(el, onNext, onPrev) {
        if (!el) return;
        var sx = 0;
        var sy = 0;
        el.addEventListener('touchstart', function (e) {
            if (e.touches.length === 1) {
                sx = e.touches[0].clientX;
                sy = e.touches[0].clientY;
            }
        }, { passive: true });
        el.addEventListener('touchend', function (e) {
            if (!e.changedTouches.length) return;
            var dx = e.changedTouches[0].clientX - sx;
            var dy = e.changedTouches[0].clientY - sy;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                if (dx < 0) onNext();
                else onPrev();
            }
        }, { passive: true });
    }

    /* ---------------- Quiz Flow ---------------- */
    var quizCounter = document.getElementById('quiz-counter');
    var quizProgressBar = document.getElementById('quiz-progressbar');
    var quizProgressFill = document.getElementById('quiz-progress-fill');
    var quizQuestionBox = document.getElementById('quiz-question-box');
    var quizText = document.getElementById('quiz-question-text');
    var quizStepNote = document.getElementById('quiz-step-note');
    var likertBlock = document.getElementById('likert-block');
    var likertRailActive = document.getElementById('likert-rail-active');
    var quizCompleteBox = document.getElementById('quiz-complete-box');
    var btnQuizPrev = document.getElementById('btn-quiz-prev');
    var likertButtons = document.querySelectorAll('.likert-option');

    function renderQuiz() {
        var isComplete = state.quizIndex >= SAMPLE_QUESTIONS.length;
        quizQuestionBox.hidden = isComplete;
        likertBlock.hidden = isComplete;
        quizCompleteBox.hidden = !isComplete;

        if (isComplete) {
            quizCounter.textContent = '۹۶ از ۹۶';
            quizProgressFill.style.width = '100%';
            quizStepNote.textContent = 'پایان نمونه';
            btnQuizPrev.disabled = false;
            return;
        }

        var q = SAMPLE_QUESTIONS[state.quizIndex];
        var step = state.quizIndex + 1;
        quizCounter.textContent = toPersian(step) + ' از ' + toPersian(96);
        quizProgressBar.setAttribute('aria-valuenow', String(step));
        quizProgressFill.style.width = Math.max(8, (step / SAMPLE_QUESTIONS.length) * 100) + '%';
        quizText.textContent = q.text;
        quizStepNote.textContent = toPersian(step) + ' / ' + toPersian(SAMPLE_QUESTIONS.length) + ' (نمونه)';

        var selected = state.answers[q.key];
        likertRailActive.style.width = selected ? ((selected - 1) * 25) + '%' : '0%';
        likertButtons.forEach(function (btn) {
            btn.setAttribute('aria-checked', selected === Number(btn.getAttribute('data-score')) ? 'true' : 'false');
        });
        btnQuizPrev.disabled = state.quizIndex === 0;
    }

    var quizTimer = null;
    likertButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            if (state.quizIndex >= SAMPLE_QUESTIONS.length) return;
            var score = Number(btn.getAttribute('data-score'));
            var q = SAMPLE_QUESTIONS[state.quizIndex];
            state.answers[q.key] = score;
            likertRailActive.style.width = ((score - 1) * 25) + '%';
            likertButtons.forEach(function (b) {
                b.setAttribute('aria-checked', Number(b.getAttribute('data-score')) === score ? 'true' : 'false');
            });

            clearTimeout(quizTimer);
            quizQuestionBox.classList.add('is-switching');
            quizTimer = setTimeout(function () {
                state.quizIndex += 1;
                quizQuestionBox.classList.remove('is-switching');
                renderQuiz();
            }, 210);
        });
    });

    btnQuizPrev.addEventListener('click', function () {
        if (state.quizIndex > 0) {
            state.quizIndex -= 1;
            renderQuiz();
        }
    });

    document.getElementById('btn-restart-quiz').addEventListener('click', function () {
        state.quizIndex = 0;
        state.answers = {};
        renderQuiz();
    });

    var btnAudioToggle = document.getElementById('btn-audio-toggle');
    var audioOn = document.getElementById('audio-icon-on');
    var audioOff = document.getElementById('audio-icon-off');
    btnAudioToggle.addEventListener('click', function () {
        state.isMuted = !state.isMuted;
        btnAudioToggle.setAttribute('aria-pressed', String(state.isMuted));
        audioOn.hidden = state.isMuted;
        audioOff.hidden = !state.isMuted;
    });

    /* ---------------- Result View ---------------- */
    var modeTabs = document.querySelectorAll('[data-result-tab]');
    var storyPane = document.getElementById('result-story-pane');
    var mapPane = document.getElementById('result-map-pane');
    var resultPager = document.getElementById('result-pager');
    var resultSlides = document.querySelectorAll('#result-story-pane .prose-page');
    var resultHorizon = document.getElementById('result-horizon');
    var resultHorizonImg = document.getElementById('result-horizon-img');
    var btnResultPrev = document.getElementById('btn-result-prev');
    var btnResultNext = document.getElementById('btn-result-next');
    var resultPageIndicator = document.getElementById('result-page-indicator');
    var resultNextLabel = document.getElementById('result-next-label');
    var TOTAL_STORY = 3;

    function renderResultView() {
        var isMap = state.resultTab === 'map';
        storyPane.hidden = isMap;
        mapPane.hidden = !isMap;
        resultPager.hidden = isMap;
        resultHorizon.classList.toggle('is-dimmed', isMap);

        modeTabs.forEach(function (tab) {
            var active = tab.getAttribute('data-result-tab') === state.resultTab;
            tab.classList.toggle('is-active', active);
            tab.setAttribute('aria-selected', String(active));
        });

        if (isMap) {
            updateReadout();
            requestAnimationFrame(drawInteractiveRadar);
        } else {
            storyPane.scrollTop = 0;
            resultHorizonImg.style.objectPosition = 'center ' + (44 + state.resultSlide * 6) + '%';
            resultSlides.forEach(function (slide, idx) {
                slide.hidden = idx !== state.resultSlide;
            });
            var cur = state.resultSlide + 1;
            resultPageIndicator.textContent = toPersian(cur) + ' از ' + toPersian(TOTAL_STORY);
            btnResultPrev.disabled = state.resultSlide === 0;
            resultNextLabel.textContent = cur === TOTAL_STORY ? 'نقشه ذهن' : 'بعدی';
        }
    }

    function nextResultSlide() {
        if (state.resultSlide < TOTAL_STORY - 1) {
            state.resultSlide += 1;
            renderResultView();
        } else {
            state.resultTab = 'map';
            renderResultView();
        }
    }

    function prevResultSlide() {
        if (state.resultSlide > 0) {
            state.resultSlide -= 1;
            renderResultView();
        }
    }

    modeTabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            state.resultTab = tab.getAttribute('data-result-tab');
            renderResultView();
        });
    });

    btnResultPrev.addEventListener('click', prevResultSlide);
    btnResultNext.addEventListener('click', nextResultSlide);
    attachRtlSwipe(storyPane, nextResultSlide, prevResultSlide);

    document.getElementById('btn-jump-to-map').addEventListener('click', function () {
        state.resultTab = 'map';
        renderResultView();
    });

    /* Interactive Radar */
    var radarCanvas = document.getElementById('preview-radar-canvas');
    var nodeHitPoints = [];
    var inspectorName = document.getElementById('inspector-name');
    var inspectorScore = document.getElementById('inspector-score');
    var inspectorMeterFill = document.getElementById('inspector-meter-fill');
    var inspectorDesc = document.getElementById('inspector-desc');
    var btnToggleCodes = document.getElementById('btn-toggle-codes');

    function updateReadout() {
        var fn = FUNCTIONS_DATA[state.selectedFuncIndex];
        inspectorName.textContent = state.showCodes ? fn.fa + ' (' + fn.code + ')' : fn.fa;
        inspectorScore.textContent = 'رتبه ' + toPersian(fn.rank) + ' از ۸ · ' + toPersian(fn.score);
        inspectorMeterFill.style.width = Math.round((fn.score / 45) * 100) + '%';
        inspectorDesc.textContent = fn.desc;
    }

    btnToggleCodes.addEventListener('click', function () {
        state.showCodes = !state.showCodes;
        btnToggleCodes.textContent = state.showCodes ? 'مخفی‌کردن کدها' : 'نمایش کدها';
        updateReadout();
        drawInteractiveRadar();
    });

    radarCanvas.addEventListener('click', function (e) {
        var r = radarCanvas.getBoundingClientRect();
        var mx = e.clientX - r.left;
        var my = e.clientY - r.top;
        var bestIdx = -1;
        var bestDist = 48;
        nodeHitPoints.forEach(function (pt, idx) {
            var minD = Math.min(Math.hypot(mx - pt.labelX, my - pt.labelY), Math.hypot(mx - pt.x, my - pt.y));
            if (minD < bestDist) {
                bestDist = minD;
                bestIdx = idx;
            }
        });
        if (bestIdx !== -1) {
            state.selectedFuncIndex = bestIdx;
            updateReadout();
            drawInteractiveRadar();
        }
    });

    function drawInteractiveRadar() {
        if (!radarCanvas || !radarCanvas.parentElement) return;
        var rect = radarCanvas.parentElement.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        radarCanvas.width = Math.round(rect.width * dpr);
        radarCanvas.height = Math.round(rect.height * dpr);
        var ctx = radarCanvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        var w = rect.width;
        var h = rect.height;
        var cx = w / 2;
        var cy = h / 2;
        var maxR = Math.min(w, h) / 2 - 42;
        ctx.clearRect(0, 0, w, h);

        nodeHitPoints = FUNCTIONS_DATA.map(function (fn, idx) {
            var angle = (idx * Math.PI * 2) / FUNCTIONS_DATA.length - Math.PI / 2;
            var radius = maxR * Math.min(1, fn.score / 46);
            return {
                x: cx + radius * Math.cos(angle),
                y: cy + radius * Math.sin(angle),
                outerX: cx + maxR * Math.cos(angle),
                outerY: cy + maxR * Math.sin(angle),
                labelX: cx + (maxR + 26) * Math.cos(angle),
                labelY: cy + (maxR + 22) * Math.sin(angle),
                fn: fn
            };
        });

        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(239, 236, 227, 0.06)';
        for (var r = 1; r <= 3; r++) {
            ctx.beginPath();
            ctx.arc(cx, cy, (maxR * r) / 3, 0, Math.PI * 2);
            ctx.stroke();
        }

        nodeHitPoints.forEach(function (pt, idx) {
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(pt.outerX, pt.outerY);
            ctx.strokeStyle = idx === state.selectedFuncIndex ? 'rgba(216, 175, 123, 0.48)' : 'rgba(239, 236, 227, 0.06)';
            ctx.lineWidth = 1;
            ctx.stroke();
        });

        var mids = nodeHitPoints.map(function (p, i) {
            var next = nodeHitPoints[(i + 1) % nodeHitPoints.length];
            return { x: (p.x + next.x) / 2, y: (p.y + next.y) / 2 };
        });

        ctx.beginPath();
        ctx.moveTo(mids[0].x, mids[0].y);
        for (var i = 0; i < nodeHitPoints.length; i++) {
            var nextIdx = (i + 1) % nodeHitPoints.length;
            ctx.quadraticCurveTo(nodeHitPoints[nextIdx].x, nodeHitPoints[nextIdx].y, mids[nextIdx].x, mids[nextIdx].y);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(141, 168, 139, 0.14)';
        ctx.fill();
        ctx.lineWidth = 1.75;
        ctx.strokeStyle = '#8DA88B';
        ctx.stroke();

        nodeHitPoints.forEach(function (pt, idx) {
            var active = idx === state.selectedFuncIndex;
            if (active) {
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, 7.5, 0, Math.PI * 2);
                ctx.strokeStyle = '#D8AF7B';
                ctx.lineWidth = 1.3;
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, active ? 3.5 : 2.3, 0, Math.PI * 2);
            ctx.fillStyle = active ? '#D8AF7B' : '#8DA88B';
            ctx.fill();

            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = active ? '#F7F4EC' : '#969186';
            ctx.font = (active ? '600 ' : '400 ') + '11.5px Vazirmatn, sans-serif';
            ctx.fillText(state.showCodes ? pt.fn.code : pt.fn.fa, pt.labelX, pt.labelY);
        });
    }

    /* ---------------- Inner World ---------------- */
    var innerScroll = document.getElementById('inner-scroll');
    var innerTocLabel = document.getElementById('inner-toc-label');
    var innerChapterBody = document.getElementById('inner-chapter-body');
    var innerPageIndicator = document.getElementById('inner-page-indicator');
    var btnInnerPrev = document.getElementById('btn-inner-prev');
    var btnInnerNext = document.getElementById('btn-inner-next');
    var tocBackdrop = document.getElementById('toc-backdrop');
    var tocSheet = document.getElementById('toc-sheet');
    var tocList = document.getElementById('toc-list');

    function renderInnerChapter() {
        var ch = INNER_CHAPTERS[state.innerIndex];
        innerScroll.scrollTop = 0;
        innerTocLabel.textContent = 'فصل ' + toPersian(state.innerIndex + 1) + ' از ' + toPersian(INNER_CHAPTERS.length);
        innerPageIndicator.textContent = toPersian(state.innerIndex + 1) + ' از ' + toPersian(INNER_CHAPTERS.length);

        btnInnerPrev.disabled = state.innerIndex === 0;
        btnInnerNext.disabled = state.innerIndex === INNER_CHAPTERS.length - 1;

        var html = '<h2 class="display-title">' + ch.title + '</h2>';

        if (ch.image) {
            html += '<figure class="article-figure">' +
                '<img src="' + ch.image + '" alt="" class="article-figure-img" />' +
                '<figcaption>' + ch.caption + '</figcaption></figure>';
        }

        if (ch.lead) {
            html += '<p class="prose-lead">' + ch.lead + '</p>';
        }

        ch.body.forEach(function (p) {
            html += '<p class="prose-p">' + p + '</p>';
        });

        if (ch.quote) {
            html += '<blockquote class="editorial-pause">' + ch.quote + '</blockquote>';
        }

        if (ch.experiment) {
            html += '<button type="button" class="experiment-row" id="btn-exp-check" aria-pressed="' + String(state.experimentDone) + '">' +
                '<span class="exp-circle">' + (state.experimentDone ? '✓' : '') + '</span>' +
                '<span class="exp-text">' + ch.experiment + '</span>' +
                '</button>';
        }

        innerChapterBody.innerHTML = html;

        var expBtn = document.getElementById('btn-exp-check');
        if (expBtn) {
            expBtn.addEventListener('click', function () {
                state.experimentDone = !state.experimentDone;
                renderInnerChapter();
            });
        }
    }

    function nextInner() {
        if (state.innerIndex < INNER_CHAPTERS.length - 1) {
            state.innerIndex += 1;
            renderInnerChapter();
        }
    }

    function prevInner() {
        if (state.innerIndex > 0) {
            state.innerIndex -= 1;
            renderInnerChapter();
        }
    }

    function openToc() {
        tocList.innerHTML = '';
        INNER_CHAPTERS.forEach(function (ch, idx) {
            var item = document.createElement('button');
            item.type = 'button';
            item.className = 'toc-item' + (idx === state.innerIndex ? ' is-active' : '');
            item.innerHTML = '<span class="toc-item-num">' + ch.num + '</span><span>' + ch.title + '</span>';
            item.addEventListener('click', function () {
                state.innerIndex = idx;
                closeToc();
                renderInnerChapter();
            });
            tocList.appendChild(item);
        });
        tocBackdrop.hidden = false;
        tocSheet.hidden = false;
    }

    function closeToc() {
        tocBackdrop.hidden = true;
        tocSheet.hidden = true;
    }

    document.getElementById('btn-open-toc').addEventListener('click', openToc);
    document.getElementById('btn-close-toc').addEventListener('click', closeToc);
    tocBackdrop.addEventListener('click', closeToc);
    btnInnerPrev.addEventListener('click', prevInner);
    btnInnerNext.addEventListener('click', nextInner);
    attachRtlSwipe(innerScroll, nextInner, prevInner);

    /* ---------------- Comparison ---------------- */
    var waveCanvas = document.getElementById('comparison-wave-canvas');
    var lensTabs = document.querySelectorAll('.underline-tabs--full .underline-tab');
    var comparisonArticle = document.getElementById('comparison-lens-article');
    var waveParams = {
        synergy: { freqB: 0.022, phase: 0.5, ampA: 24, ampB: 22 },
        rhythm: { freqB: 0.04, phase: 1.8, ampA: 25, ampB: 15 },
        friction: { freqB: 0.026, phase: 3.1, ampA: 24, ampB: 24 }
    };
    var animTime = 0;

    function renderComparisonLens() {
        var data = COMPARISON_LENSES[state.comparisonLens];
        lensTabs.forEach(function (tab) {
            var active = tab.getAttribute('data-lens') === state.comparisonLens;
            tab.classList.toggle('is-active', active);
            tab.setAttribute('aria-selected', String(active));
        });
        comparisonArticle.innerHTML =
            '<h2 class="display-title">' + data.title + '</h2>' +
            '<p class="prose-lead">' + data.lead + '</p>' +
            '<p class="prose-p">' + data.body + '</p>';
    }

    lensTabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            state.comparisonLens = tab.getAttribute('data-lens');
            renderComparisonLens();
        });
    });

    function animateWaves() {
        animTime += 0.016;
        if (state.activeView === 'comparison' && waveCanvas && waveCanvas.parentElement) {
            var rect = waveCanvas.parentElement.getBoundingClientRect();
            if (rect.width && rect.height) {
                var dpr = Math.min(window.devicePixelRatio || 1, 2);
                if (waveCanvas.width !== Math.round(rect.width * dpr)) {
                    waveCanvas.width = Math.round(rect.width * dpr);
                    waveCanvas.height = Math.round(rect.height * dpr);
                }
                var ctx = waveCanvas.getContext('2d');
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

                var w = rect.width;
                var h = rect.height;
                var cy = h * 0.55;
                ctx.clearRect(0, 0, w, h);

                var p = waveParams[state.comparisonLens];
                ctx.beginPath();
                for (var x = 0; x <= w; x += 3) {
                    var env = Math.sin((x / w) * Math.PI);
                    var yA = cy + Math.sin(x * 0.022 + animTime * 1.1) * p.ampA * env;
                    if (x === 0) ctx.moveTo(x, yA);
                    else ctx.lineTo(x, yA);
                }
                ctx.strokeStyle = '#D8AF7B';
                ctx.lineWidth = 1.8;
                ctx.stroke();

                ctx.beginPath();
                for (var x2 = 0; x2 <= w; x2 += 3) {
                    var env2 = Math.sin((x2 / w) * Math.PI);
                    var yB = cy + Math.sin(x2 * p.freqB + animTime * 1.1 + p.phase) * p.ampB * env2;
                    if (x2 === 0) ctx.moveTo(x2, yB);
                    else ctx.lineTo(x2, yB);
                }
                ctx.strokeStyle = '#8DA88B';
                ctx.lineWidth = 1.8;
                ctx.stroke();
            }
        }
        requestAnimationFrame(animateWaves);
    }

    /* ---------------- Navigation & Keyboard Support ---------------- */
    document.getElementById('btn-go-quiz').addEventListener('click', function () { switchView('quiz'); });
    document.getElementById('btn-go-result').addEventListener('click', function () { switchView('result'); });
    document.getElementById('btn-go-inner').addEventListener('click', function () { switchView('inner'); });
    document.getElementById('btn-go-comparison').addEventListener('click', function () { switchView('comparison'); });
    document.getElementById('btn-quiz-exit').addEventListener('click', function () { switchView('intro'); });
    document.getElementById('btn-see-sample-result').addEventListener('click', function () {
        state.resultTab = 'story';
        state.resultSlide = 0;
        switchView('result');
    });
    document.getElementById('btn-result-home').addEventListener('click', function () { switchView('intro'); });
    document.getElementById('btn-open-inner-from-result').addEventListener('click', function () { switchView('inner'); });
    document.getElementById('btn-inner-home').addEventListener('click', function () { switchView('intro'); });
    document.getElementById('btn-comparison-home').addEventListener('click', function () { switchView('intro'); });

    dockTabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            switchView(tab.getAttribute('data-target'));
        });
    });

    window.addEventListener('resize', function () {
        if (state.activeView === 'result' && state.resultTab === 'map') {
            drawInteractiveRadar();
        }
    });

    renderQuiz();
    requestAnimationFrame(animateWaves);
})();
