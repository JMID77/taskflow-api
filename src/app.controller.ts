import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from '@nestjs/authentication';

@Public()
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get("health")
  health(): {status: string} {
    const status= {status: "Ok"};

    return status;
  }
}
