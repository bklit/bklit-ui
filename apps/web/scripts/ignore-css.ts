/**
 * Import this first in a script that renders components: node can't load the
 * stylesheets they import, and the markup doesn't need them.
 */
import { createRequire } from "node:module";

createRequire(import.meta.url).extensions[".css"] = () => undefined;
