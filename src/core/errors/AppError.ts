export class AppError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class AdminNotEnrolledError extends AppError {
  constructor() {
    super(403, "Admin not enrolled. Please call POST /ca/admin/enroll first.");
  }
}

export class CaConnectionError extends AppError {
  constructor(message: unknown) {
    super(502, `Fabric CA Error: ${message}`);
  }
}

export class CaOperationError extends AppError {
  constructor(operation: string, message: unknown) {
    super(502, `Fabric CA ${operation} failed: ${message}`);
  }
}

export class IdentityNotFoundError extends AppError {
  constructor(projectId: string, userId: string) {
    super(404, `Identity ${userId} not found in project ${projectId}`);
  }
}
