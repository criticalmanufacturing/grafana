import { act, cleanup, getWrapper, render, screen } from 'test/test-utils';

import { AppEvents, getThemeById, type GrafanaTheme2 } from '@grafana/data';
import { selectors } from '@grafana/e2e-selectors';
import { config } from '@grafana/runtime';
import { FlagKeys } from '@grafana/runtime/internal';
import { setTestFlags } from '@grafana/test-utils/unstable';
import { appEvents } from 'app/core/app_events';
import { ThemeProvider } from 'app/core/utils/ConfigProvider';
import { AppNotificationSeverity } from 'app/types/appNotifications';
import { KioskMode } from 'app/types/dashboard';

import { AppChromeService } from '../AppChrome/AppChromeService';

import { AppNotificationList } from './AppNotificationList';

const renderWithContext = (kioskMode?: KioskMode, pathname = '/', theme?: GrafanaTheme2) => {
  const chromeService = new AppChromeService();
  if (kioskMode) {
    chromeService.update({ kioskMode });
  }

  const wrapper = getWrapper({
    renderWithRouter: true,
    historyOptions: { initialEntries: [pathname] },
    grafanaContext: {
      chrome: chromeService,
    },
  });
  const notifications = <AppNotificationList />;
  return render(theme ? <ThemeProvider value={theme}>{notifications}</ThemeProvider> : notifications, { wrapper });
};

const expectedErrorMessage = 'Test error';
const expectedSuccessMessage = 'Test success';
const expectedWarningMessage = 'Test warning';
const expectedInfoMessage = 'Test info';

const sendTestNotification = async (type: (typeof AppEvents)[keyof typeof AppEvents], message: string) => {
  return act(async () => {
    appEvents.publish({ type: type.name, payload: [message] });
  });
};

describe('AppNotificationList', () => {
  it('should announce notifications to screen readers via live region', async () => {
    renderWithContext();
    await sendTestNotification(AppEvents.alertInfo, expectedInfoMessage);

    // The list renders through a Portal (into the portal container, or document.body in tests),
    // so query the document rather than the render container.
    const liveRegion = document.body.querySelector('[aria-live="polite"]');
    expect(liveRegion).toBeInTheDocument();
    expect(liveRegion).toHaveAttribute('aria-label', expect.stringContaining(expectedInfoMessage));
  });

  describe('notification backgrounds', () => {
    let originalTheme: GrafanaTheme2;

    beforeEach(() => {
      originalTheme = config.theme2;
    });

    afterEach(() => {
      cleanup();
      config.theme2 = originalTheme;
      setTestFlags({});
    });

    describe.each([
      { mode: 'light', visualRefresh: false, themeId: 'light' },
      { mode: 'light', visualRefresh: true, themeId: 'visual_refresh_light' },
      { mode: 'dark', visualRefresh: false, themeId: 'dark' },
      { mode: 'dark', visualRefresh: true, themeId: 'visual_refresh_dark' },
    ])('$mode with visual refresh set to $visualRefresh', ({ mode, visualRefresh, themeId }) => {
      it.each([
        { severity: AppNotificationSeverity.Success, event: AppEvents.alertSuccess },
        { severity: AppNotificationSeverity.Warning, event: AppEvents.alertWarning },
        { severity: AppNotificationSeverity.Error, event: AppEvents.alertError },
        { severity: AppNotificationSeverity.Info, event: AppEvents.alertInfo },
      ])('uses the MES $severity background', async ({ severity, event }) => {
        setTestFlags({ [FlagKeys.GrafanaVisualDesignRefresh]: visualRefresh });
        renderWithContext(undefined, '/', getThemeById(mode));

        await sendTestNotification(event, 'Test notification');

        const toast = await screen.findByTestId(selectors.components.Alert.alertV2(severity));
        const theme = getThemeById(themeId);
        expect(config.theme2.name).toBe(theme.name);
        expect(config.theme2.flags.visualDesignRefresh).toBe(visualRefresh);
        expect(toast).toHaveStyle({ backgroundColor: theme.colors[severity].subtleBackground });
      });
    });

    it('uses the standard severity tint when the theme supplies no notification background', async () => {
      const theme = getThemeById('gildedgrove');
      setTestFlags({ [FlagKeys.GrafanaVisualDesignRefresh]: false });
      renderWithContext(undefined, '/', theme);

      await sendTestNotification(AppEvents.alertSuccess, expectedSuccessMessage);

      const toast = await screen.findByTestId(selectors.components.Alert.alertV2(AppNotificationSeverity.Success));
      expect(toast).toHaveStyle({ backgroundColor: theme.colors.success.transparent });
    });
  });

  describe('Error notifications', () => {
    it('should show error notifications when not in kiosk mode', async () => {
      renderWithContext(undefined, '/d/test-dashboard');
      await sendTestNotification(AppEvents.alertError, expectedErrorMessage);

      expect(await screen.findByText(expectedErrorMessage)).toBeInTheDocument();
    });

    it('should hide error notifications in kiosk mode on dashboard page', async () => {
      renderWithContext(KioskMode.Full, '/d/test-dashboard');
      await sendTestNotification(AppEvents.alertError, expectedErrorMessage);

      expect(screen.queryByText(expectedErrorMessage)).not.toBeInTheDocument();
    });

    it('should show error notifications in kiosk mode on non-dashboard pages', async () => {
      renderWithContext(KioskMode.Full, '/alerting');
      await sendTestNotification(AppEvents.alertError, expectedErrorMessage);

      expect(await screen.findByText(expectedErrorMessage)).toBeInTheDocument();
    });

    it('should hide error notifications in kiosk mode on home dashboard', async () => {
      renderWithContext(KioskMode.Full, '/d/');
      await sendTestNotification(AppEvents.alertError, expectedErrorMessage);

      expect(screen.queryByText(expectedErrorMessage)).not.toBeInTheDocument();
    });

    it('should show error notifications in kiosk mode on root page (not dashboard route)', async () => {
      renderWithContext(KioskMode.Full, '/');
      await sendTestNotification(AppEvents.alertError, expectedErrorMessage);

      expect(await screen.findByText(expectedErrorMessage)).toBeInTheDocument();
    });
  });

  describe('Other notification types', () => {
    it('should always show success notifications in kiosk mode on dashboard', async () => {
      renderWithContext(KioskMode.Full, '/d/test-dashboard');
      await sendTestNotification(AppEvents.alertSuccess, expectedSuccessMessage);

      expect(await screen.findByText(expectedSuccessMessage)).toBeInTheDocument();
    });

    it('should always show warning notifications in kiosk mode on dashboard', async () => {
      renderWithContext(KioskMode.Full, '/d/test-dashboard');
      await sendTestNotification(AppEvents.alertWarning, expectedWarningMessage);

      expect(await screen.findByText(expectedWarningMessage)).toBeInTheDocument();
    });

    it('should always show info notifications in kiosk mode on dashboard', async () => {
      renderWithContext(KioskMode.Full, '/d/test-dashboard');
      await sendTestNotification(AppEvents.alertInfo, expectedInfoMessage);

      expect(await screen.findByText(expectedInfoMessage)).toBeInTheDocument();
    });
  });

  describe('Event listener cleanup', () => {
    let onSpy: jest.SpyInstance;
    let offSpy: jest.SpyInstance;

    const eventTypes = [AppEvents.alertWarning, AppEvents.alertSuccess, AppEvents.alertError, AppEvents.alertInfo];

    beforeEach(() => {
      onSpy = jest.spyOn(appEvents, 'on');
      offSpy = jest.spyOn(appEvents, 'off');
    });

    afterEach(() => {
      onSpy.mockRestore();
      offSpy.mockRestore();
    });

    it('should register event listeners on mount', () => {
      renderWithContext();

      expect(onSpy).toHaveBeenCalledTimes(4);
      eventTypes.forEach((eventType) => {
        expect(onSpy).toHaveBeenCalledWith(eventType, expect.any(Function));
      });
    });

    it('should unregister event listeners on unmount', () => {
      const { unmount } = renderWithContext();

      const handlers = eventTypes.map((eventType) => {
        const handler = onSpy.mock.calls.find((call) => call[0] === eventType)?.[1];
        expect(handler).toBeDefined();
        return { eventType, handler };
      });

      unmount();

      expect(offSpy).toHaveBeenCalledTimes(4);
      handlers.forEach(({ eventType, handler }) => {
        expect(offSpy).toHaveBeenCalledWith(eventType, handler);
      });
    });
  });

  describe('Edge cases', () => {
    it('should show error on dashboard page with uid and slug', async () => {
      renderWithContext(undefined, '/d/test-uid/test-slug');
      await sendTestNotification(AppEvents.alertError, expectedErrorMessage);

      expect(await screen.findByText(expectedErrorMessage)).toBeInTheDocument();
    });

    it('should hide error in kiosk mode on dashboard page with uid and slug', async () => {
      renderWithContext(KioskMode.Full, '/d/test-uid/test-slug');
      await sendTestNotification(AppEvents.alertError, expectedErrorMessage);

      expect(screen.queryByText(expectedErrorMessage)).not.toBeInTheDocument();
    });

    it('should show error on legacy dashboard route', async () => {
      renderWithContext(KioskMode.Full, '/dashboard/db/test-dashboard');
      await sendTestNotification(AppEvents.alertError, expectedErrorMessage);

      expect(await screen.findByText(expectedErrorMessage)).toBeInTheDocument();
    });
  });
});
