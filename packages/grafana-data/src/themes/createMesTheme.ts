import { alpha } from './colorManipulator';
import { createTheme, type NewThemeOptions } from './createTheme';

const mesPalettes = {
  light: {
    page: '#fafafa',
    panel: '#ffffff',
    input: '#f5f5f5',
    primary: '#0066a1',
    secondary: '#afcde1',
    selected: '#c8e1f0',
    text: '#000000',
    onSecondary: '#000000',
    border: 'rgba(0, 0, 0, 0.2)',
    navigation: '#083557',
    submenu: '#e6f0f5',
    tabBar: '#dee1e6',
    toolbar: '#fafafa',
    toolbarIcon: 'rgba(0, 0, 0, 0.7)',
    menu: '#ffffff',
    menuSelected: '#cce4f4',
    modalHeader: '#dee1e6',
    modalFooter: '#f5f5f5',
    success: { main: '#3b8b3b', subtleBackground: '#f2fff2' },
    warning: { main: '#c89f27', subtleBackground: '#fffaf3' },
    error: { main: '#b83128', subtleBackground: '#fff6f5' },
    info: { main: '#0e86c7', subtleBackground: '#f4fbff' },
  },
  dark: {
    page: '#404040',
    panel: '#414141',
    input: '#2f2f2f',
    primary: '#3caaf0',
    secondary: '#36627e',
    selected: '#35566b',
    text: '#ffffff',
    onSecondary: '#ffffff',
    border: 'rgba(255, 255, 255, 0.2)',
    navigation: '#1e1e1e',
    submenu: '#aaaaaa',
    tabBar: '#262626',
    toolbar: '#404040',
    toolbarIcon: 'rgba(255, 255, 255, 0.95)',
    menu: '#464646',
    menuSelected: '#3f6176',
    modalHeader: '#282828',
    modalFooter: '#2f2f2f',
    success: { main: '#50b450', subtleBackground: '#293529' },
    warning: { main: '#f9c833', subtleBackground: '#31301a' },
    error: { main: '#ea4232', subtleBackground: '#332121' },
    info: { main: '#14a9fa', subtleBackground: '#2b313a' },
  },
};

export function createMesTheme(mode: keyof typeof mesPalettes, theme?: NewThemeOptions) {
  const mes = mesPalettes[mode];
  const onPrimary = '#ffffff';
  const primary = { main: mes.primary, contrastText: onPrimary };

  // Both registered renderings of a mode use the same MES colors. Keep visual refresh geometry and visualization options.
  return createTheme({
    ...theme,
    colors: {
      ...theme?.colors,
      mode,
      primary,
      secondary: { main: mes.secondary, contrastText: mes.onSecondary },
      accent: { ...primary, subtleBackground: mes.selected },
      success: mes.success,
      warning: mes.warning,
      error: mes.error,
      info: mes.info,
      text: {
        ...theme?.colors?.text,
        primary: mes.text,
        secondary: alpha(mes.text, 0.7),
        link: mes.primary,
      },
      background: {
        canvas: mes.page,
        page: mes.page,
        primary: mes.panel,
        secondary: mes.input,
        elevated: mes.menu,
      },
      border: { weak: mes.border, medium: mes.border, strong: mes.primary },
      action: {
        ...theme?.colors?.action,
        selected: mes.menuSelected,
        selectedBorder: mes.primary,
        hover: alpha(mes.text, 0.1),
        focus: alpha(mes.text, 0.1),
      },
      gradients: {
        brandHorizontal: `linear-gradient(90deg, ${mes.primary}, ${mes.primary})`,
        brandVertical: `linear-gradient(0deg, ${mes.primary}, ${mes.primary})`,
      },
      cm: { navBar: mes.navigation, topBar: mes.toolbar, text: alpha(onPrimary, 0.95), icons: mes.toolbarIcon },
    },
    components: {
      ...theme?.components,
      appChrome: {
        toolbar: mes.toolbar,
        sidebar: mes.navigation,
        submenu: alpha(mes.submenu, 0.05),
        hover: alpha(onPrimary, 0.05),
      },
      card: { ...theme?.components?.card, background: mes.panel, borderColor: mes.border },
      checkbox: { activeBackground: mes.primary },
      dashboard: { ...theme?.components?.dashboard, background: mes.page },
      drawer: { ...theme?.components?.drawer, background: mes.panel, borderColor: mes.border },
      dropdown: { ...theme?.components?.dropdown, background: mes.menu, borderColor: mes.border },
      input: {
        background: mes.input,
        borderColor: alpha(mes.text, 0.5),
        borderHover: alpha(mes.text, 0.6),
        text: mes.text,
      },
      modal: {
        ...theme?.components?.modal,
        background: mes.panel,
        borderColor: mes.border,
        headerBackground: mes.modalHeader,
        footerBackground: mes.modalFooter,
      },
      notificationBackground: {
        success: mes.success.subtleBackground,
        warning: mes.warning.subtleBackground,
        error: mes.error.subtleBackground,
        info: mes.info.subtleBackground,
      },
      panel: { ...theme?.components?.panel, background: mes.panel, borderColor: mes.border },
      switch: { activeBackground: mes.primary },
      table: { ...theme?.components?.table, rowSelectedBackground: mes.selected, rowSelected: mes.selected },
      tabs: { background: mes.tabBar, selectedBackground: mes.page },
      tooltip: { background: mes.menu, borderColor: mes.border, text: mes.text },
    },
  });
}
