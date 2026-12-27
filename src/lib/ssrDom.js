// The README sanitizer uses DOMParser. The browser has it; the build-time
// prerender does not, so Node gets a small stand-in from linkedom.
import { parseHTML } from 'linkedom'

if (typeof globalThis.DOMParser === 'undefined') {
  globalThis.DOMParser = class DOMParser {
    parseFromString(markup) {
      return parseHTML(markup).document
    }
  }
}
