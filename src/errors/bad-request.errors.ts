/**
 * BadRequestError
 * @description This error is used to handle bad requests
 */
export class BadRequestErrors extends Error {
  fields?: { field: string; message: string }[];

  /**
   * Constructor
   * @param message
   * @param fields
   */
  constructor(message: string, fields: { field: string; message: string }[]) {
    super(message);
    this.fields = fields;
  }

  /**
   * JSON response
   * @return {Object}
   */
  jsonResponse() {
    return {
      code: 400,
      error: this.message,
      errors: this.fields,
    };
  }
}
