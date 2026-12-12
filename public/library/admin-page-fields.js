import {institutionTypes} from './institution-categories.js';

export const PAGE_TYPES = ['网站', '展览', '展品', '技艺', '机构', '图书', '页面'];
export const PAGE_CATEGORIES = {
  网站: ['综合平台', '馆藏数据库', '学术资源', '图像资源', '其他'],
  展览: ['常设展', '临时展', '线上展', '其他'],
  展品: ['服装', '饰品', '布艺', '玩具', '工具', '纹样', '其他'],
  技艺: ['织造', '刺绣', '印染', '编结', '剪贴', '其他'],
  机构: [...institutionTypes, '其他'],
  图书: ['图录', '专著', '期刊', '手稿', '其他'],
  页面: ['专题', '民族', '地域', '服饰类别', '节日', '其他'],
};
export const PAGE_STATUSES = ['待整理', '待核实', '可录入', '已录入'];
export const TAG_COLORS = ['indigo', 'sage', 'rust', 'ochre', 'plum', 'teal', 'rose', 'slate'];

export function tagColor(label) {
  let hash = 0;
  for (const char of String(label)) hash = (hash * 31 + char.codePointAt(0)) >>> 0;
  return TAG_COLORS[hash % TAG_COLORS.length];
}
