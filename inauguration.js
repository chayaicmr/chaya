/* ==========================================================================
   Project CHAYA — Virtual Inauguration Ceremony Controller
   Pure Vanilla JS + Canvas 2D + Web Audio API (zero external dependencies).
   ========================================================================== */
(function () {
    'use strict';

    const overlay = document.getElementById('inauguration-overlay');
    if (!overlay) return;

    const triggerBtn = document.getElementById('inaug-trigger-btn');
    const skipBtn = document.getElementById('inaug-skip-btn');
    const soundBtn = document.getElementById('inaug-sound-btn');
    const soundLabel = document.getElementById('inaug-sound-label');
    const soundIconOn = document.getElementById('inaug-sound-icon-on');
    const soundIconOff = document.getElementById('inaug-sound-icon-off');
    const replayBtn = document.getElementById('inaug-replay-btn');
    const ribbonLayer = document.getElementById('inaug-ribbon-layer');
    const cutFlash = document.getElementById('inaug-cut-flash');
    const scissorsEl = document.getElementById('inaug-scissors');
    const toastEl = document.getElementById('inaug-banner-toast');
    const toastKicker = document.getElementById('inaug-toast-kicker');
    const toastCloseBtn = document.getElementById('inaug-toast-close');
    const eyebrowText = document.getElementById('inaug-eyebrow-text');
    const dateFooter = document.getElementById('inaug-date-footer');
    const canvas = document.getElementById('inauguration-canvas');
    const ctx = canvas ? canvas.getContext('2d') : null;

    const params = new URLSearchParams(window.location.search);
    const shouldSkipIntro = params.get('skipIntro') === '1';
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let soundEnabled = true;
    let isLaunching = false;
    let isClosed = false;
    let timers = [];
    let rafId = null;

    // Canvas particle state
    let width = window.innerWidth;
    let height = window.innerHeight;
    let motes = [];
    let confetti = [];
    let confettiMode = false;
    let confettiStartTime = 0;

    /* ----------------------------------------------------------------------
       Date-aware Ceremonial Copy (30 December 2026)
       ---------------------------------------------------------------------- */
    function updateCeremonyDateCopy() {
        const now = new Date();
        const y = now.getFullYear();
        const m = now.getMonth(); // 0-indexed: 11 = December
        const d = now.getDate();

        const todayKey = y * 10000 + (m + 1) * 100 + d;
        const eventKey = 20261230;

        if (todayKey === eventKey) {
            if (eyebrowText) eyebrowText.textContent = 'Live Virtual Inauguration  •  30 December 2026';
            if (dateFooter) dateFooter.textContent = 'Today  •  30.12.2026  •  Grand Launch';
            if (toastKicker) toastKicker.textContent = '✦ Officially Inaugurated  •  30 December 2026 ✦';
        } else if (todayKey > eventKey) {
            if (eyebrowText) eyebrowText.textContent = 'Inaugurated Virtually  •  30 December 2026';
            if (dateFooter) dateFooter.textContent = 'Inaugurated on 30.12.2026';
            if (toastKicker) toastKicker.textContent = '✦ Inaugurated on 30 December 2026 ✦';
        } else {
            if (eyebrowText) eyebrowText.textContent = 'Virtual Inauguration Ceremony  •  30 December 2026';
            if (dateFooter) dateFooter.textContent = 'Scheduled  •  30.12.2026';
            if (toastKicker) toastKicker.textContent = '✦ Virtual Inauguration  •  30 December 2026 ✦';
        }
    }

    /* ----------------------------------------------------------------------
       Keep Silk Ribbon, Scissors & Flash Centered on the Trigger Button
       ---------------------------------------------------------------------- */
    function alignRibbonToButton() {
        if (!triggerBtn || !ribbonLayer) return;
        const rect = triggerBtn.getBoundingClientRect();
        if (!rect.height) return;
        const centerY = rect.top + rect.height / 2;
        const centerX = rect.left + rect.width / 2;

        ribbonLayer.style.top = centerY + 'px';
        ribbonLayer.style.transform = 'translateY(-50%)';

        if (cutFlash) {
            cutFlash.style.top = centerY + 'px';
            cutFlash.style.left = centerX + 'px';
        }
        if (scissorsEl) {
            scissorsEl.style.top = centerY + 'px';
            scissorsEl.style.left = centerX + 'px';
        }
    }

    /* ----------------------------------------------------------------------
       Ambient AI Constellation Motes + Celebratory Confetti Physics
       ---------------------------------------------------------------------- */
    function resizeCanvas() {
        if (!canvas || !ctx) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function initMotes() {
        const count = Math.min(48, Math.max(24, Math.floor((width * height) / 28000)));
        motes = [];
        for (let i = 0; i < count; i++) {
            motes.push({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.32,
                vy: (Math.random() - 0.5) * 0.24 - 0.06,
                r: Math.random() * 1.9 + 0.9,
                alpha: Math.random() * 0.45 + 0.22,
                hue: Math.random() > 0.28 ? 'gold' : 'emerald'
            });
        }
    }

    function spawnCelebrationBurst(originX, originY) {
        const palette = [
            '#fae29c', // champagne gold
            '#f2c14e', // rich gold
            '#fff7df', // warm ivory
            '#34d399', // emerald teal (CHAYA canopy)
            '#60a5fa', // sapphire blue (accent)
            '#f472b6', // rose accent
            '#d62849'  // crimson silk speck
        ];
        const total = prefersReducedMotion ? 45 : 155;
        confetti = [];

        for (let i = 0; i < total; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = (Math.random() * 11 + 3.5) * (Math.min(width, height) / 760);
            const isRibbon = Math.random() > 0.26;
            confetti.push({
                x: originX + (Math.random() - 0.5) * 28,
                y: originY + (Math.random() - 0.5) * 18,
                vx: Math.cos(angle) * speed * (isRibbon ? 1.08 : 0.85),
                vy: Math.sin(angle) * speed - (Math.random() * 5.2 + 1.8),
                gravity: isRibbon ? 0.14 + Math.random() * 0.06 : 0.08,
                drag: isRibbon ? 0.985 : 0.975,
                w: isRibbon ? Math.random() * 11 + 6 : Math.random() * 4.5 + 2.5,
                h: isRibbon ? Math.random() * 5 + 3 : Math.random() * 4.5 + 2.5,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 0.22,
                tilt: Math.random() * Math.PI * 2,
                vtilt: Math.random() * 0.16 + 0.06,
                color: palette[Math.floor(Math.random() * palette.length)],
                alpha: 1,
                isSpark: !isRibbon,
                life: 0,
                maxLife: 190 + Math.random() * 130
            });
        }

        // Secondary gentle golden shower from upper center
        const showerCount = prefersReducedMotion ? 20 : 65;
        for (let i = 0; i < showerCount; i++) {
            confetti.push({
                x: width * (0.1 + Math.random() * 0.8),
                y: -20 - Math.random() * 180,
                vx: (Math.random() - 0.5) * 2.2,
                vy: Math.random() * 2.4 + 1.6,
                gravity: 0.035,
                drag: 0.996,
                w: Math.random() * 9 + 5,
                h: Math.random() * 4 + 2.5,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 0.12,
                tilt: Math.random() * Math.PI * 2,
                vtilt: Math.random() * 0.12 + 0.04,
                color: palette[Math.floor(Math.random() * 4)],
                alpha: 0.95,
                isSpark: false,
                life: 0,
                maxLife: 240 + Math.random() * 120
            });
        }

        confettiMode = true;
        confettiStartTime = performance.now();
    }

    function renderFrame(now) {
        if (!ctx || isClosed) return;
        ctx.clearRect(0, 0, width, height);

        // 1. Draw ambient constellation motes only while curtains are mostly closed
        const fadeAmbient = confettiMode ? Math.max(0, 1 - (now - confettiStartTime) / 1400) : 1;
        if (fadeAmbient > 0.02) {
            // Subtle neural connecting filaments
            const maxDist = 115;
            ctx.lineWidth = 0.7;
            for (let i = 0; i < motes.length; i++) {
                const a = motes[i];
                for (let j = i + 1; j < motes.length; j++) {
                    const b = motes[j];
                    const dx = a.x - b.x;
                    const dy = a.y - b.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist < maxDist) {
                        const lineAlpha = (1 - dist / maxDist) * 0.13 * fadeAmbient;
                        ctx.strokeStyle = 'rgba(250, 226, 156,' + lineAlpha.toFixed(3) + ')';
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                        ctx.stroke();
                    }
                }
            }

            // Update & draw glowing dust motes
            for (let i = 0; i < motes.length; i++) {
                const p = motes[i];
                if (!prefersReducedMotion) {
                    p.x += p.vx;
                    p.y += p.vy;
                    if (p.x < -10) p.x = width + 10;
                    if (p.x > width + 10) p.x = -10;
                    if (p.y < -10) p.y = height + 10;
                    if (p.y > height + 10) p.y = -10;
                }

                const a = p.alpha * fadeAmbient;
                ctx.fillStyle = p.hue === 'gold'
                    ? 'rgba(250, 226, 156,' + a.toFixed(3) + ')'
                    : 'rgba(52, 211, 153,' + (a * 0.8).toFixed(3) + ')';
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 2. Draw celebratory silk confetti & golden sparkles
        if (confettiMode && confetti.length > 0) {
            let alive = 0;
            for (let i = 0; i < confetti.length; i++) {
                const c = confetti[i];
                c.life++;
                if (c.life > c.maxLife || c.y > height + 60) continue;

                c.vx *= c.drag;
                c.vy = c.vy * c.drag + c.gravity;
                c.x += c.vx + Math.sin(c.tilt) * 0.35;
                c.y += c.vy;
                c.rot += c.vrot;
                c.tilt += c.vtilt;

                const progress = c.life / c.maxLife;
                const alpha = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;

                ctx.save();
                ctx.translate(c.x, c.y);
                ctx.rotate(c.rot);
                ctx.globalAlpha = alpha * c.alpha;
                ctx.fillStyle = c.color;

                if (c.isSpark) {
                    ctx.beginPath();
                    ctx.arc(0, 0, c.w * 0.5, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    const scaleY = Math.cos(c.tilt);
                    ctx.scale(1, Math.abs(scaleY) < 0.15 ? 0.15 : scaleY);
                    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
                }
                ctx.restore();
                alive++;
            }

            if (alive === 0 && overlay.classList.contains('stage-done')) {
                stopLoop();
                return;
            }
        }

        rafId = window.requestAnimationFrame(renderFrame);
    }

    function startLoop() {
        if (rafId || !ctx) return;
        rafId = window.requestAnimationFrame(renderFrame);
    }

    function stopLoop() {
        if (rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }
        if (ctx) ctx.clearRect(0, 0, width, height);
    }

    /* ----------------------------------------------------------------------
       Synthesized Ceremonial Chime & Warm Harmonic Chord (Web Audio API)
       ---------------------------------------------------------------------- */
    function playCeremonialChime() {
        if (!soundEnabled) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;

        try {
            const audio = new AudioCtx();
            const now = audio.currentTime;

            // Master gentle compressor/gain
            const master = audio.createGain();
            master.gain.setValueAtTime(0.001, now);
            master.gain.linearRampToValueAtTime(0.22, now + 0.06);
            master.gain.exponentialRampToValueAtTime(0.001, now + 3.4);
            master.connect(audio.destination);

            // Delicate scissors crisp sparkle
            const snipOsc = audio.createOscillator();
            const snipGain = audio.createGain();
            snipOsc.type = 'triangle';
            snipOsc.frequency.setValueAtTime(1960, now);
            snipOsc.frequency.exponentialRampToValueAtTime(780, now + 0.09);
            snipGain.gain.setValueAtTime(0.18, now);
            snipGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            snipOsc.connect(snipGain);
            snipGain.connect(master);
            snipOsc.start(now);
            snipOsc.stop(now + 0.14);

            // Rising ceremonial harp/bell arpeggio (C major add9 royal chord)
            const notes = [261.63, 329.63, 392.00, 493.88, 523.25, 587.33, 659.25, 783.99, 1046.50];
            notes.forEach((freq, idx) => {
                const start = now + 0.18 + idx * 0.085;
                const osc = audio.createOscillator();
                const gain = audio.createGain();
                osc.type = idx < 3 ? 'sine' : 'triangle';
                osc.frequency.setValueAtTime(freq, start);

                gain.gain.setValueAtTime(0.0001, start);
                gain.gain.linearRampToValueAtTime(idx < 3 ? 0.16 : 0.1, start + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.4 - idx * 0.1);

                osc.connect(gain);
                gain.connect(master);
                osc.start(start);
                osc.stop(start + 2.6);
            });

            setTimeout(() => {
                if (audio.close) audio.close().catch(() => {});
            }, 3900);
        } catch (_) {
            // Silently ignore audio errors on restricted environments
        }
    }

    /* ----------------------------------------------------------------------
       Ceremony State Machine
       ---------------------------------------------------------------------- */
    function clearTimers() {
        timers.forEach((id) => clearTimeout(id));
        timers = [];
    }

    function schedule(fn, delay) {
        const id = setTimeout(fn, delay);
        timers.push(id);
    }

    function finishImmediately() {
        clearTimers();
        isLaunching = false;
        isClosed = true;
        stopLoop();
        overlay.classList.add('is-hidden');
        overlay.classList.remove('stage-cutting', 'stage-parting', 'stage-opening', 'stage-done');
        if (toastEl) toastEl.classList.remove('is-visible');
        document.body.classList.remove('inaug-locked', 'inaug-revealing');
        if (replayBtn) replayBtn.classList.add('is-visible');
    }

    function launchInauguration() {
        if (isLaunching || isClosed) return;
        isLaunching = true;
        if (triggerBtn) triggerBtn.disabled = true;

        alignRibbonToButton();
        const originX = triggerBtn ? (triggerBtn.getBoundingClientRect().left + triggerBtn.getBoundingClientRect().width / 2) : width / 2;
        const originY = triggerBtn ? (triggerBtn.getBoundingClientRect().top + triggerBtn.getBoundingClientRect().height / 2) : height / 2;

        // Play dignified ceremonial audio
        playCeremonialChime();

        if (prefersReducedMotion) {
            overlay.classList.add('stage-opening');
            if (toastEl) toastEl.classList.add('is-visible');
            schedule(() => {
                overlay.classList.add('stage-done');
                document.body.classList.remove('inaug-locked');
                if (replayBtn) replayBtn.classList.add('is-visible');
            }, 900);
            schedule(() => {
                if (toastEl) toastEl.classList.remove('is-visible');
                finishImmediately();
            }, 4600);
            return;
        }

        // Stage 1: Scissors snip + radiant shockwave flash
        overlay.classList.add('stage-cutting');

        // Stage 2: Silk ribbon parts open + celebratory confetti eruption
        schedule(() => {
            overlay.classList.add('stage-parting');
            spawnCelebrationBurst(originX, originY);
        }, 560);

        // Stage 3: Royal velvet curtains glide open + landing page rises
        schedule(() => {
            document.body.classList.add('inaug-revealing');
            overlay.classList.add('stage-opening');
        }, 980);

        // Stage 3b: Show welcoming celebratory plaque once curtains have begun opening wide
        schedule(() => {
            if (toastEl) toastEl.classList.add('is-visible');
        }, 1250);

        // Stage 4: Fade out curtains & unlock scroll (plaque stays visible to read comfortably)
        schedule(() => {
            overlay.classList.add('stage-done');
            document.body.classList.remove('inaug-locked');
            if (replayBtn) replayBtn.classList.add('is-visible');
        }, 3100);

        // Stage 5: Hide curtain overlay & stop canvas loop once confetti settles
        schedule(() => {
            overlay.classList.add('is-hidden');
            document.body.classList.remove('inaug-revealing');
            isLaunching = false;
            isClosed = true;
            stopLoop();
        }, 4700);

        // Stage 6: Auto-dismiss celebratory plaque after ~5.5 seconds of comfortable reading time
        schedule(() => {
            if (toastEl) toastEl.classList.remove('is-visible');
        }, 6750);
    }

    function replayCeremony() {
        clearTimers();
        isLaunching = false;
        isClosed = false;
        confettiMode = false;
        confetti = [];

        window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });

        if (replayBtn) replayBtn.classList.remove('is-visible');
        if (toastEl) toastEl.classList.remove('is-visible');
        if (triggerBtn) triggerBtn.disabled = false;

        overlay.classList.remove('is-hidden', 'stage-cutting', 'stage-parting', 'stage-opening', 'stage-done');
        document.body.classList.remove('inaug-revealing');
        document.body.classList.add('inaug-locked');

        // Re-align ribbon after layout paints
        requestAnimationFrame(() => {
            resizeCanvas();
            initMotes();
            alignRibbonToButton();
            startLoop();
            if (triggerBtn) triggerBtn.focus({ preventScroll: true });
        });
    }

    function updateSoundUI() {
        if (soundLabel) soundLabel.textContent = soundEnabled ? 'Sound On' : 'Muted';
        if (soundIconOn) soundIconOn.style.display = soundEnabled ? 'inline-block' : 'none';
        if (soundIconOff) soundIconOff.style.display = soundEnabled ? 'none' : 'inline-block';
        if (soundBtn) soundBtn.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
    }

    /* ----------------------------------------------------------------------
       Event Wiring & Boot
       ---------------------------------------------------------------------- */
    updateCeremonyDateCopy();
    updateSoundUI();

    if (triggerBtn) {
        triggerBtn.addEventListener('click', launchInauguration);
    }
    if (skipBtn) {
        skipBtn.addEventListener('click', finishImmediately);
    }
    if (soundBtn) {
        soundBtn.addEventListener('click', function () {
            soundEnabled = !soundEnabled;
            updateSoundUI();
        });
    }
    if (replayBtn) {
        replayBtn.addEventListener('click', replayCeremony);
    }
    if (toastCloseBtn) {
        toastCloseBtn.addEventListener('click', function () {
            if (toastEl) toastEl.classList.remove('is-visible');
        });
    }
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && toastEl && toastEl.classList.contains('is-visible')) {
            toastEl.classList.remove('is-visible');
        }
    });

    window.addEventListener('resize', function () {
        if (!isClosed) {
            resizeCanvas();
            alignRibbonToButton();
        }
    });

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
            if (!isClosed) alignRibbonToButton();
        });
    }

    if (shouldSkipIntro) {
        finishImmediately();
    } else {
        document.body.classList.add('inaug-locked');
        resizeCanvas();
        initMotes();
        alignRibbonToButton();
        // Run one more alignment tick after images/layout settle
        setTimeout(alignRibbonToButton, 180);
        startLoop();
    }
})();
