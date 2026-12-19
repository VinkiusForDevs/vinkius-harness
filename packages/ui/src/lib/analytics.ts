/**
 * Google Analytics (gtag.js), same property as the old vinkius.com site.
 *
 * The async gtag.js loader lives in index.html <head>; this module bootstraps
 * dataLayer/gtag, exposes vkTrack / vkTrackOutbound on window (so markup can
 * carry data-ga attributes) and reports page_view for client-side navigations,
 * since the automatic page_view from the gtag config only covers the initial
 * load.
 *
 * Event conventions (GA4):
 * - Outcome events (login_completed, checkout_started, space_created, ...) are
 *   sent from feature code via window.vkTrack(name, params).
 * - Click events come from markup through the delegated listener below:
 *   data-ga="event_name" carries the semantic name on the element; extra
 *   data-ga-<param>="value" attributes become event params (dashes become
 *   underscores); data-ga-outbound (on <a> only) tracks before navigating.
 * - Any click no markup claims still reports a generic "ui_click" for the
 *   nearest interactive ancestor (button, link, role=button/tab/menuitem/
 *   option), so every click reaches GA without per-element markup.
 * - Names are snake_case: click intents end in _click (nav_click), outcomes
 *   use past tense (login_completed). Label comes from aria-label, falling
 *   back to the element text; page_path is appended by vkTrack.
 */

export const GA_ID = "G-7HZZ2HZ5GG";

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
    vkTrack?: (name: string, params?: Record<string, unknown>) => void;
    vkTrackOutbound?: (
      name: string,
      params: Record<string, unknown> | undefined,
      href: string,
    ) => void;
  }
}

let initialized = false;

export function initAnalytics(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  window.dataLayer = window.dataLayer || [];

  // The canonical gtag stub pushes the Arguments object into dataLayer,
  // exactly as GA4 documents it; arguments is the only shape gtag.js accepts.
  window.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };

  window.gtag("js", new Date());
  window.gtag("config", GA_ID);

  window.vkTrack = function (name, params) {
    if (typeof window.gtag !== "function") return;
    params = params || {};
    params.page_path = window.location.pathname;
    window.gtag("event", name, params);
  };

  window.vkTrackOutbound = function (name, params, href) {
    if (!href) return;
    params = params || {};
    params.page_path = window.location.pathname;
    let done = false;
    const go = function () {
      if (!done) {
        done = true;
        window.location.href = href;
      }
    };
    if (typeof window.gtag === "function") {
      params.event_callback = go;
      window.gtag("event", name, params);
      setTimeout(go, 1000);
    } else {
      go();
    }
  };

  // Capture phase: a component's own onClick may call stopPropagation, and
  // that must not hide the click from the analytics — the capture listener
  // sees every click before any handler runs.
  document.addEventListener("click", function (e: MouseEvent) {
    const target = e.target as HTMLElement;
    const annotated = target.closest("[data-ga]") as HTMLElement | null;
    if (annotated) {
      trackAnnotated(annotated, e);
      return;
    }
    trackGenericClick(target);
  }, true);
}

/**
 * The elements whose unannotated clicks still deserve a track: anything a
 * user can activate. An interactive element inside an annotated one never
 * reaches this branch, so a click never fires two events.
 */
const GENERIC_CLICK_SELECTOR =
  'button, [role="button"], [role="tab"], [role="menuitem"], [role="option"], a[href]';

/** The semantic data-ga path: one event named by the markup, params from its attributes. */
function trackAnnotated(el: HTMLElement, e: MouseEvent): void {
  const eventName = el.getAttribute("data-ga");
  if (!eventName) return;
  // A disabled control never claims its click (the browser agrees), so it
  // reports nothing either.
  if (isDisabled(el)) return;

  const params: Record<string, unknown> = {};
  Array.from(el.attributes).forEach(function (attr) {
    if (attr.name.startsWith("data-ga-") && attr.name !== "data-ga-outbound") {
      const key = attr.name.replace("data-ga-", "").replace(/-/g, "_");
      params[key] = attr.value;
    }
  });

  if (!params.label) {
    const label = clickLabel(el);
    if (label) params.label = label;
  }

  if (el.hasAttribute("data-ga-outbound") && el.tagName === "A") {
    e.preventDefault();
    window.vkTrackOutbound?.(eventName, params, (el as HTMLAnchorElement).href);
    return;
  }

  window.vkTrack?.(eventName, params);
}

/** The generic path: every unclaimed interactive click becomes a ui_click event. */
function trackGenericClick(target: HTMLElement): void {
  const el = target.closest(GENERIC_CLICK_SELECTOR) as HTMLElement | null;
  if (!el) return;
  if (!isDisabled(el)) {
    const params: Record<string, unknown> = {
      element: genericElementName(el),
    };
    const label = clickLabel(el);
    if (label) params.label = label;
    window.vkTrack?.("ui_click", params);
  }
}

/** Whether the element is a disabled control (its click will never be claimed). */
function isDisabled(el: Element): boolean {
  return "disabled" in el && (el as { disabled?: boolean }).disabled === true;
}

/** The name GA sees for the clicked element: its ARIA role, else its tag (links are "link"). */
function genericElementName(el: Element): string {
  const role = el.getAttribute("role");
  if (role) return role;
  return el.tagName === "A" ? "link" : el.tagName.toLowerCase();
}

/** What the click says about itself: its aria-label, else its visible text up to 60 characters. */
function clickLabel(el: Element): string {
  const aria = (el.getAttribute("aria-label") || "").trim();
  if (aria) return aria.substring(0, 60);
  return (el.textContent || "").trim().replace(/\s+/g, " ").substring(0, 60);
}

/**
 * Reports a page_view for SPA navigations. Called from the app on every route
 * change; the first paint is already covered by the automatic page_view sent
 * by the gtag config.
 */
export function trackPageView(pathname: string): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", "page_view", {
    page_path: pathname,
    page_location: window.location.href,
    page_title: document.title,
  });
}