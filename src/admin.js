// src/admin.js — admin 페이지에서 per-page visibility 플래그 관리
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('item-form');
  const itemList = document.getElementById('item-list');
  const itemIdInput = document.getElementById('itemId');
  const submitButton = form.querySelector('button[type="submit"]');

  // 폼 요소
  const visIndexEl = document.getElementById('visIndex');
  const visItemEl = document.getElementById('visItem');
  const visAuctionEl = document.getElementById('visAuction');

  // Bulk
  const selectAllCheckbox = document.getElementById('select-all-checkbox');
  const bulkUpdateBtn = document.getElementById('bulk-update-btn');
  const bulkStatusSelect = document.getElementById('bulk-status-select');
  const bulkVisIndex = document.getElementById('bulk-vis-index');
  const bulkVisItem = document.getElementById('bulk-vis-item');
  const bulkVisAuction = document.getElementById('bulk-vis-auction');
  const bulkVisApply = document.getElementById('bulk-vis-apply');

  const itemsRef = firebase.database().ref('items');

  function renderItems(items) {
    itemList.innerHTML = '';
    if (!items) {
      itemList.innerHTML = '<tr><td colspan="9" class="text-center text-muted">등록된 아이템이 없습니다.</td></tr>';
      return;
    }
    for (const id in items) {
      const it = items[id];
      const showIndex = typeof it.showIndex === 'boolean' ? it.showIndex : true; // 기본 true
      const showItem  = typeof it.showItem  === 'boolean' ? it.showItem  : ((it.status||'owned')==='owned');
      const showAuct  = typeof it.showAuction === 'boolean' ? it.showAuction : (it.status==='ready_for_auction');

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><input type="checkbox" class="item-checkbox" data-id="${it.id}"></td>
        <td>${(it.id||id).substring(0,6)}...</td>
        <td>${it.name||''}</td>
        <td>${it.price||''}</td>
        <td>${it.status||'owned'}</td>
        <td><input type="checkbox" class="show-index-checkbox" data-id="${it.id}" ${showIndex ? 'checked' : ''}></td>
        <td>${showItem  ? '✓' : '–'}</td>
        <td>${showAuct  ? '✓' : '–'}</td>
        <td>
          <button class="btn btn-sm btn-primary edit-btn" data-id="${it.id}">수정</button>
          <button class="btn btn-sm btn-danger delete-btn" data-id="${it.id}">삭제</button>
        </td>
      `;
      itemList.appendChild(tr);
    }
  }

  itemList.addEventListener('change', (e) => {
    if (e.target.classList.contains('show-index-checkbox')) {
      const id = e.target.getAttribute('data-id');
      const isChecked = e.target.checked;
      itemsRef.child(id).update({ showIndex: isChecked });
    }
  });

  itemsRef.on('value', (snapshot) => {
    renderItems(snapshot.val());
  }, (err) => {
    console.error('items read error:', err);
    itemList.innerHTML = '<tr><td colspan="9" class="text-danger">읽기 오류</td></tr>';
  });

  function editItem(id) {
    itemsRef.child(id).once('value', (snapshot) => {
      const it = snapshot.val();
      if (!it) return;
      itemIdInput.value = id;
      document.getElementById('itemName').value = it.name || '';
      document.getElementById('imageUrl').value = it.imageUrl || '';
      document.getElementById('appraisalPrice').value = it.price || '';
      document.getElementById('summary').value = it.summary || '';
      document.getElementById('detailType').value = it.detailType || 'text';
      document.getElementById('details').value = it.details || '';
      document.getElementById('itemStatus').value = it.status || 'owned';

      // 플래그가 없던 기존 데이터용 기본값
      visIndexEl.checked  = (typeof it.showIndex  === 'boolean') ? it.showIndex  : true;
      visItemEl.checked   = (typeof it.showItem   === 'boolean') ? it.showItem   : ((it.status||'owned')==='owned');
      visAuctionEl.checked= (typeof it.showAuction=== 'boolean') ? it.showAuction: (it.status==='ready_for_auction');

      submitButton.textContent = '아이템 수정';
    });
  }

  function deleteItem(id) {
    if (!confirm('정말로 이 아이템을 삭제하시겠습니까?')) return;
    itemsRef.child(id).remove().catch((e)=>{
      console.error('remove error', e);
      alert('삭제 중 오류가 발생했습니다.');
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const id = itemIdInput.value;
    const data = {
      name: document.getElementById('itemName').value,
      imageUrl: document.getElementById('imageUrl').value,
      price: document.getElementById('appraisalPrice').value,
      summary: document.getElementById('summary').value,
      detailType: document.getElementById('detailType').value,
      details: document.getElementById('details').value,
      status: document.getElementById('itemStatus').value,
      showIndex:  !!visIndexEl.checked,
      showItem:   !!visItemEl.checked,
      showAuction:!!visAuctionEl.checked
    };

    if (id) {
      data.id = id;
      itemsRef.child(id).update(data).then(()=>{
        alert('아이템이 성공적으로 수정되었습니다.');
        submitButton.textContent = '아이템 등록';
        form.reset(); itemIdInput.value='';
      }).catch((e)=>{ console.error('update error', e); alert('수정 중 오류가 발생했습니다.'); });
    } else {
      const newRef = itemsRef.push();
      data.id = newRef.key;
      newRef.set(data).then(()=>{
        alert('아이템이 성공적으로 등록되었습니다.');
        form.reset(); itemIdInput.value='';
      }).catch((e)=>{ console.error('add error', e); alert('등록 중 오류가 발생했습니다.'); });
    }
  });

  itemList.addEventListener('click', (e) => {
    const id = e.target.getAttribute('data-id');
    if (!id) return;
    if (e.target.classList.contains('edit-btn')) editItem(id);
    if (e.target.classList.contains('delete-btn')) deleteItem(id);
  });

  // Select All
  selectAllCheckbox.addEventListener('change', (e) => {
    document.querySelectorAll('.item-checkbox').forEach(cb => cb.checked = e.target.checked);
  });

  // Bulk status
  bulkUpdateBtn.addEventListener('click', () => {
    const selected = [...document.querySelectorAll('.item-checkbox:checked')].map(cb => cb.getAttribute('data-id'));
    if (!selected.length) return alert('상태를 변경할 아이템을 선택해주세요.');
    const newStatus = bulkStatusSelect.value;
    if (!confirm(`${selected.length}개의 아이템을 '${newStatus}'로 변경하시겠습니까?`)) return;

    Promise.all(selected.map(id => itemsRef.child(id).update({ status: newStatus })))
      .then(()=> alert('상태 변경 완료'))
      .catch(e => { console.error('bulk status error', e); alert('상태 변경 중 오류'); });
  });

  // Bulk visibility
  bulkVisApply.addEventListener('click', () => {
    const selected = [...document.querySelectorAll('.item-checkbox:checked')].map(cb => cb.getAttribute('data-id'));
    if (!selected.length) return alert('플래그를 변경할 아이템을 선택해주세요.');

    const payload = {
      ...(bulkVisIndex.indeterminate ? {} : { showIndex:  bulkVisIndex.checked }),
      ...(bulkVisItem.indeterminate  ? {} : { showItem:   bulkVisItem.checked }),
      ...(bulkVisAuction.indeterminate ? {} : { showAuction: bulkVisAuction.checked })
    };
    if (!Object.keys(payload).length) return alert('변경할 플래그가 선택되지 않았습니다.');

    if (!confirm(`${selected.length}개의 아이템에 표시 플래그를 적용할까요?`)) return;
    Promise.all(selected.map(id => itemsRef.child(id).update(payload)))
      .then(()=> alert('표시 플래그 적용 완료'))
      .catch(e => { console.error('bulk vis error', e); alert('표시 플래그 적용 중 오류'); });
  });
});
