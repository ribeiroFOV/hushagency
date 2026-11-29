import { describe, expect, it } from 'vitest';
import { CONFIG, CONTACT, STOPS_X, STOPS_Y, STOPS_S, interpolate } from '@/lib/hush/config';
describe('HUSH requirements',()=>{
 it('uses the official primary contact',()=>expect(CONTACT.primary).toBe('https://wa.me/555198920490'));
 it('uses the official secondary contact',()=>expect(CONTACT.secondary).toBe('https://wa.me/555193325841'));
 it('uses the official Instagram',()=>expect(CONTACT.instagram).toBe('https://www.instagram.com/hushagencyy/'));
 it('starts with the original large planet',()=>{expect(interpolate(STOPS_X,0)).toBe(0);expect(interpolate(STOPS_Y,0)).toBe(-4.5);expect(interpolate(STOPS_S,0)).toBe(2.15);});
 it('moves left at the first stop',()=>{expect(interpolate(STOPS_X,.32)).toBe(-3.1);expect(interpolate(STOPS_Y,.32)).toBe(.55);expect(interpolate(STOPS_S,.32)).toBe(1);});
 it('moves right at the second stop',()=>{expect(interpolate(STOPS_X,.64)).toBe(3.2);expect(interpolate(STOPS_Y,.64)).toBe(.45);expect(interpolate(STOPS_S,.64)).toBe(.92);});
 it('returns to center at the final stop',()=>{expect(interpolate(STOPS_X,1)).toBe(0);expect(interpolate(STOPS_Y,1)).toBe(.15);expect(interpolate(STOPS_S,1)).toBe(1.12);});
 it('preserves original rotation and cloud values',()=>{expect(CONFIG.initRotation).toBe(2.07);expect(CONFIG.tilt).toBe(.37);expect(CONFIG.cloud1Height).toBe(1.005);expect(CONFIG.cloud2Height).toBe(1.03);expect(CONFIG.cloud3Height).toBe(1.075);});
});