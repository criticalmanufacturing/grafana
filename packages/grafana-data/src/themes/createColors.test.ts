import { createColors } from './createColors';
import { getThemeById } from './registry';

describe('createColors', () => {
  it('Should enrich colors', () => {
    const palette = createColors({});
    expect(palette.primary.name).toBe('primary');
  });

  it('Should allow overrides', () => {
    const palette = createColors({
      primary: {
        main: '#FF0000',
      },
    });
    expect(palette.primary.main).toBe('#FF0000');
  });
});

describe.each([
  {
    mode: 'light',
    nav: '#083557',
    page: '#fafafa',
    panel: '#ffffff',
    menu: '#ffffff',
    primary: '#0066a1',
    notifications: { success: '#f2fff2', warning: '#fffaf3', error: '#fff6f5', info: '#f4fbff' },
  },
  {
    mode: 'dark',
    nav: '#1e1e1e',
    page: '#404040',
    panel: '#414141',
    menu: '#464646',
    primary: '#3caaf0',
    notifications: { success: '#293529', warning: '#31301a', error: '#332121', info: '#2b313a' },
  },
])('MES $mode themes', ({ mode, nav, page, panel, menu, primary, notifications }) => {
  it.each([mode, `visual_refresh_${mode}`])('uses the MES role colors in %s', (themeId) => {
    const theme = getThemeById(themeId);

    expect(theme.colors.mode).toBe(mode);
    expect(theme.colors.cm.navBar).toBe(nav);
    expect(theme.colors.primary).toMatchObject({ main: primary, background: primary, contrastText: '#ffffff' });
    expect(theme.colors.background).toMatchObject({ canvas: page, page, primary: panel, elevated: menu });
    expect(theme.components.appChrome).toMatchObject({ sidebar: nav, toolbar: page });
    expect(theme.components.dashboard.background).toBe(page);
    expect(theme.components.panel.background).toBe(panel);
    expect(theme.components.dropdown.background).toBe(menu);
    expect(theme.components.notificationBackground).toEqual(notifications);
  });
});

it.each(['light', 'dark', 'visual_refresh_light', 'visual_refresh_dark'])(
  'keeps explicit visualization colors in %s',
  (themeId) => {
    expect(getThemeById(themeId).visualization.getColorByName('#1177cc')).toBe('#1177cc');
  }
);

it('keeps the existing system theme preference', () => {
  const mediaQuery = '(prefers-color-scheme: dark)';
  const defaultPreference = window.matchMedia(mediaQuery);
  const preference = jest.spyOn(window, 'matchMedia');

  try {
    preference.mockReturnValueOnce({ ...defaultPreference, matches: true });
    expect(getThemeById('system').name).toBe('Dark');
    preference.mockReturnValueOnce({ ...defaultPreference, matches: false });
    expect(getThemeById('system').name).toBe('Light');
    expect(preference.mock.calls).toEqual([[mediaQuery], [mediaQuery]]);
  } finally {
    preference.mockRestore();
  }
});
