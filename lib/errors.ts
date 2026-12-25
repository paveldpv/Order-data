import { NextResponse } from 'next/server';

export class AppError extends Error {
  constructor(message: string, public status: number = 500) {
    super(message);
    this.name = 'AppError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Не найдено') {
    super(message, 404);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Доступ запрещён') {
    super(message, 403);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Не авторизован') {
    super(message, 401);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Ошибка валидации') {
    super(message, 400);
  }
}

export class errorWinston extends Error {
  public readonly originalError: unknown;
  public readonly context: Record<string, unknown>;

  constructor(originalError: unknown, context: Record<string, unknown> = {}) {
    const message =
      originalError instanceof Error ? originalError.message : String(originalError);
    super(message);
    this.name = 'errorWinston';
    this.originalError = originalError;
    this.context = context;
    // Сейчас заглушка —console.error. Winston подключим позже.
    console.error(`[errorWinston] ${message}`, JSON.stringify(context));
  }

  static toResponse(error: unknown) {
    const status = error instanceof AppError ? error.status : 500;
    const message = error instanceof Error ? error.message : 'Ошибка сервера';
    return NextResponse.json({ error: message }, { status });
  }
}