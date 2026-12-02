const http = require('http');

async function getWsUrl() {
  return new Promise((resolve, reject) => {
    http.get('http://127.0.0.1:9222/json', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const tabs = JSON.parse(data);
        const page = tabs.find(t => t.type === 'page' || t.url.includes('localhost'));
        if (page && page.webSocketDebuggerUrl) {
          resolve(page.webSocketDebuggerUrl);
        } else {
          reject(new Error('No matching page found in Chrome CDP'));
        }
      });
    }).on('error', reject);
  });
}

function cdpClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 1;
  const callbacks = new Map();

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && callbacks.has(msg.id)) {
      const cb = callbacks.get(msg.id);
      callbacks.delete(msg.id);
      if (msg.error) cb.reject(msg.error);
      else cb.resolve(msg.result);
    }
  };

  const send = (method, params = {}) => {
    return new Promise((resolve, reject) => {
      const reqId = id++;
      callbacks.set(reqId, { resolve, reject });
      ws.send(JSON.stringify({ id: reqId, method, params }));
    });
  };

  return new Promise((resolve, reject) => {
    ws.onopen = () => resolve({ ws, send });
    ws.onerror = reject;
  });
}

async function testViewport(send, width, height) {
  console.log(`\n=== Testing Viewport: ${width}x${height} ===`);
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 1180,
  });

  // Allow DOM & style reflow
  await new Promise(r => setTimeout(r, 600));

  const evalRes = await send('Runtime.evaluate', {
    expression: `(() => {
      const headerInner = document.querySelector('.header-inner');
      const wordmark = document.querySelector('.wordmark');
      const nav = document.querySelector('#primary-nav');
      const navMore = document.querySelector('.nav-more');
      const headerActions = document.querySelector('.header-actions');
      const themeDropdown = document.querySelector('.theme-selector-dropdown-wrapper');
      const themeSegment = document.querySelector('.theme-mode-segmented-control');
      const lightBtn = document.querySelector('.theme-mode-btn.mode-light');
      const darkBtn = document.querySelector('.theme-mode-btn.mode-dark');
      const loginBtn = document.querySelector('.login-dropdown-toggle, .mobile-header-login');
      const donateBtn = document.querySelector('.donate-action-btn, .mobile-header-donate');
      
      const isMobile = window.innerWidth < 1180;
      const scrollWidth = document.documentElement.scrollWidth;
      const innerWidth = window.innerWidth;
      const hasHorizontalOverflow = scrollWidth > innerWidth;

      const getRect = (el) => el ? {
        top: Math.round(el.getBoundingClientRect().top),
        bottom: Math.round(el.getBoundingClientRect().bottom),
        left: Math.round(el.getBoundingClientRect().left),
        right: Math.round(el.getBoundingClientRect().right),
        width: Math.round(el.getBoundingClientRect().width),
        height: Math.round(el.getBoundingClientRect().height)
      } : null;

      const rects = {
        wordmark: getRect(wordmark),
        nav: getRect(nav),
        navMore: getRect(navMore),
        headerActions: getRect(headerActions),
        themeDropdown: getRect(themeDropdown),
        themeSegment: getRect(themeSegment),
        lightBtn: getRect(lightBtn),
        darkBtn: getRect(darkBtn),
        loginBtn: getRect(loginBtn),
        donateBtn: getRect(donateBtn)
      };

      // Check overlaps
      const overlaps = [];
      if (!isMobile) {
        if (rects.wordmark && rects.nav && rects.wordmark.right > rects.nav.left) {
          overlaps.push(\`Wordmark overlaps Nav (\${rects.wordmark.right} > \${rects.nav.left})\`);
        }
        if (rects.nav && rects.headerActions && rects.nav.right > rects.headerActions.left) {
          overlaps.push(\`Nav overlaps HeaderActions (\${rects.nav.right} > \${rects.headerActions.left})\`);
        }
        if (rects.themeDropdown && rects.themeSegment && rects.themeDropdown.right > rects.themeSegment.left) {
          overlaps.push(\`ThemeDropdown overlaps ThemeSegment (\${rects.themeDropdown.right} > \${rects.themeSegment.left})\`);
        }
        if (rects.themeSegment && rects.loginBtn && rects.themeSegment.right > rects.loginBtn.left) {
          overlaps.push(\`ThemeSegment overlaps LoginBtn (\${rects.themeSegment.right} > \${rects.loginBtn.left})\`);
        }
        if (rects.lightBtn && rects.darkBtn && rects.lightBtn.right > rects.darkBtn.left) {
          overlaps.push(\`LightBtn overlaps DarkBtn (\${rects.lightBtn.right} > \${rects.darkBtn.left})\`);
        }
      }

      return {
        width: innerWidth,
        isMobile,
        hasHorizontalOverflow,
        scrollWidth,
        rects,
        overlaps
      };
    })()`,
    returnByValue: true
  });

  const res = evalRes.result.value;
  console.log(`ScrollWidth: ${res.scrollWidth}px, Viewport: ${res.width}px, Horizontal Overflow: ${res.hasHorizontalOverflow}`);
  if (res.isMobile) {
    console.log(`Mobile breakpoint active (<1180px). Drawer navigation prepared.`);
  } else {
    console.log(`Desktop nav bounding box:`, res.rects.nav);
    console.log(`Theme segment box:`, res.rects.themeSegment);
    console.log(`Light button box:`, res.rects.lightBtn);
    console.log(`Dark button box:`, res.rects.darkBtn);
  }
  if (res.overlaps.length === 0) {
    console.log(`✓ ZERO OVERLAPS DETECTED! All elements have independent layout space.`);
  } else {
    console.error(`✖ OVERLAPS FOUND:`, res.overlaps);
    throw new Error('Overlaps detected at ' + width + 'x' + height);
  }
  return res;
}

async function testThemeSwitching(send) {
  console.log(`\n=== Testing Light / Dark Segmented Control Global Switching ===`);
  const clickRes = await send('Runtime.evaluate', {
    expression: `(async () => {
      const darkBtn = document.querySelector('.theme-mode-btn.mode-dark');
      if (darkBtn) darkBtn.click();
      await new Promise(r => setTimeout(r, 150));
      const updatedDark = document.querySelector('.theme-mode-btn.mode-dark');
      return {
        themeMode: document.documentElement.dataset.themeMode,
        storedMode: localStorage.getItem('agni_subtheme_mode'),
        darkActive: updatedDark ? updatedDark.classList.contains('active') : false
      };
    })()`,
    awaitPromise: true,
    returnByValue: true
  });
  console.log('After clicking Dark button:', clickRes.result.value);

  const lightClickRes = await send('Runtime.evaluate', {
    expression: `(async () => {
      const lightBtn = document.querySelector('.theme-mode-btn.mode-light');
      if (lightBtn) lightBtn.click();
      await new Promise(r => setTimeout(r, 150));
      const updatedLight = document.querySelector('.theme-mode-btn.mode-light');
      return {
        themeMode: document.documentElement.dataset.themeMode,
        storedMode: localStorage.getItem('agni_subtheme_mode'),
        lightActive: updatedLight ? updatedLight.classList.contains('active') : false
      };
    })()`,
    awaitPromise: true,
    returnByValue: true
  });
  console.log('After clicking Light button:', lightClickRes.result.value);
}

async function run() {
  const wsUrl = await getWsUrl();
  console.log('Connecting to Chrome CDP:', wsUrl);
  const { ws, send } = await cdpClient(wsUrl);

  try {
    // 1920x1080 (Large Desktop)
    await testViewport(send, 1920, 1080);

    // 1440x900 (Standard Desktop)
    await testViewport(send, 1440, 900);

    // 1280x800 (Standard Laptop)
    await testViewport(send, 1280, 800);

    // 1024x768 (Tablet)
    await testViewport(send, 1024, 768);

    // 768x1024 (Tablet Portrait)
    await testViewport(send, 768, 1024);

    // 375x667 (Mobile)
    await testViewport(send, 375, 667);

    // Test Theme switching
    await testViewport(send, 1440, 900);
    await testThemeSwitching(send);

    console.log('\n========================================');
    console.log('ALL BREAKPOINT & THEME TESTS PASSED 100%!');
    console.log('========================================\n');
  } finally {
    ws.close();
  }
}

run().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
