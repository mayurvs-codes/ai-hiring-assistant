const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46]; // "%PDF"
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04]; // "PK\x03\x04"

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_ENTRY_SIGNATURE = 0x02014b50;
const EOCD_MIN_BYTES = 22;
/** The end-of-central-directory record can be followed by a comment of up to this size. */
const EOCD_SEARCH_BYTES = EOCD_MIN_BYTES + 0xffff;
const CENTRAL_ENTRY_FIXED_BYTES = 46;

/** True when the first bytes match what the file extension claims, so a renamed file is caught. */
export function hasExpectedSignature(extension: string, data: Uint8Array): boolean {
  const magic = extension === ".pdf" ? PDF_MAGIC : extension === ".docx" ? ZIP_MAGIC : null;
  if (!magic || data.byteLength < magic.length) return false;
  return magic.every((byte, i) => data[i] === byte);
}

/**
 * Total uncompressed size the zip claims for its entries, read from the central directory
 * without inflating anything. Null if the directory cannot be found or is malformed.
 */
export function uncompressedZipSize(data: Uint8Array): number | null {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const searchFrom = Math.max(0, data.byteLength - EOCD_SEARCH_BYTES);

  let eocd = -1;
  for (let i = data.byteLength - EOCD_MIN_BYTES; i >= searchFrom; i--) {
    if (view.getUint32(i, true) === EOCD_SIGNATURE) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) return null;

  const entryCount = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);
  let total = 0;

  for (let n = 0; n < entryCount; n++) {
    if (offset + CENTRAL_ENTRY_FIXED_BYTES > data.byteLength) return null;
    if (view.getUint32(offset, true) !== CENTRAL_ENTRY_SIGNATURE) return null;
    total += view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    offset += CENTRAL_ENTRY_FIXED_BYTES + nameLength + extraLength + commentLength;
  }
  return total;
}

/** Reject if the work does not finish in time. The work itself is not cancelled. */
export function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Operation timed out.")), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}
