export class AttachmentTooLargeError extends Error {
  constructor(readonly sizeBytes: number) {
    super("File is larger than 25 MB");
    this.name = "AttachmentTooLargeError";
  }
}

export class UnreadableAttachmentError extends Error {
  constructor(cause?: unknown) {
    super("This file could not be read", { cause });
    this.name = "UnreadableAttachmentError";
  }
}
