(function () {
    'use strict';

    function isEditableNode(el) {
        if (!el || el.nodeType !== 1) return false;

        const tag = el.tagName;

        if (tag === 'TEXTAREA') {
            return !el.disabled && !el.readOnly;
        }

        if (tag === 'INPUT') {
            const type = (el.type || 'text').toLowerCase();
            const bad = [
                'button', 'submit', 'checkbox', 'radio',
                'range', 'color', 'file', 'image', 'reset'
            ];
            if (bad.includes(type)) return false;
            return !el.disabled && !el.readOnly;
        }

        if (el.isContentEditable === true) {
            return true;
        }

        return false;
    }

    // 只看被点的元素自己，或者它往上的父级。
    // 不会往下面乱翻，避免又把旁边的东西当成输入框。
    function getEditableFromTarget(target) {
        let node = target;

        while (node && node !== document.documentElement) {
            if (isEditableNode(node)) {
                return node;
            }
            node = node.parentElement;
        }

        return null;
    }

    function shouldBlock(e) {
        if (!e) return false;

        const target = e.target;
        const editable = getEditableFromTarget(target);

        // 明确在输入框里：放行，什么都不做。
        if (editable) return false;

        // 其他地方：全部拦。
        return true;
    }

    function blockIfNeeded(e) {
        if (!shouldBlock(e)) return;

        try {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
        } catch (_) {}
    }

    // 尽量在浏览器决定弹键盘之前处理。
    window.addEventListener('touchstart', blockIfNeeded, {
        capture: true,
        passive: false
    });

    window.addEventListener('pointerdown', blockIfNeeded, {
        capture: true,
        passive: false
    });

    window.addEventListener('mousedown', blockIfNeeded, {
        capture: true,
        passive: false
    });

    // 挡一下脚本主动调用 .focus() 的情况。
    // 如果是输入框，照常放行。
    try {
        const originalFocus = HTMLElement.prototype.focus;

        HTMLElement.prototype.focus = function () {
            if (isEditableNode(this)) {
                return originalFocus.apply(this, arguments);
            }

            // 不是输入框，就不让它聚焦。
            return undefined;
        };
    } catch (_) {}
})();
