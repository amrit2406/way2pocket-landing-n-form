
    const panels = Array.from(document.querySelectorAll('.step-panel'));
    const totalSteps = panels.length;
    let cur = 0;

    const stepNumberEl = document.getElementById('stepNumber');
    const progressPercentEl = document.getElementById('progressPercent');
    const badges = Array.from(document.querySelectorAll('.timeline .badge'));
    const miniName = document.getElementById('miniName');
    const miniEmail = document.getElementById('miniEmail');
    const miniInvest = document.getElementById('miniInvest');

    function showStep(index){
      panels.forEach((p, i) => {
        p.classList.remove('active','enter','left');
        if (i === index) p.classList.add('active');
        else if (i < index) p.classList.add('left');
        else p.classList.add('enter');
      });
      // highlight timeline badges
      badges.forEach((b, i) => {
        b.style.opacity = (i <= index ? '1' : '.35');
        b.style.transform = (i === index ? 'translateY(-6px) scale(1.08)' : 'none');
      });
      // progress
      let pct = Math.round((index) / (totalSteps - 1) * 100);
      progressPercentEl.textContent = pct + '%';
      stepNumberEl.textContent = (index+1);

      // update mini snapshot
      miniName.textContent = (document.getElementById('name').value || '—');
      miniEmail.textContent = (document.getElementById('email').value || '—');
      miniInvest.textContent = 'Willing to invest: ' + (document.getElementById('willing_invest').value || '—');
    }

    // initial
    showStep(0);

    // next buttons
    document.querySelectorAll('[data-next]').forEach(btn=>{
      btn.addEventListener('click', e => {
        if (!validateCurrentStep(cur)) return;
        cur = Math.min(totalSteps-1, cur+1);
        showStep(cur);
        saveLocal();
      });
    });

    // prev
    document.querySelectorAll('[data-prev]').forEach(btn=>{
      btn.addEventListener('click', e=>{
        cur = Math.max(0, cur-1);
        showStep(cur);
      });
    });

    // skip
    document.getElementById('skipPersonal').addEventListener('click', ()=>{ cur = 1; showStep(cur); });

    // Preview quick open
    const reviewModal = document.getElementById('reviewModal');
    document.getElementById('btnReview').addEventListener('click', openReview);
    document.getElementById('btnOpenReviewSmall').addEventListener('click', openReview);
    document.getElementById('btnPreview').addEventListener('click', openReview);
    document.getElementById('btnCloseReview').addEventListener('click', ()=> reviewModal.style.display='none');

    // print (single handler)
    document.getElementById('btnPrint').addEventListener('click', () => {
      // small delay helps if modal transitions are applied
      setTimeout(()=> window.print(), 150);
    });

    // Export (open printable HTML in a new tab)
    document.getElementById('btnExport').addEventListener('click', function(){
      const data = gatherData();
      const html = `
      <html><head><meta charset="utf-8"><title>Financial Report</title>
        <style>
          body{font-family:Inter,Arial,Helvetica,sans-serif;padding:28px;color:#111}
          h2{color:#0b5d69}
          table{width:100%;border-collapse:collapse}
          td,th{padding:8px;border-bottom:1px solid #eee;vertical-align:top;text-align:left}
          th{width:30%;text-align:left}
        </style>
      </head><body>
        <h2>Financial Report — ${escapeHtml(data.name || 'Client')}</h2>
        <table>
          <tr><th>Field</th><th>Value</th></tr>
          ${Object.entries(data).map(([k,v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(String(v || '—'))}</td></tr>`).join('')}
        </table>
      </body></html>`;
      const w = window.open();
      if (!w) {
        // popup blocked: fallback to JSON download
        const blob = new Blob([JSON.stringify(data,null,2)], {type:'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'financial_form_data.json'; a.click();
        URL.revokeObjectURL(url);
        return;
      }
      w.document.write(html);
      w.document.close();
    });

    // confirm submit (simulate)
    document.getElementById('btnConfirmSubmit').addEventListener('click', ()=>{
      alert('Form submitted — this is a demo. Replace with your API call.');
      // clear local
      localStorage.removeItem('premiumForm');
      reviewModal.style.display='none';
    });

    // edit from review
    document.getElementById('btnEditFromReview').addEventListener('click', ()=>{
      reviewModal.style.display='none';
      cur = 0; showStep(cur);
    });

    // build review content
    function openReview(){
      buildReview();
      reviewModal.style.display='flex';
    }

    function createSection(title, entries){
      const sec = document.createElement('div'); sec.className='section';
      const h = document.createElement('h4'); h.textContent = title; sec.appendChild(h);
      entries.forEach(([k,v])=>{
        const kv = document.createElement('div'); kv.className='kv';
        const key = document.createElement('div'); key.textContent = k;
        const val = document.createElement('div');
        if (v === '' || v === null || v === undefined) {
          val.innerHTML = '<span class="muted">—</span>';
        } else {
          val.innerHTML = escapeHtml(String(v));
        }
        kv.appendChild(key); kv.appendChild(val); sec.appendChild(kv);
      });
      return sec;
    }

    function buildReview(){
      const grid = document.getElementById('reviewGrid');
      grid.innerHTML = '';

      const data = gatherData();

      grid.appendChild(createSection('Personal Detail', [
        ['Name', data.name],
        ['DOB', data.dob],
        ['Gender', data.gender],
        ['Occupation', data.occupation],
        ['Mobile No', data.mobile],
        ['E-Mail ID', data.email],
        ['Address', data.address]
      ]));

      grid.appendChild(createSection('Family Detail', [
        ['Child 1 Name', data.child1],
        ['Child 1 DOB', data.child1dob],
        ['Child 2 Name', data.child2],
        ['Child 2 DOB', data.child2dob]
      ]));

      grid.appendChild(createSection('Goal', [
        ['Purchase of a property (years)', data.goal_property_years],
        ['Purchase of a property (cost)', formatCurrency(data.goal_property_cost)],
        ['Retirement Age', data.retirement_age]
      ]));

      grid.appendChild(createSection('Expense Detail', [
        ['Household monthly expense', formatCurrency(data.household)],
        ['Entertainment monthly expense', formatCurrency(data.entertainment)],
        ['Medical monthly expense', formatCurrency(data.medical)],
        ['Education monthly expense', formatCurrency(data.education)]
      ]));

      grid.appendChild(createSection('Income Detail', [
        ['Monthly income', formatCurrency(data.income)]
      ]));

      grid.appendChild(createSection('Asset Detail', [
        ['Fixed asset value', formatCurrency(data.fixed_assets)],
        ['Liquid asset value', formatCurrency(data.liquid_assets)]
      ]));

      grid.appendChild(createSection('Liability', [
        ['Home loan (principal)', formatCurrency(data.home_loan)],
        ['Home loan interest (%)', data.home_rate],
        ['Home loan term (years)', data.home_term]
      ]));

      grid.appendChild(createSection('Insurance Detail', [
        ['Total life insurance cover', formatCurrency(data.life_cover)],
        ['Health insurance cover', formatCurrency(data.health_cover)]
      ]));

      grid.appendChild(createSection('Willing To Invest Monthly', [
        ['Willing to invest', formatCurrency(data.willing_invest)]
      ]));
    }

    // gather data helper
    function gatherData(){
      const picks = [
        'name','dob','mobile','email','address','occupation','gender',
        'child1','child1dob','child2','child2dob',
        'goal_property_years','goal_property_cost','retirement_age',
        'household','entertainment','medical','education',
        'income','fixed_assets','liquid_assets',
        'home_loan','home_rate','home_term',
        'life_cover','health_cover','willing_invest'
      ];
      const data = {};
      picks.forEach(k => {
        const el = document.getElementById(k);
        data[k] = el ? el.value : '';
      });
      return data;
    }

    function formatCurrency(v){
      if (v === '' || v === null || v === undefined) return '';
      const n = Number(v);
      if (isNaN(n)) return String(v);
      return n.toLocaleString('en-IN', {style:'currency',currency:'INR', maximumFractionDigits:0});
    }

    function escapeHtml(s){ if (s === '' || s === null || s === undefined) return ''; return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

    // validation for current step
    function validateCurrentStep(step){
      // basic per-step rules
      clearErrors();
      let ok = true;
      if (step === 0){
        const name = document.getElementById('name');
        const dob = document.getElementById('dob');
        const mobile = document.getElementById('mobile');
        const email = document.getElementById('email');

        if (!name.value.trim()){ markInvalid(name,'err-name'); ok=false; }
        if (!dob.value){ markInvalid(dob,'err-dob'); ok=false; }
        if (!mobile.value.trim()){ markInvalid(mobile,'err-mobile'); ok=false; }
        if (!email.value.trim() || !validateEmail(email.value)){ markInvalid(email,'err-email'); ok=false; }
      }
      if (step === 4){
        const income = document.getElementById('income');
        if (!income.value.trim()){ markInvalid(income,'err-income'); ok=false; }
      }

      if (!ok) {
        // shake the panel for emphasis
        const p = panels[step];
        p.animate([
          { transform: 'translateX(0)' },
          { transform: 'translateX(-10px)' },
          { transform: 'translateX(8px)' },
          { transform: 'translateX(-6px)' },
          { transform: 'translateX(0)' }
        ], { duration: 420 });
      }
      return ok;
    }

    function markInvalid(el, errId){
      if (!el) return;
      el.classList.add('invalid');
      const e = document.getElementById(errId);
      if (e) e.style.display='block';
    }
    function clearErrors(){
      document.querySelectorAll('.invalid').forEach(x=>x.classList.remove('invalid'));
      document.querySelectorAll('.error-text').forEach(x=>x.style.display='none');
    }

    function validateEmail(e){
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
    }

    // save & load local
    function saveLocal(){
      try {
        localStorage.setItem('premiumForm', JSON.stringify(gatherData()));
      } catch(err){}
    }
    function loadLocal(){
      try {
        const raw = localStorage.getItem('premiumForm');
        if (!raw) return;
        const obj = JSON.parse(raw);
        Object.keys(obj).forEach(k=>{
          const el = document.getElementById(k);
          if (el) el.value = obj[k];
        });
      } catch(err){}
      showStep(0);
    }
    document.getElementById('btnSaveLocal').addEventListener('click', (e)=>{
      saveLocal();
      e.target.textContent = 'Saved ✓';
      setTimeout(()=> e.target.textContent = 'Save',1600);
    });

    document.getElementById('btnClear').addEventListener('click', ()=>{
      if (!confirm('Clear all form data?')) return;
      localStorage.removeItem('premiumForm');
      document.querySelectorAll('input,textarea,select').forEach(i=> i.value='');
      showStep(0);
    });

    // quick save on change
    document.querySelectorAll('input,textarea,select').forEach(i=>{
      i.addEventListener('input', () => {
        saveLocal();
        // live update mini snapshot
        miniName.textContent = (document.getElementById('name').value || '—');
        miniEmail.textContent = (document.getElementById('email').value || '—');
        miniInvest.textContent = 'Willing to invest: ' + (document.getElementById('willing_invest').value || '—');
      });
    });

    // load local if present
    loadLocal();

    // Accessibility: close review on Esc
    document.addEventListener('keydown', (e)=> {
      if (e.key === 'Escape') reviewModal.style.display = 'none';
    });

    // small data formatting on unloading
    window.addEventListener('beforeunload', saveLocal);
