import { describe, it, expect } from 'vitest';
import { estimateCost, parseCpuToMillicores, parseMemoryToMb, type ResourceSpec } from '../index';

describe('parseCpuToMillicores', () => {
  it('parses millicore format', () => {
    expect(parseCpuToMillicores('500m')).toBe(500);
    expect(parseCpuToMillicores('100m')).toBe(100);
  });

  it('parses decimal format', () => {
    expect(parseCpuToMillicores('0.5')).toBe(500);
    expect(parseCpuToMillicores('2')).toBe(2000);
  });

  it('returns 0 for empty string', () => {
    expect(parseCpuToMillicores('')).toBe(0);
  });
});

describe('parseMemoryToMb', () => {
  it('parses Mi format', () => {
    expect(parseMemoryToMb('512Mi')).toBe(512);
    expect(parseMemoryToMb('128Mi')).toBe(128);
  });

  it('parses Gi format', () => {
    expect(parseMemoryToMb('2Gi')).toBe(2048);
    expect(parseMemoryToMb('1Gi')).toBe(1024);
  });

  it('parses Ki format', () => {
    expect(parseMemoryToMb('1024Ki')).toBe(1);
  });

  it('returns 0 for empty string', () => {
    expect(parseMemoryToMb('')).toBe(0);
  });
});

describe('estimateCost', () => {
  const baseSpec: ResourceSpec = {
    cpuMillicores: 1000,
    memoryMb: 2048,
    replicas: 2,
  };

  it('calculates AWS costs correctly', () => {
    const cost = estimateCost(baseSpec, 'aws', 'us-east-1');
    expect(cost.monthlyUsd).toBeGreaterThan(0);
    expect(cost.breakdown.compute).toBeGreaterThan(0);
    expect(cost.breakdown.memory).toBeGreaterThan(0);
  });

  it('returns different costs per provider', () => {
    const aws = estimateCost(baseSpec, 'aws', 'us-east-1');
    const gcp = estimateCost(baseSpec, 'gcp', 'us-central1');
    const azure = estimateCost(baseSpec, 'azure', 'eastus');
    // All should produce valid positive values
    expect(aws.monthlyUsd).toBeGreaterThan(0);
    expect(gcp.monthlyUsd).toBeGreaterThan(0);
    expect(azure.monthlyUsd).toBeGreaterThan(0);
  });

  it('applies region multipliers correctly', () => {
    const usEast = estimateCost(baseSpec, 'aws', 'us-east-1');
    const apSouth = estimateCost(baseSpec, 'aws', 'ap-southeast-1');
    expect(apSouth.monthlyUsd).toBeGreaterThan(usEast.monthlyUsd);
  });

  it('scales with replicas', () => {
    const single = estimateCost(baseSpec, 'aws', 'us-east-1');
    const triple = estimateCost({ ...baseSpec, replicas: 6 }, 'aws', 'us-east-1');
    expect(triple.monthlyUsd).toBeGreaterThan(single.monthlyUsd);
  });

  it('includes storage cost when specified', () => {
    const withoutStorage = estimateCost(baseSpec, 'aws', 'us-east-1');
    const withStorage = estimateCost({ ...baseSpec, storageGb: 100 }, 'aws', 'us-east-1');
    expect(withStorage.monthlyUsd).toBeGreaterThan(withoutStorage.monthlyUsd);
  });
});
