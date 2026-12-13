import { Module } from "@nestjs/common";
import { MailService } from "./mail-service";
import { ConfigService } from "@nestjs/config";
import { Transporter, createTransport } from "nodemailer";


@Module({
    providers: [MailService],
    exports: [MailService],
})
export class MailModule {}