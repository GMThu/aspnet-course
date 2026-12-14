'use strict';
const one = (s, root = document) => root.querySelector(s);
const all = (s, root = document) => Array.from(root.querySelectorAll(s));
const root = document.documentElement;
const slides = all('.slide');
const narrow = matchMedia('(max-width:900px)');
const pad = n => String(n).padStart(2, '0');
let reading = false;
let prefersReading = false;
let current = 0;

function requestedSlide() {
  const n = Number(new URL(location.href).searchParams.get('slide'));
  return Number.isInteger(n) && n >= 1 && n <= slides.length ? n - 1 : 0;
}
function updateNumber(i) {
  current = i;
  slides.forEach((slide, j) => slide.classList.toggle('active', j === i));
  one('#counter').textContent = pad(i + 1) + ' / ' + slides.length;
  one('#prev').disabled = !i;
  one('#next').disabled = i === slides.length - 1;
  root.style.setProperty('--done', 100 * (i + 1) / slides.length + '%');
  all('.chapters button').forEach((btn, j) => {
    if (i === j) btn.setAttribute('aria-current','page');
    else btn.removeAttribute('aria-current');
  });
  const url = new URL(location.href);
  if (i === 0) url.searchParams.delete('slide');
  else url.searchParams.set('slide', i + 1);
  if (url.href !== location.href) history.replaceState(null, '', url);
}
function go(i) {
  updateNumber(Math.min(slides.length-1, Math.max(0,i)));
  if (reading) slides[current].scrollIntoView({block:'start'});
}
function layout(force = false) {
  const nextReading = prefersReading || narrow.matches;
  if (nextReading) requestAnimationFrame(() => {
    all('.scroll-table').forEach(wrap => wrap.classList.toggle('wide', one('table',wrap).scrollWidth > wrap.clientWidth + 1));
  });
  const available = innerHeight - one('#bar').offsetHeight;
  root.style.setProperty('--scale', Math.min(innerWidth / 1440, available / 810));
  if (force || reading !== nextReading) {
    reading = nextReading;
    root.classList.toggle('present', !reading);
    root.classList.toggle('reading', reading);
    one('#mode').textContent = reading ? '返回簡報' : '閱讀模式';
    if (reading) slides[current].scrollIntoView({block:'start'});
    else scrollTo(0,0);
  }
}
let ticking = false;
addEventListener('scroll', () => {
  if (!reading || ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    if (!reading) return;
    const end = innerHeight + scrollY >= root.scrollHeight - 2;
    const i = end ? slides.length - 1 : slides.findLastIndex(s => s.getBoundingClientRect().top <= 0.24 * innerHeight);
    if (i >= 0 && i !== current) updateNumber(i);
  });
},{passive:true});
addEventListener('resize', () => layout());
one('#mode').onclick = () => { prefersReading = !prefersReading; layout(true); };
one('#prev').onclick = () => go(current - 1);
one('#next').onclick = () => go(current + 1);
one('.start').onclick = () => { go(1); document.activeElement.blur(); };

const groups = new Map();
slides.forEach((slide,i) => {
  const name = slide.dataset.group;
  if (!groups.has(name)) {
    const section = document.createElement('section');
    const title = document.createElement('h3');
    title.textContent = name;
    section.append(title);
    one('.chapters').append(section);
    groups.set(name,section);
  }
  const link = document.createElement('button');
  const number = document.createElement('b');
  number.textContent = pad(i + 1);
  link.append(number, slide.dataset.title);
  link.onclick = () => { one('#contents').close(); go(i); };
  groups.get(name).append(link);
});
one('#toc').onclick = () => {
  const list = one('#contents');
  list.showModal();
  one('[aria-current]',list).scrollIntoView({block:'center'});
};
one('#help').onclick = () => one('#keys').showModal();
all('dialog').forEach(d => {
  one('.close',d).onclick = () => d.close();
  d.addEventListener('click',ev => {
    const box = d.getBoundingClientRect();
    if (ev.target === d && (ev.clientX < box.left || ev.clientX > box.right || ev.clientY < box.top || ev.clientY > box.bottom)) d.close();
  });
});
all('.zoom').forEach(btn => btn.onclick = () => {
  const img = one('img',btn);
  const viewer = one('#viewer');
  one('img',viewer).src = img.src;
  one('img',viewer).alt = img.alt;
  one('#image-title').textContent = img.alt;
  viewer.showModal();
  one('.image-area').scrollLeft = 0;
});
const fullscreen = one('#fullscreen');
if (!document.fullscreenEnabled) fullscreen.hidden = true;
fullscreen.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await root.requestFullscreen();
  } catch { fullscreen.textContent='可按 F11'; }
};
document.addEventListener('fullscreenchange', () => {
  fullscreen.textContent = document.fullscreenElement ? '離開全螢幕' : '全螢幕';
  layout();
});

function showDiscussion(box) {
  if (!reading) return;
  const bounds = box.getBoundingClientRect();
  const available = innerHeight - one('#bar').offsetHeight;
  if (bounds.bottom > available || bounds.top < 0) {
    box.scrollIntoView({block:bounds.height > available - 36 ? 'start' : 'center'});
  }
}
function revealFollowUp(box, show) {
  const button = one('.follow-toggle',box);
  box.classList.toggle('open',show);
  button.setAttribute('aria-expanded',String(show));
  button.textContent = show ? '收起追問解答' : button.dataset.cta;
  if (show) showDiscussion(box);
}
all('.ef-follow').forEach(box => {
  one('.follow-toggle',box).onclick = () => revealFollowUp(box,!box.classList.contains('open'));
});
function reveal(slide, show = !slide.classList.contains('shown')) {
  const btn = one('.reveal',slide);
  if (!btn) return;
  slide.classList.toggle('shown', show);
  btn.setAttribute('aria-expanded',String(show));
  btn.textContent = show ? '收起解答' : btn.dataset.cta;
  all('.audit button',slide).forEach(btn => {
    btn.disabled = show;
    btn.setAttribute('aria-label',one('th',btn.closest('tr')).textContent + (show ? '，' + one('b',btn).textContent : '，選這項'));
  });
  const follow = one('.ef-follow',slide);
  if (follow && !show) revealFollowUp(follow,false);
  if (show && slide === slides[current]) {
    showDiscussion(one('.mg-practice.current',slide) || one('.qa',slide));
  }
}
all('.qa').forEach(box => {
  const slide = box.closest('.slide');
  const btn = one('.reveal',box);
  one('.answer',box).id = slide.id + '-answer';
  btn.setAttribute('aria-controls',slide.id + '-answer');
  btn.onclick = () => reveal(slide);
  reveal(slide,false);
});
function selectOne(group, onPick) {
  const options = all('button',group);
  options.forEach((btn,i) => btn.onclick = () => {
    options.forEach(item => item.setAttribute('aria-pressed',String(item === btn)));
    onPick(i);
  });
}
all('.lesson-steps').forEach(group => {
  const slide = group.closest('.slide');
  selectOne(group,index => {
    all('.lesson-pane',slide).forEach((pane,i) => pane.classList.toggle('current',index === i));
    reveal(slide,false);
  });
});
selectOne(one('.judge .audit'),() => {});
all('.choices').forEach(group => {
  all('button',group)[Number(group.dataset.correct)].classList.add('correct');
  selectOne(group, () => reveal(group.closest('.slide'),false));
});
all('.ef-pair').forEach(slide => {
  const steps = one('.ef-steps', slide);
  const buttons = all('button', steps);
  const highlight = index => {
    const part = buttons[index].dataset.part;
    all('mark', slide).forEach(token => token.classList.toggle('match', token.dataset.part === part));
    all('.ef-notes p', slide).forEach(note => note.classList.toggle('current', note.dataset.part === part));
  };
  selectOne(steps, highlight);
  highlight(buttons.findIndex(btn => btn.getAttribute('aria-pressed') === 'true'));
});
// Follow one worksheet through creation, data entry, editing and review.
const migration = one('.migration');
const stageControls = one('.mg-stages',migration);
const stageButtons = all('button',stageControls);
selectOne(stageControls,index => {
  const stage = String(index+1);
  migration.dataset.stage = stage;
  all('[data-phase]',migration).forEach(part => part.classList.toggle('current',part.dataset.phase === stage));
  reveal(migration,false);
});
stageButtons[0].click();
all('.mg-cases li',migration).forEach(row => {
  const options = document.createElement('div');
  options.setAttribute('role','group');
  options.setAttribute('aria-label',one('span',row).textContent + '需要新的 Migration 嗎？');
  for (const [value,label] of [['yes','需要'],['no','不用']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed','false');
    button.classList.toggle('correct',row.dataset.need === value);
    options.append(button);
  }
  one('p',row).before(options);
  selectOne(options,() => reveal(migration,false));
});
const stations = all('.route-notes p');
stations[0].classList.add('current');
selectOne(one('.route'),i => stations.forEach((p,j) => p.classList.toggle('current', i === j)));
const ranks = one('.ranks');
const original = all('div',ranks);
const rankNote = one('.sorter p');
const defaultSort = rankNote.textContent;
selectOne(one('.sorter'),i => {
  const latest = original.find(item => item.classList.contains('mine'));
  ranks.replaceChildren(...(i ? [latest,...original.filter(item => item !== latest)] : original));
  ranks.setAttribute('aria-label',i ? '假設小安最後修改，其他報名順序不變' : '依報名編號排序');
  rankNote.textContent = i ? '假設已有修改時間，#2 最後更新，就會排到第一。其餘紀錄在這個例子中維持原本順序。' : defaultSort;
});
let swapped = false;
one('#swap').onclick = () => {
  swapped = !swapped;
  all('.event-row').forEach(row => row.append(row.children[2]));
  one('#order').textContent = swapped ? '先由管理員儲存，再由小安儲存。' : '先由小安儲存，再由管理員儲存。';
  one('#last-value').textContent = swapped ? '「帶相機」' : '「會晚到」';
};
all('.copy').forEach(btn => {
  let done;
  btn.onclick = async () => {
    const block = document.getElementById(btn.dataset.copy);
    const text = all('p',block).map(p => '【' + one('strong',p).innerText + '】' + one('span',p).innerText).join('\n\n');
    let success = false;
    try { await navigator.clipboard.writeText(text); success = true; }
    catch {
      const field = document.createElement('textarea');
      field.value = text;
      field.style.cssText = 'position:fixed;left:0;top:0;opacity:0';
      document.body.append(field);
      field.select();
      try { success = document.execCommand('copy'); } catch {}
      field.remove();
      btn.focus({preventScroll:true});
    }
    if (!success) getSelection().selectAllChildren(block);
    btn.textContent = success ? '已複製完整提示詞' : '已選取，請手動複製';
    clearTimeout(done);
    done = setTimeout(() => { btn.textContent='複製完整提示詞'; },3200);
  };
});
addEventListener('keydown',e => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented || one('dialog[open]')) return;
  const key = e.key.toLowerCase();
  const slide = slides[current];
  if (key === ' ' && e.target.closest('button,a') && (reading || e.target.matches(':focus-visible'))) return;
  if (key === 'arrowright' || key === 'pagedown') go(current + 1);
  else if (key === 'arrowleft' || key === 'pageup') go(current - 1);
  else if (key === 'home') go(0);
  else if (key === 'end') go(slides.length - 1);
  else if (slide === migration && /^[1-6]$/.test(key)) stageButtons[Number(key)-1].click();
  else if (key === 'a') reveal(slide);
  else if (key === 'm') one('#toc').click();
  else if (key === 'f') fullscreen.click();
  else if (key === ' ' && !reading) {
    const follow = one('.ef-follow:not(.open)',slide);
    if (one('.qa',slide) && !slide.classList.contains('shown')) reveal(slide,true);
    else if (follow) revealFollowUp(follow,true);
    else if (slide === migration && Number(slide.dataset.stage) < stageButtons.length) stageButtons[Number(slide.dataset.stage)].click();
    else go(current+1);
  } else return;
  e.preventDefault();
});
root.classList.add('js');
updateNumber(requestedSlide());
layout(true);
