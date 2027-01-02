/* GEN SYSTEM homepage — vanilla JS (i18n KO/EN, mobile menu, scroll reveal, smart-store block) */
(function () {
    'use strict';

    // Korean text lives in the HTML. English strings below; Korean is captured from the DOM on load.
    var EN = {
        'skip': 'Skip to content',
        'nav-business': 'Business', 'nav-cases': 'Showcase', 'nav-battery': 'Manufacturing', 'nav-parts': 'Parts & Store', 'nav-contact': 'Contact',
        'nav-cta': 'Contact us',
        'hero-eyebrow': 'Automation parts · Control engineering · Equipment software',
        'hero-title': 'From parts sourcing<br>to control programs.<br><span class="hl">One automation partner.</span>',
        'hero-sub': 'We supply Mitsubishi PLCs, servos, inverters and HMIs with overseas sourcing, and we develop PLC ladder logic, GOT screens, servo tuning and equipment software. Built on hands-on maintenance experience, we prepare what your line needs — quickly and accurately.',
        'cta-consult': 'Request a consultation', 'cta-store': 'Smart Store',
        'fact1': 'PLC ladder development (GX Works2)', 'fact2': 'GOT screens in 3 switchable languages',
        'fact3': 'Drawings generated from BOM', 'fact4-k': '≈ 0.4 s', 'fact4': 'Vision detection → servo stop (test rig)',
        'biz-eyebrow': 'What we do',
        'biz-title': 'Three jobs, one team, no hand-offs',
        'biz-lead': 'When the person choosing the parts also writes the program, compatibility, wiring and setup issues are caught early.',
        'p1-title': 'Automation parts trade & sourcing', 'p1-lead': 'The right part, when you need it.',
        'p1-list': '<li>Mitsubishi PLC, servo, inverter, GOT (HMI) and sensors</li><li>Overseas sourcing and import agency; export of Korean parts</li><li>Replacement proposals for discontinued parts, with compatibility checks</li><li>Always-on sales through our Naver Smart Store</li>',
        'p2-title': 'Control engineering', 'p2-lead': 'PLC, screens, servo and communication.',
        'p2-list': '<li>PLC ladder programs (GX Works2, MELSEC Q series)</li><li>GOT HMI screens — multi-language, alarm and status pages</li><li>Servo MR-J4 / MR-J3 setup and tuning</li><li>Ethernet (MC protocol) data links</li><li>Serial communication — temperature controllers and more</li><li>On-site commissioning and debugging</li>',
        'p3-title': 'Equipment software', 'p3-lead': 'In-house tools built for the shop floor.',
        'p3-list': '<li>Automatic wiring drawings and wire lists</li><li>Phone equipment monitor and remote control</li><li>Camera vision guard (auxiliary function)</li><li>Servo tuning assistant</li><li>Branch-office ERP (desktop app)</li>',
        'about-title': 'Trade that knows the field, engineering that knows trade',
        'about-p': 'GEN SYSTEM grew out of hands-on automation maintenance and global sourcing / import-export experience at a trading company. We don\'t just sell parts — we propose the right part for the machine and the program that runs it.',
        'nav-fde': 'On-site Engineer',
        'fde-eyebrow': 'Forward deployed engineer',
        'fde-title': 'Forward Deployed Engineer (FDE) service',
        'fde-lead': 'An FDE (Forward Deployed Engineer) works inside the customer\'s site. We visit your factory, find the hidden inefficiencies and problems in everyday work, and use AI to build automation that fits that floor exactly. The engineer who comes has worked with PLCs, servos and shop-floor equipment for many years.',
        'fde1-title': 'On-site diagnosis', 'fde1-p': 'We watch the actual work flow and identify what to solve.',
        'fde2-title': 'Custom development', 'fde2-p': 'Equipment data collection, automated inspections and reports, and business programs.',
        'fde2-eg': 'A program that reads out switched-on signals by voice, so one person can do an I/O check alone.',
        'fde3-title': 'Deployment on site', 'fde3-p': 'Installation, training and after-support.',
        'fde-cta': 'Request an on-site consultation',
        'fdec-title': 'Field cases', 'lbl-situation': 'Situation', 'lbl-did': 'What we did',
        'fdec1-tag': 'Case 1 · Automation equipment maker',
        'fdec1-title': 'An FDE used AI to build automation fitted to the site',
        'fdec1-s': 'A customer that had adopted our I/O check program was spending a lot of time on CAD drawings: the same kind of drawing had to be drawn again and again by fixed rules.',
        'fdec1-d1': 'Custom I/O check program',
        'fdec1-d2': 'Set up AI tools on site, from installation to how to use them, so the repeated drawing work could be automated with AI.',
        'fdec1-d3': 'When the first run gave a result different from the input, we worked out together how to find the error and how to tell the AI exactly what result was wanted.',
        'fdec1-d4': 'After confirming the expected output, we wrote the procedure down so the customer could repeat it alone.',
        'fdec1-d5': 'For a customer who wanted to learn more, we connected them to a professional training course.',
        'fdec1-r': 'The customer can now automate the repeated drawing work with AI on their own, and saw that the same approach can greatly speed up writing PLC programs. Customer satisfaction was very high.',
        'fdec1-t2': 'AI fitted to the site', 'fdec1-t3': 'I/O check', 'fdec1-t4': 'Repeated CAD work automation',
        'cases-eyebrow': 'Showcase',
        'cases-title': 'Built in-house, verified on our test rig',
        'cases-lead': 'Each case reads problem → what we built → result. All screens and drawings come from our own test rig and a virtual machine.',
        'lbl-problem': 'Problem', 'lbl-built': 'Built', 'lbl-result': 'Result',
        'alt-wiring': 'Servo wiring drawing of our own test rig: breaker, contactor, servo amplifier, motor and positioning-module wiring with a component selection table, all generated automatically',
        'c1-title': 'Automatic wiring drawings',
        'c1-p': 'Every supplier sends a different BOM format, so drawings and wire lists had to be redrawn by hand each time.',
        'c1-b': 'Any supplier BOM is normalised into a standard BOM, then rules generate main-circuit, system-configuration, servo and I/O (32-point table) drawings, a wire list and a marking CSV, exported as DXF and PDF.',
        'c1-r': 'Being rule-based, it works the same way when the machine changes. Tested with data from different machines; a full 26-sheet drawing set for one virtual machine is produced in one run.',
        'alt-phone': 'Remote-control screen of the phone equipment monitor, showing commands rejected because the remote-permit switch was off or the command arrived late',
        'alt-phone-video': 'Screen recording of the phone equipment monitor: during shuttle operation the camera watch zones stay green and turn red when a hand enters',
        'c2-title': 'Phone equipment monitor · remote control',
        'c2-p': 'Checking equipment status meant walking to the line, and remote buttons raised safety concerns.',
        'c2-b': 'Live PLC data on the phone, delivered through the cloud. Remote buttons are wrapped in several safety layers.',
        'c2-list': '<li><strong>On-site permit</strong> Works only while the “remote permit” switch on the HMI is on</li><li><strong>3 s watchdog</strong> PLC ladder monitors a heartbeat and blocks remote commands if it stops</li><li><strong>Stale rejection</strong> Late or unknown commands are not executed</li><li><strong>Account lock</strong> Only approved accounts can sign in</li>',
        'c2-r': 'If any condition fails, the PLC does not execute and the reason for rejection is shown on screen.',
        'alt-vision': 'Diagram: a camera watches a zone; when an intrusion is detected the PLC stops the servo',
        'c3-title': 'Camera vision guard',
        'c3-p': 'We wanted an auxiliary way to stop the servo quickly when a hand or object enters the work zone.',
        'c3-b': 'A USB camera detects intrusion into a watched zone and stops the servo through the PLC.',
        'c3-r': 'Measured on our test rig: about 0.4 s from detection to stop (at a feed of 9000 mm/min).',
        'c3-note': '<strong>This is an auxiliary function, not a safety device (not safety-certified).</strong> It does not replace certified safety equipment such as light curtains or safety relays.',
        'c4-title': 'Servo tuning assistant',
        'c4-b': 'Drives MR Configurator2 automatically: one-touch tuning, parameter backup for rollback, and an A4 report in one go. Runs on offline field laptops.',
        'alt-got': 'GOT servo reciprocating-operation screen with Korean, English and Vietnamese language buttons',
        'c5-title': 'Multi-language GOT screens',
        'c5-b': 'Korean, English and Tiếng Việt switch with one button. Run, JOG, step run and alarm pages share one structure.',
        'c6-title': 'Temperature controller comms',
        'c6-b': 'An E5CC temperature controller connected through a PLC serial communication module: read/write present and set values, with sensor and comms faults shown on screen.',
        'c7-title': 'Branch-office ERP',
        'c7-b': 'A desktop ERP program for managing branch-office work, kept light to suit office PCs.',
        'alt-iqr': 'GX Works3 monitoring the servo program of an iQ-R project in simulation: project tree on the left, and an axis-control function block (FB_Axis) instance with READY and servo-ON signals lit in the ladder',
        'c8-title': 'Q series → iQ-R migration with simulation testing',
        'c8-p': 'Moving a Q-series PLC program to iQ-R meant rebuilding the function blocks and simple motion settings, and checking the behaviour without real hardware.',
        'c8-b': 'We reorganised the ladder into function blocks, moved it to an iQ-R project (R08CPU + RD77MS4), and built a tool that runs program import → full rebuild → simulator write → servo motion tests in one go.',
        'c8-r': '9 programs and 7 function blocks rebuild in about 13 minutes, and all 6 simulator tests pass: home setting, JOG, return to home and reciprocating runs.',
        'c8-note': '<strong>These results come from GX Works3 system simulation (CPU + simple motion).</strong> On real iQ-R equipment we confirm again during on-site commissioning.',
        'bat-eyebrow': 'Battery & manufacturing lines',
        'bat-title': 'Data, documents and parts — ready at the pace your lines grow',
        'bat-lead': 'Battery and other high-mix manufacturing sites repeat the same work — checking equipment data, organising drawings, sourcing parts. We handle it at the speed of a small team.',
        'b1-title': 'Equipment data & remote monitoring',
        'b1-p': 'Collect PLC data over Ethernet (MC protocol) and check status, alarms and trends on PC and phone.',
        'b2-title': 'Documentation & drawing standards',
        'b2-p': 'Normalise different supplier BOMs into one format, and produce drawings, wire lists, marking data and multi-language HMIs under the same rules.',
        'b3-title': 'Fast sourcing & obsolescence',
        'b3-p': 'Find Mitsubishi-family parts quickly at home and abroad; for discontinued items we check replacement models down to wiring and parameter compatibility.',
        'b4-title': 'Security principles',
        'b4-list': '<li>Equipment data stays on-site by default</li><li>Customer documents are never uploaded to outside services</li><li>Any external connection is agreed in scope and method first</li><li>Approved accounts only; remote control only with on-site permission</li>',
        'proc-title': 'How we work',
        's1': 'Requirements', 's1-d': 'Equipment, process, problem',
        's2': 'Design & quote', 's2-d': 'Configuration, parts, schedule',
        's3': 'Build & simulate', 's3-d': 'Verified on simulators first',
        's4': 'Commissioning', 's4-d': 'Connect and adjust on site',
        's5': 'Docs & training', 's5-d': 'Drawings, manuals, operator training',
        'parts-eyebrow': 'Brands & parts', 'parts-title': 'Automation parts we supply',
        'brand1': 'Mitsubishi PLC', 'brand2': 'Servo Motor · Amplifier', 'brand3': 'Inverter', 'brand4': 'Sensor', 'brand5': 'Pneumatics', 'brand6': 'GOT · HMI', 'brand7': 'Industrial PC', 'brand8': 'Cable · Connector',
        'best-title': 'Smart Store best sellers', 'store-more': 'See all products →', 'loading-products': 'Loading products...',
        'shop-banner': 'Visit the GEN SYSTEM Naver Smart Store →',
        'nav-apps': 'Apps', 'apps-eyebrow': 'Mobile apps', 'apps-title': 'We also make apps for everyday life',
        'apps-banner-alt': 'GEN SYSTEM apps', 'apps-list-title': 'Available on Google Play', 'apps-more': 'See all apps →',
        'apps-mail': 'App support',
        'app-promisecall': 'Promise Call', 'app-promisecall-d': 'A voice alarm that tells you when to leave',
        'app-billiard': '3-Cushion Navi', 'app-billiard-d': 'Shows the ball path for three-cushion billiards',
        'app-charyeotpo': 'Charyeotpo', 'app-charyeotpo-d': 'A cute memory game — remember the target and hit it',
        'app-onair': 'On Air Announcer', 'app-onair-d': 'Type a notice and hear it read in a warm voice',
        'app-knock': 'Knock', 'app-knock-d': '1:1 chat by invite code — no phone number needed',
        'app-yogaflow': 'Yoga Flow Player', 'app-yogaflow-d': 'A music player that follows the flow of a yoga class',
        'app-gymcount': 'Rep Counter', 'app-gymcount-d': 'Counts your reps out loud at a steady tempo',
        'app-manner': 'Manner Sound', 'app-manner-d': 'One-tap water sound for restroom privacy',
        'app-retrovu': 'Retro VU Player', 'app-retrovu-d': 'A music player with moving VU meter needles',
        'app-snorenote': 'Snore Note', 'app-snorenote-d': 'Records only when there is sound while you sleep',
        'app-kini': 'Kini: Cat on Your Screen', 'app-kini-d': 'A cat that strolls across your phone screen — pet it and feed it',
        'app-duridoong': 'Cheerleader Duridoong', 'app-duridoong-d': 'Tap and three cheerleaders dance — add your own photos and videos',
        'contact-eyebrow': 'Contact',
        'contact-title': 'From a single part to a line project — just ask',
        'contact-p': 'Send us the model and quantity, or describe your equipment, and we will get back to you.',
        'btn-kakao': 'KakaoTalk chat',
        'label-email': 'Email', 'label-phone': 'Phone', 'label-address': 'Address', 'label-store': 'Store',
        'val-address': 'Rm 217, Bldg 8, Tool Plaza, 302-7 3gongdan 1-ro, Gumi-si, Gyeongbuk, Korea',
        'footer-analytics': 'We use Google Analytics for visit statistics. No personal details such as names or contact information are collected.',
        'footer-addr': 'Rm 217, Bldg 8, Tool Plaza, 302-7 3gongdan 1-ro, Gumi-si, Gyeongbuk, Korea · +82-54-475-9600 · gen0910@hotmail.com',
        'btn-contact': 'Inquiry', 'btn-shop': 'Naver Shop', 'btn-kakao-s': 'KakaoTalk'
    };
    var META = {
        ko: { title: document.title, desc: (document.querySelector('meta[name="description"]') || {}).content },
        en: {
            title: 'GEN SYSTEM | Automation parts & control engineering',
            desc: 'GEN SYSTEM supplies factory automation parts (Mitsubishi PLC, servo, inverter, HMI), handles import/export, and develops PLC, HMI, servo and equipment software.'
        }
    };

    var KO = {};          // captured Korean strings
    var KO_ALT = {}, KO_ARIA = {};
    var current = 'ko';

    function store(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* storage blocked */ } }
    function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

    function captureKorean(root) {
        (root || document).querySelectorAll('[data-i18n]').forEach(function (el) {
            var k = el.getAttribute('data-i18n');
            if (!(k in KO)) KO[k] = el.innerHTML;
        });
        (root || document).querySelectorAll('[data-i18n-alt]').forEach(function (el) {
            var k = el.getAttribute('data-i18n-alt');
            if (!(k in KO_ALT)) KO_ALT[k] = el.getAttribute('alt');
        });
        (root || document).querySelectorAll('[data-i18n-aria]').forEach(function (el) {
            var k = el.getAttribute('data-i18n-aria');
            if (!(k in KO_ARIA)) KO_ARIA[k] = el.getAttribute('aria-label');
        });
    }

    function setLanguage(lang) {
        if (lang !== 'en') lang = 'ko';
        current = lang;
        var dict = lang === 'en' ? EN : KO;
        document.querySelectorAll('[data-i18n]').forEach(function (el) {
            var k = el.getAttribute('data-i18n');
            if (dict[k] != null) el.innerHTML = dict[k];
        });
        document.querySelectorAll('[data-i18n-alt]').forEach(function (el) {
            var k = el.getAttribute('data-i18n-alt');
            var v = lang === 'en' ? EN[k] : KO_ALT[k];
            if (v) el.setAttribute('alt', v);
        });
        document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
            var k = el.getAttribute('data-i18n-aria');
            var v = lang === 'en' ? EN[k] : KO_ARIA[k];
            if (v) el.setAttribute('aria-label', v);
        });
        document.documentElement.lang = lang;
        document.title = META[lang].title;
        var d = document.querySelector('meta[name="description"]');
        if (d && META[lang].desc) d.setAttribute('content', META[lang].desc);

        var btn = document.getElementById('lang-btn');
        if (btn) {
            btn.textContent = lang === 'en' ? 'KO' : 'EN';
            btn.setAttribute('aria-label', lang === 'en' ? '한국어로 보기' : 'Switch to English');
            btn.setAttribute('lang', lang === 'en' ? 'ko' : 'en');
        }
        var mt = document.getElementById('menu-toggle');
        if (mt) mt.setAttribute('aria-label', lang === 'en' ? 'Open menu' : '메뉴 열기');
        store('preferred-lang', lang);
    }

    // Smart-store best products block (same approach as before: static capture linking to the store)
    function loadBestProducts() {
        var list = document.getElementById('product-list');
        if (!list) return;
        list.innerHTML =
            '<a href="https://smartstore.naver.com/gensystem" target="_blank" rel="noopener">' +
                '<picture>' +
                    '<source srcset="img/smartstore-products.webp" type="image/webp">' +
                    '<img src="스마트스토어판매상품.png" width="1693" height="640" loading="lazy" decoding="async" ' +
                         'alt="GEN SYSTEM 네이버 스마트스토어 베스트 상품: 변환기, 인버터, 커넥터, 서보모터, GOT 옵션" class="responsive-product-img">' +
                '</picture>' +
                '<span class="shop-banner-link" data-i18n="shop-banner">GEN SYSTEM 네이버 스마트스토어 방문하기 →</span>' +
            '</a>';
        captureKorean(list);
        if (current === 'en') setLanguage('en');
    }

    function initMenu() {
        var toggle = document.getElementById('menu-toggle');
        var links = document.getElementById('nav-links');
        if (!toggle || !links) return;
        function close() { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
        toggle.addEventListener('click', function () {
            var open = links.classList.toggle('open');
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        links.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    }

    function initReveal() {
        var els = document.querySelectorAll('.reveal');
        if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('in'); }); return; }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
        els.forEach(function (el) { io.observe(el); });
    }

    document.addEventListener('DOMContentLoaded', function () {
        captureKorean();
        var q = new URLSearchParams(location.search).get('lang');
        var initial = q || load('preferred-lang') || 'ko';
        setLanguage(initial);
        loadBestProducts();
        initMenu();
        initReveal();
        var btn = document.getElementById('lang-btn');
        if (btn) btn.addEventListener('click', function () { setLanguage(current === 'en' ? 'ko' : 'en'); });
    });
})();

/* 휴대폰 화면 녹화: 화면 가까이 오면 그때 내려받고, 보일 때만 재생 (움직임 줄이기 설정이면 자동 재생 안 함) */
(function () {
    var vids = document.querySelectorAll('video[data-src]');
    if (!vids.length) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function load(v) { if (!v.src) { v.src = v.getAttribute('data-src'); if (reduce) v.controls = true; } }
    if (!('IntersectionObserver' in window)) { vids.forEach(function (v) { load(v); v.controls = true; }); return; }
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            var v = e.target;
            if (e.isIntersecting) { load(v); if (!reduce) { var p = v.play(); if (p && p.catch) p.catch(function () { v.controls = true; }); } }
            else if (!v.paused) { v.pause(); }
        });
    }, { rootMargin: '200px 0px', threshold: 0.25 });
    vids.forEach(function (v) { io.observe(v); });
})();

// 방문 통계: 상담 요청(메일)·전화·쇼핑몰 클릭을 따로 셈 (어디서 문의가 오는지 보려고)
document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || typeof window.gtag !== 'function') return;
    var h = a.getAttribute('href') || '';
    var where = (a.closest('section, header, footer, .floating-btn') || {}).id || (a.closest('header') ? 'header' : a.closest('footer') ? 'footer' : a.classList.contains('floating-btn') ? 'floating' : 'page');
    if (h.indexOf('mailto:') === 0) gtag('event', 'generate_lead', { method: 'email', link_location: where });
    else if (h.indexOf('tel:') === 0) gtag('event', 'generate_lead', { method: 'phone', link_location: where });
    else if (h.indexOf('smartstore.naver.com') >= 0) gtag('event', 'store_click', { link_location: where });
}, true);

