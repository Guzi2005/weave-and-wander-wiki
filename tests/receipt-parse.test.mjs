import test from "node:test";
import assert from "node:assert/strict";
import { parseReceipts } from "../public/experience/receipt/parse.js";

const json = (value) => JSON.stringify(value);

function captureError(fn) {
  try {
    fn();
  } catch (error) {
    return error;
  }
  assert.fail("预期抛出错误");
}

function assertChineseError(fn, pattern) {
  const error = captureError(fn);
  assert.ok(error instanceof Error);
  assert.match(error.message, /[\u4e00-\u9fff]/);
  if (pattern) {
    assert.match(error.message, pattern);
  }
  return error;
}

test("解析裸数组并规范化文本与标签", () => {
  const input = json([
    { text: "  第一项  ", tag: "  资源  ", todo: false },
    { text: "第二项", tag: " 待办 " },
  ]);

  assert.deepEqual(parseReceipts(input), [
    { text: "第一项", tag: "资源", todo: false },
    { text: "第二项", tag: "待办", todo: true },
  ]);
});

test("解析 {receipts} 顶层并忽略未知字段", () => {
  const input = json({
    receipts: [
      {
        text: "  内容  ",
        tag: " 标签 ",
        todo: true,
        id: "ignored",
        tags: ["ignored"],
        nested: { ignored: true },
      },
    ],
    total: 1,
    meta: { ignored: true },
  });

  const result = parseReceipts(input);
  assert.deepEqual(result, [{ text: "内容", tag: "标签", todo: true }]);
  assert.deepEqual(Object.keys(result[0]), ["text", "tag", "todo"]);
});

test("容忍包裹整个 JSON 的 markdown 代码围栏", () => {
  const body = json([{ text: "围栏内容", tag: " 待办 " }]);
  const expected = [{ text: "围栏内容", tag: "待办", todo: true }];
  const inputs = [
    `\`\`\`json\n${body}\n\`\`\``,
    `\`\`\`\n${body}\n\`\`\``,
    `\`\`\`JSON\r\n${body}\r\n\`\`\``,
    `  \`\`\`json\n${body}\n\`\`\`  `,
    `~~~json\n${body}\n~~~`,
    `\`\`\`json\n${json({ receipts: [{ text: "围栏内容", tag: "待办" }] })}\n\`\`\``,
  ];

  for (const input of inputs) {
    assert.deepEqual(parseReceipts(input), expected);
  }

  assertChineseError(
    () => parseReceipts(`\`\`\`json\n${body}`),
    /JSON/,
  );
  assertChineseError(
    () => parseReceipts(`\`\`\`json\n${body}\n\`\`\`\n尾随文字`),
    /JSON/,
  );
});

test("tag 与 todo 的缺省规则", () => {
  const cases = [
    [{ text: "仅文本" }, { text: "仅文本", tag: "资源", todo: false }],
    [{ text: "资源", todo: false }, { text: "资源", tag: "资源", todo: false }],
    [{ text: "待办", todo: true }, { text: "待办", tag: "待办", todo: true }],
    [{ text: "标签待办", tag: " 待办 " }, { text: "标签待办", tag: "待办", todo: true }],
    [{ text: "标签资源", tag: " 资源 " }, { text: "标签资源", tag: "资源", todo: false }],
    [{ text: "自定义标签", tag: " 灵感 " }, { text: "自定义标签", tag: "灵感", todo: false }],
    [{ text: "显式一", tag: "资源", todo: true }, { text: "显式一", tag: "资源", todo: true }],
    [{ text: "显式二", tag: "待办", todo: false }, { text: "显式二", tag: "待办", todo: false }],
  ];

  for (const [item, expected] of cases) {
    assert.deepEqual(parseReceipts(json([item])), [expected]);
  }
});

test("回执数量边界为 1 至 50 项", () => {
  const makeItems = (count) =>
    json(Array.from({ length: count }, (_, index) => ({ text: `项目 ${index}` })));

  assert.equal(parseReceipts(makeItems(1)).length, 1);
  assert.equal(parseReceipts(makeItems(50)).length, 50);

  assertChineseError(() => parseReceipts(makeItems(51)), /50/);
  assertChineseError(() => parseReceipts("[]"), /至少/);
  assertChineseError(() => parseReceipts(json({ receipts: [] })), /至少/);
});

test("输入长度上限为 240000 个 UTF-16 码元", () => {
  const base = json([{ text: "a" }]);
  const exact = base + " ".repeat(240000 - base.length);

  assert.equal(exact.length, 240000);
  assert.deepEqual(parseReceipts(exact), [{ text: "a", tag: "资源", todo: false }]);

  assert.equal((exact + " ").length, 240001);
  assertChineseError(() => parseReceipts(exact + " "), /240000/);
});

test("text 去空白后最多 4000 个 UTF-16 码元", () => {
  const emoji = "😀";
  assert.equal(emoji.length, 2);

  const exact = "a".repeat(4000);
  const padded = `  ${exact}  `;
  assert.equal(parseReceipts(json([{ text: exact }]))[0].text.length, 4000);
  assert.equal(parseReceipts(json([{ text: padded }]))[0].text.length, 4000);
  assert.equal(
    parseReceipts(json([{ text: emoji.repeat(2000) }]))[0].text.length,
    4000,
  );

  assertChineseError(() => parseReceipts(json([{ text: "a".repeat(4001) }])), /4000/);
  assertChineseError(
    () => parseReceipts(json([{ text: emoji.repeat(2001) }])),
    /4000/,
  );
});

test("tag 去空白后最多 20 个 UTF-16 码元且不含换行", () => {
  const emoji = "😀";
  const exactTag = "标".repeat(20);

  assert.equal(parseReceipts(json([{ text: "a", tag: exactTag }]))[0].tag.length, 20);
  assert.equal(
    parseReceipts(json([{ text: "a", tag: `  ${exactTag}  ` }]))[0].tag.length,
    20,
  );
  assert.equal(
    parseReceipts(json([{ text: "a", tag: emoji.repeat(10) }]))[0].tag.length,
    20,
  );

  assertChineseError(
    () => parseReceipts(json([{ text: "a", tag: "标".repeat(21) }])),
    /20/,
  );
  assertChineseError(
    () => parseReceipts(json([{ text: "a", tag: emoji.repeat(11) }])),
    /20/,
  );
  assertChineseError(
    () => parseReceipts(json([{ text: "a", tag: "第一行\n第二行" }])),
    /换行/,
  );
  assertChineseError(
    () => parseReceipts(json([{ text: "a", tag: "第一行\r第二行" }])),
    /换行/,
  );
  assertChineseError(
    () => parseReceipts(json([{ text: "a", tag: "第一行\u2028第二行" }])),
    /换行/,
  );
});

test("非字符串输入与 JSON / 顶层结构错误", () => {
  for (const value of [undefined, null, 1, true, [], {}, () => {}]) {
    assertChineseError(() => parseReceipts(value), /字符串/);
  }

  assertChineseError(() => parseReceipts(""), /为空/);
  assertChineseError(() => parseReceipts("  \n\t "), /为空/);
  assertChineseError(() => parseReceipts('[{"text":"a"},]'), /JSON/);

  for (const value of [
    "null",
    '"文本"',
    "42",
    "true",
    "{}",
    '{"receipts":"不是数组"}',
    '{"receipts":null}',
    '{"items":[{"text":"a"}]}',
  ]) {
    assertChineseError(() => parseReceipts(value), /顶层|JSON/);
  }
});

test("单项字段错误与整批失败", () => {
  for (const item of [null, [], "文本", 1, true]) {
    assertChineseError(() => parseReceipts(json([item])), /第 1 项/);
  }

  const badText = [
    {},
    { text: null },
    { text: 1 },
    { text: [] },
    { text: "" },
    { text: "  \n\t " },
  ];
  for (const item of badText) {
    assertChineseError(() => parseReceipts(json([item])), /text/);
  }

  const badTags = [
    { text: "a", tag: null },
    { text: "a", tag: 1 },
    { text: "a", tag: "" },
    { text: "a", tag: "   " },
    { text: "a", tag: "a\nb" },
  ];
  for (const item of badTags) {
    assertChineseError(() => parseReceipts(json([item])), /tag/);
  }

  const badTodos = [
    { text: "a", todo: "true" },
    { text: "a", todo: 1 },
    { text: "a", todo: null },
    { text: "a", todo: [] },
  ];
  for (const item of badTodos) {
    assertChineseError(() => parseReceipts(json([item])), /todo/);
  }

  assertChineseError(
    () => parseReceipts(json([{ text: "有效" }, { text: "" }])),
    /第 2 项/,
  );
});

test("错误信息不回显输入内容", () => {
  const secret = "PRIVATE_CONTENT_8f2c";
  const badInputs = [
    `{"receipts":[{"text":"${secret}"`,
    json([{ text: secret, tag: `${secret}\nX` }]),
    json([{ text: secret, todo: secret }]),
    json([{ text: "有效" }, { text: secret, todo: "否" }]),
    json([{ text: `${secret}${"x".repeat(4001)}` }]),
    json([{ text: "有效", tag: secret.repeat(2) }]),
    `{"receipts":[${secret}]}`,
  ];

  for (const badInput of badInputs) {
    const error = assertChineseError(() => parseReceipts(badInput));
    assert.ok(!error.message.includes(secret), `错误信息泄露了内容：${error.message}`);
  }
});
