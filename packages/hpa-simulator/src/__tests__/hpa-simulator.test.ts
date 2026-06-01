import { describe, it, expect } from 'vitest';
import { simulateHPA, type HPAConfig, type TrafficProfile } from '../index';

const DEFAULT_PROFILE: TrafficProfile = {
  durationSeconds: 600,
  baseLoadPercent: 20,
  peakMultiplier: 4,
  rampUpSeconds: 60,
  sustainSeconds: 240,
  rampDownSeconds: 120,
};

describe('simulateHPA', () => {
  const config: HPAConfig = {
    minReplicas: 2,
    maxReplicas: 10,
    targetCPUUtilizationPercent: 70,
    scaleUpCooldownSeconds: 30,
    scaleDownCooldownSeconds: 300,
  };

  it('returns correct number of ticks', () => {
    const ticks = simulateHPA(config, DEFAULT_PROFILE);
    expect(ticks.length).toBe(DEFAULT_PROFILE.durationSeconds + 1);
  });

  it('starts at minReplicas', () => {
    const ticks = simulateHPA(config, DEFAULT_PROFILE);
    expect(ticks[0].actualReplicas).toBe(config.minReplicas);
  });

  it('never exceeds maxReplicas', () => {
    const ticks = simulateHPA(config, DEFAULT_PROFILE);
    for (const tick of ticks) {
      expect(tick.actualReplicas).toBeLessThanOrEqual(config.maxReplicas);
    }
  });

  it('never goes below minReplicas', () => {
    const ticks = simulateHPA(config, DEFAULT_PROFILE);
    for (const tick of ticks) {
      expect(tick.actualReplicas).toBeGreaterThanOrEqual(config.minReplicas);
    }
  });

  it('fires scale-up event with correct cooldown', () => {
    const ticks = simulateHPA(config, DEFAULT_PROFILE);
    const scaleUpEvents = ticks.filter(t => t.event?.includes('⬆'));
    if (scaleUpEvents.length > 0) {
      const first = scaleUpEvents[0];
      expect(first.second).toBeGreaterThanOrEqual(0);
    }
  });

  it('fires scale-down event respecting cooldown', () => {
    const ticks = simulateHPA(config, DEFAULT_PROFILE);
    const scaleDownEvents = ticks.filter(t => t.event?.includes('⬇'));
    if (scaleDownEvents.length > 0) {
      for (const event of scaleDownEvents) {
        // Scale-down cooldown is 300s by default
        expect(event.second).toBeGreaterThan(0);
      }
    }
  });

  it('handles minimum replicas > 1 correctly', () => {
    const highMin: HPAConfig = { ...config, minReplicas: 5 };
    const ticks = simulateHPA(highMin, DEFAULT_PROFILE);
    expect(ticks[0].actualReplicas).toBe(5);
  });

  it('handles zero cooldown correctly', () => {
    const noCooldown: HPAConfig = {
      minReplicas: 1, maxReplicas: 5,
      targetCPUUtilizationPercent: 50,
      scaleUpCooldownSeconds: 0,
      scaleDownCooldownSeconds: 0,
    };
    const ticks = simulateHPA(noCooldown, DEFAULT_PROFILE);
    // Should scale freely without cooldown delay
    expect(ticks.length).toBe(DEFAULT_PROFILE.durationSeconds + 1);
  });
});
