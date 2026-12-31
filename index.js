(function () {
    'use strict';

    const CFG = {
        // 点按之后，多久以内出现的焦点算“自己点出来的”
        tapWindowMs: 1200,
        debug: true,
    };

    let lastDown = {
        t: 0,
        target: null,
    };

    function log(...args) {
        if (CFG.debug) console.log('[Keyboard Guard]', ...args);
    }

    function isEditable(el) {
        if (!el || el.nodeType !== 1) return false;
        if (el.disabled) return false;

        const tag = el.tagName;

        if (tag === 'TEXTAREA') return true;

        if (tag === 'INPUT') {
            const type = (el.type || 'text').toLowerCase();
            return !['button', 'submit', 'checkbox', 'radio', 'range', 'color', 'file', 'image', 'reset'].includes(type);
        }

        if (el.isContentEditable) return true;

        return false;
    }

    function downIsFor(el) {
        if (!lastDown.target) return false;
        if (Date.now() - lastDown.t > CFG.tapWindowMs) return false;

        const t = lastDown.target;
        return el === t || el.contains(t) || t.contains(el);
    }

    function forceDismiss(el) {
        if (!el) return;

        log('收掉焦点：', el);

        try {
            if (isEditable(el) && !el.hasAttribute('readonly')) {
                el.setAttribute('readonly', 'readonly');
                el.blur();

                setTimeout(() => {
                    try {
                        el.removeAttribute('readonly');
                    } catch (_) {}
                }, 300);
            } else {
                el.blur();
            }
        } catch (err) {
            log(err);
        }

        requestAnimationFrame(() => {
            try {
                if (document.activeElement && document.activeElement !== document.body) {
                    const chat = document.getElementById('chat');
                    if (chat) {
                        chat.setAttribute('tabindex', '-1');
                        chat.focus({ preventScroll: true });
                    }
                }
            } catch (_) {}
        });
    }

    document.addEventListener(
        'pointerdown',
        (e) => {
            lastDown = {
                t: Date.now(),
                target: e.target,
            };

            // 如果之前焦点就在输入框，这次点的却不是它，就尝试收掉
            const active = document.activeElement;
            if (active && isEditable(active) && !downIsFor(active)) {
                setTimeout(() => {
                    if (document.activeElement === active) {
                        forceDismiss(active);
                    }
                }, 50);
            }
        },
        true
    );

    document.addEventListener(
        'focusin',
        (e) => {
            const el = e.target;
            if (!isEditable(el)) return;

            if (downIsFor(el)) {
                log('放行：', el);
                return;
            }

            log('拦截非预期焦点：', el);

            requestAnimationFrame(() => {
                if (document.activeElement === el) {
                    forceDismiss(el);
                }
            });

            setTimeout(() => {
                if (document.activeElement === el) {
                    forceDismiss(el);
                }
            }, 100);
        },
        true
    );

    log('Keyboard Guard 已启动');
})();
