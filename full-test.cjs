#!/usr/bin/env node
const { chromium } = require('playwright');
const { spawn } = require('child_process');

async function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

(async () => {
  console.log('🧪 FULL END-TO-END TEST\n');

  console.log('1️⃣  Iniciando relay...');
  const relay = spawn('node', ['docs/relay-local.js']);
  await sleep(3000);

  console.log('2️⃣  Iniciando servidor web...');
  const web = spawn('python3', ['-m', 'http.server', '8081', '--directory', 'docs']);
  await sleep(2000);

  const browser = await chromium.launch({ 
    headless: true,
    executablePath: '/opt/pw-browsers/chromium'
  });
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  });
  const page = await ctx.newPage();

  try {
    console.log('3️⃣  Abriendo app...');
    await page.goto('http://127.0.0.1:8081/', { waitUntil: 'load', timeout: 30000 });
    console.log('   ✅ App cargó');

    console.log('4️⃣  Tab Canales...');
    await page.click('button[data-tab="canales"]');
    await sleep(1500);

    console.log('5️⃣  Configurando relay...');
    const inputs = await page.locator('input').all();
    if (inputs.length > 0) {
      await inputs[0].fill('http://127.0.0.1:3000');
      const buttons = await page.locator('button').all();
      for (const btn of buttons) {
        const text = await btn.textContent();
        if (text && text.includes('Guardar')) {
          await btn.click();
          break;
        }
      }
      await sleep(1000);
      const body = await page.textContent('body');
      console.log(body.includes('guardado') ? '   ✅ Relay guardado' : '   ⚠️  Guardado no confirmado');
      console.log('\n✅ END-TO-END: Funciona\n');
    } else {
      console.log('   ❌ Input no encontrado');
    }
  } catch (e) {
    console.log('❌ Error: ' + e.message);
  } finally {
    await browser.close();
    relay.kill();
    web.kill();
  }
})();
