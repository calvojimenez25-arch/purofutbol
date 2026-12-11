#!/usr/bin/env node
const { chromium } = require('playwright');
const { spawn } = require('child_process');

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
  
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  try {
    await page.goto('http://127.0.0.1:8081/', { waitUntil: 'load', timeout: 30000 });
    await sleep(2000);

    // Click canales and wait for DOM changes
    await page.click('button[data-tab="canales"]');
    
    // Wait for inputs to appear
    try {
      await page.waitForSelector('input', { timeout: 5000 });
      const inputs = await page.locator('input').count();
      console.log(`✅ Inputs encontrados: ${inputs}`);
    } catch {
      console.log('❌ Inputs no aparecieron después de 5s');
      const text = await page.textContent('body');
      console.log('Página contiene:');
      if (text.includes('Ajustes')) console.log('  - "Ajustes"');
      if (text.includes('Importar')) console.log('  - "Importar"');
      if (text.includes('Canales')) console.log('  - "Canales"');
      console.log('\nErrores de consola:', errors.length ? errors : 'ninguno');
    }
  } finally {
    await browser.close();
    relay.kill();
    web.kill();
  }
})();
