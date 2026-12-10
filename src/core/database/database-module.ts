import { Global, Module } from "@nestjs/common";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { AuditSubscriberService } from "./audit-subscriber.track";
import { RequestContext } from "./request.context";
import { RequestContextInterceptor } from "./request.context-interceptor";

@Global()
@Module({
    providers: [
        RequestContext,
        AuditSubscriberService,
        RequestContextInterceptor,
        {
            provide: APP_INTERCEPTOR,
            useClass: RequestContextInterceptor
        }
    ],
    exports: [
        RequestContext,
        RequestContextInterceptor,
    ],
})
export class DatabaseCommonModule {}