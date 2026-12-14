// layouts/bilingual.js 的单元测试：node --test tests/
//
// 测的是键帽双语的判据：什么时候算俄文布局、俄文层和拉丁层怎么互换。
// 布局文件的字段覆盖另测一遍 —— 漏一个 ru，那个键在俄文下就永远是拉丁字母。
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

const Bilingual = loadLib("layouts/bilingual.js");

test("detectCyrillic: по имени группы, а не по индексу", () => {
    const names = ["English (US)", "Russian"];
    assert.strictEqual(Bilingual.detectCyrillic(names, 0), false);
    assert.strictEqual(Bilingual.detectCyrillic(names, 1), true);
    assert.strictEqual(Bilingual.detectCyrillic(["Русская"], 0), true);
    assert.strictEqual(Bilingual.detectCyrillic([], 0), false);
    assert.strictEqual(Bilingual.detectCyrillic(["English (US)"], 3), false);
});

test("view: без ru 键原样返回，角落留空", () => {
    const v = Bilingual.view({ l: "Backspace", c: 14 }, true);
    assert.strictEqual(v.l, "Backspace");
    assert.strictEqual(v.alt, "");
});

test("view: латиница активна → большая латинская, в углу кириллица", () => {
    const v = Bilingual.view({ l: "Q", c: 16, ru: "й" }, false);
    assert.strictEqual(v.l, "Q");
    assert.strictEqual(v.alt, "й");
});

test("view: кириллица активна → большая кириллица, в углу латиница, без верхнего ряда", () => {
    const v = Bilingual.view({ l: "Q", c: 16, ru: "й" }, true);
    assert.strictEqual(v.l, "й");
    assert.strictEqual(v.s, undefined);
    assert.strictEqual(v.alt, "Q");
});

test("view: русский ударный знак не теряет верхний ряд", () => {
    const v = Bilingual.view({ l: "[", s: "{", c: 26, ru: "х" }, true);
    assert.strictEqual(v.l, "х");
    assert.strictEqual(v.s, undefined);
    assert.strictEqual(v.alt, "[");
});

test("layouts: каждая латинская буква имеет русскую пару", () => {
    const codes = { };
    for (const file of ["layouts/phone.js", "layouts/kb75.js"]) {
        const Layout = loadLib(file);
        for (const page of Object.keys(Layout.rows)) {
            for (const entry of Layout.layoutFlat(page)) {
                const k = entry.key;
                if (k.k !== "char" || !/^[A-Z]$/.test(k.l || ""))
                    continue;
                assert.ok(k.ru, `${file} ${page}: у клавиши ${k.l} (c ${k.c}) нет ru`);
                assert.strictEqual(k.ru.length, 1, `${file}: ru у ${k.l} должен быть один символ`);
                assert.ok(/^[а-яё]$/.test(k.ru), `${file}: ru у ${k.l} должен быть строчной кириллицей`);
                codes[k.c] = k.ru;
            }
        }
    }
    // 抽样：几个容易写错的键位
    assert.strictEqual(codes[16], "й");
    assert.strictEqual(codes[30], "ф");
    assert.strictEqual(codes[50], "ь");
});
