// hexbank.js — stable buy/sell with level preflight & MaxUint approve (opBNB)

// 1) Addresses
const contractAddress = {
  cyabankAddr: "0xac900B54b9E05306DD2AaA679373e3284E9E930e", // hexbank
  pawAddr:     "0xCC1ce312b7A7C4A78ffBf51F8fc0e087C1D4c72f", // PAW (ERC20)
  hexAddr:     "0xD4De91890BC01F99a81d67AB3e51fA8535417AEc"  // HEX (ERC20-like)
};

// 2) ABIs
const ABI = {
  erc20: [
    "function balanceOf(address) view returns (uint256)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function decimals() view returns (uint8)"
  ],
  bank: [
    "function g1() view returns(uint256)",               // PAW in bank
    "function g3() view returns(uint)",                  // HEX in bank
    "function g11() view returns(uint256)",              // sold
    "function getprice() view returns (uint256)",        // price (PAW wei)
    "function allow() view returns(uint256)",            // PAW per HEX
    "function allowt(address) view returns(uint256)",    // last claim time
    "function act() view returns(uint256)",              // 1 buy / 2 distribute / 3 sell
    "function g8(address) view returns(uint)",           // user's HEX
    "function getlevel(address) view returns(uint)",     // user's level  ← 추가
    "function getpay(address) view returns (uint256)",
    "function buyhex(uint _num) returns(bool)",
    "function sellhex(uint num) returns(bool)",
    "function allowcation() returns(bool)"
  ]
};

// 3) Providers & Contracts
let userProvider, signer, userAddress;

async function autoConnectWallet() {
  if (!window.ethereum) { alert("Metamask 또는 Web3 지갑을 설치하세요."); return; }
  try {
    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [{
        chainId: "0xCC",
        rpcUrls: ["https://opbnb-mainnet-rpc.bnbchain.org"],
        chainName: "opBNB",
        nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
        blockExplorerUrls: ["https://opbnbscan.com"]
      }]
    });
    userProvider = new ethers.providers.Web3Provider(window.ethereum, "any");
    await userProvider.send("eth_requestAccounts", []);
    signer = userProvider.getSigner();
    userAddress = await signer.getAddress();
    console.log("[WALLET] connected:", userAddress);
  } catch (err) {
    console.error("[WALLET] connect failed:", err);
  }
}
window.addEventListener("load", autoConnectWallet);

const readProvider = new ethers.providers.JsonRpcProvider("https://opbnb-mainnet-rpc.bnbchain.org");

const bankRead  = new ethers.Contract(contractAddress.cyabankAddr, ABI.bank, readProvider);
const bankWrite = () => new ethers.Contract(contractAddress.cyabankAddr, ABI.bank, signer);
const pawRead   = new ethers.Contract(contractAddress.pawAddr, ABI.erc20, readProvider);
const pawWrite  = () => new ethers.Contract(contractAddress.pawAddr, ABI.erc20, signer);
const hexRead   = new ethers.Contract(contractAddress.hexAddr, ABI.erc20, readProvider);
const hexWrite  = () => new ethers.Contract(contractAddress.hexAddr, ABI.erc20, signer);

function setText(id, v){ const el=document.getElementById(id); if(el) el.innerHTML=v; }

// 4) Top info
const topMut = async () => {
  const [cyabal, mutbal, mutcir, iprice, iallow, iact] = await Promise.all([
    bankRead.g1(), bankRead.g3(), bankRead.g11(),
    bankRead.getprice(), bankRead.allow(), bankRead.act()
  ]);
  setText("Cyabal", (Number(cyabal)/1e18).toFixed(4));
  setText("Mutbal", String(mutbal));
  setText("Mutcir", String(mutcir));
  setText("Mprice", (Number(iprice)/1e18).toFixed(4));
  setText("Mallow", (Number(iallow)*10/2000/1e18*52).toFixed(8)); // 레벨10 가정
  setText("Act", String(iact));
};
topMut();

// 5) My info
let cutmemberLogin = async () => {
  if (!signer) await autoConnectWallet();
  const bank = bankWrite();
  const [mycut, bankprice, myallow] = await Promise.all([
    bank.g8(userAddress), bankRead.getprice(), bank.getpay(userAddress)
  ]);
  setText("myCut", Number(mycut).toFixed(0));
  setText("myCutvalue", (Number(mycut)*(Number(bankprice)/1e18)).toFixed(4));
  setText("myAllow", (Number(myallow)/1e18).toFixed(4));

  const myt = await bankRead.allowt(userAddress);
  const left = (Number(myt)+604800) - Math.floor(Date.now()/1000);
  if (left>0){
    const d=Math.floor(left/86400), h=Math.floor((left%86400)/3600),
          m=Math.floor((left%3600)/60), s=left%60;
    setText("epsLeftTime", `${d}day${h}hour${m}min${s}sec`);
  } else setText("epsLeftTime","");
};

// 6) Errors
function handleError(e){
  let raw=e?.data?.message||e?.error?.message||e?.message||"";
  if(raw.includes("execution reverted:")) raw=raw.split("execution reverted:")[1];
  const m=raw.match(/"([^"]+)"/); const msg=(m&&m[1])?m[1]:raw.split("(")[0].trim()||"알 수 없는 오류";
  alert(msg); console.error("[TX ERROR]", e);
}

// 7) Utils
function parseAmountInt(str){
  if(!/^\d+$/.test(String(str).trim())) throw new Error("정수 수량을 입력하세요.");
  return ethers.BigNumber.from(str.trim());
}
const MaxUint = ethers.constants.MaxUint256;

// — Preflight: level / act / stock / price / PAW balance
async function preBuyCheck(amountBn){
  const [level, act, bankHex, price, pawBal] = await Promise.all([
    bankRead.getlevel(userAddress), bankRead.act(), bankRead.g3(),
    bankRead.getprice(), pawRead.balanceOf(userAddress)
  ]);
  console.log("[BUY preflight]", { level:String(level), act:String(act), bankHex:String(bankHex), price:String(price), pawBal:String(pawBal) });

  if(Number(level) < 1) throw new Error("레벨 1 이상만 매수 가능합니다. 먼저 멤버 가입을 완료하세요.");
  if(Number(act)   < 1) throw new Error("현재 매수 불가 상태입니다.");
  if(amountBn.lte(0))   throw new Error("1 이상의 정수를 입력하세요.");
  if(amountBn.gt(ethers.BigNumber.from(bankHex))) throw new Error("거래소 HEX 재고가 부족합니다.");

  const pay = amountBn.mul(price);
  if(ethers.BigNumber.from(pawBal).lt(pay)) throw new Error("보유 PAW가 부족합니다.");
  return { price, pay };
}

// — Approve PAW (MaxUint once)
async function ensureApprovePAW(minPay){
  const cur = await pawRead.allowance(userAddress, contractAddress.cyabankAddr);
  if(cur.gte(minPay)) return;
  const tx = await pawWrite().approve(contractAddress.cyabankAddr, MaxUint);
  await tx.wait();
}

// 8) Actions
let Allow = async () => {
  if (!signer) await autoConnectWallet();
  try {
    const tx = await bankWrite().allowcation();
    await tx.wait();
    await cutmemberLogin(); await topMut();
  } catch(e){ handleError(e); }
};

// Buy: preflight → approve(Max) → buyhex
let Buymut = async () => {
  if (!signer) await autoConnectWallet();
  try {
    const amount = parseAmountInt(document.getElementById("buyAmount").value);
    const { pay } = await preBuyCheck(amount);
    await ensureApprovePAW(pay);
    const tx = await bankWrite().buyhex(amount);
    await tx.wait();
    document.getElementById("buyAmount").value = "";
    await cutmemberLogin(); await topMut();
    alert("구매 완료");
  } catch(e){ handleError(e); }
};

// Sell: 상태/보유/승인 확인 → sellhex
let Sellmut = async () => {
  if (!signer) await autoConnectWallet();
  try {
    const amount = parseAmountInt(document.getElementById("sellAmount").value);
    const [act, myHex] = await Promise.all([ bankRead.act(), bankRead.g8(userAddress) ]);
    if (Number(act) < 3) throw new Error("현재 매도 불가 상태입니다.");
    if (amount.gt(ethers.BigNumber.from(myHex))) throw new Error("보유 HEX가 부족합니다.");
    const allowance = await hexRead.allowance(userAddress, contractAddress.cyabankAddr);
    if (allowance.lt(amount)) {
      const tx1 = await hexWrite().approve(contractAddress.cyabankAddr, MaxUint);
      await tx1.wait();
    }
    const tx2 = await bankWrite().sellhex(amount);
    await tx2.wait();
    document.getElementById("sellAmount").value = "";
    await cutmemberLogin(); await topMut();
    alert("매도 완료");
  } catch(e){ handleError(e); }
};

// 9) Export for HTML onclick
window.cutmemberLogin = cutmemberLogin;
window.Allow = Allow;
window.Buymut = Buymut;
window.Sellmut = Sellmut;
