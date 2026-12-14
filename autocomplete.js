.pragma library

// Локальное автодополнение для раскладки без fcitx5.
// Словарь — список слов в порядке убывания частоты (autocomplete/ru_words.txt),
// поэтому «лучшие» подсказки это просто первые совпадения по префиксу.
//
// Чистые функции: логика буфера и ранжирование тестируются node --test без QML.

// Модификаторы не меняют текущее слово
const MODIFIER_CODES = [29, 56, 125, 58];
// Backspace: убирает последний символ
const BACKSPACE_CODE = 14;

// Обновление «текущего слова» по нажатой клавише.
// buffer — уже набранный префикс; keyData — то, что отдаёт Key.qml (k / l / c).
function updateBuffer(buffer, keyData) {
    const b = buffer || "";
    if (!keyData)
        return b;

    const k = keyData.k || "char";
    const label = typeof keyData.l === "string" ? keyData.l : "";

    if (k === "space")
        return "";

    if (k === "shift" || k === "fn" || k === "page" || k === "stub")
        return b;

    if (k === "key") {
        if (keyData.c === BACKSPACE_CODE)
            return b.length > 0 ? b.slice(0, -1) : "";

        if (MODIFIER_CODES.indexOf(keyData.c) >= 0)
            return b;

        // 回车 / Tab / Esc / 方向键 / Del 等：单词到此为止
        return "";
    }

    // 字母累积；标点、数字打断单词（补全只做纯字母前缀）
    if (!/^[A-Za-zА-Яа-яЁё]$/.test(label))
        return "";

    if (b.length >= 32)
        return b;

    return b + label.toLowerCase();
}

// Префикс → до limit  дополнений (сам префикс не включается).
function suggest(words, prefix, limit) {
    const p = (prefix || "").toLowerCase();
    const max = limit && limit > 0 ? limit : 6;
    if (p.length < 1 || !words || words.length === 0)
        return [];

    const out = [];
    for (let i = 0; i < words.length && out.length < max; i++) {
        const w = words[i];
        if (w.length <= p.length)
            continue;
        if (w.startsWith(p))
            out.push(w);
    }
    return out;
}

// Остаток, который нужно добрать, чтобы получить word из prefix
function suffixFor(word, prefix) {
    const w = word || "";
    const p = prefix || "";
    return w.length > p.length && w.startsWith(p) ? w.slice(p.length) : "";
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        updateBuffer: updateBuffer,
        suggest: suggest,
        suffixFor: suffixFor
    };
}
