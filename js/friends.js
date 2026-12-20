/* Twirl Town - school friends. Each friend has an animal badge (no names to read) and a full look
   that TT.renderCharacter / TT.renderRig can draw. Shared by the classroom and the school playground. */
(function (TT) {
  const nails = c => ({ shape: 'round', list: [0, 1, 2, 3, 4].map(() => ({ c, art: null, gem: null })) });
  const look = (skin, eyes, style, color, outfit, nail = '#ffd6ea') => ({
    skin, eyes, hair: { style, color },
    makeup: { shadow: null, blush: null, lips: null, lashes: 'natural', sticker: null },
    nails: nails(nail),
    outfit: Object.assign({ top: null, bottom: null, dress: null, jacket: null, shoes: 'shoes_sneaker_0', socks: 'socks_ankle_0', hat: null, neck: null, hand: null, eyewear: null, back: null, hairacc: null }, outfit),
  });
  const SK = TT.SKINS, EY = TT.EYES;
  // badge: how the child recognises each friend; col: their colour for name tags, desks and bubbles
  TT.FRIENDS = [
    { id: 'bunny', badge: '🐰', col: '#ff8fc7', look: look(SK[0], EY[2], 'pigtails', '#f2cf6b', { top: 'top_ruffle_1', bottom: 'bottom_tutu_0', shoes: 'shoes_maryjanes_0', socks: 'socks_frilly_0', hairacc: 'hairacc_bow_1' }) },
    { id: 'fox', badge: '🦊', col: '#ff9f5a', look: look(SK[5], EY[0], 'afro', '#2b2330', { top: 'top_hoodie_2', bottom: 'bottom_shorts_1', shoes: 'shoes_hightops_0', socks: 'socks_knee_1' }) },
    { id: 'panda', badge: '🐼', col: '#8f9bb3', look: look(SK[2], EY[1], 'bob', '#2b2330', { dress: 'dress_pinafore_1', top: 'top_long_0', shoes: 'shoes_rainboots_0', hairacc: 'hairacc_headband_0' }) },
    { id: 'unicorn', badge: '🦄', col: '#b18cff', look: look(SK[3], EY[6], 'mermaid', 'g:unicorn', { dress: 'dress_fairy_0', shoes: 'shoes_ballet_0', hairacc: 'hairacc_tiara_0' }) },
    { id: 'frog', badge: '🐸', col: '#5fc87a', look: look(SK[7], EY[0], 'pixie', '#2b2330', { top: 'top_tee_3', bottom: 'bottom_joggers_1', shoes: 'shoes_sneaker_1' }) },
    { id: 'tiger', badge: '🐯', col: '#ffc23a', look: look(SK[1], EY[3], 'ponytail', '#d9692f', { top: 'top_sailor_0', bottom: 'bottom_pleated_1', shoes: 'shoes_flats_0', socks: 'socks_knee_0', hairacc: 'hairacc_scrunchie_0' }) },
  ];
  // only keep clothes that exist (safety if the catalogue changes)
  TT.FRIENDS.forEach(f => { const o = f.look.outfit; for (const k in o) if (o[k] && TT.ITEMS && !TT.ITEMS[o[k]]) o[k] = null; });
  TT.friend = id => TT.FRIENDS.find(f => f.id === id);
  // is this look wearing swimwear?
  TT.isSwim = S => { const d = S.outfit && S.outfit.dress; return !!(d && TT.ITEMS[d] && TT.ITEMS[d].cat === 'swim'); };
})(window.TT);
