import 'server-only';

import { Resend } from 'resend';
import {
  RegistrationNotificationEmail,
  type RegistrationNotificationProps,
} from '@/emails/registration-notification';

type SendRegistrationNotificationInput = RegistrationNotificationProps & {
  recipient: string;
};

export function notificationConfig() {
  const recipient = process.env.REGISTRATION_NOTIFICATION_EMAIL?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  const hasKey = Boolean(process.env.RESEND_API_KEY?.trim());
  return { recipient, hasKey, from, ready: hasKey && Boolean(from) };
}

type Message = { subject: string; text: string; html?: string };

async function send(recipient: string, message: Message, key: string) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const config = notificationConfig();
  const to = config.recipient || recipient.trim();
  if (!apiKey || !config.from || !to) {
    console.warn('Registration notification skipped: missing configuration.');
    return { sent: false as const, reason: 'not-configured' as const };
  }

  try {
    const { data, error } = await new Resend(apiKey).emails.send(
      { from: config.from, to: [to], ...message },
      { idempotencyKey: key },
    );
    if (error || !data?.id) {
      console.error('Registration notification rejected', error?.name, error?.statusCode);
      return { sent: false as const, reason: 'provider-error' as const };
    }
    return { sent: true as const, id: data.id };
  } catch {
    console.error('Registration notification request failed.');
    return { sent: false as const, reason: 'provider-error' as const };
  }
}

export async function sendRegistrationNotification({
  recipient,
  ...application
}: SendRegistrationNotificationInput) {
  const message: Message = {
    subject: 'Yeni kayıt başvurusu',
    text: createPlainText(application),
  };
  if (notificationConfig().ready) {
    try {
      const { render } = await import('@react-email/render');
      message.html = await render(RegistrationNotificationEmail(application));
    } catch {
      console.warn('Registration notification: using plain text.');
    }
  }
  return send(recipient, message, `registration-application/${application.applicationId}`);
}

export async function sendNotificationTest(recipient: string) {
  return send(recipient, {
    subject: 'Ön kayıt bildirim testi',
    text: 'Bu ileti yönetim panelinden gönderilen bir testtir. Yeni bir başvuru oluşturulmadı.',
  }, `registration-test/${Math.floor(Date.now() / 60000)}`);
}

function createPlainText(application: RegistrationNotificationProps) {
  const submittedAt = new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Europe/Istanbul',
  }).format(new Date(application.submittedAt));

  return [
    `${application.academyName} - Yeni kayıt başvurusu`,
    '',
    `Sporcu: ${application.playerName}`,
    `Veli: ${application.parentName}`,
    `Doğum yılı: ${application.birthYear}`,
    `Telefon: +${application.phone}`,
    `Program: ${application.selectedProgram}`,
    `Başvuru zamanı: ${submittedAt}`,
    `Başvuru no: ${application.applicationId}`,
  ].join('\n');
}
