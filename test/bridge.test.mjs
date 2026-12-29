import test from 'node:test'; import { deepStrictEqual as eq } from 'node:assert';
import { GiftCounter, shortList, userName } from '../server/bridge.mjs';
let m = 0; const g = (repeatCount, x = {}) => ({ common: { msgId: String(++m) }, user: { id: '7' }, giftId: '11365', groupId: '1', repeatCount, repeatEnd: 0, gift: { combo: true, type: 1 }, ...x });
test('Serie zählt nur den Zuwachs, das Ende zählt nicht doppelt', () => { const c = new GiftCounter(); eq([1, 4, 6, 8, 10, 13, 15, 18, 21].map(n => c.count(g(n))).reduce((a, b) => a + b), 21); eq(c.count(g(21, { repeatEnd: 1 })), 0); });
test('Neue Serie, anderer Zuschauer und verspätete Meldung', () => { const c = new GiftCounter(); eq(c.count(g(5)), 5); eq(c.count(g(3)), 0); eq(c.count(g(6)), 1); eq(c.count(g(1, { groupId: '2' })), 1); eq(c.count(g(2, { user: { id: '8' } })), 2); });
test('Nur das Serienende kam an', () => eq(new GiftCounter().count(g(9, { repeatEnd: 1 })), 9));
test('Einzelgeschenk und doppelte Meldung', () => { const c = new GiftCounter(), x = g(1, { gift: { combo: false, type: 2 } }); eq(c.count(x), 1); eq(c.count(x), 0); eq(c.count(g(1, { gift: { combo: false, type: 2 } })), 1); });
test('Geschenkliste und Namen', () => { eq(shortList([{ id: 5655, name: 'Rose', diamond_count: 1, image: { url_list: ['https://a/b.webp'] } }, { id: 1, name: 'rose' }, {}]), [{ id: '5655', name: 'Rose', coins: 1, img: 'https://a/b.webp' }]); eq(shortList(null), []); eq(userName({ nickname: '', displayId: 'mia' }), 'mia'); eq(userName(undefined), 'Zuschauer'); });
