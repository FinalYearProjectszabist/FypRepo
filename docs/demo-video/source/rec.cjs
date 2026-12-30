// Records demo clips of the app running on web. Usage: node rec.cjs <m4|m5|m6> <outdir>
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const fs = require('fs');
const URL = 'http://localhost:8081';
const W = 430, H = 932;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const which = process.argv[2], OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });

const CURSOR = `
(() => {
  const add = () => {
    if (document.getElementById('__cur')) return;
    const c = document.createElement('div'); c.id = '__cur';
    c.style.cssText = 'position:fixed;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;' +
      'background:rgba(20,20,20,.28);border:2px solid rgba(255,255,255,.95);box-shadow:0 1px 6px rgba(0,0,0,.35);' +
      'pointer-events:none;z-index:2147483647;transition:transform .12s;transform:translate(-100px,-100px)';
    document.body.appendChild(c);
    let x = -100, y = -100, s = 1;
    const draw = () => { c.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; };
    addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; draw(); }, true);
    addEventListener('mousedown', () => { s = 0.7; draw(); }, true);
    addEventListener('mouseup', () => { s = 1; draw(); }, true);
  };
  if (document.body) add(); else addEventListener('DOMContentLoaded', add);
})();`;

async function loginState(b, email, pw) {
  const ctx = await b.newContext({ viewport: { width: W, height: H } });
  const p = await ctx.newPage();
  await p.goto(URL + '/login');
  await p.locator('input:visible').nth(0).waitFor({ timeout: 90000 });
  await p.locator('input:visible').nth(0).fill(email);
  await p.locator('input:visible').nth(1).fill(pw);
  await p.getByText('Sign in', { exact: true }).locator('visible=true').last().click();
  await p.waitForURL(/home|verify|stations|host/, { timeout: 30000 });
  await wait(1500);
  const st = await ctx.storageState();
  await ctx.close();
  return st;
}

// One recorded "scene" = one browser context (one video file).
async function scene(b, name, state, fn) {
  const ctx = await b.newContext({
    viewport: { width: W, height: H }, deviceScaleFactor: 2, storageState: state, timezoneId: 'Asia/Karachi',
    recordVideo: { dir: OUT + '/raw', size: { width: W * 2, height: H * 2 } },
  });
  await ctx.addInitScript(CURSOR);
  const p = await ctx.newPage();
  p.on('dialog', (d) => d.accept());
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  const t0 = Date.now();
  const marks = [];
  let mx = W / 2, my = H / 2;
  const h = {
    p,
    mark: (text) => { marks.push({ t: (Date.now() - t0) / 1000, text }); console.log(name, ((Date.now() - t0) / 1000).toFixed(1), text); },
    wait,
    move: async (x, y) => { await p.mouse.move(x, y, { steps: 18 }); mx = x; my = y; },
    tap: async (loc, after = 900) => {
      loc = loc.locator('visible=true').first();
      await loc.waitFor({ timeout: 20000 });
      await loc.scrollIntoViewIfNeeded(); await wait(250);
      const bb = await loc.boundingBox();
      await h.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await wait(350);
      await p.mouse.down(); await wait(90); await p.mouse.up();
      await wait(after);
    },
    text: (t) => p.getByText(t, { exact: typeof t === 'string' }),
    type: async (loc, s) => { await h.tap(loc, 200); await p.keyboard.press('Control+A'); await p.keyboard.type(s, { delay: 28 }); await wait(300); },
    scroll: async (dy, ms = 900) => {
      if (mx < 20 || my < 80) await h.move(W / 2, H / 2);
      const n = Math.max(1, Math.round(ms / 30)); for (let i = 0; i < n; i++) { await p.mouse.wheel(0, dy / n); await wait(30); }
      await wait(500);
    },
    scrollTo: async (t, top = 110) => {
      const loc = (typeof t === 'string' ? p.getByText(t, { exact: true }) : p.getByText(t)).locator('visible=true').first();
      await loc.waitFor({ timeout: 20000 });
      for (let i = 0; i < 30; i++) {
        const bb = await loc.boundingBox();
        if (!bb) break;
        const d = bb.y - top;
        if (Math.abs(d) < 30) break;
        await p.mouse.wheel(0, Math.sign(d) * Math.min(Math.abs(d), 70)); await wait(35);
      }
      await wait(600);
    },
  };
  await p.goto(URL + '/home');
  try { await fn(h); } catch (e) { await p.screenshot({ path: OUT + '/fail-' + name + '.png' }); await ctx.close(); throw e; }
  await wait(1200);
  const video = p.video();
  await ctx.close();
  const src = await video.path();
  fs.renameSync(src, `${OUT}/${name}.webm`);
  fs.writeFileSync(`${OUT}/${name}.json`, JSON.stringify(marks, null, 1));
}

const M4 = async (b) => {
  const st = await loginState(b, 'm4demo@test.com', 'Str0ng@Pass');
  await scene(b, 'm4', st, async (h) => {
    const { p } = h;
    await p.goto(URL + '/station/1'); await p.getByText(/LIVE ·/).waitFor({ timeout: 30000 }); await h.wait(800);
    h.mark('Station details: chargers, connectors and prices'); await h.wait(7000);
    await h.scroll(300, 1200); await h.wait(3500);
    await h.scrollTo('Cost calculator', 120);
    h.mark('Cost calculator: know the price before you plug in'); await h.wait(6500);
    h.mark('Pick a vehicle'); await h.tap(h.text('MG ZS EV'), 2500); await h.tap(h.text('BYD Atto 3'), 2500);
    h.mark('Set current and target battery');
    const box = (label) => p.getByText(label, { exact: true }).locator('visible=true').first().locator('xpath=..');
    const btns = (label) => box(label).locator(':scope > div').nth(1).locator(':scope > div');
    for (let i = 0; i < 3; i++) await h.tap(btns('Current battery').nth(0), 700);
    await h.wait(800);
    for (let i = 0; i < 2; i++) await h.tap(btns('Target battery').nth(2), 700);
    await h.wait(2000);
    h.mark('Required energy in kWh for this car'); await h.move(215, 0 + (await p.getByText(/Required energy for/).first().boundingBox()).y + 10); await h.wait(4500);
    await h.scrollTo('Start charging', 140);
    h.mark('Choose start time: now, peak or off-peak'); await h.wait(2500);
    await h.tap(p.getByText(/^Peak · /), 3000);
    h.mark('Peak hours add a surcharge (prices x1.25)'); await h.wait(3000);
    await h.scrollTo(/Peak \+Rs/, 420);
    h.mark('Cost and time for every charger'); await h.wait(6000);
    await h.scrollTo(/save Rs/, 560);
    h.mark('Tip: start after peak and save money'); await h.wait(5000);
    await h.tap(h.text('Use'), 3000);
    await h.scrollTo('Start charging', 140);
    h.mark('Off-peak price applied with one tap'); await h.wait(3000);
    await h.scroll(330); await h.wait(2500);
    h.mark('Cheapest and Fastest tags, pricing model per charger'); await h.wait(6000);
    h.mark('Chargers that do not fit the car are marked'); await h.move(150, (await p.getByText(/does not fit/).first().boundingBox()).y + 6); await h.wait(5000);
    h.mark('Charging losses and slow charging above 80% are included'); await h.move(200, (await p.getByText(/Estimate includes charging losses/).first().boundingBox()).y + 8); await h.wait(5000);
    h.mark('Pick a charger and go to booking');
    await h.tap(p.getByText('Bay 4', { exact: true }).locator('visible=true').last(), 2000);
    await h.tap(h.text('Book a slot'), 3000);
    await p.getByText('Start time', { exact: true }).waitFor({ timeout: 20000 }); await h.wait(3500);
  });
};

const M5 = async (b) => {
  const st = await loginState(b, 'm4demo@test.com', 'Str0ng@Pass');
  let ref = null;
  await scene(b, 'm5', st, async (h) => {
    const { p } = h;
    await p.goto(URL + '/book?stationId=1&vehicleId=7'); await p.getByText('Start time', { exact: true }).waitFor({ timeout: 30000 }); await h.wait(800);
    h.mark('Book a slot: vehicle and battery decide the slot length'); await h.wait(4500);
    h.mark('Pick a day'); await h.tap(h.text('Tomorrow'), 2500);
    h.mark('Only compatible chargers can be booked'); await h.scrollTo(/Bay 3/, 260); await h.wait(4000);
    await h.scrollTo('Start time', 160);
    h.mark('Free start times with price per slot'); await h.wait(3000);
    const slots = p.getByText(/^1[0-1]:[03]0$/).locator('visible=true');
    await h.tap(slots.first(), 2000);
    await h.scrollTo('Estimated cost', 420);
    h.mark('Estimated cost before confirming'); await h.wait(4000);
    await h.tap(h.text('Confirm booking'), 3500);
    await p.getByText(/EV-[A-Z0-9]{6}/).first().waitFor({ timeout: 20000 });
    ref = (await p.getByText(/EV-[A-Z0-9]{6}/).first().innerText()).match(/EV-[A-Z0-9]{6}/)[0];
    h.mark('Booking confirmed with a reference number'); await h.wait(4000);
    h.mark('Check-in window, reschedule and cancel'); await h.scroll(350); await h.wait(3500);
    h.mark('Reschedule (max 2 times)'); await h.tap(h.text('Reschedule'), 2500);
    await p.getByText('Start time', { exact: true }).waitFor({ timeout: 20000 }); await h.wait(1500);
    await h.scrollTo('Start time', 160);
    const s2 = p.getByText(/^1[3-4]:[03]0$/).locator('visible=true');
    await h.tap(s2.first(), 1800);
    await h.scrollTo('Confirm new time', 600); await h.tap(h.text('Confirm new time'), 3500);
    h.mark('New time saved'); await h.wait(3500);
    h.mark('Virtual queue when every fitting charger is busy');
    await p.goto(URL + '/station/1?vehicleId=7'); await p.getByText(/LIVE ·/).waitFor({ timeout: 30000 }); await h.wait(1500);
    await h.scrollTo(/No charger that fits is free/, 330); await h.wait(3500);
    await h.tap(p.getByText(/^Join virtual queue/), 3000);
    await h.scrollTo('Virtual queue', 260);
    h.mark('Position, estimated wait and expected start'); await h.wait(5000);
    h.mark('Leave the queue at any time'); await h.tap(h.text('Leave queue'), 3000);
    await p.goto(URL + '/home'); await h.wait(2500);

    h.mark('My bookings: upcoming, live and past'); await h.tap(p.getByRole('tab', { name: /Bookings/ }), 3000); await h.wait(3000);
    h.mark('Overstay alert: charging time is over'); await h.tap(p.getByText('EV-OVR8K2'), 3000);
    await h.wait(3000); await h.scroll(300); await h.wait(2500);
    h.mark('Finish charging and unplug'); await h.tap(p.getByText('Finish charging & unplug'), 3500);
    await h.wait(2000);
    h.mark('Rate the charging session'); await h.scrollTo(/How was charging/, 300);
    await h.tap(p.locator('[aria-label="5 stars"]'), 1200);
    await h.type(p.locator('textarea:visible').first(), 'Quick charge, clean place.');
    await h.tap(h.text('Submit rating'), 3000);
  });
  return ref;
};

const M6 = async (b) => {
  const biz = await loginState(b, 'm6biz@test.com', 'Str0ng@Pass');
  await scene(b, 'm6a', biz, async (h) => {
    const { p } = h;
    await p.goto(URL + '/host'); await h.text('Register as host').locator('visible=true').first().waitFor({ timeout: 30000 }); await h.wait(800);
    h.mark('My Chargers: share your charger and earn'); await h.wait(3000);
    await h.tap(h.text('Register as host'), 2500);
    h.mark('Host registration: home owner or business partner'); await h.tap(h.text('Business partner'), 2000);
    await h.tap(h.text('Café'), 1200);
    const f = (label) => p.getByText(label, { exact: true }).locator('visible=true').first().locator('xpath=..').locator('input, textarea').first();
    await h.type(f('Business name'), 'Cafe Beans F-7');
    await h.type(f('NTN / SECP registration no.'), '1234567-8');
    await h.type(f('Contact phone'), '03215556677');
    await h.type(f('Address'), 'Shop 4, Jinnah Super, F-7 Markaz');
    await h.type(f('City'), 'Islamabad');
    h.mark('NTN and phone are checked; CNIC/phone stored encrypted'); await h.wait(1200);
    await h.tap(h.text('Submit for verification'), 3500);
    await p.goto(URL + '/host'); await h.wait(2500);
    h.mark('Status: pending review by admin'); await h.wait(2500);
    await h.tap(h.text('List a charger'), 2500);
    h.mark('List a charger: name, address, location, facilities');
    await h.type(f('Listing name'), 'Cafe Beans EV Parking');
    await h.tap(h.text('Islamabad'), 1200);
    await h.type(f('Address'), 'Jinnah Super, F-7 Markaz');
    await h.scrollTo('Wi-Fi', 330);
    await h.tap(h.text('Wi-Fi'), 400); await h.tap(h.text('Café'), 400); await h.tap(h.text('Parking'), 1200);
    h.mark('Chargers: connector, power and pricing model');
    await h.scrollTo('Label', 200);
    await h.type(f('Label'), 'Wallbox 1');
    await h.type(f('Power (kW)'), '22');
    await h.tap(p.getByText(/^Type 2/), 1200);
    await h.scrollTo(/^Price \(Rs/, 300);
    await h.type(p.getByText(/^Price \(Rs/).locator('visible=true').first().locator('xpath=..').locator('input').first(), '70');
        await h.scrollTo('Publish listing', 700);
    await h.tap(h.text('Publish listing'), 3500);
    await h.text('Weekly opening hours').locator('visible=true').first().waitFor({ timeout: 20000 });
    h.mark('Availability calendar: weekly hours'); await h.wait(2500);
    await h.tap(h.text('Every day 8–22'), 1500); await h.tap(h.text('Save hours'), 2500);
    await h.scrollTo(/^(December|January) 20\d\d$/, 150);
    h.mark('Block a day (holiday or repair)'); await h.wait(1500);
    await h.tap(p.locator('text="31"').locator('visible=true').first(), 1500);
    await h.scrollTo('Block this day', 600);
    await h.type(p.locator('input[placeholder="Away / maintenance"]'), 'Shop closed');
    await h.tap(h.text('Block this day'), 3000);
    await p.goto(URL + '/host'); await h.wait(2200);
    h.mark('Listing waits for admin approval'); await h.wait(2500);
  });
  const admin = await loginState(b, 'admin@evplatform.local', 'Admin@12345');
  await scene(b, 'm6b', admin, async (h) => {
    const { p } = h;
    await p.goto(URL + '/verify'); await h.wait(3500);
    h.mark('Admin: host verification'); await h.wait(2500);
    await h.scrollTo('Cafe Beans F-7', 200);
    h.mark('Admin checks NTN, phone, address and listings'); await h.wait(3500);
    const card = p.getByText('Cafe Beans F-7', { exact: true }).locator('visible=true').first();
    await h.tap(p.getByText('Verify', { exact: true }).locator('visible=true').first(), 3000);
    h.mark('Host verified: listings go live with a badge'); await h.wait(3000);
  });
  const drv = await loginState(b, 'm4demo@test.com', 'Str0ng@Pass');
  await scene(b, 'm6c', drv, async (h) => {
    const { p } = h;
    await p.goto(URL + '/stations'); await h.wait(4000);
    h.mark('Drivers filter Home and Business chargers'); await h.tap(h.text('Business'), 3500);
    h.mark('Driver view: verified business badge, host card, prices');
    await h.tap(p.getByText('Cafe Beans EV Parking'), 3500); await h.wait(1000); await h.scroll(450); await h.wait(3000);
    await p.goBack(); await h.wait(1500);
    h.mark('Home charger with ratings and reviews');
    await h.tap(h.text('Home'), 2500);
    await h.tap(p.getByText("Huzaifa's Home Charger"), 2500); await h.scrollTo(/Ratings|Reviews/, 160); await h.wait(3000);
    await h.scrollTo(/Reply from/, 420);
    h.mark('Host replies to driver reviews'); await h.wait(4000);
  });
};

(async () => {
  const b = await chromium.launch();
  try {
    if (which === 'm4') await M4(b);
    if (which === 'm5') console.log('REF', await M5(b));
    if (which === 'm6') await M6(b);
  } catch (e) { console.error('FAIL', e.message.split('\n').slice(0, 3).join(' | ')); process.exitCode = 1; }
  await b.close();
})();
