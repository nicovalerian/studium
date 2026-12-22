import { extractTextFromPdf, wasTruncated as pdfTruncated } from './pdf';
import { extractTextFromDocx, wasTruncated as docxTruncated } from './docx';
import type { FileType } from './limits';

interface ExtractionResult {
  text: string;
  wasTruncated: boolean;
}

export async function extractText(buffer: ArrayBuffer, fileType: FileType): Promise<ExtractionResult> {
  let text: string;

  if (fileType === 'pdf') {
    text = await extractTextFromPdf(buffer);
    return { text, wasTruncated: pdfTruncated(text) };
  }

  text = await extractTextFromDocx(buffer);
  return { text, wasTruncated: docxTruncated(text) };
}
