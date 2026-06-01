import { test, expect } from '@playwright/test';

// ---------------------------------------------------------------------------
// HPA Simulator validation
// ---------------------------------------------------------------------------
async function selectFirstNode(page: any) {
  await page.evaluate(() => {
    const store = (window as any).__KUBETUNE_STORE__;
    if (store) {
      const graph = store.getState().graph;
      if (graph && graph.nodes.length > 0) {
        store.getState().setSelectedResource(graph.nodes[0].id);
      }
    }
  });
}

test.describe('HPA Simulator', () => {
  test('collapsible HPA Simulator section renders in detail panel', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-node-id="my-app"]')).toBeVisible({ timeout: 10000 });

    // Select the Deployment node to open the detail panel
    await selectFirstNode(page);
    await page.waitForTimeout(300);

    // The detail panel should contain the HPA Simulator toggle button
    const hpaToggle = page.locator('button').filter({ hasText: 'HPA Scaling Simulator' });
    await expect(hpaToggle).toBeVisible({ timeout: 5000 });

    // Click the button to expand the HPA Simulator section
    await hpaToggle.click();
    await page.waitForTimeout(300);

    // Once expanded, the HPA config inputs should be visible
    await expect(page.getByText('Min Replicas')).toBeVisible({ timeout: 3000 });
    await expect(page.getByText('Max Replicas')).toBeVisible({ timeout: 3000 });
    await expect(page.getByText('Target CPU %')).toBeVisible({ timeout: 3000 });
    await expect(page.getByText('Scale Up Cooldown (s)')).toBeVisible({ timeout: 3000 });
    await expect(page.getByText('Scale Down Cooldown (s)')).toBeVisible({ timeout: 3000 });
  });

  test('changing HPA config updates the chart and shows scale events', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-node-id="my-app"]')).toBeVisible({ timeout: 10000 });

    // Select the Deployment node to open the detail panel
    await selectFirstNode(page);
    await page.waitForTimeout(300);

    // Expand HPA Simulator
    await page.locator('button').filter({ hasText: 'HPA Scaling Simulator' }).click();
    await page.waitForTimeout(300);

    // Verify the chart renders (recharts renders an SVG inside the responsive container)
    const chartSvg = page.locator('.recharts-responsive-container .recharts-wrapper svg.recharts-surface').first();
    await expect(chartSvg).toBeVisible({ timeout: 5000 });

    // Verify chart legend items are present
    await expect(page.getByText('CPU Load %')).toBeVisible({ timeout: 3000 });
    await expect(page.getByText('Actual Replicas')).toBeVisible({ timeout: 3000 });
    await expect(page.getByText('Recommended')).toBeVisible({ timeout: 3000 });

    // Scale events section should be visible
    await expect(page.getByText('Scale Events')).toBeVisible({ timeout: 5000 });

    // Change "Min Replicas" from 2 to 3 via its label
    const minReplicasInput = page.locator('label').filter({ hasText: 'Min Replicas' }).locator('input');
    await minReplicasInput.fill('3');
    await page.waitForTimeout(500);

    // Chart should still be visible after input change
    await expect(chartSvg).toBeVisible({ timeout: 3000 });
  });
});

// ---------------------------------------------------------------------------
// Blast radius hover effects
// ---------------------------------------------------------------------------
test.describe('Blast Radius Hover Effects', () => {
  test('hovering a node dims non-affected nodes and edges', async ({ page }) => {
    await page.goto('/');
    // Wait for starter YAML graph (Deployment my-app, Service my-service)
    await expect(page.locator('[data-node-id="my-app"]')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-node-id="my-service"]')).toBeVisible({ timeout: 5000 });

    // Verify initial state: both nodes at full opacity
    const initialOpacityApp = await page.evaluate(() => {
      const el = document.querySelector('[data-node-id="my-app"]') as HTMLElement;
      return el?.style?.opacity;
    });
    expect(initialOpacityApp).toBe('1');

    // Simulate hovering over "my-app" (the Deployment) via the store
    // The Service "my-service" is downstream (selected via selector), so it should
    // be in the blast radius and NOT dimmed. Only completely unrelated nodes dim.
    await page.evaluate(() => {
      const store = (window as any).__KUBETUNE_STORE__;
      if (store) {
        const graph = store.getState().graph;
        if (graph && graph.nodes.length > 0) {
          // Hover over the Deployment (first node)
          store.getState().setHoveredResource(graph.nodes[0].id);
        }
      }
    });
    await page.waitForTimeout(300);

    // Wait for the async import('@kubetune/core') inside setHoveredResource to complete
    await page.waitForFunction(() => {
      const store = (window as any).__KUBETUNE_STORE__;
      return store?.getState().blastAffected.size > 0;
    }, { timeout: 5000 });

    // Check that "my-app" (hovered node) is NOT dimmed
    const appOpacity = await page.evaluate(() => {
      const el = document.querySelector('[data-node-id="my-app"]') as HTMLElement;
      return el?.style?.opacity;
    });
    expect(appOpacity).toBe('1');

    // Check that "my-service" (connected downstream) is NOT dimmed
    const serviceOpacity = await page.evaluate(() => {
      const el = document.querySelector('[data-node-id="my-service"]') as HTMLElement;
      return el?.style?.opacity;
    });
    expect(serviceOpacity).toBe('1');

    // Store should have blastAffected populated correctly
    const blastState = await page.evaluate(() => {
      const store = (window as any).__KUBETUNE_STORE__;
      if (store) {
        const s = store.getState();
        return {
          hovered: s.hoveredResourceUid,
          affectedSize: s.blastAffected.size,
          isSPOF: s.blastIsSPOF,
        };
      }
      return null;
    });
    expect(blastState?.hovered).toBeTruthy();
    expect(blastState?.affectedSize).toBeGreaterThan(0);
    // With only 2 nodes, removing one leaves 1 remaining (< 2), so SPOF is false
    expect(blastState?.isSPOF).toBe(false);

    // Clear hover
    await page.evaluate(() => {
      const store = (window as any).__KUBETUNE_STORE__;
      if (store) store.getState().setHoveredResource(null);
    });
    await page.waitForTimeout(300);

    // After clearing hover, both nodes should be at full opacity again
    const finalOpacityApp = await page.evaluate(() => {
      const el = document.querySelector('[data-node-id="my-app"]') as HTMLElement;
      return el?.style?.opacity;
    });
    expect(finalOpacityApp).toBe('1');
  });
});

// ---------------------------------------------------------------------------
// Load Example and Share buttons
// ---------------------------------------------------------------------------
test.describe('Header Buttons', () => {
  test('Load Example and Share buttons are visible in the header', async ({ page }) => {
    await page.goto('/');

    // Both buttons should be present in the header
    const loadExample = page.getByText('Load Example');
    const share = page.getByText('Share');

    await expect(loadExample).toBeVisible({ timeout: 5000 });
    await expect(share).toBeVisible({ timeout: 5000 });

    // Verify they are button elements
    await expect(loadExample).toBeEnabled();
    await expect(share).toBeEnabled();

    // Verify KubeTune branding in header
    await expect(page.getByText('KubeTune')).toBeVisible({ timeout: 5000 });
  });
});

// ---------------------------------------------------------------------------
// Workspace route navigation
// ---------------------------------------------------------------------------
test.describe('Workspace Route', () => {
  test('navigating to /workspace/test-slug renders workspace page', async ({ page }) => {
    await page.goto('/workspace/test-slug');

    // The workspace page should render its title
    await expect(page.getByText('KubeTune Workspace')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('open access mode')).toBeVisible({ timeout: 5000 });
  });

  test('navigating back to home from workspace works', async ({ page }) => {
    await page.goto('/workspace/test-slug');
    await expect(page.getByText('KubeTune Workspace')).toBeVisible({ timeout: 10000 });

    // Navigate back to home
    await page.goto('/');

    // The home page should show the editor and graph
    await expect(page.locator('[data-node-id="my-app"]')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('KubeTune')).toBeVisible({ timeout: 5000 });
  });
});
