import { Catch, HttpException, type ArgumentsHost } from "@nestjs/common";
import { BaseExceptionFilter, HttpAdapterHost } from "@nestjs/core";
import type { JournalApiError } from "@aurea/domain";

@Catch()
export class JournalExceptionFilter extends BaseExceptionFilter {
  constructor(private readonly adapterHost: HttpAdapterHost) {
    super(adapterHost.httpAdapter);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<{ url: string }>();
    if (!/^\/api\/journals(?:\/|\?|$)/i.test(request.url)) {
      super.catch(exception, host);
      return;
    }
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : this.parserStatus(exception);
    const defaults: Record<number, [string, string]> = {
      400: ["INVALID_JSON", "Invalid JSON request."],
      404: ["NOT_FOUND", "Not found."],
      413: ["PAYLOAD_TOO_LARGE", "Request body is too large."],
      415: ["UNSUPPORTED_MEDIA_TYPE", "Use application/json."],
      503: ["PERSISTENCE_UNAVAILABLE", "Journal persistence is unavailable."],
    };
    const [code, message] = defaults[status] ?? [
      "INTERNAL_ERROR",
      "An internal error occurred.",
    ];
    const body: JournalApiError = { statusCode: status, code, message };
    if (exception instanceof HttpException && status < 500) {
      const response = exception.getResponse();
      if (
        typeof response === "object" &&
        "code" in response &&
        "message" in response
      ) {
        // Only our application exceptions contain a code and safe messages.
        Object.assign(body, response);
      }
    }
    this.adapterHost.httpAdapter.reply(http.getResponse(), body, status);
  }

  private parserStatus(exception: unknown): number {
    if (exception && typeof exception === "object" && "type" in exception) {
      if (exception.type === "entity.too.large") return 413;
      if (exception.type === "entity.parse.failed") return 400;
    }
    return 500;
  }
}
