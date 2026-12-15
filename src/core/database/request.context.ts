import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';

type RequestContextKey = 'requestId' | 'userId';
type RequestContextValue = string | number;

@Injectable()
export class RequestContext {
    private readonly storage = new AsyncLocalStorage<Map<RequestContextKey, RequestContextValue>>();

    run(callback: () => void) {
        this.storage.run(new Map(), callback);
    }

    set(key: 'requestId', value: string): void;
    set(key: 'userId', value: number): void;
    set(key: RequestContextKey, value: RequestContextValue): void {
        this.storage.getStore()?.set(key, value);
    }

    get(key: 'requestId'): string | undefined;
    get(key: 'userId'): number | undefined;
    get(key: RequestContextKey): RequestContextValue | undefined {
        return this.storage.getStore()?.get(key);
    }
}
