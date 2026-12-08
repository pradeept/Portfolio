import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { init, register, client } = vi.hoisted(() => {
  const register = vi.fn();
  const init = vi.fn();
  return { init, register, client: { init, register } };
});

vi.mock('posthog-js', () => ({ default: client }));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'ph_test_portfolio');
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_HOST', 'https://de.pradeept.dev');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('PostHog initialization', () => {
  it.each(['development', 'test'] as const)(
    'does not initialize in %s mode',
    async (environment) => {
      vi.stubEnv('NODE_ENV', environment);
      const { getPostHog } = await import('./posthog');
      expect(await getPostHog()).toBeNull();
      expect(init).not.toHaveBeenCalled();
    },
  );

  it.each(['NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'NEXT_PUBLIC_POSTHOG_HOST'])(
    'does not initialize when %s is missing',
    async (variable) => {
      vi.stubEnv(variable, '');
      const { getPostHog } = await import('./posthog');
      expect(await getPostHog()).toBeNull();
      expect(init).not.toHaveBeenCalled();
    },
  );

  it('initializes once, allows project-controlled replay, and keeps autocapture disabled', async () => {
    const { getPostHog } = await import('./posthog');
    const first = getPostHog();
    expect(getPostHog()).toBe(first);
    expect(await first).toBe(client);
    expect(init).toHaveBeenCalledTimes(1);
    expect(init).toHaveBeenCalledWith(
      'ph_test_portfolio',
      expect.objectContaining({
        api_host: 'https://de.pradeept.dev',
        ui_host: 'https://us.posthog.com',
        capture_pageview: 'history_change',
        capture_pageleave: true,
        autocapture: false,
        disable_session_recording: false,
        session_recording: expect.objectContaining({ maskAllInputs: true }),
        enable_recording_console_log: false,
        person_profiles: 'never',
      }),
    );
    expect(init.mock.calls[0][1].advanced_disable_feature_flags).not.toBe(true);
    const maskRequest = init.mock.calls[0][1].session_recording.maskCapturedNetworkRequestFn;
    expect(maskRequest({ name: 'https://portfolio.test/api/notes' })).toBeNull();
    expect(maskRequest({ name: '/api/notes?retry=1' })).toBeNull();
    expect(maskRequest({ name: '/other' })).toEqual({ name: '/other' });
    init.mock.calls[0][1].loaded(client);
    expect(register).toHaveBeenCalledWith({ app: 'portfolio', environment: 'production' });
  });

  it('contains initialization failures without breaking the site or retrying on every click', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    init.mockImplementationOnce(() => {
      throw new Error('SDK unavailable');
    });
    const { getPostHog } = await import('./posthog');
    expect(await getPostHog()).toBeNull();
    expect(await getPostHog()).toBeNull();
    expect(init).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
