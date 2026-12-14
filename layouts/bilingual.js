.pragma library

// 双语键帽：大字跟当前 xkb 布局走，另一套字缩在键帽角落。
//
// 布局数据里的字段：
//   l / s  —— 拉丁（英文）层的下档 / 上档
//   ru     —— 西里尔（俄文）层的下档；只写小写，大小写交给 upperMode 定
//
// 只有带 ru 的键参与切换：字母键，以及俄文下档和英文不同的标点键（[ ] ; ' , . / `）。
// 其余键（Backspace / Esc / 功能键 / 数字行）原样返回，不受影响。
//
// 俄文层不单独给上档：真实 Shift 按住时 xkb 自己会给大写或 ru 的上档符号，
// 这里再画一份小字只会和 Shift 键帽上的大字打架。

// 当前布局名是不是俄文。niri 的 KeyboardLayouts.names 就是 xkb 布局的描述
// （"English (US)" / "Russian"），按名字认语言，不去猜 index 的含义。
function detectCyrillic(names, idx) {
    const list = names || [];
    const name = list[idx];
    if (!name)
        return false;

    return /russ|рус/i.test(name);
}

function view(data, altAlphabet) {
    const src = data || {};
    const hasRu = src.ru !== undefined && src.ru !== "";
    if (!hasRu) {
        return {
            "l": src.l,
            "s": src.s,
            "alt": ""
        };
    }
    if (altAlphabet) {
        return {
            "l": src.ru,
            "s": undefined,
            "alt": src.l || ""
        };
    }
    return {
        "l": src.l,
        "s": src.s,
        "alt": src.ru
    };
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        detectCyrillic: detectCyrillic,
        view: view
    };
}
