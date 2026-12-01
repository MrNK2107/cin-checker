/** Entry point: loads the fonts and styles, finds the page elements and starts the app. */
import "@fontsource/public-sans/400.css";
import "@fontsource/public-sans/500.css";
import "@fontsource/public-sans/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/results.css";
import { startApp } from "./ui/app";
import { byId } from "./ui/dom";

startApp({
  input: byId("input", HTMLTextAreaElement),
  lineCount: byId("line-count", HTMLElement),
  example: byId("example", HTMLButtonElement),
  clear: byId("clear", HTMLButtonElement),
  status: byId("status", HTMLElement),
  toolbar: byId("toolbar", HTMLElement),
  notice: byId("notice", HTMLElement),
  list: byId("results-list", HTMLOListElement),
  empty: byId("empty", HTMLElement),
});
