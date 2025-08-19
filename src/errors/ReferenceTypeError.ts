/**
 * ReferenceTypeError
 * @description This error is used to handle reference type errors
 * @extends Error
 * @param message
 */
export class ReferenceTypeError extends Error {
  /**
   * Constructor
   * @param message
   */
  constructor(message?: string) {
    super(message);
  }
}
