#!/usr/bin/env node
const { chromium } = require('playwright');
const { spawn } = require('child_process');

async function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

(async () => {
  console.log('🧪 FINAL END-TO-END TEST\n');
  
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
    console.log('1. Abriendo app...');
    await page.goto('http://127.0.0.1:8081/', { waitUntil: 'load' });
    
    console.log('2. Esperando a que carguen los datos...');
    await page.waitForSelector('.card', { timeout: 10000 });
    const cards = await page.locator('.card').count();
    console.log(`   ✅ ${cards} tarjetas cargadas`);
    
    await sleep(2000);
    
    console.log('3. Clickeando tab Canales...');
    await page.click('button[data-tab="canales"]');
    
    console.log('4. Esperando inputs después de click...');
    try {
      await page.waitForSelector('input', { timeout: 8000 });
      const inputs = await page.locator('input').all();
      console.log(`   ✅ ${inputs.length} inputs encontrados`);
      
      if (inputs.length > 0) {
        console.log('5. Rellenando relay...');
        await inputs[0].fill('http://127.0.0.1:3000');
        await sleep(500);
        
        console.log('6. Guardando relay...');
        const buttons = await page.locator('button').all();
        for (const btn of buttons) {
          const text = await btn.textContent();
          if (text && text.includes('Guardar')) {
            await btn.click();
            await sleep(1000);
            break;
          }
        }
        
        const text = await page.textContent('body');
        if (text.includes('guardado')) {
          console.log('   ✅ Relay guardado');
          console.log('\n✅ REPRODUCIBLE: END-TO-END FUNCIONA\n');
          process.exit(0);
        }
      }
    } catch (e) {
      console.log(`   ❌ ${e.message}`);
    }
  } finally {
    await browser.close();
    relay.kill();
    web.kill();
  }
})();
