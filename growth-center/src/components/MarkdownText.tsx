'use client';

import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  // Match **bold**, *italic*, or `inline code`
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-[#171717]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={`i-${keyIdx++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={`c-${keyIdx++}`}
          className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono text-[12px] text-[#171717]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export function MarkdownText({ content }: { content: string }) {
  // Split fenced code blocks first so internal lines stay intact
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-[13.5px] leading-[1.6] text-[#171717]">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const inner = segment.slice(3, -3).trim();
          const firstNewline = inner.indexOf('\n');
          const hasLang = firstNewline > 0 && !inner.slice(0, firstNewline).includes(' ');
          const lang = hasLang ? inner.slice(0, firstNewline).trim() : '';
          const code = hasLang ? inner.slice(firstNewline + 1) : inner;

          return (
            <div
              key={`code-${segIdx}`}
              className="overflow-hidden rounded-lg border border-[#EAEAEA] bg-[#171717] text-[#F7F7F5]"
            >
              {lang ? (
                <div className="border-b border-white/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  {lang}
                </div>
              ) : null}
              <pre className="thin-scroll overflow-x-auto p-3 font-mono text-[12px] leading-relaxed">
                <code>{code}</code>
              </pre>
            </div>
          );
        }

        const blocks = segment.split(/\n{2,}/).filter((b) => b.trim().length > 0);
        return (
          <React.Fragment key={`seg-${segIdx}`}>
            {blocks.map((block, bIdx) => {
              const lines = block.split('\n').filter((l) => l.trim().length > 0);

              // Headings
              if (lines.length === 1 && /^#{1,3}\s+/.test(lines[0])) {
                const text = lines[0].replace(/^#{1,3}\s+/, '');
                return (
                  <p key={`h-${bIdx}`} className="pt-1 text-[13.5px] font-semibold text-[#171717]">
                    {renderInline(text)}
                  </p>
                );
              }

              // Unordered list
              if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
                return (
                  <ul key={`ul-${bIdx}`} className="list-disc space-y-1 pl-4 text-[#262626]">
                    {lines.map((item, liIdx) => (
                      <li key={liIdx}>{renderInline(item.replace(/^\s*[-*•]\s+/, ''))}</li>
                    ))}
                  </ul>
                );
              }

              // Ordered list
              if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
                return (
                  <ol key={`ol-${bIdx}`} className="list-decimal space-y-1 pl-4 text-[#262626]">
                    {lines.map((item, liIdx) => (
                      <li key={liIdx}>{renderInline(item.replace(/^\s*\d+[.)]\s+/, ''))}</li>
                    ))}
                  </ol>
                );
              }

              // Mixed lines paragraph (supports line breaks & inline bullets gracefully)
              return (
                <div key={`p-${bIdx}`} className="space-y-1">
                  {lines.map((line, lIdx) => {
                    if (/^\s*[-*•]\s+/.test(line)) {
                      return (
                        <div key={lIdx} className="flex gap-2 pl-1">
                          <span className="text-[#737373]">•</span>
                          <span>{renderInline(line.replace(/^\s*[-*•]\s+/, ''))}</span>
                        </div>
                      );
                    }
                    if (/^#{1,3}\s+/.test(line)) {
                      return (
                        <p key={lIdx} className="pt-1 font-semibold text-[#171717]">
                          {renderInline(line.replace(/^#{1,3}\s+/, ''))}
                        </p>
                      );
                    }
                    return <p key={lIdx}>{renderInline(line)}</p>;
                  })}
                </div>
              );
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
}
