// Custom menus keep the open dropdown consistent across desktop browsers.
let active;
export function closeDropdowns() { active?.(); }
document.addEventListener('click', event => { if (!event.target.closest('.dropdown')) closeDropdowns(); });
export function enhanceDropdowns(root = document) {
  for (const field of root.querySelectorAll('select, input[list]')) {
    if (field.closest('.dropdown')) continue;
    const editable = field.tagName === 'INPUT';
    const list = editable ? root.querySelector(`#${field.getAttribute('list')}`) : field;
    if (!list) continue;
    const readChoices = () => [...list.querySelectorAll('option')].map(o => ({ value: o.value, label: o.textContent || o.value }));
    let choices = readChoices();
    const label = field.closest('label')?.firstChild?.textContent.trim() || field.name;
    const wrapper = document.createElement('div'); wrapper.className = 'dropdown';
    field.before(wrapper); wrapper.append(field);
    const control = editable ? field : document.createElement('button');
    if (!editable) { field.hidden = true; control.type = 'button'; control.className = 'dropdown-trigger'; wrapper.append(control); }
    else { field.removeAttribute('list'); field.autocomplete = 'off'; list.hidden = true; }
    const menu = document.createElement('div'); menu.className = 'dropdown-menu'; menu.id = `menu-${crypto.randomUUID()}`; menu.role = 'listbox'; menu.hidden = true; menu.setAttribute('aria-label', label); wrapper.append(menu);
    control.setAttribute('role', 'combobox'); control.setAttribute('aria-label', label); control.setAttribute('aria-haspopup', 'listbox'); control.setAttribute('aria-controls', menu.id); control.setAttribute('aria-expanded', 'false');
    if (editable) control.setAttribute('aria-autocomplete', 'list');
    let shown = choices, cursor = -1, prefix = '', prefixTimer, pointerChoice = null, request = 0, composing = false;
    const close = () => { request++; menu.hidden = true; menu.removeAttribute('aria-busy'); control.setAttribute('aria-expanded', 'false'); control.removeAttribute('aria-activedescendant'); wrapper.classList.remove('is-open'); cursor = -1; if (active === close) active = null; };
    const sync = () => { choices = readChoices(); if (!editable) control.textContent = choices.find(o => o.value === field.value)?.label || choices[0]?.label || ''; };
    function draw() {
      menu.replaceChildren();
      shown.forEach((choice, i) => {
        const item = document.createElement('button'); item.type = 'button'; item.tabIndex = -1; item.className = 'dropdown-option'; item.id = `${menu.id}-${i}`; item.role = 'option'; item.textContent = choice.label;
        item.setAttribute('aria-selected', String(choice.value === field.value)); item.classList.toggle('highlighted', i === cursor);
        if (choice.detail) { const detail=document.createElement('small');detail.textContent=choice.detail;item.append(detail);item.classList.add('dropdown-rich-option'); }
        let ignoreClick = false;
        item.addEventListener('pointerdown', event => {
          if (event.isPrimary === false || event.button > 0) return;
          ignoreClick = false;
          pointerChoice = { id:event.pointerId, x:event.clientX, y:event.clientY, moved:false };
          // Keep desktop focus in the combobox. Touch remains free to scroll.
          if (event.pointerType === 'mouse') event.preventDefault();
        });
        item.addEventListener('pointermove', event => {
          if (pointerChoice?.id === event.pointerId && Math.hypot(event.clientX-pointerChoice.x,event.clientY-pointerChoice.y)>10) pointerChoice.moved=true;
        });
        item.addEventListener('pointercancel', () => { pointerChoice=null;ignoreClick=true; });
        item.addEventListener('pointerup', event => {
          if (pointerChoice?.id !== event.pointerId) return;
          const tap=!pointerChoice.moved && Math.hypot(event.clientX-pointerChoice.x,event.clientY-pointerChoice.y)<=10;
          pointerChoice=null;ignoreClick=true;
          if (tap) { event.preventDefault();event.stopPropagation();choose(i); }
        });
        item.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); if (!ignoreClick) choose(i); });
        menu.append(item);
      });
      if (cursor >= 0 && shown[cursor]) { control.setAttribute('aria-activedescendant', `${menu.id}-${cursor}`); menu.querySelectorAll('[role="option"]')[cursor].scrollIntoView({ block: 'nearest' }); }
      else control.removeAttribute('aria-activedescendant');
    }
    function open(filter = false) {
      choices = readChoices();
      if (active !== close) active?.(); active = close;
      shown = filter ? choices.filter(o => o.label.toLocaleLowerCase().includes(field.value.toLocaleLowerCase())) : choices;
      if (!shown.length) { close(); return; }
      cursor = editable ? -1 : shown.findIndex(o => o.value === field.value);
      menu.hidden = false; control.setAttribute('aria-expanded', 'true'); wrapper.classList.add('is-open');
      const rect = control.getBoundingClientRect(), bottom = field.closest('dialog')?.getBoundingClientRect().bottom ?? innerHeight;
      wrapper.classList.toggle('opens-up', bottom - rect.bottom < 200 && rect.top > 260);
      draw();
    }
    function openChoices(filter = false) {
      if (!field.choiceProvider) { open(filter); return; }
      if (active !== close) active?.(); active = close;
      const token=++request;
      shown=[];cursor=-1;menu.replaceChildren();menu.hidden=false;menu.setAttribute('aria-busy','true');
      control.setAttribute('aria-expanded','true');control.removeAttribute('aria-activedescendant');wrapper.classList.add('is-open');
      const status=document.createElement('div');status.className='dropdown-status';status.setAttribute('role','status');status.textContent=field.choiceMessages?.loading || 'Loading…';menu.append(status);
      const rect=control.getBoundingClientRect(),bottom=field.closest('dialog')?.getBoundingClientRect().bottom ?? innerHeight;
      wrapper.classList.toggle('opens-up',bottom-rect.bottom<200 && rect.top>260);
      function finish(result) {
        if(token!==request || !field.isConnected)return;
        menu.removeAttribute('aria-busy');shown=result;cursor=-1;draw();
        if(!shown.length){status.textContent=field.choiceMessages?.empty || 'No results';menu.append(status);}
      }
      try {
        const result=field.choiceProvider(filter ? field.value : '');
        if(result && typeof result.then==='function')result.then(finish).catch(()=>{if(token===request && field.isConnected){menu.removeAttribute('aria-busy');status.textContent=field.choiceMessages?.error || 'Could not load results';}});
        else finish(result);
      } catch { finish([]); }
    }
    function choose(index) {
      if (!shown[index]) return;
      const choice=shown[index];
      field.value = editable ? choice.inputValue ?? choice.label : choice.value; sync(); close(); control.focus();
      field.dataset.dropdownChoosing='true';
      field.onChoice?.(choice);
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
      delete field.dataset.dropdownChoosing;
      close();
    }
    control.addEventListener('click', event => { if (!editable) { event.preventDefault(); event.stopPropagation(); } menu.hidden ? openChoices(editable && Boolean(field.value)) : close(); });
    if (editable) {
      control.addEventListener('input', () => { if(!composing && !field.dataset.dropdownChoosing)openChoices(true); });
      control.addEventListener('compositionstart',()=>{composing=true;close();});
      control.addEventListener('compositionend',()=>{composing=false;openChoices(true);});
    }
    control.addEventListener('keydown', event => {
      if(composing || event.isComposing)return;
      if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); event.stopPropagation(); close(); return; }
      if (event.key === 'Tab') { close(); return; }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) && (!editable || ['ArrowDown', 'ArrowUp'].includes(event.key) || !menu.hidden)) {
        event.preventDefault(); if (menu.hidden) openChoices(editable && Boolean(field.value));
        if(!shown.length)return;
        cursor = event.key === 'Home' ? 0 : event.key === 'End' ? shown.length - 1 : Math.max(0, Math.min(shown.length - 1, cursor + (event.key === 'ArrowDown' ? 1 : -1))); draw();
      } else if (event.key === 'Enter' || (!editable && event.key === ' ')) {
        if (!editable || !menu.hidden) { event.preventDefault(); menu.hidden ? openChoices() : cursor < 0 ? close() : choose(cursor); }
      } else if (!editable && event.key.length === 1) {
        event.preventDefault(); clearTimeout(prefixTimer); prefix += event.key.toLocaleLowerCase(); prefixTimer = setTimeout(() => { prefix = ''; }, 700);
        if (menu.hidden) openChoices(); const found = shown.findIndex(o => o.label.toLocaleLowerCase().startsWith(prefix)); if (found >= 0) { cursor = found; draw(); }
      }
    });
    wrapper.addEventListener('focusout', event => { if (!pointerChoice && !wrapper.contains(event.relatedTarget)) close(); });
    field.addEventListener('change', sync); sync();
  }
}
