// src/index.js — index.html 메인 섹션 렌더 (per-page visibility 반영)
(function () {
  const db = firebase.database();
  const itemsRef = db.ref('items');

  const ownedGrid = document.getElementById('owned-grid');
  const auctionGrid = document.getElementById('auction-grid');
  const ownedEmpty = document.getElementById('owned-empty');
  const auctionEmpty = document.getElementById('auction-empty');

  function textSafe(s){const d=document.createElement('div');d.textContent=s==null?'':String(s);return d.textContent;}

  function makeCard(item){
    const el=document.createElement('div'); el.className='hx-card';
    const img=document.createElement('img'); img.alt=textSafe(item.name||'item'); img.src=item.imageUrl||'images/placeholder.jpg';
    const body=document.createElement('div'); body.className='body';
    const title=document.createElement('div'); title.className='d-flex justify-content-between align-items-center mb-1';
    const badge = (item.status==='ready_for_auction') ? '경매준비' : '재단소유';
    title.innerHTML = `<span>${textSafe(item.name||'')}</span><span class="hx-badge">${badge}</span>`;
    const price=document.createElement('div'); price.className='hx-price';
    const pn=Number(item.price||0); price.textContent=isFinite(pn)?`감정가 $${pn.toLocaleString()}`:'감정가 -';
    const summary=document.createElement('div'); summary.className='text-muted';
    const sum=textSafe(item.summary||''); summary.textContent=sum.length>80?sum.slice(0,77)+'...':sum;
    const link=document.createElement('div'); link.className='mt-2'; link.innerHTML=`<a class="btn btn-sm btn-outline-primary" href="${item.status==='ready_for_auction'?'auction_prep.html':'item.html'}">자세히</a>`;
    body.append(title,price,summary,link); el.append(img,body); return el;
  }

  function showOnIndex(it){
    return (typeof it.showIndex === 'boolean') ? it.showIndex : true; // 기본 true
  }

  function showOnAuction(it){
    return (typeof it.showAuction === 'boolean') ? it.showAuction : true; // 기본 true
  }

  function render(items){
    ownedGrid.innerHTML=''; auctionGrid.innerHTML='';
    const list = Object.values(items||{});

    const owned = list.filter(i => showOnIndex(i) && (i.status||'owned')==='owned');
    const auction = list.filter(i => showOnAuction(i) && i.status==='ready_for_auction');

    owned.forEach(i => ownedGrid.appendChild(makeCard(i)));
    auction.forEach(i => auctionGrid.appendChild(makeCard(i)));

    ownedEmpty.style.display = owned.length ? 'none' : '';
    auctionEmpty.style.display = auction.length ? 'none' : '';
  }

  itemsRef.on('value', snap => render(snap.val()), err => {
    console.error('items read error:', err);
    ownedEmpty.style.display=''; auctionEmpty.style.display='';
  });
})();
