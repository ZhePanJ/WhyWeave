// 创建时间：2026-12-18
// 创建者：pj
// 作用：从项目资料存储读取手动上传的 Markdown，并生成带来源定位和哈希的统一证据块。

import { createHash } from 'node:crypto';
import type { MaterialsStore, MaterialRecord } from '../materials/store';
import { chunkMarkdown } from './markdown-chunker';

export interface MaterialEvidenceResult {
  chunks: WhyWeaveIntent.EvidenceChunk[];
  documents: number;
}

// 输入资料存储，读取全部上传的 .md 资料并切块；返回统一证据块列表与文档数量。
export async function collectMaterialEvidence(store: MaterialsStore): Promise<MaterialEvidenceResult> {
  const records = await store.list();
  const chunks: WhyWeaveIntent.EvidenceChunk[] = [];
  let documents = 0;
  for (const record of records) {
    const material = await store.read(record.id);
    if (!material) continue;
    documents += 1;
    const markdownChunks = chunkMarkdown(material.content);
    markdownChunks.forEach((chunk, index) => {
      chunks.push(buildMaterialChunk(record, chunk, index));
    });
  }
  return { chunks, documents };
}

// 输入资料记录、Markdown 块与序号，构造带 materialId 和内容哈希的证据块。
function buildMaterialChunk(
  record: MaterialRecord,
  chunk: ReturnType<typeof chunkMarkdown>[number],
  index: number,
): WhyWeaveIntent.EvidenceChunk {
  const id = `ev-doc-${createHash('sha256')
    .update(`project_doc|${record.id}|${chunk.lineStart}|${chunk.lineEnd}|${chunk.contentHash}|${index}`)
    .digest('hex')
    .slice(0, 16)}`;
  return {
    id,
    type: 'project_doc',
    sourceId: `material:${record.id}`,
    title: `${record.name} · ${chunk.title}`,
    headingPath: chunk.headingPath,
    path: record.name,
    lineStart: chunk.lineStart,
    lineEnd: chunk.lineEnd,
    content: chunk.content,
    contentHash: chunk.contentHash,
    metadata: {
      materialId: record.id,
      materialName: record.name,
      materialHash: record.contentHash,
      chunkIndex: index,
    },
  };
}
