import {mediaFields} from './references.js';

const MAX_INPUT_LENGTH = 240000;
const MAX_ITEMS = 50;
const MAX_TEXT_LENGTH = 4000;
const MAX_TAG_LENGTH = 20;
const DEFAULT_TODO_TAG = "待办";
const DEFAULT_RESOURCE_TAG = "资源";

/**
 * Parse AI-generated receipt JSON pasted by a user.
 *
 * @param {string} input
 * @returns {{ text: string, tag: string, todo: boolean }[]}
 */
export function parseReceipts(input) {
  if (typeof input !== "string") {
    throw new Error("输入必须是字符串");
  }
  if (input.length > MAX_INPUT_LENGTH) {
    throw new Error("输入不能超过 240000 个字符");
  }

  const trimmedInput = input.trim();
  if (!trimmedInput) {
    throw new Error("输入不能为空");
  }

  let jsonText = trimmedInput;
  if (trimmedInput.startsWith("```") || trimmedInput.startsWith("~~~")) {
    const fenceMatch = /^(```|~~~)[^\r\n]*\r?\n([\s\S]*?)\r?\n[ \t]*\1$/.exec(trimmedInput);
    if (!fenceMatch) {
      throw new Error("JSON 格式无效");
    }
    jsonText = fenceMatch[2].trim();
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("JSON 格式无效");
  }

  let items;
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (
    parsed !== null &&
    typeof parsed === "object" &&
    Object.prototype.hasOwnProperty.call(parsed, "receipts") &&
    Array.isArray(parsed.receipts)
  ) {
    items = parsed.receipts;
  } else {
    throw new Error("顶层必须是数组或包含 receipts 数组的对象");
  }

  if (items.length === 0) {
    throw new Error("小票列表至少需要 1 项");
  }
  if (items.length > MAX_ITEMS) {
    throw new Error("小票列表不能超过 50 项");
  }

  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  return items.map((item, index) => {
    const position = index + 1;

    if (item === null || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`第 ${position} 项必须是对象`);
    }

    if (!hasOwn(item, "text") || typeof item.text !== "string") {
      throw new Error(`第 ${position} 项的 text 必须是非空字符串`);
    }
    const text = item.text.trim();
    if (!text) {
      throw new Error(`第 ${position} 项的 text 不能为空`);
    }
    if (text.length > MAX_TEXT_LENGTH) {
      throw new Error(`第 ${position} 项的 text 不能超过 4000 个字符`);
    }

    let tag;
    const hasTag = hasOwn(item, "tag");
    if (hasTag) {
      if (typeof item.tag !== "string") {
        throw new Error(`第 ${position} 项的 tag 必须是非空字符串`);
      }
      tag = item.tag.trim();
      if (!tag) {
        throw new Error(`第 ${position} 项的 tag 不能为空`);
      }
      if (/[\r\n\u2028\u2029]/.test(tag)) {
        throw new Error(`第 ${position} 项的 tag 不能包含换行`);
      }
      if (tag.length > MAX_TAG_LENGTH) {
        throw new Error(`第 ${position} 项的 tag 不能超过 20 个字符`);
      }
    }

    let todo;
    const hasTodo = hasOwn(item, "todo");
    if (hasTodo) {
      if (typeof item.todo !== "boolean") {
        throw new Error(`第 ${position} 项的 todo 必须是布尔值`);
      }
      todo = item.todo;
    }

    if (!hasTag) {
      tag = todo === true ? DEFAULT_TODO_TAG : DEFAULT_RESOURCE_TAG;
    }
    if (!hasTodo) {
      todo = tag === DEFAULT_TODO_TAG;
    }

    const {url,label,art}=item;
    return {text,tag,todo,...mediaFields({url,label,art})};
  });
}
