(function () {
    'use strict';

    let box = null;
    let lastText = '';

    function makeBox() {
        if (box) return box;
        box = document.createElement('div');
        box.style = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            z-index: 999999;
            padding: 6px;
            background: rgba(0,0,0,0.8);
            color: #7CFC9A;
            font-size: 10px;
            line-height: 1.3;
            white-space: pre-wrap;
            word-break: break-all;
            pointer-events: none;
        `;
        document.documentElement.appendChild(box);
        return box;
    }

    function show(text) {
        if (text === lastText) return;
        lastText = text;
        makeBox().textContent = '[KG]\n' + text;
    }

    function short(el) {
        if (!el) return 'null';
        if (el === document.body) return 'body';
        if (el === document.documentElement) return 'html';

        let s = el.tagName ? el.tagName.toLowerCase() : String(el);
        if (el.id) s += '#' + el.id;
        if (el.className && typeof el.className === 'string') {
            s += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.');
        }
        return s;
    }

    function isEditable(el) {
        if (!el || el.nodeType !== 1) return false;
        const tag = el.tagName;
        if (tag === 'TEXTAREA') return true;
        if (tag === 'INPUT') {
            const type = (el.type || 'text').toLowerCase();
            return !['button','submit','checkbox','radio','range','color','file','image','reset'].includes(type);
        }
        return !!el.isContentEditable;
    }

    function describeAll() {
        const list = document.querySelectorAll('textarea, input, [contenteditable="true"], [tabindex]');
        const lines = [];

        list.forEach((el) => {
            const r = el.getBoundingClientRect();
            if (r.width === 0 && r.height === 0) return;
            lines.push(
                short(el) +
                ' | x=' + Math.round(r.x) +
                ' y=' + Math.round(r.y) +
                ' w=' + Math.round(r.width) +
                ' h=' + Math.round(r.height) +
                ' | editable=' + isEditable(el)
            );
        });

        return lines.slice(0, 8).join('\n') || '没有可见的可疑元素';
    }

    document.addEventListener('pointerdown', (e) => {
        const x = e.clientX;
        const y = e.clientY;

        let stack = [];
        try {
            stack = document.elementsFromPoint(x, y) || [];
        } catch (_) {
            const one = document.elementFromPoint(x, y);
            if (one) stack = [one];
        }

        const names = stack.slice(0, 6).map(short).join('\n← ');

        let found = null;
        for (const el of stack) {
            if (isEditable(el)) {
                found = el;
                break;
            }
        }

        let msg = '点到坐标：' + Math.round(x) + ',' + Math.round(y) + '\n';
        msg += '元素栈：\n' + names + '\n\n';

        if (found) {
            msg += '★ 栈里直接有输入框：' + short(found) + '\n\n';
        } else {
            msg += '栈里没有直接的输入框\n\n';
        }

        msg += '页面里的可疑元素：\n' + describeAll();
        show(msg);
    }, true);

    document.addEventListener('focusin', (e) => {
        const el = e.target;
        show('focusin：' + short(el) + '\neditable=' + isEditable(el) + '\n\n' + describeAll());
    }, true);

    show('已启动，点那道缝试试\n\n' + describeAll());
})();
