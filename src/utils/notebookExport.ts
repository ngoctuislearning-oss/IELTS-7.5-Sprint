import { NotebookEntry } from '../types';

function escapeCsvCell(value: string): string {
  const safe = String(value ?? '').replace(/\r?\n/g, '\n');
  if (/[",\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildAnkiCsv(entries: NotebookEntry[]): string {
  // UTF-8 BOM ensures IPA phonetic characters render cleanly in Excel, Anki, and Quizlet
  const header = 'Front,Back,Tags';
  const rows = entries.map((entry) => {
    const front = [entry.term, entry.ipa].filter(Boolean).join('\n');
    const backParts = [
      entry.synonyms.length > 0 ? `Synonyms: ${entry.synonyms.join(', ')}` : '',
      entry.example ? `Example: ${entry.example}` : '',
      `Status: ${entry.status === 'mastered' ? 'Mastered' : 'Needs Review'}`,
    ].filter(Boolean);
    const cleanTag = entry.tag
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'IELTS';
    return [escapeCsvCell(front), escapeCsvCell(backParts.join('\n')), escapeCsvCell(cleanTag)].join(',');
  });
  return '\uFEFF' + [header, ...rows].join('\r\n');
}

export function buildMarkdownNotes(entries: NotebookEntry[]): string {
  const needsReview = entries.filter((e) => e.status === 'needs_review');
  const mastered = entries.filter((e) => e.status === 'mastered');

  const formatEntry = (entry: NotebookEntry, idx: number) => {
    const lines = [
      `### ${idx + 1}. ${entry.term}${entry.ipa ? ` \`${entry.ipa}\`` : ''}`,
      `- **Tag:** ${entry.tag}`,
    ];
    if (entry.synonyms.length > 0) {
      lines.push(`- **Synonyms:** ${entry.synonyms.join(', ')}`);
    }
    if (entry.example) {
      lines.push(`- **Example:** ${entry.example}`);
    }
    return lines.join('\n');
  };

  const sections: string[] = [
    '# IELTS 7.5 Vocabulary & Phrase Notebook',
    `Exported on ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · ${entries.length} entries`,
    '',
  ];

  if (needsReview.length > 0) {
    sections.push(`## Needs Review (${needsReview.length})`, '');
    needsReview.forEach((e, idx) => {
      sections.push(formatEntry(e, idx), '');
    });
  }

  if (mastered.length > 0) {
    sections.push(`## Mastered (${mastered.length})`, '');
    mastered.forEach((e, idx) => {
      sections.push(formatEntry(e, idx), '');
    });
  }

  return sections.join('\n');
}

export function buildPlainTextCards(entries: NotebookEntry[]): string {
  return entries
    .map((entry, idx) => {
      const parts = [
        `${idx + 1}. ${entry.term}${entry.ipa ? ` (${entry.ipa})` : ''} [${entry.tag}]`,
        entry.synonyms.length > 0 ? `   Synonyms: ${entry.synonyms.join(', ')}` : '',
        entry.example ? `   Example: ${entry.example}` : '',
      ].filter(Boolean);
      return parts.join('\n');
    })
    .join('\n\n');
}

export function triggerTextDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
