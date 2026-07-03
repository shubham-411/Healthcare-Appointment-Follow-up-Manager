import { google } from 'googleapis';

function buildOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}

export function getGoogleAuthUrl() {
  return buildOAuthClient().generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/calendar.events']
  });
}

export async function exchangeCodeForTokens(code: string) {
  const client = buildOAuthClient();
  const { tokens } = await client.getToken(code);
  return tokens;
}

interface CreateEventInput {
  accessToken: string;
  refreshToken?: string | null;
  summary: string;
  description: string;
  startISO: string;
  endISO: string;
  attendeeEmail: string;
}


export async function createCalendarEvent(
  input: CreateEventInput
): Promise<{ ok: boolean; eventId?: string; error?: string }> {
  try {
    const client = buildOAuthClient();
    client.setCredentials({ access_token: input.accessToken, refresh_token: input.refreshToken || undefined });

    const calendar = google.calendar({ version: 'v3', auth: client });
    const res = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: {
        summary: input.summary,
        description: input.description,
        start: { dateTime: input.startISO },
        end: { dateTime: input.endISO },
        attendees: [{ email: input.attendeeEmail }]
      }
    });

    return { ok: true, eventId: res.data.id || undefined };
  } catch (err: any) {
    console.error('[googleCalendar.createCalendarEvent] failed:', err?.message || err);
    return { ok: false, error: err?.message || 'Unknown Google Calendar error' };
  }
}
