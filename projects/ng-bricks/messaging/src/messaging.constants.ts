/**
 * Message (from this or another tab) that makes `ldpk-application-updates` show a demo update card.
 * Defined here rather than in `application-updates` so entry points that post it (e.g.
 * `theme-showcase`) don't pull in `@angular/service-worker`, an optional peer dependency.
 */
export const APPLICATION_UPDATES_SHOW_DEMO_MESSAGE = 'LDPK.application-updates.show-demo';
