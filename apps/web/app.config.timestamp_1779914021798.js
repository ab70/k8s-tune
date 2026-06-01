// app.config.ts
import { createApp } from "vinxi";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
var app_config_default = createApp({
  routers: [
    {
      name: "public",
      type: "static",
      dir: "./public",
      base: "/"
    },
    {
      name: "client",
      type: "client",
      handler: "@tanstack/react-start/client",
      target: "browser",
      plugins: () => [tanstackStart()]
    },
    {
      name: "ssr",
      type: "http",
      handler: "@tanstack/react-start/server-entry",
      target: "server",
      plugins: () => [tanstackStart()]
    }
  ],
  server: {
    preset: "node-server"
  }
});
export {
  app_config_default as default
};
