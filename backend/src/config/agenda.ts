import Agenda from 'agenda';
export const agenda = new Agenda({
  db: { address: process.env.MONGO_URI as string, collection: 'agendaJobs' },
  processEvery: '30 seconds',
  defaultConcurrency: 5
});

agenda.on('ready', () => console.log('[agenda] connected and ready'));
agenda.on('error', (err) => console.error('[agenda] connection error:', err));
