export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const bad_request = (message, fields) => new ApiError(400, 'validation', message, fields);
export const unauthorized = (message = 'Log in to continue.') => new ApiError(401, 'unauthorized', message);
export const forbidden = (message = 'Only an admin can do this.') => new ApiError(403, 'forbidden', message);
export const not_found = (message = 'We could not find that item.') => new ApiError(404, 'not_found', message);
export const conflict = (message, fields) => new ApiError(409, 'conflict', message, fields);
