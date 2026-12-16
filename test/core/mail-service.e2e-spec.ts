import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../../src/app.module';
import { MailService } from '../../src/core/mail/mail-service';
import { ConfigService } from '@nestjs/config';


const MAILPIT_API = 'http://localhost:8025/api/v1';

// Mailpit stocke le mail très vite, mais pas forcément avant notre première lecture :
// on réessaie quelques fois avant d'abandonner.
async function waitForMail(to: string, attempts = 10) {
  for (let i = 0; i < attempts; i++) {
    const res = await fetch(`${MAILPIT_API}/search?query=${encodeURIComponent(`to:${to}`)}`);
    const data = await res.json();
    if (data.messages?.length > 0) {
      const id = data.messages[0].ID;
      const detail = await fetch(`${MAILPIT_API}/message/${id}`);
      return detail.json();
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
}

describe('MailService', () => {
  let app: INestApplication;
  let mailService: MailService;
  let frontendUrl: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    mailService = app.get(MailService);
    frontendUrl = app.get(ConfigService).get<string>('FRONTEND_URL');
  });

  afterAll(async () => {
    await app.close();
  });

  it('envoie le mail de vérification avec le lien et le jeton', async () => {
    const to = `test-mail-${Date.now()}@example.com`;
    const token = 'abc123';

    await mailService.sendVerificationEmail(to, token);

    const mail = await waitForMail(to);
    expect(mail).not.toBeNull();
    expect(mail.Subject).toBe('Confirmez votre adresse email');
    expect(mail.To[0].Address).toBe(to);
    expect(mail.Text).toContain(`${frontendUrl}/verify-email?token=${token}`);
    expect(mail.HTML).toContain(`token=${token}`);
  });

  it('envoie le mail de réinitialisation vers le frontend', async () => {
    const to = `test-reset-mail-${Date.now()}@example.com`;
    const token = 'reset123';

    await mailService.sendPasswordResetEmail(to, token);

    const mail = await waitForMail(to);
    expect(mail).not.toBeNull();
    expect(mail.Text).toContain(`${frontendUrl}/reset-password?token=${token}`);
  });
});