// Scrape GSRTC official online-booking search for each town pair. Usage: node scrape.js pairs.json out.json DD-MM-YYYY
const { chromium } = require('playwright');
const fs = require('fs');
const [pairsFile, outFile, dateStr] = process.argv.slice(2);
const pairs = JSON.parse(fs.readFileSync(pairsFile));
const out = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile)) : {};
(async () => {
  const b = await chromium.launch({proxy: process.env.HTTPS_PROXY ? {server: process.env.HTTPS_PROXY} : undefined});
  const ctx = await b.newContext();
  for (const [from, to] of pairs) {
    const key = from + '|' + to;
    if (out[key]) continue;
    const p = await ctx.newPage();
    p.on('dialog', d => d.dismiss());
    try {
      for (let g = 0; g < 3; g++) {
        await p.goto('https://gsrtc.in/site/', {waitUntil:'domcontentloaded', timeout:60000});
        try { await p.waitForSelector('#matchStartPlaceA', {timeout:20000}); break; } catch (e) { if (g == 2) throw e; await p.waitForTimeout(5000); }
      }
      await p.waitForTimeout(1500);
      await p.evaluate(() => { document.querySelectorAll('.modal,.modal-backdrop').forEach(e => e.remove()); document.body.classList.remove('modal-open'); document.body.style.overflow='auto'; });
      for (const [sel, name] of [['#matchStartPlaceA', from], ['#matchEndPlaceA', to]]) {
        await p.keyboard.press('Escape').catch(()=>{}); await p.evaluate(s2 => { const e = document.querySelector(s2); e.scrollIntoView(); e.focus(); e.value=''; }, sel); await p.type(sel, name.slice(0, 5), {delay:70});
        const items = p.locator('ul.ui-autocomplete:visible li');
        await items.first().waitFor({timeout:15000});
        let done = false;
        for (let tries = 0; tries < 3 && !done; tries++) {
          const n = await items.count();
          for (let i = 0; i < n; i++) if ((await items.nth(i).innerText()).trim() === name) { await items.nth(i).click(); done = true; break; }
          if (!done) { await p.type(sel, name.slice(5 + tries*3, 8 + tries*3), {delay:70}); await p.waitForTimeout(1200); }
        }
        if (!done) throw new Error('place not found ' + name);
      }
      await p.evaluate(d => { const e = document.getElementById('datepickerOA'); e.removeAttribute('readonly'); e.value = d; }, dateStr);
      await Promise.all([p.waitForNavigation({timeout:60000}).catch(()=>{}),
        p.locator('#matchStartPlaceA').evaluate(e => e.closest('.booking-section').querySelector('[type=submit],button.btn').click())]);
      await p.waitForTimeout(3000);
      const trips = await p.evaluate(() => {
        const res = [];
        document.querySelectorAll('li.row-sec').forEach(li => {
          const a = li.querySelector('[onclick*="showBoardingPointDetails"]');
          if (!a) return;
          const m = a.getAttribute('onclick').match(/showBoardingPointDetails\('[^']*','([^']*)'/);
          if (!m) return;
          const f = m[1].split(',');
          const via = (li.querySelector('.bus-type') || {}).innerText || '';
          const fareTxt = (li.querySelector('#fareM') || li).innerText;
          const fm = fareTxt.match(/₹\s*([\d.]+)/);
          res.push({cls: f[2], dur: f[5], dep: f[6], fromStop: f[7], origin: f[8], dest: f[9], code: f[10],
                    via: via.replace(/\[via-|\]/g, '').trim(), fare: fm ? Math.round(parseFloat(fm[1])) : null});
        });
        return res;
      });
      out[key] = {trips, at: new Date().toISOString()};
      console.log(key, trips.length);
    } catch (e) {
      console.log(key, 'ERR', e.message.split('\n')[0]);
    }
    await p.close();
    fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
    await new Promise(r => setTimeout(r, 2000));
  }
  await b.close();
})();
