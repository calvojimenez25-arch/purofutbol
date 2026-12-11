#!/usr/bin/env node
/**
 * Test reproducible de PuroFútbol
 * Verifica que relay y app funcionan
 * Uso: node test-reproducible.js
 */

const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

async function testRelay() {
  return new Promise((resolve) => {
    const req = http.get('http://127.0.0.1:3000/?u=https%3A%2F%2Ftest-streams.mux.dev%2Fx36xhzz%2Fx36xhzz.m3u8', (res) => {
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
  return new Promise((resolve) => {
    const req = http.get('http://127.0.0.1:8081/index.html', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve(data.includes('PuroFútbol') && data.includes('Canales'));
      });
    });
    req.on('error', () => resolve(false));
  });
}

async function testCanales() {
  try {
    const data = fs.readFileSync('docs/data/canales.json', 'utf8');
    const canales = JSON.parse(data);
    return Array.isArray(canales) && canales.length >= 15;
  } catch {
    return false;
  }
}

// MAIN
(async () => {
  console.log('🧪 TEST REPRODUCIBLE - PuroFútbol\n');
  
  console.log('1️⃣  Iniciando relay...');
  const relay = spawn('node', ['docs/relay-local.js']);
  await wait(3000);
  
  console.log('2️⃣  Iniciando servidor web...');
  const web = spawn('python3', ['-m', 'http.server', '8081', '--directory', 'docs']);
  await wait(2000);
  
  let pass = true;
  
  try {
    // Test relay
    console.log('3️⃣  Testando relay...');
    const relayOk = await testRelay();
    console.log(relayOk ? '   ✅ Relay genera M3U8' : '   ❌ Relay falla');
    pass = pass && relayOk;
    
    // Test app
    console.log('4️⃣  Testando app...');
    const appOk = await testApp();
    console.log(appOk ? '   ✅ App carga' : '   ❌ App falla');
    pass = pass && appOk;
    
    // Test canales
    console.log('5️⃣  Testando canales...');
    const canalOk = await testCanales();
    console.log(canalOk ? '   ✅ 15+ canales' : '   ❌ Canales falta');
    pass = pass && canalOk;
    
    console.log('');
    if (pass) {
      console.log('✅ REPRODUCIBLE: Listo para usar\n');
      console.log('Pasos:');
      console.log('1. En tu máquina: node docs/relay-local.js');
      console.log('2. En iPhone: https://calvojimenez25-arch.github.io/purofutbol/');
      console.log('3. Canales > Ajustes > pega IP del relay > Guardar');
      console.log('4. Ver > elige canal\n');
    } else {
      console.log('❌ Algo falla, revisa los pasos\n');
    }
  } finally {
    relay.kill();
    web.kill();
  }
})();
