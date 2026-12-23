"use strict";
// The drawings import a stylesheet that only Next.js can load. Scripts skip it.
require.extensions[".css"] = () => undefined;
