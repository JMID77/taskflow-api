import { Global, Module } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";
import { AuditSubscriberService } from "./audit-subscriber.track";
import { RequestContext } from "./request.context";
import { RequestContextInterceptor } from "./request.context-interceptor";
import { HttpExceptionFilter } from "../http/http-exception.filter";

@Global()
@Module({
    providers: [
        RequestContext,
        AuditSubscriberService,
        RequestContextInterceptor,
        {
            provide: APP_INTERCEPTOR,
            useClass: RequestContextInterceptor
        },
        {
            provide: APP_FILTER,
            useClass: HttpExceptionFilter,
        },
    ],
    exports: [
        RequestContext,
        RequestContextInterceptor,
    ],
})
export class DatabaseCommonModule {}