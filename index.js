(function () {
    'use strict';

    function isEditable(el) {
        if (!el || el.nodeType !== 1) return false;

        const tag = el.tagName;

        if (tag === 'TEXTAREA') {
            return !el.disabled && !el.readOnly;
        }

        if (tag === 'INPUT') {
            const type = (el.type || 'text').toLowerCase();
            const notEditable = new Set([
                'button',
                'submit',
                'reset',
                'checkbox',
                'radio',
                'range',
                'color',
                'file',
                'image',
                'hidden'
            ]);

            if (notEditable.has(type)) return false;
            return !el.disabled && !el.readOnly;
        }

        return el.isContentEditable === true;
    }

    function findEditable(node) {
        let current = node;

        while (current && current !== document.documentElement) {
            if (isEditable(current)) {
                return current;
            }

            if (current.tagName === 'LABEL') {
                const direct = current.control;
                if (direct && isEditable(direct)) {
                    return direct;
                }

                if (current.htmlFor) {
                    const linked = document.getElementById(current.htmlFor);
                    if (linked && isEditable(linked)) {
                        return linked;
                    }
                }

                const inside = current.querySelector?.(
                    'input, textarea, [contenteditable]'
                );
                if (inside && isEditable(inside)) {
                    return inside;
                }
            }

            current = current.parentNode;
        }

        return null;
    }

    function isEditableTarget(target) {
        if (!target || target.nodeType !== 1) return false;
        if (target === document.body || target === document.documentElement) {
            return false;
        }

        return !!findEditable(target);
    }

    // 在焦点真正形成之前处理。
    // 这里没有 touchstart、pointerdown、click。
    document.addEventListener('focus', (event) => {
        const target = event.target;
        if (!target) return;

        if (
            target === document ||
            target === document.documentElement ||
            target === document.body
        ) {
            return;
        }

        // 明确属于可编辑内容：放行。
        if (isEditableTarget(target)) {
            return;
        }

        // 不是可编辑内容：只阻止它拿焦点。
        try {
            event.preventDefault();
            event.stopPropagation();
        } catch (_) {}
    }, true);

    // 如果是酒馆里的脚本主动调用 .focus()，也走同一套判断。
    try {
        const originalFocus = HTMLElement.prototype.focus;

        HTMLElement.prototype.focus = function () {
            if (isEditableTarget(this)) {
                return originalFocus.apply(this, arguments);
            }

            return undefined;
        };
    } catch (_) {}
})();
