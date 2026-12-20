/* Twirl Town - the beach (scene 'beach'). Placeholder: being built. */
'use strict';
(function (TT) {
  const A = TT.App;
  const act = TT.Act.scene('beach', { back: 'town', steps: [] });
  A.SCENES.beach = { enter(from) { act.back = from === 'house' ? 'house' : 'town'; }, leave() {}, render() {} };
})(window.TT);
