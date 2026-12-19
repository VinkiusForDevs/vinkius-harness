// Runtime configuration for the desktop app (local-only).
// The main bundle reads it through `window.__APP_CONFIG__` (see @vinkius/ui/core/config).
// Feature flags and endpoints stay empty until the live backend seam lands.
window.__APP_CONFIG__ = {
  environment: 'local',
  featureFlags: {},
}