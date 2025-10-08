// hexnft.js — HEX NFT 리스트 (opBNB)
// html의 id들과 완전히 일치: totalNid, shownCount, nft-grid, nft-loading, nft-empty, btnConnect, btnReload

const HEXNFT_ADDR = "0x0C680bc69857a45b04a31c59Fe8568BB6B6a11D9";
const HEXNFT_ABI = [
  "function nid() view returns (uint256)",
  "function nfts(uint256) view returns (uint256,string,address,bool)"
];

// 읽기용
const readProvider = new ethers.providers.JsonRpcProvider("https://opbnb-mainnet-rpc.bnbchain.org");
const nftRead = new ethers.Contract(HEXNFT_ADDR, HEXNFT_ABI, readProvider);

let userProvider, signer, userAddress;

async function connectWallet(){
  if(!window.ethereum){ alert("Metamask 또는 Web3 지갑을 설치하세요."); return; }
  await window.ethereum.request({
    method: "wallet_addEthereumChain",
    params: [{
      chainId: "0xCC",
      rpcUrls: ["https://opbnb-mainnet-rpc.bnbchain.org"],
      chainName: "opBNB",
      nativeCurrency: { name:"BNB", symbol:"BNB", decimals:18 },
      blockExplorerUrls: ["https://opbnbscan.com"]
    }]
  });
  userProvider = new ethers.providers.Web3Provider(window.ethereum, "any");
  await userProvider.send("eth_requestAccounts", []);
  signer = userProvider.getSigner();
  userAddress = await signer.getAddress();
  console.log("[WALLET] connected:", userAddress);
}

function fmtPAW(wei){ try{ return (Number(wei)/1e18).toFixed(4); }catch{ return String(wei); } }
function cardImageSrc(id){ return `images/nft/${id}.png`; }

function setShown(totalNid, shown){
  const t = document.getElementById("totalNid");
  const s = document.getElementById("shownCount");
  if (t) t.textContent = String(totalNid);
  if (s) s.textContent = String(shown);
}
function showLoading(on){ document.getElementById("nft-loading")?.classList.toggle("d-none", !on); }
function showEmpty(on){ document.getElementById("nft-empty")?.classList.toggle("d-none", !on); }

function el(tag, cls, html){
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

async function loadNFTs(){
  showLoading(true); showEmpty(false);
  setShown("-", "-");
  const grid = document.getElementById("nft-grid");
  grid.innerHTML = "";

  let maxId = 0, shown = 0;
  try{
    maxId = await nftRead.nid(); // 1..nid
  }catch(e){
    console.error("nid() 조회 실패", e);
    alert("컨트랙트 nid() 조회에 실패했습니다. ABI/주소를 확인하세요.");
    showLoading(false);
    return;
  }

  for (let i=1; i<=Number(maxId); i++){
    try{
      const item = await nftRead.nfts(i);
      const price = item[0], name = item[1], owner = item[2], active = item[3];

      const empty = price.toString()==="0" || !name || name.length===0 ||
                    owner === "0x0000000000000000000000000000000000000000";
      if (empty) continue;

      const col  = el("div", "col-12 col-sm-6 col-md-4 col-lg-3");
      const card = el("div", "card nft-card h-100");

      const img = el("img", "card-img-top");
      img.src = cardImageSrc(i);
      img.alt = name || `NFT #${i}`;
      img.onerror = () => { img.src = "images/nft/placeholder.png"; };

      const body = el("div", "card-body");
      body.appendChild(el("h6", "card-title mb-2", name || `NFT #${i}`));

      const list = el("ul", "list-unstyled small mb-3");
      list.appendChild(el("li", "", `nid: ${i}`));
      list.appendChild(el("li", "", `price: ${fmtPAW(price)} PAW`));
      list.appendChild(el("li", "muted", `owner: ${owner.slice(0,6)}…${owner.slice(-4)}`));
      body.appendChild(list);

      const footer = el("div", "card-footer d-flex justify-content-between align-items-center");
      footer.appendChild(el("span", "chip", active ? "active" : "inactive"));
      const btnGrp = el("div", "d-flex gap-2");
      btnGrp.appendChild(el("button", "btn btn-outline-light btn-sm", "상세"));
      btnGrp.appendChild(el("button", "btn btn-success btn-sm", "구매"));
      footer.appendChild(btnGrp);

      card.appendChild(img); card.appendChild(body); card.appendChild(footer);
      col.appendChild(card); grid.appendChild(col);
      shown++;
    }catch(e){
      console.warn(`nfts(${i}) 조회 실패`, e);
    }
  }

  setShown(Number(maxId), shown);
  showLoading(false);
  if (shown === 0) showEmpty(true);
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("btnConnect")?.addEventListener("click", connectWallet);
  document.getElementById("btnReload")?.addEventListener("click", loadNFTs);
  loadNFTs(); // 지갑 없이도 목록 조회
});
