export type FileType = 'pdf' | 'docx';

export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

export function getFileType(mimeType: string): FileType | null {
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
    return 'docx';
  return null;
}

/** Storage keys reject accents, brackets, # and non-Latin letters; the real name is in the row. */
export function storagePath(userId: string, documentId: string, fileType: FileType): string {
  return `${userId}/${documentId}/file.${fileType}`;
}
