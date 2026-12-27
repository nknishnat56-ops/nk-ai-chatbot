const $ = id => document.getElementById(id);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let chats = load('nk_chats', []);
let current = chats[0]?.id;
let busy = false;

const setTheme = t => { document.documentElement.dataset.theme = t; save('nk_theme', t); };
setTheme(load('nk_theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
$('theme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

const el = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text, className: cls || '' });
const active = () => chats.find(c => c.id === current);

function render() {
  const chat = $('chat');
  const msgs = active()?.messages || [];
  chat.replaceChildren();
  if (!msgs.length) chat.append(el('h2', 'Namaste! Main NK AI hoon. Kya poochna hai?', 'empty'));
  for (const m of msgs) {
    const box = el('div', m.text, 'msg ' + m.role);
    if (m.role === 'model' && !m.error) {
      const b = el('button', 'Copy', 'copy');
      b.onclick = async () => {
        try { await navigator.clipboard.writeText(m.text); b.textContent = 'Copied'; }
        catch { b.textContent = 'Copy failed'; }
      };
      box.append(b);
    }
    chat.append(box);
  }
  if (busy === current) chat.append(el('div', 'Soch raha hoon…', 'msg'));
  chat.scrollTop = chat.scrollHeight;

  $('history').replaceChildren(...chats.map(c => {
    const b = el('button', c.title, c.id === current ? 'active' : '');
    b.onclick = () => { current = c.id; document.body.classList.remove('open'); render(); };
    return b;
  }));
  $('send').disabled = !!busy;
}

async function send() {
  const text = $('input').value.trim();
  if (!text || busy) return;
  let c = active();
  if (!c) {
    c = { id: Date.now(), title: text.slice(0, 40), messages: [] };
    chats.unshift(c);
    current = c.id;
  }
  c.messages.push({ role: 'user', text });
  $('input').value = '';
  busy = c.id;
  save('nk_chats', chats);
  render();
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: c.messages.filter(m => !m.error).slice(-20) })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.reply) throw new Error(data.error || 'Backend not connected yet.');
    c.messages.push({ role: 'model', text: data.reply });
  } catch (e) {
    c.messages.push({ role: 'model', text: 'Reply nahi aaya: ' + e.message, error: true });
  }
  busy = false;
  save('nk_chats', chats);
  render();
}

$('send').onclick = send;
$('input').onkeydown = e => {
  if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer: fine)').matches) { e.preventDefault(); send(); }
};
$('new').onclick = () => { current = null; document.body.classList.remove('open'); render(); };
$('menu').onclick = () => document.body.classList.add('open');
$('shade').onclick = () => document.body.classList.remove('open');

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!SR) $('mic').hidden = true;
else {
  const rec = new SR();
  let on = false;
  rec.lang = 'en-IN';
  rec.onresult = e => { $('input').value = ($('input').value + ' ' + e.results[0][0].transcript).trim(); };
  rec.onend = () => { on = false; $('mic').classList.remove('listening'); };
  $('mic').onclick = () => {
    if (on) return rec.stop();
    rec.start(); on = true; $('mic').classList.add('listening');
  };
}

let signup = false;
$('auth').onclick = () => { document.body.classList.remove('open'); $('modal').showModal(); };
$('close').onclick = () => $('modal').close();
$('swap').onclick = () => {
  signup = !signup;
  $('name').hidden = !signup;
  $('mtitle').textContent = $('submit').textContent = signup ? 'Sign up' : 'Login';
  $('swap').textContent = signup ? 'I already have an account' : 'Create an account';
};
$('submit').onclick = () => { $('note').textContent = 'Login abhi connected nahi hai. Kuch save nahi hua.'; };

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
render();
