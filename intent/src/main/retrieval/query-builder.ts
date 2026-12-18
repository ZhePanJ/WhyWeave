// 创建时间：2026-12-18
// 创建者：pj
// 作用：由变更单元与收集到的证据生成混合检索查询词、路径与符号约束。

import type { ChangeUnit } from '../git/change-units';

export interface RetrievalQuery {
  text: string;
  terms: string[];
  keywords: string[];
  changedPaths: string[];
  symbols: string[];
}

// 输入变更单元与证据块，汇总路径、符号、关键词和用户输入生成检索查询结构。
export function buildRetrievalQuery(
  units: ChangeUnit[],
  evidence: WhyWeaveIntent.EvidenceChunk[],
): RetrievalQuery {
  const keywords = new Set<string>();
  const changedPaths = new Set<string>();
  const symbols = new Set<string>();
  for (const unit of units) {
    changedPaths.add(unit.path);
    for (const keyword of unit.keywords) keywords.add(keyword);
    for (const symbol of unit.symbols) {
      symbols.add(symbol.name);
      keywords.add(symbol.name);
    }
  }
  const userTexts = evidence
    .filter((chunk) => chunk.type === 'user_input' && chunk.content)
    .sort((a, b) => (a.roundIndex || 0) - (b.roundIndex || 0))
    .slice(-8)
    .map((chunk) => chunk.content)
    .join('\n')
    .slice(0, 6000);
  const textParts = [
    ...Array.from(changedPaths),
    ...Array.from(symbols),
    userTexts,
  ];
  const text = textParts.join('\n').slice(0, 12000);
  return {
    text,
    terms: Array.from(new Set(text.toLowerCase().match(/[a-z0-9_$]{2,}|[\u4e00-\u9fff]{2}/g) || [])).slice(0, 120),
    keywords: Array.from(keywords).slice(0, 160),
    changedPaths: Array.from(changedPaths),
    symbols: Array.from(symbols).slice(0, 120),
  };
}
