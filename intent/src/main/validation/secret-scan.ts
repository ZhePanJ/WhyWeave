// 创建时间：2026-12-18
// 创建者：pj
// 作用：在向第三方模型发送前扫描 Diff 与证据中的高置信度密钥模式，阻止敏感信息外发。

export interface SecretFinding {
  kind: string;
  count: number;
}

const SECRET_PATTERNS: Array<{ kind: string; regex: RegExp }> = [
  { kind: 'private_key', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { kind: 'aws_access_key', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { kind: 'github_token', regex: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g },
  { kind: 'openai_like_key', regex: /\bsk-[A-Za-z0-9_-]{20,}\b/g },
  { kind: 'slack_token', regex: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g },
  { kind: 'bearer_token', regex: /\bBearer\s+[A-Za-z0-9._-]{20,}\b/g },
  { kind: 'jwt', regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
  { kind: 'secret_assignment', regex: /(?:api[_-]?key|secret|password|access[_-]?token|auth[_-]?token)\s*[:=]\s*['"][^'"\s]{12,}['"]/gi },
];

// 输入待发送文本，返回命中的密钥类型与数量，不返回密钥原文。
export function scanSecrets(text: string): SecretFinding[] {
  if (typeof text !== 'string' || !text) return [];
  const findings: SecretFinding[] = [];
  for (const pattern of SECRET_PATTERNS) {
    pattern.regex.lastIndex = 0;
    const matches = text.match(pattern.regex);
    if (matches && matches.length > 0) findings.push({ kind: pattern.kind, count: matches.length });
  }
  return findings;
}

// 输入文本，返回是否命中任何高风险密钥模式。
export function containsSecret(text: string): boolean {
  return scanSecrets(text).length > 0;
}
