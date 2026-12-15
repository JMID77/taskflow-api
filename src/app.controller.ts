import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from '@nestjs/authentication';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@Public()
@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @ApiOperation({ summary: 'Check API availability.' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: { status: { type: 'string', example: 'Ok' } },
      required: ['status'],
    },
  })
  @Get("health")
  health(): {status: string} {
    const status= {status: "Ok"};

    return status;
  }
}
