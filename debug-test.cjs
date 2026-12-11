#!/usr/bin/env node
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');

async function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

(async () => {
  const relay = spawn('node', ['docs/relay-local.js']);
  await sleep(3000);
  const web = spawn('python3', ['-m', 'http.server', '8081', '--directory', 'docs']);
  await sleep(2000);

  const browser = await chromium.launch({ 
    headless: true,
    executablePath: '/opt/pw-browsers/chromium'
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

  try {
    await page.goto('http://127.0.0.1:8081/', { waitUntil: 'load', timeout: 30000 });
    console.log('✓ App cargó');

    // Check canales button
    const canalesBtn = page.locator('button').filter({ hasText: /Canales/i });
    const count = await canalesBtn.count();
    console.log(`Canales button found: ${count}`);

    if (count > 0) {
      await canalesBtn.click();
      await sleep(2000);

      // Save HTML
      const html = await page.content();
      fs.writeFileSync('/tmp/debug.html', html);
      console.log('HTML guardado en /tmp/debug.html');

      // Check inputs
      const inputs = await page.locator('input').count();
      console.log(`Inputs encontrados: ${inputs}`);

      // Check text
      const text = await page.textContent('body');
      if (text.includes('Relay')) console.log('✓ Contiene "Relay"');
      if (text.includes('Ajustes')) console.log('✓ Contiene "Ajustes"');
      if (text.includes('Guardar')) console.log('✓ Contiene "Guardar"');
    }
  } finally {
    await browser.close();
    relay.kill();
    web.kill();
  }
})();
