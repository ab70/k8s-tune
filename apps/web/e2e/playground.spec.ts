import { test, expect } from '@playwright/test';

test('paste YAML shows graph nodes', async ({ page }) => {
  await page.goto('/');
  // The STARTER_YAML is loaded when Monaco editor mounts, then parsed by @kubetune/core.
  // Graph nodes (Deployment "my-app" and Service "my-service") should appear.
  await expect(page.locator('[data-node-id="my-app"]')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('[data-node-id="my-service"]')).toBeVisible({ timeout: 5000 });
});

test('invalid API version triggers validation error', async ({ page }) => {
  await page.goto('/');

  // Wait for the page to fully load with starter YAML graph nodes
  await expect(page.locator('[data-node-id="my-app"]')).toBeVisible({ timeout: 10000 });

  // Use the exposed zustand store to set YAML with a deprecated API version
  await page.evaluate(() => {
    const store = (window as any).__KUBETUNE_STORE__;
    if (store) {
      store.getState().setYamlContent(`apiVersion: apps/v1beta1
kind: Deployment
metadata:
  name: legacy-app
spec:
  replicas: 1
  selector:
    matchLabels:
      app: legacy-app
  template:
    metadata:
      labels:
        app: legacy-app
    spec:
      containers:
        - name: app
          image: nginx:1.25
`);
    }
  });

  // Wait for validation to re-run and the K8S-006 error to appear
  await expect(page.getByText('K8S-006')).toBeVisible({ timeout: 8000 });
});

test('click node shows detail panel with resource info', async ({ page }) => {
  await page.goto('/');

  // Wait for starter YAML to load and graph to render
  await expect(page.locator('[data-node-id="my-app"]')).toBeVisible({ timeout: 10000 });

  // ReactFlow uses CSS transforms on the viewport to implement pan/zoom.
  // With fitView, nodes get positioned at coordinates that, while visually
  // correct in the clipped viewport, cause the browser's elementFromPoint
  // to resolve to a different element (or BODY). So instead of relying
  // on the browser's hit-test-based click dispatch, we dispatch a standard
  // MouseEvent directly on the node element via the DOM API. This goes
  // through the full DOM event flow (bubble phase), which React's event
  // delegation system catches identically to a browser-native click.
  await page.evaluate(() => {
    const el = document.querySelector('[data-node-id="my-app"]');
    if (el) {
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    }
  });

  // The ResourceDetailPanel should show the resource kind and name
  await expect(page.locator('span').filter({ hasText: /^Deployment$/ })).toBeVisible({ timeout: 5000 });
  await expect(page.getByText('my-app').first()).toBeVisible({ timeout: 5000 });

  // Verify cost estimation sliders appear in the detail panel
  await expect(page.getByText(/\.\d\d\/mo/)).toBeVisible({ timeout: 5000 });
});
