// A tiny local chat widget, so the script manager can be tested without an outside account.
(function () {
  var me = document.currentScript || document.querySelector('script[data-greeting]'); var greeting = (me && me.dataset.greeting) || 'Hello. How can we help?'; if (document.getElementById('sample-chat')) return;
  var box = document.createElement('div'); box.id = 'sample-chat'; box.className = 'chat-slot';
  var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Chat'; b.setAttribute('aria-expanded', 'false'); b.style.cssText = 'background:#222324;color:#FCCB0B;border:2px solid #FCCB0B;font:600 16px/1 inherit;padding:14px 18px;min-height:48px;cursor:pointer';
  var p = document.createElement('div'); p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Sample chat'); p.style.cssText = 'background:#fff;color:#222324;border:2px solid #222324;padding:16px;width:min(280px,80vw);margin-bottom:8px'; var t = document.createElement('p'); t.textContent = greeting; t.style.margin = '0'; p.appendChild(t);
  b.onclick = function () { p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); }; box.appendChild(p); box.appendChild(b); document.body.appendChild(box);
})();
