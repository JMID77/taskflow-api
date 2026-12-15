import { Injectable } from '@nestjs/common';
import { EntitySubscriberInterface, EventSubscriber, InsertEvent, UpdateEvent, DataSource } from 'typeorm';
import { BaseEntityTrack } from './entity.base';
import { RequestContext } from './request.context';

const SYSTEM_ACTOR_ID = 0;

@Injectable()
@EventSubscriber()
export class AuditSubscriberService implements EntitySubscriberInterface<BaseEntityTrack> {
    constructor(private readonly context: RequestContext, private readonly dataSource: DataSource) {
        dataSource.subscribers.push(this);
    }

    listenTo(): Function | string {
        return BaseEntityTrack;
    }

    beforeInsert(event: InsertEvent<BaseEntityTrack>): Promise<any> | void {
        const userId = this.context.get('userId') ?? SYSTEM_ACTOR_ID;

        if (event.entity) {
            event.entity.createBy = userId;
            event.entity.updateBy = userId;
        }
    }

    beforeUpdate(event: UpdateEvent<BaseEntityTrack>): Promise<any> | void {
        const userId = this.context.get('userId') ?? SYSTEM_ACTOR_ID;

        if (event.entity) {
            event.entity.updateBy = userId;
        }
    }
}
