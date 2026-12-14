// autocomplete.js 的单元测试：node --test tests/
const assert = require("node:assert");
const { test } = require("node:test");
const path = require("node:path");

function loadLib(file) {
    const src = require("node:fs").readFileSync(path.join(__dirname, "..", file), "utf8")
        .replace(/^\.pragma library\s*$/m, "");
    const mod = { exports: {} };
    new Function("module", "exports", src)(mod, mod.exports);
    return mod.exports;
}

const Autocomplete = loadLib("autocomplete.js");

test("updateBuffer: буквы накапливаются", () => {
    let b = "";
    for (const ch of ["п", "р", "и", "в"])
        b = Autocomplete.updateBuffer(b, { k: "char", l: ch });
    assert.strictEqual(b, "прив");
});

test("updateBuffer: латиница тоже накапливается, регистр не важен", () => {
    assert.strictEqual(Autocomplete.updateBuffer("", { k: "char", l: "Q" }), "q");
    assert.strictEqual(Autocomplete.updateBuffer("q", { k: "char", l: "w" }), "qw");
});

test("updateBuffer: Backspace убирает символ, пустой буфер не ломается", () => {
    assert.strictEqual(Autocomplete.updateBuffer("прив", { k: "key", l: "Backspace", c: 14 }), "при");
    assert.strictEqual(Autocomplete.updateBuffer("", { k: "key", l: "Backspace", c: 14 }), "");
});

test("updateBuffer: пробел и Enter закрывают слово", () => {
    assert.strictEqual(Autocomplete.updateBuffer("прив", { k: "space", l: "" }), "");
    assert.strictEqual(Autocomplete.updateBuffer("прив", { k: "key", l: "Enter", c: 28 }), "");
});

test("updateBuffer: модификаторы слово не сбрасывают", () => {
    assert.strictEqual(Autocomplete.updateBuffer("прив", { k: "key", l: "Ctrl", c: 29 }), "прив");
    assert.strictEqual(Autocomplete.updateBuffer("прив", { k: "shift", l: "Shift" }), "прив");
});

test("updateBuffer: знак препинания сбрасывает слово", () => {
    assert.strictEqual(Autocomplete.updateBuffer("прив", { k: "char", l: "," }), "");
});

test("suggest: префикс, порядок частот и лимит", () => {
    const words = ["привет", "приветствие", "приз", "провод"];
    assert.deepStrictEqual(Autocomplete.suggest(words, "при", 2), ["привет", "приветствие"]);
    assert.deepStrictEqual(Autocomplete.suggest(words, "при", 10), ["привет", "приветствие", "приз"]);
});

test("suggest: сам префикс не предлагается, пустой префикс ничего не даёт", () => {
    assert.deepStrictEqual(Autocomplete.suggest(["дом", "домашний"], "дом", 5), ["домашний"]);
    assert.deepStrictEqual(Autocomplete.suggest(["дом"], "", 5), []);
});

test("suffixFor: только недостающий хвост", () => {
    assert.strictEqual(Autocomplete.suffixFor("привет", "при"), "вет");
    assert.strictEqual(Autocomplete.suffixFor("привет", "привет"), "");
    assert.strictEqual(Autocomplete.suffixFor("дом", "ма"), "");
});

test("словарь: файл на месте, слова в нижнем регистре, без дублей", () => {
    const fs = require("node:fs");
    const file = path.join(__dirname, "..", "autocomplete", "ru_words.txt");
    const words = fs.readFileSync(file, "utf8").split("\n").filter(Boolean);
    assert.ok(words.length > 1000, "словарь подозрительно маленький");
    assert.ok(words.every(w => /^[а-яё]+$/.test(w)), "в словаре есть слова не в нижнем регистре или с посторонними символами");
    assert.strictEqual(new Set(words).size, words.length, "в словаре есть дубли");
    assert.deepStrictEqual(Autocomplete.suggest(words, "прив", 3).length > 0, true);
});
