// Feature flags for DaraGame Quiz Platform
// These flags control new features and can be toggled without code changes

export interface FeatureFlags {
  // Lobby and participant management
  FEATURE_LOBBY_SHOW_AVATAR: boolean;
  FEATURE_STRICT_JOIN_VALIDATION: boolean;
  FEATURE_DARA_ID_JOIN: boolean;
  
  // Phone number normalization
  FEATURE_PHONE_NORMALIZATION: boolean;
  
  // WebSocket events
  FEATURE_ENHANCED_WEBSOCKET_EVENTS: boolean;
  
  // Database improvements
  FEATURE_ENHANCED_PARTICIPANT_TRACKING: boolean;
  
  // UI improvements
  FEATURE_ENHANCED_ERROR_HANDLING: boolean;
  FEATURE_PARTICIPANT_REJOIN: boolean;
}

// Default feature flags (can be overridden by environment variables)
const defaultFlags: FeatureFlags = {
  FEATURE_LOBBY_SHOW_AVATAR: true,
  FEATURE_STRICT_JOIN_VALIDATION: true,
  FEATURE_DARA_ID_JOIN: true,
  FEATURE_PHONE_NORMALIZATION: true,
  FEATURE_ENHANCED_WEBSOCKET_EVENTS: true,
  FEATURE_ENHANCED_PARTICIPANT_TRACKING: true,
  FEATURE_ENHANCED_ERROR_HANDLING: true,
  FEATURE_PARTICIPANT_REJOIN: true,
};

// Load feature flags from environment variables
function loadFeatureFlags(): FeatureFlags {
  const flags = { ...defaultFlags };
  
  // Override with environment variables if they exist
  Object.keys(flags).forEach(key => {
    const envValue = import.meta.env[`VITE_${key}`];
    if (envValue !== undefined) {
      (flags as any)[key] = envValue === 'true' || envValue === '1';
    }
  });
  
  return flags;
}

export const featureFlags = loadFeatureFlags();

// Helper function to check if a feature is enabled
export function isFeatureEnabled(feature: keyof FeatureFlags): boolean {
  return featureFlags[feature];
}

// Helper function to get all enabled features
export function getEnabledFeatures(): string[] {
  return Object.entries(featureFlags)
    .filter(([_, enabled]) => enabled)
    .map(([feature, _]) => feature);
}

// Log enabled features in development
if (import.meta.env.DEV) {
  console.log('🚀 Enabled features:', getEnabledFeatures());
}


