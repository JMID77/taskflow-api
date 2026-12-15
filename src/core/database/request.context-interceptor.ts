import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { RequestContext } from './request.context';

@Injectable()
export class RequestContextInterceptor implements NestInterceptor {
    constructor(private readonly context: RequestContext) { }

    intercept(context: ExecutionContext, next: CallHandler) {
        const req = context.switchToHttp().getRequest<{ user?: { id: number | string } }>();

        if (req.user) {
            const userId = Number(req.user.id);
            if (!Number.isSafeInteger(userId) || userId <= 0) {
                throw new Error('Authenticated user id is invalid for audit context');
            }
            this.context.set('userId', userId);
        }

        return next.handle();
    }
}
