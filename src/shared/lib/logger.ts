type LogLevel = "info" | "warn" | "error" | "debug"

interface LogContext {
  [key: string]: any
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === "development"
  private isProduction = process.env.NODE_ENV === "production"

  private formatMessage(level: LogLevel, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString()
    const contextStr = context ? ` ${JSON.stringify(context)}` : ""
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${contextStr}`
  }

  info(message: string, context?: LogContext): void {
    if (this.isDevelopment) {
      console.info(this.formatMessage("info", message, context))
    }
  }

  warn(message: string, context?: LogContext): void {
    console.warn(this.formatMessage("warn", message, context))
  }

  error(error: Error | string, context?: LogContext): void {
    const message = error instanceof Error ? error.message : error
    const errorContext = error instanceof Error ? { ...context, stack: error.stack } : context

    console.error(this.formatMessage("error", message, errorContext))

    // In production, send to error tracking service (e.g., Sentry)
    if (this.isProduction) {
      this.sendToErrorTracking(error, errorContext)
    }
  }

  debug(message: string, context?: LogContext): void {
    if (this.isDevelopment) {
      console.debug(this.formatMessage("debug", message, context))
    }
  }

  private sendToErrorTracking(error: Error | string, context?: LogContext): void {
    // TODO: Integrate with Sentry or other error tracking service
    // Example: Sentry.captureException(error, { extra: context })
  }
}

export const logger = new Logger()
