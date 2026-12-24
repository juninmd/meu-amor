import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PRIZES, BOTTLE, KONAMI, REASONS } from '../js/config.js';

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const $ = s => document.querySelector(s);
const click = s => $(s).dispatchEvent(new MouseEvent('click', { bubbles: true }));
const ptr = (el, type, x = 0) => el.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, clientX: x }), { pointerId: 1 }));
let mod;

beforeAll(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 11, 12));
  localStorage.clear();
  document.body.innerHTML = html.match(/<body>([\s\S]*)<\/body>/)[1].replace(/<script[\s\S]*?<\/script>/g, '');
  document.head.innerHTML = html.match(/<meta name="theme-color"[^>]*>/)[0];
  mod = await import('../js/main.js');
});

beforeEach(() => { window.confetti.mockClear(); });

describe('site', () => {
  it('shows the live counters and next anniversary', async () => {
    expect($('#relDays').textContent).toBe('1.567');
    expect($('#wedTitle').textContent).toBe('Casados há');
    expect($('#bodasTxt').textContent).toContain('Bodas de Papel em 18 dias');
    expect($('#nextMsTitle').textContent).toBe('Bodas de Papel');
    const { tick } = await import('../js/timers.js');
    tick(new Date(2025, 0, 1));
    expect($('#wedTitle').textContent).toBe('Contagem regressiva');
    tick(new Date(2026, 10, 28, 12));
    expect($('#bodasTxt').textContent).toContain('em 1 dia ·');
  });

  it('types the greeting and splits the names', () => {
    vi.advanceTimersByTime(3000);
    expect($('#typed').textContent).toBe('Olá, amor da minha vida…');
    expect(document.querySelectorAll('.names .ch').length).toBe(14);
  });

  it('lights the sky and starts the music', () => {
    click('#ignite');
    vi.advanceTimersByTime(1600);
    expect($('#musicPlayer').src).toContain('autoplay=1');
    expect(window.confetti).toHaveBeenCalled();
    click('#music');
    expect($('#musicPop').classList.contains('open')).toBe(true);
    click('main');
    expect($('#musicPop').classList.contains('open')).toBe(false);
  });

  it('moves through the photo stack', () => {
    click('#nextPh'); vi.advanceTimersByTime(300);
    expect($('#phCount').textContent).toBe('2 / 9');
    click('#prevPh');
    expect($('#phCount').textContent).toBe('1 / 9');
    $('#film').children[4].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect($('#phCount').textContent).toBe('5 / 9');
    $('#stack').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); vi.advanceTimersByTime(300);
    $('#stack').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect($('#phCount').textContent).toBe('5 / 9');
    const top = $('.photo.top');
    ptr(top, 'pointerdown', 100); ptr(top, 'pointermove', 300); ptr(top, 'pointerup'); vi.advanceTimersByTime(300);
    expect($('#phCount').textContent).toBe('6 / 9');
    ptr($('.photo.top'), 'pointerdown', 100); ptr($('.photo.top'), 'pointermove', 140); ptr($('.photo.top'), 'pointerup');
    expect($('#phCount').textContent).toBe('6 / 9');
  });

  it('ignores a second swipe while the first card is still flying away', () => {
    click('#nextPh'); click('#nextPh'); vi.advanceTimersByTime(300);
    expect($('#phCount').textContent).toBe('7 / 9');
    click('#prevPh');
    expect($('#phCount').textContent).toBe('6 / 9');
  });

  it('opens a photo full screen', () => {
    const top = $('.photo.top');
    ptr(top, 'pointerdown', 10); ptr(top, 'pointerup');
    expect($('#dlg-lb').open).toBe(true);
    click('#lbNext');
    expect($('#lbImg').alt).toBe('Foto 7');
    click('#lbPrev'); click('#lbPrev');
    expect($('#lbImg').alt).toBe('Foto 5');
    $('#stack').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    $('#dlg-lb').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    vi.advanceTimersByTime(250);
    expect($('#dlg-lb').open).toBe(false);
  });

  it('turns the full-screen photos with the arrows and with a swipe', () => {
    const img = $('#lbImg'), alt = () => img.alt;
    const key = k => $('#lbNext').dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    const swipe = (from, to, end = 'pointerup') => { ptr(img, 'pointerdown', from); ptr(img, end, to); };
    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    $('#stack').dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true); // or the browser also presses the focused "previous" button
    const first = alt();
    key('ArrowRight');
    const second = alt();
    expect(second).not.toBe(first);
    key('ArrowLeft');
    expect(alt()).toBe(first);

    swipe(300, 100);
    expect(alt()).toBe(second);
    swipe(100, 300);
    expect(alt()).toBe(first);

    swipe(200, 180); // too short
    swipe(300, 100, 'pointercancel'); // the browser took over, for example to zoom
    ptr(img, 'pointerup', 0);
    key('Tab');
    expect(alt()).toBe(first);
    click('#dlg-lb [data-close]'); vi.advanceTimersByTime(300);
    expect($('#dlg-lb').open).toBe(false);
  });

  it('shows map pins', () => {
    click('.pin[data-k="1"]');
    expect($('#pinInfo').textContent).toContain('Primeiro beijo');
    $('.pin[data-k="2"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect($('#pinInfo').textContent).toContain('Futuro lar');
    $('.pin[data-k="0"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    expect($('#pinInfo').textContent).toContain('Futuro lar');
  });

  it('plays the memory game', () => {
    click('[data-open="dlg-mem"]');
    expect($('#dlg-mem').open).toBe(true);
    const cards = [...document.querySelectorAll('.mcard')];
    const groups = {};
    cards.forEach(c => (groups[c.dataset.s] ||= []).push(c));
    const pairs = Object.values(groups);
    const other = pairs[1][0];
    pairs[0][0].click(); other.click(); pairs[0][1].click();
    vi.advanceTimersByTime(1000);
    expect(other.classList.contains('f')).toBe(false);
    pairs.forEach(([a, b]) => { a.click(); a.click(); b.click(); });
    expect($('#memPairs').textContent).toBe('6 / 6 pares');
    vi.advanceTimersByTime(500);
    expect(window.confetti).toHaveBeenCalled();
    click('#memAgain');
    expect($('#memMoves').textContent).toBe('0 jogadas');
    click('#dlg-mem [data-close]'); vi.advanceTimersByTime(250);
    expect($('#dlg-mem').open).toBe(false);
  });

  it('announces memory card state and score to screen readers', () => {
    click('[data-open="dlg-mem"]');
    const cards = [...document.querySelectorAll('.mcard')];
    expect(cards[0].getAttribute('aria-label')).toBe('Carta 1, virada para baixo');
    const twin = cards.find((c, i) => i > 0 && c.dataset.s === cards[0].dataset.s);
    const other = cards.find(c => c.dataset.s !== cards[0].dataset.s);
    cards[0].click();
    expect(cards[0].getAttribute('aria-label')).toMatch(/^Carta 1, foto [1-6]$/);
    other.click();
    vi.advanceTimersByTime(1000);
    expect(cards[0].getAttribute('aria-label')).toBe('Carta 1, virada para baixo');
    cards[0].click(); twin.click();
    expect(twin.getAttribute('aria-label')).toMatch(/, par encontrado$/);
    expect(twin.getAttribute('aria-disabled')).toBe('true');
    expect($('#memPairs').getAttribute('aria-live')).toBe('polite');
    click('#dlg-mem [data-close]'); vi.advanceTimersByTime(250);
  });

  it('reveals the scratch card', () => {
    click('[data-open="dlg-scr"]');
    expect(PRIZES).toContain($('#prize').textContent);
    const cv = $('#scrCv');
    ptr(cv, 'pointerdown', 5);
    for (let i = 0; i < 12; i++) ptr(cv, 'pointermove', 10 + i);
    expect(cv.style.opacity).toBe('0');
    ptr(cv, 'pointerup'); ptr(cv, 'pointermove', 50);
  });

  it('runs the quiz', () => {
    click('[data-open="dlg-quiz"]');
    for (let i = 0; i < 4; i++) {
      const correct = [2, 2, 2, 3][i];
      document.querySelectorAll('.q-opts button')[correct].click();
      vi.advanceTimersByTime(1000);
    }
    expect($('.q-end b').textContent).toBe('4/4');
    click('#qAgain');
    document.querySelectorAll('.q-opts button')[0].click();
    expect(document.querySelectorAll('.q-opts .no')).toHaveLength(1);
    document.querySelectorAll('.q-opts button')[1].click();
  });

  it('restarts the quiz cleanly when reopened right after an answer', () => {
    vi.advanceTimersByTime(2000);
    $('#dlg-quiz').close?.();
    click('[data-open="dlg-quiz"]');
    document.querySelectorAll('.q-opts button')[2].click();
    // Closing and reopening before the 1 s "next question" delay must not skip question 1.
    $('#dlg-quiz').close?.();
    click('[data-open="dlg-quiz"]');
    vi.advanceTimersByTime(1000);
    expect(document.querySelectorAll('.q-dots .on')).toHaveLength(1);
    expect(document.querySelectorAll('.q-opts button:disabled')).toHaveLength(0);
  });

  it('calculates love', () => {
    $('#n1').value = ' ';
    $('#calcForm').dispatchEvent(new Event('submit', { cancelable: true }));
    expect($('#calcErr').textContent).toMatch(/Preencha/);
    $('#n1').value = 'Antonio';
    $('#calcForm').dispatchEvent(new Event('submit', { cancelable: true }));
    vi.advanceTimersByTime(3000);
    expect($('#calcOut').textContent).toContain('∞%');
  });

  it('does not let the previous "∞%" reveal interrupt a new calculation', () => {
    const submit = () => $('#calcForm').dispatchEvent(new Event('submit', { cancelable: true }));
    submit();
    // Run until the count reaches 100%: the "∞%" reveal is now pending (400 ms).
    for (let i = 0; i < 100 && !$('#calcOut').textContent.includes('100%'); i++) vi.advanceTimersByTime(40);
    vi.advanceTimersByTime(20);
    submit();
    vi.advanceTimersByTime(380);
    expect($('#calcOut').textContent).not.toContain('∞%');
    expect($('#calcOut').textContent).toMatch(/^\d+%$/);
  });

  it('deals reasons, opens the capsule and the bottle', () => {
    click('[data-open="dlg-why"]'); vi.advanceTimersByTime(400);
    expect($('#whyN').textContent).toBe('Motivo 1 de 20');
    click('#whyNext'); vi.advanceTimersByTime(400);
    expect(REASONS).toContain($('#whyTxt').textContent);
    click('[data-open="dlg-cap"]');
    expect($('#capStatus').textContent).toMatch(/data chegou/);
    click('#capBtn'); vi.advanceTimersByTime(1000);
    expect($('#cap').classList.contains('open')).toBe(true);
    click('.bottle');
    expect(BOTTLE).toContain($('#bottleMsg').textContent);
    click('#bottleNext');
  });

  it('throws a surprise party', () => {
    click('#surprise');
    expect(document.querySelectorAll('.petal')).toHaveLength(28);
    document.querySelector('.petal').dispatchEvent(new Event('animationend'));
    expect(document.querySelectorAll('.petal')).toHaveLength(27);
    vi.advanceTimersByTime(3500);
    expect(window.confetti).toHaveBeenCalled();
  });

  it('keeps the dream list', () => {
    const first = $('#dream0');
    first.checked = true;
    first.dispatchEvent(new Event('change', { bubbles: true }));
    expect($('#dialPct').textContent).toBe('20%');
    $('#addInput').value = 'Conhecer o Japão';
    $('#addForm').dispatchEvent(new Event('submit', { cancelable: true }));
    $('#addForm').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(document.querySelectorAll('#dlist li')).toHaveLength(6);
    for (let i = 0; i < 6; i++) { const b = $(`#dream${i}`); b.checked = true; b.dispatchEvent(new Event('change', { bubbles: true })); }
    expect($('#dialPct').textContent).toBe('100%');
    $('#dream1').checked = false;
    $('#dream1').dispatchEvent(new Event('change', { bubbles: true }));
    expect(JSON.parse(localStorage.getItem('dreams'))).toHaveLength(6);
  });

  it('keeps keyboard focus on the dream checkbox after toggling it', () => {
    const box = $('#dream2');
    box.focus();
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    expect(document.activeElement).toBe($('#dream2'));
    expect(document.activeElement.checked).toBe(true);
  });

  it('opens the letter and the secrets', () => {
    click('#env');
    expect($('#env').classList.contains('open')).toBe(true);
    vi.advanceTimersByTime(800);
    click('#env');
    expect($('#envHint').textContent).toMatch(/abrir/);
    KONAMI.forEach(key => window.dispatchEvent(new KeyboardEvent('keydown', { key })));
    expect($('#dlg-konami').open).toBe(true);
    $('#dlg-konami').close();
    for (let i = 0; i < 7; i++) click('#inf');
    expect($('#dlg-konami').open).toBe(true);
    click('#inf'); vi.advanceTimersByTime(1600);
  });

  it('does not throw confetti over a letter closed before the burst', () => {
    window.confetti.mockClear();
    click('#env');
    vi.advanceTimersByTime(300);
    click('#env');
    vi.advanceTimersByTime(800);
    expect($('#env').classList.contains('open')).toBe(false);
    expect(window.confetti).not.toHaveBeenCalled();
  });

  it('switches theme, follows the dock and tilts tiles', () => {
    expect($('meta[name="theme-color"]').content).toBe('#fbf0ec');
    click('#themeBtn');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect($('meta[name="theme-color"]').content).toBe('#0e0b1a');
    click('#themeBtn');
    expect(JSON.parse(localStorage.getItem('theme'))).toBe('light');
    expect($('meta[name="theme-color"]').content).toBe('#fbf0ec');
    const io = globalThis.__io[0];
    io.cb([{ isIntersecting: true, target: $('#sonhos') }, { isIntersecting: false, target: $('#inicio') }]);
    expect($('.dock a[href="#sonhos"]').classList.contains('on')).toBe(true);
    const tile = $('.tile');
    // jsdom has no layout (0×0 rects give Infinity deg); jsdom 31 rejects that transform like a browser would.
    tile.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
    tile.dispatchEvent(new MouseEvent('pointermove', { clientX: 5, clientY: 5 }));
    expect(tile.style.transform).toContain('perspective');
    tile.dispatchEvent(new MouseEvent('pointerleave'));
    expect(tile.style.transform).toBe('');
  });

  it('isolates failures and honours reduced motion', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(mod.safe('x', () => { throw new Error('boom'); })).toBeUndefined();
    expect(err).toHaveBeenCalled();
    err.mockRestore();
    globalThis.__reduce = true;
    const { typeText } = await import('../js/hero.js');
    const el = document.createElement('p');
    typeText(el, 'oi');
    expect(el.textContent).toBe('oi');
    click('#surprise');
    click('[data-open="dlg-bottle"]');
    click('#dlg-bottle [data-close]');
    expect($('#dlg-bottle').open).toBe(false);
    globalThis.__reduce = false;
  });

  it('keeps the anniversary markup intact between ticks on the same day', async () => {
    const { tick } = await import('../js/timers.js');
    tick(new Date(2026, 10, 11, 12, 0, 0));
    const strong = $('#bodasTxt strong');
    const nextMs = $('#nextMs');
    tick(new Date(2026, 10, 11, 12, 0, 1));
    expect($('#bodasTxt strong')).toBe(strong);
    expect($('#nextMs')).toBe(nextMs);
    expect($('#nextMs').textContent).toContain('Nosso 1º aniversário');
  });

  it('ignores film and drag input while a photo is still flying away', () => {
    const start = Number($('#phCount').textContent.split(' ')[0]);
    click('#nextPh');
    $('#film').children[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const top = $('.photo.top');
    ptr(top, 'pointerdown', 100); ptr(top, 'pointermove', 300); ptr(top, 'pointerup');
    vi.advanceTimersByTime(300);
    expect($('#phCount').textContent).toBe(`${(start % 9) + 1} / 9`);
    expect($('#dlg-lb').open).toBe(false);
    expect($('.photo.top').style.transform).toBe('');
  });

  it('keeps a dialog open when it is reopened during the closing animation', () => {
    click('[data-open="dlg-quiz"]');
    click('#dlg-quiz [data-close]');
    click('[data-open="dlg-quiz"]');
    vi.advanceTimersByTime(250);
    expect($('#dlg-quiz').open).toBe(true);
    expect($('#dlg-quiz').classList.contains('closing')).toBe(false);
    $('#dlg-quiz').close?.();
  });

  it('restarts memory without the previous mismatch timer unlocking the new game', () => {
    click('[data-open="dlg-mem"]');
    let cards = [...document.querySelectorAll('.mcard')];
    let groups = {};
    cards.forEach(c => (groups[c.dataset.s] ||= []).push(c));
    let pairs = Object.values(groups);
    pairs[0][0].click(); pairs[1][0].click();
    vi.advanceTimersByTime(500);
    click('#memAgain');
    cards = [...document.querySelectorAll('.mcard')];
    groups = {};
    cards.forEach(c => (groups[c.dataset.s] ||= []).push(c));
    pairs = Object.values(groups);
    pairs[0][0].click(); pairs[1][0].click();
    vi.advanceTimersByTime(500);
    pairs[2][0].click();
    expect(pairs[2][0].classList.contains('f')).toBe(false);
    vi.advanceTimersByTime(500);
    pairs[2][0].click();
    expect(pairs[2][0].classList.contains('f')).toBe(true);
    $('#dlg-mem').close?.();
  });

  it('does not reveal the capsule after its sheet is closed mid-unlock', () => {
    window.confetti.mockClear();
    click('[data-open="dlg-cap"]');
    click('#capBtn');
    expect($('#capBtn').disabled).toBe(true);
    vi.advanceTimersByTime(300);
    click('#dlg-cap [data-close]');
    vi.advanceTimersByTime(300);
    expect($('#dlg-cap').open).toBe(false);
    vi.advanceTimersByTime(1000);
    expect($('#cap').classList.contains('open')).toBe(false);
    expect(window.confetti).not.toHaveBeenCalled();
    click('[data-open="dlg-cap"]');
    expect($('#capBtn').disabled).toBe(false);
    expect($('#capBtn').textContent).toBe('Tentar abrir');
    $('#dlg-cap').close?.();
  });
});
