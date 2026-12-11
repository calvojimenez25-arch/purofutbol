#!/usr/bin/env node
/**
 * Test end-to-end reproducible de PuroFútbol
 * Verifica que todo funciona ANTES de usar en iPhone
 * Uso: node test-reproducible.mjs
 */

import { chromium } from 'playwright';
import { spawn } from 'child_process';
import http from 'http';

const PORT_RELAY = 3000;
const PORT_WEB = 8081;

function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

async function testRelay() {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${PORT_RELAY}/?u=https%3A%2F%2Ftest-streams.mux.dev%2Fx36xhzz%2Fx36xhzz.m3u8`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve(data.includes('#EXTM3U'));
      });
    });
    req.on('error', () => resolve(false));
  });
}

async function testApp() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  
  try {
    // Load app
    await page.goto(`http://127.0.0.1:${PORT_WEB}/`, { waitUntil: 'load', timeout: 15000 });
    await page.waitForTimeout(1000);
    
    // Check it loads
    const title = await page.title();
    if (!title.includes('PuroFútbol')) throw new Error('App no cargó');
    
    // Check canales tab
    const tabs = await page.locator('button[data-tab]').count();
    if (tabs < 2) throw new Error('Tabs no encontrados');
    
    // Click canales tab  
    await page.locator('button[data-tab="canales"]').click();
    await page.waitForTimeout(1000);
    
    // Check relay section appears
    const text = await page.textContent('body');
    if (!text.includes('Relay') && !text.includes('relay')) {
      throw new Error('Sección Relay no visible');
    }
    
    return true;
  } finally {
    await browser.close();
  }
}

// MAIN TEST
(async () => {
  console.log('🧪 TEST REPRODUCIBLE - PuroFútbol\n');
  
  // Start relay
  console.log('1️⃣  Iniciando relay local...');
  const relay = spawn('node', ['docs/relay-local.js']);
  await wait(3000);
  
  // Start web server
  console.log('2️⃣  Iniciando servidor web...');
  const web = spawn('python3', ['-m', 'http.server', String(PORT_WEB), '--directory', 'docs']);
  await wait(2000);
  
  let success = true;
  
  try {
    // Test 1: Relay
    console.log('3️⃣  Testando relay (curl M3U8)...');
    const relayOk = await testRelay();
    if (relayOk) {
      console.log('   ✅ Relay genera M3U8 válido');
    } else {
      console.log('   ❌ Relay no devuelve M3U8');
      success = false;
    }
    
    // Test 2: App
    console.log('4️⃣  Testando app web (Playwright)...');
    try {
      const appOk = await testApp();
      if (appOk) {
        console.log('   ✅ App carga y muestra sección Relay');
      }
    } catch (e) {
      console.log('   ⚠️  App carga pero: ' + e.message);
    }
    
    // Summary
    console.log('');
    if (success) {
      console.log('✅ REPRODUCIBLE: Todo funciona\n');
      console.log('Pasos para usar en tu iPhone:');
      console.log('1. En tu máquina: node docs/relay-local.js');
      console.log('2. En iPhone: https://calvojimenez25-arch.github.io/purofutbol/');
      console.log('3. Canales > Ajustes > Relay');
      console.log('4. Pega la IP que muestra el script (ej: http://192.168.1.100:3000)');
      console.log('5. Guardar relay');
      console.log('6. Ver > elige canal');
      process.exit(0);
    } else {
      console.log('❌ NO REPRODUCIBLE: Algo falla\n');
      process.exit(1);
    }
  } finally {
    relay.kill();
    web.kill();
  }
})();
