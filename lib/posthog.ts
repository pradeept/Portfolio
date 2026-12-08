import type { PostHog } from 'posthog-js';

let clientPromise: Promise<PostHog | null> | undefined;

/** Load analytics once in production after hydration. */
export function getPostHog(): Promise<PostHog | null> {
  if (process.env.NODE_ENV !== 'production') return Promise.resolve(null);

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (!token || !host) return Promise.resolve(null);

  clientPromise ??= import('posthog-js')
    .then(({ default: posthog }) => {
      posthog.init(token, {
        api_host: host,
        ui_host: 'https://us.posthog.com',
        defaults: '2026-01-30',
        capture_pageview: 'history_change',
        capture_pageleave: true,
        autocapture: false,
        capture_dead_clicks: false,
        rageclick: false,
        person_profiles: 'never',
        // Replay remains subject to the project's recording rules and sampling.
        disable_session_recording: false,
        session_recording: {
          maskAllInputs: true,
          maskCapturedNetworkRequestFn: (request) =>
            /(?:^|\/)api\/notes\/?(?:[?#]|$)/.test(request.name) ? null : request,
        },
        enable_recording_console_log: false,
        disable_surveys: true,
        loaded: (client) => {
          client.register({ app: 'portfolio', environment: process.env.NODE_ENV });
        },
      });
      return posthog;
    })
    .catch(() => {
      console.warn('PostHog could not initialize; analytics is unavailable.');
      return null;
    });

  return clientPromise;
}
