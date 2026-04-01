import { defineConfig, presetUno } from "unocss"

export default defineConfig({
  presets: [presetUno()],
  preflights: [
    {
      getCSS: () => `
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          padding: 0;
        }

        .options-sidebar .ant-layout-sider-children {
          height: 100%;
        }

        .options-sidebar .ant-menu {
          border-inline-end: none !important;
          background: transparent !important;
        }

        .options-sidebar .ant-menu-inline-collapsed {
          width: 100%;
        }

        .options-sidebar .ant-menu-item {
          width: 100%;
          margin-inline: 0 !important;
        }

        .options-sidebar .ant-layout-sider-trigger {
          display: none;
        }

        @media (max-width: 980px) {
          .options-sidebar {
            position: relative !important;
            top: 0 !important;
            width: 100% !important;
            min-width: 100% !important;
            max-width: none !important;
            height: auto !important;
          }
        }
      `
    }
  ]
})
