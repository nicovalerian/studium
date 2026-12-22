import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { extractTextFromDocx } from './docx';

async function docx(text: string): Promise<ArrayBuffer> {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
  );
  zip.file(
    '_rels/.rels',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
  );
  zip.file(
    'word/document.xml',
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`
  );
  return zip.generateAsync({ type: 'arraybuffer' });
}

describe('extractTextFromDocx', () => {
  it('reads the text of a DOCX uploaded as an ArrayBuffer', async () => {
    expect(await extractTextFromDocx(await docx('The central executive stores nothing.'))).toContain(
      'central executive stores nothing'
    );
  });

  it('turns down an empty document', async () => {
    await expect(extractTextFromDocx(await docx(''))).rejects.toThrow('empty');
  });
});
