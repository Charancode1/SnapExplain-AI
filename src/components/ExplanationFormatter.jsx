import React from 'react';

function renderInlineFormatting(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={index}
          className="rounded bg-slate-100 px-1.5 py-0.5 text-[0.9em] font-medium text-indigo-700"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

export default function ExplanationFormatter({ content }) {
  const lines = content.split('\n');
  const blocks = [];
  let listItems = [];

  const flushList = (keyPrefix) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`${keyPrefix}-list`} className="my-3 space-y-2 pl-5 list-disc marker:text-indigo-400">
          {listItems.map((item, idx) => (
            <li key={idx} className="text-slate-700 leading-relaxed">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();

    if (!line) {
      flushList(`empty-${idx}`);
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    const numberedMatch = line.match(/^\d+\.\s+(.*)$/);

    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      return;
    }

    if (numberedMatch) {
      listItems.push(numberedMatch[1]);
      return;
    }

    flushList(`line-${idx}`);

    const headingMatch = line.match(/^#{1,3}\s+(.*)$/);
    if (headingMatch) {
      blocks.push(
        <h3 key={`h-${idx}`} className="mt-4 mb-2 text-base font-semibold text-slate-900 first:mt-0">
          {renderInlineFormatting(headingMatch[1])}
        </h3>
      );
      return;
    }

    blocks.push(
      <p key={`p-${idx}`} className="my-2.5 text-slate-700 leading-relaxed first:mt-0 last:mb-0">
        {renderInlineFormatting(line)}
      </p>
    );
  });

  flushList('end');

  return <div className="text-[15.5px] sm:text-base">{blocks}</div>;
}
